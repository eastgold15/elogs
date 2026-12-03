/**
 * 全局 Logger 实例管理
 *
 * 导出两个核心 API:
 * - `globalLogger` — 请求作用域内走完整 emit，作用域外降级为 pail 直接输出
 * - `initGlobalLogger` / `setGlobalLogger` / `getGlobalLogger` / `isGlobalLoggerInitialized`
 *
 * @example
 * import { globalLogger } from '@eastgold15/elogs';
 *
 * // 请求作用域内(路由 handler / 中间件 / hook)
 * globalLogger.info('User logged in');
 *
 * // 错误处理 —— Error 实例自动 unwrap
 * try { ... } catch (err) { globalLogger.error(err); }
 */

import { createPail } from "@visulima/pail";
import {
  createRequestContextStore,
  type RequestContextStore,
} from "./context/request-context";
import { requestStorage } from "./context/storage";
import type { CreateElogsOptions, GlobalLogger, Logger } from "./interfaces";
import { createLogger } from "./logger";

let globalLoggerImpl: GlobalLogger | undefined;
let globalRawLogger: Logger | undefined;
let globalRawOptions: CreateElogsOptions | undefined;
const globalContextStore = createRequestContextStore();
let hasWarnedNoRequest = false;

/**
 * 作用域外降级用的 pail 实例（无需 request，直接输出）
 * @internal
 */
const fallbackPail = createPail();

/**
 * Requests that have been explicitly logged via `globalLogger`.
 * The plugin's afterHandle hook checks this WeakSet to suppress the auto access log.
 * @internal
 */
export const globalCustomLoggedRequests = new WeakSet<Request>();

const unwrapError = (
  message: string | Error,
  context?: Record<string, unknown>
): { message: string; context: Record<string, unknown> } => {
  if (message instanceof Error) {
    return {
      context: {
        ...(message.stack ? { stack: message.stack } : {}),
        ...(message.name ? { errorName: message.name } : {}),
        ...context,
      },
      message: message.message,
    };
  }
  return { context: context ?? {}, message };
};

const warnOnceNoRequest = (method: string) => {
  if (hasWarnedNoRequest) {
    return;
  }
  hasWarnedNoRequest = true;
  console.warn(
    `[elogs] globalLogger.${method}() called outside request scope, falling back to pail. ` +
      "If you want full emit (file/transports/format), call from inside a route handler."
  );
};

const wrap = (logger: Logger): GlobalLogger => {
  const emitScoped = (
    method: "info" | "warn" | "debug",
    message: string,
    context?: Record<string, unknown>
  ) => {
    const request = requestStorage.getStore();
    if (request) {
      globalCustomLoggedRequests.add(request);
      logger[method](request, message, context);
    } else {
      warnOnceNoRequest(method);
      fallbackPail[method](message, context ?? {});
    }
  };

  return {
    debug: (message, context) => emitScoped("debug", message, context),
    error: (message, context) => {
      const { message: msg, context: ctx } = unwrapError(message, context);
      const request = requestStorage.getStore();
      if (request) {
        globalCustomLoggedRequests.add(request);
        logger.error(request, msg, ctx);
      } else {
        warnOnceNoRequest("error");
        fallbackPail.error(msg, ctx);
      }
    },
    getContext: () => {
      const request = requestStorage.getStore();
      if (request) {
        return logger.getContext(request);
      }
      warnOnceNoRequest("getContext");
      return {};
    },
    info: (message, context) => emitScoped("info", message, context),
    mergeContext: (partial) => {
      const request = requestStorage.getStore();
      if (request) {
        logger.mergeContext(request, partial);
      } else {
        warnOnceNoRequest("mergeContext");
      }
    },
    warn: (message, context) => emitScoped("warn", message, context),
  };
};

/** 全局 Logger 实例。@public */
export let globalLogger: GlobalLogger;

/** 替换全局 logger 实现（自定义 bootstrap 场景）。@public */
export const setGlobalLogger = (impl: GlobalLogger) => {
  globalLogger = impl;
  globalLoggerImpl = impl;
};

/** 初始化全局 logger。@public */
export const initGlobalLogger = (
  options: CreateElogsOptions = {},
  contextStore = globalContextStore
): GlobalLogger => {
  if (globalLoggerImpl) {
    console.warn("Global logger already initialized, skipping re-init");
    return globalLoggerImpl;
  }
  const logger = createLogger(options, undefined, contextStore);
  const impl = wrap(logger);
  globalRawLogger = logger;
  globalRawOptions = options;
  setGlobalLogger(impl);
  return impl;
};

/**
 * 插件内部对象(原始 Logger / context store / options)。
 *
 * 给 `createWsHandlerWrapper` 之类"拿不到插件实例字段"的入口兜底使用。
 * @internal
 */
export const getGlobalLoggerInternals = (): {
  contextStore: RequestContextStore;
  logger?: Logger;
  options?: CreateElogsOptions;
} => ({
  contextStore: globalContextStore,
  logger: globalRawLogger,
  options: globalRawOptions,
});

/** @internal */
export const isGlobalLoggerInitialized = (): boolean =>
  globalLoggerImpl !== undefined;

/** @internal — 主要用于测试 */
export const resetGlobalLogger = (): void => {
  globalLoggerImpl = undefined;
  globalRawLogger = undefined;
  globalRawOptions = undefined;
  globalLogger = undefined as unknown as GlobalLogger;
  hasWarnedNoRequest = false;
};

/** @internal */
export const getGlobalLogger = (): GlobalLogger => {
  if (!globalLoggerImpl) {
    throw new Error(
      "Global logger not initialized. Please ensure createElogs is used before accessing globalLogger."
    );
  }
  return globalLoggerImpl;
};
