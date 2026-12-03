/**
 * createElogs 2.0 — Elysia 2 日志插件（函数式插件）
 *
 * 错误处理模型：
 * - 插件只记录日志，不劫持错误响应。
 * - onError 只暂存 error（不 return，不短路用户钩子）。
 * - onAfterResponse 按状态码判断错误路径，统一记录日志并清理。
 */

import { Elysia, HTTPError, type HTTPHeaders } from "elysia";
import { resolveOptions } from "./config/resolve-options";
import { createRequestContextStore } from "./context/request-context";
import { loggerStorage, requestStorage } from "./context/storage";
import { startServer } from "./extensions";
import { globalCustomLoggedRequests, initGlobalLogger } from "./global-logger";
import { getStatusCode } from "./helpers/status";
import type {
  CreateElogsOptions,
  Logger,
  LogLevel,
  RequestScopedLogger,
} from "./interfaces";
import { createLogger } from "./logger";
import {
  getOrCreateRequestId,
  type ResolvedRequestIdConfig,
  resolveRequestIdConfig,
} from "./middleware/request-id";

/** @public */
export const createElogs = (rawOptions: CreateElogsOptions = {}) => {
  // ---------- 1. 初始化 per-instance 状态 ----------
  const options = resolveOptions(rawOptions);
  const requestHasCustomLog = new WeakSet<Request>();
  const requestStartTimes = new WeakMap<Request, bigint>();
  const requestErrors = new WeakMap<Request, unknown>();
  const contextStore = createRequestContextStore();
  const baseLogger = createLogger(options, undefined, contextStore);

  initGlobalLogger(options, contextStore);

  /** 包装 logger：调用即标记该请求已自定义记录。 */
  const createMarkedLogger =
    (
      fn: (
        request: Request,
        message: string,
        context?: Record<string, unknown>
      ) => void
    ) =>
    (
      request: Request,
      message: string,
      context?: Record<string, unknown>
    ): void => {
      requestHasCustomLog.add(request);
      fn(request, message, context);
    };

  const logger: Logger = {
    ...baseLogger,
    debug: createMarkedLogger(baseLogger.debug),
    error: createMarkedLogger(baseLogger.error),
    info: createMarkedLogger(baseLogger.info),
    warn: createMarkedLogger(baseLogger.warn),
  };

  // 解析配置
  const requestIdConfig: ResolvedRequestIdConfig | null =
    resolveRequestIdConfig(options.config?.requestId);
  const useAsyncLocalStorage = options.config?.useAsyncLocalStorage === true;
  const verboseErrorLogging = options.error?.verbose === true;
  const { header: requestIdHeaderName = "X-Request-Id" } =
    requestIdConfig ?? {};

  // ---------- 2. 请求级 Logger 工厂 ----------
  const createRequestScopedLogger = (
    request: Request
  ): RequestScopedLogger => ({
    debug: (message, context) => logger.debug(request, message, context),
    error: (message, context) => logger.error(request, message, context),
    info: (message, context) => logger.info(request, message, context),
    mergeContext: (partial) => contextStore.mergeContext(request, partial),
    warn: (message, context) => logger.warn(request, message, context),
  });

  // ---------- 3. 辅助函数 ----------
  /** 将请求 ID 写入响应头。 */
  const setResponseRequestId = (
    request: Request,
    set?: { headers: HTTPHeaders }
  ): void => {
    if (!(requestIdConfig && set)) {
      return;
    }
    const id = contextStore.getContext(request).requestId as string | undefined;
    if (id) {
      set.headers[requestIdHeaderName] = id;
    }
  };

  /** 5xx → ERROR，4xx → WARNING，其他 → INFO。 */
  const getLogLevelForStatus = (status: number): LogLevel => {
    if (status >= 500) {
      return "ERROR";
    }
    if (status >= 400) {
      return "WARNING";
    }
    return "INFO";
  };

  /** 从 error 提取 status；缺失返回 undefined。 */
  const extractErrorStatus = (error: unknown): number | undefined => {
    if (!error || typeof error !== "object") {
      return;
    }
    const { status } = error as { status?: unknown };
    if (typeof status === "number") {
      return status;
    }
    if (typeof status === "string") {
      return getStatusCode(status);
    }
  };

  const extractErrorMessage = (error: unknown): string =>
    error instanceof Error ? error.message : String(error);

  const extractErrorName = (error: unknown): string =>
    error instanceof Error ? error.name : "Error";

  // ---------- 4. 返回 Elysia 插件 ----------
  return (
    new Elysia({ name: "Elogs" })
      .state("beforeTime", BigInt(0))

      // 注入请求级 Logger
      .derive(({ request }) => ({ log: createRequestScopedLogger(request) }))

      // 只在 Elysia 已启动服务器时挂载日志扩展，不 fallback 启动 HTTP 服务器
      .onStart(({ server }) => {
        if (server) {
          startServer(server, options);
        }
      })

      // 请求前置处理
      .onRequest(({ request, store }) => {
        const now = process.hrtime.bigint();
        requestStartTimes.set(request, now);
        (store as { beforeTime?: bigint }).beforeTime = now;

        if (requestIdConfig) {
          const id = getOrCreateRequestId(request, requestIdConfig);
          contextStore.mergeContext(request, { requestId: id });
        }

        // 让 globalLogger 在请求作用域内能拿到当前 request
        requestStorage.enterWith(request);

        if (useAsyncLocalStorage) {
          loggerStorage.enterWith(createRequestScopedLogger(request));
        }
      })

      // 正常响应访问日志
      .onAfterHandle(({ request, set }) => {
        try {
          setResponseRequestId(request, set);

          // 已自定义记录日志 → 跳过自动访问日志
          if (
            requestHasCustomLog.has(request) ||
            globalCustomLoggedRequests.has(request)
          ) {
            return;
          }

          const status =
            set.status === undefined || set.status === null
              ? 200
              : getStatusCode(set.status);
          const accumulated = contextStore.getContext(request);
          const data: Record<string, unknown> = { status };
          if (Object.keys(accumulated).length > 0) {
            data.context = { ...accumulated };
          }

          const beforeTime = requestStartTimes.get(request) ?? BigInt(0);
          logger.log(getLogLevelForStatus(status), request, data, {
            beforeTime,
          });
        } finally {
          requestStartTimes.delete(request);
          contextStore.clearContext(request);
        }
      })

      // onError 只暂存 error，不 return，避免短路用户的 .onError(MyClass, fn)
      .onError((ctx) => {
        requestErrors.set(ctx.request, ctx.error);
      })

      // onAfterResponse 统一记录错误日志（不受用户 onError 短路影响）
      .onAfterResponse((ctx) => {
        const { request } = ctx;

        // 用状态码判断错误路径，不依赖 ctx.error 是否存在
        const responseStatus = ctx.set?.status;
        const status =
          responseStatus === undefined || responseStatus === null
            ? 200
            : getStatusCode(responseStatus);

        const error = requestErrors.get(request);
        requestErrors.delete(request);

        // 清理（正常/错误路径都执行，幂等）
        requestStartTimes.delete(request);
        contextStore.clearContext(request);

        if (status < 400) {
          return; // 正常响应，访问日志已由 onAfterHandle 记录
        }

        // 错误路径：error 有就用，没有就用状态码兜底
        const name = error ? extractErrorName(error) : "HTTPError";
        const message = error
          ? extractErrorMessage(error)
          : `Request failed with status ${status}`;

        const data: Record<string, unknown> = { message, name, status };
        if (error instanceof HTTPError) {
          data.type = error.type;
        }

        if (verboseErrorLogging && error) {
          let errStr: string;
          try {
            errStr = JSON.stringify(error, null, 2);
          } catch {
            errStr = String(error);
          }
          data.verboseError = errStr;
        }

        try {
          logger.log(getLogLevelForStatus(status), request, data, {
            beforeTime: requestStartTimes.get(request) ?? BigInt(0),
          });
        } catch (logErr) {
          console.error("[elogs] failed to log error:", logErr);
        }
      })
      .as("global")
  );
};

/** @public */
export type CreateElogs = ReturnType<typeof createElogs>;
