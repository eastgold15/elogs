/**
 * createElogs — Logger 工厂
 *
 *
 * 请求元信息(ip / pathname / duration / 慢请求标记)统一整理成 pail 的
 * context 对象，交给 PrettyReporter / JsonFileReporter 渲染。
 */

import {
  createRequestContextStore,
  mergeLogDataContext,
  type RequestContextStore,
} from "../context/request-context";
import type {
  CreateElogsOptions,
  Logger,
  LogLevel,
  StoreData,
} from "../interfaces";
import {
  computePrecomputedLogParts,
  emit,
  type PrecomputedLogParts,
  resolveSinks,
  shouldLogForOptions,
} from "./emit";
import { createPailInstance, toPailLevel } from "./pail-instance";

/** 从 x-forwarded-for / x-real-ip 提取客户端 IP */
const extractIp = (request: Request): string => {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() ?? "";
  }
  return request.headers.get("x-real-ip") ?? "";
};

/**
 * 组装 pail 的 context —— 请求元信息 + 用户数据。
 * @internal
 */
const buildPailContext = (
  options: CreateElogsOptions,
  request: Request,
  data: Record<string, unknown>,
  durationMs: number
): Record<string, unknown> => {
  const { config } = options;
  const context: Record<string, unknown> = { ...data };

  // pathname（可选带 query）
  try {
    const url = new URL(request.url);
    context.pathname =
      config?.logQueryParams === true
        ? `${url.pathname}${url.search}`
        : url.pathname;
  } catch {
    context.pathname = "/";
  }

  context.method = request.method;
  context.durationMs = Number(durationMs.toFixed(2));

  // IP
  if (
    config?.ip === true ||
    config?.showIp === true ||
    options.format?.showIp === true
  ) {
    context.ip = extractIp(request);
  }

  // 慢请求标记（阈值为 0 表示不启用，避免把每条日志都标成 slow）
  const slowThreshold = config?.slowThreshold ?? 0;
  const verySlowThreshold = config?.verySlowThreshold ?? 0;
  if (slowThreshold > 0 && durationMs >= slowThreshold) {
    context.slow = true;
    if (verySlowThreshold > 0 && durationMs >= verySlowThreshold) {
      context.verySlow = true;
    }
  }

  return context;
};

export const createLogger = (
  options: CreateElogsOptions = {},
  _unused?: unknown,
  externalContextStore?: RequestContextStore
): Logger => {
  const activeContextStore =
    externalContextStore ?? createRequestContextStore();
  const logDestinations = resolveSinks(options);
  const pail = createPailInstance(options);
  const { config } = options;

  const executeLog = (
    level: LogLevel,
    request: Request,
    logData: Record<string, unknown>,
    storeData: StoreData
  ): void => {
    if (
      logDestinations.isEffectivelyDisabled ||
      !shouldLogForOptions(level, options)
    ) {
      return;
    }

    const dataWithContext = mergeLogDataContext(
      logData,
      activeContextStore.peekContext(request)
    );

    // 计算耗时（pail context 需要）
    const before = storeData.beforeTime ?? BigInt(0);
    const durationMs =
      before === BigInt(0)
        ? 0
        : Number(process.hrtime.bigint() - before) / 1_000_000;

    const pailContext = buildPailContext(
      options,
      request,
      dataWithContext,
      durationMs
    );

    const message =
      typeof dataWithContext.message === "string"
        ? dataWithContext.message
        : "";
    // service 名作为前缀，保持旧的 `[service] message` 语义
    const service = config?.service;
    const finalMessage = service ? `[${service}] ${message}` : message;

    pail[toPailLevel(level)](finalMessage, pailContext);

    // 自定义 transports 仍走旧 emit 管道
    if (logDestinations.hasTransports) {
      const precomputedParts: PrecomputedLogParts = computePrecomputedLogParts(
        storeData,
        request,
        false // transports 不需要 URL 解析
      );
      emit({
        contextStore: activeContextStore,
        data: dataWithContext,
        level,
        options,
        precomputed: precomputedParts,
        request,
        sinks: {
          ...logDestinations,
          hasFileLogging: false,
          hasInternalLogger: false,
        },
        store: storeData,
      });
    }
  };

  const logWithMergedContext = (
    level: LogLevel,
    request: Request,
    message: string,
    additionalContext?: Record<string, unknown>
  ): void => {
    if (additionalContext) {
      activeContextStore.mergeContext(request, additionalContext);
    }
    let pathname: string;
    try {
      ({ pathname } = new URL(request.url));
    } catch {
      pathname = "invalid-url";
    }
    const storeData: StoreData = {
      beforeTime: process.hrtime.bigint(),
      pathname,
    };
    executeLog(level, request, { message }, storeData);
  };

  return {
    debug: (request, message, context) =>
      logWithMergedContext("DEBUG", request, message, context),
    error: (request, message, context) =>
      logWithMergedContext("ERROR", request, message, context),
    getContext: (request) => activeContextStore.getContext(request),
    info: (request, message, context) =>
      logWithMergedContext("INFO", request, message, context),
    log: executeLog,
    mergeContext: (request, partialContext) =>
      activeContextStore.mergeContext(request, partialContext),
    warn: (request, message, context) =>
      logWithMergedContext("WARNING", request, message, context),
  };
};
