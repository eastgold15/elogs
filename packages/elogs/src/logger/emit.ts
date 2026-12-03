/**
 * createElogs — emit 管道
 *
 * console/file/redact 由 pail 承担（factory.ts 里直接调用）。
 * 这里只剩：
 * - resolveSinks / shouldLogForOptions — 控制 pail 和 transports 的开关
 * - computePrecomputedLogParts — transports meta 用
 * - emit — 仅分发到自定义 transports
 */

import {
  mergeLogDataContext,
  type RequestContextStore,
} from "../context/request-context";
import type {
  CreateElogsOptions,
  LogLevel,
  StoreData,
  Transport,
} from "../interfaces";
import { logToTransports } from "../output";

/**
 * 预计算的日志片段 —— transports meta 用。
 * @internal
 */
export interface PrecomputedLogParts {
  /** 耗时（毫秒） */
  durationMs: number;
  /** 已解析的 pathname */
  pathname: string;
  /** 已解析的 search */
  search: string;
}

/** @internal */
export interface Sinks {
  hasFileLogging: boolean;
  hasInternalLogger: boolean;
  hasTransports: boolean;
  isEffectivelyDisabled: boolean;
  needsUrlParts: boolean;
}

export const resolveTransports = (options: CreateElogsOptions): Transport[] => {
  const configTransports = options.config?.transports;
  if (configTransports && configTransports.length > 0) {
    return configTransports;
  }
  const optTransports = options.transports;
  if (Array.isArray(optTransports)) {
    return optTransports;
  }
  if (optTransports && Array.isArray(optTransports.targets)) {
    return optTransports.targets;
  }
  return [];
};

export const resolveTransportsOnly = (options: CreateElogsOptions): boolean => {
  if (options.config?.useTransportsOnly === true) {
    return true;
  }
  const optTransports = options.transports;
  if (
    optTransports &&
    !Array.isArray(optTransports) &&
    optTransports.only === true
  ) {
    return true;
  }
  return false;
};

/** @internal */
export const resolveSinks = (options: CreateElogsOptions): Sinks => {
  const { config } = options;
  const useTransportsOnly = resolveTransportsOnly(options);
  const disableInternalLogger = config?.disableInternalLogger === true;
  const disableFileLogging = config?.disableFileLogging === true;

  const transports = resolveTransports(options);
  const hasTransports = transports.length > 0;
  // pail 负责 file/console，这里的 flag 仍保留供 isEffectivelyDisabled 判断
  const hasFileLogging =
    !(useTransportsOnly || disableFileLogging) && !!config?.logFilePath;
  const hasInternalLogger = !(useTransportsOnly || disableInternalLogger);
  const isEffectivelyDisabled = !(
    hasTransports ||
    hasFileLogging ||
    hasInternalLogger
  );
  const needsUrlParts = hasTransports;

  return {
    hasFileLogging,
    hasInternalLogger,
    hasTransports,
    isEffectivelyDisabled,
    needsUrlParts,
  };
};

/** @internal */
export const shouldLogForOptions = (
  level: LogLevel,
  options: CreateElogsOptions
): boolean => {
  const configLevel = options.config?.logFilter?.level;
  if (configLevel && configLevel.length > 0 && !configLevel.includes(level)) {
    return false;
  }
  const rootLevel = options.logLevel;
  if (rootLevel && rootLevel.length > 0 && !rootLevel.includes(level)) {
    return false;
  }
  return true;
};

const computeDurationMs = (store: StoreData): number => {
  const before = store.beforeTime ?? BigInt(0);
  return before === BigInt(0)
    ? 0
    : Number(process.hrtime.bigint() - before) / 1_000_000;
};

/** @internal */
export const computePrecomputedLogParts = (
  store: StoreData,
  request: Request,
  needsUrlParts: boolean
): PrecomputedLogParts => {
  const durationMs = computeDurationMs(store);
  const { pathname, search } = needsUrlParts
    ? (() => {
        try {
          const u = new URL(request.url);
          return { pathname: u.pathname, search: u.search };
        } catch {
          return { pathname: request.url || "/", search: "" };
        }
      })()
    : { pathname: "", search: "" };
  return { durationMs, pathname, search };
};

/** @internal */
export interface EmitInput {
  contextStore: RequestContextStore;
  data: Record<string, unknown>;
  level: LogLevel;
  options: CreateElogsOptions;
  precomputed?: PrecomputedLogParts;
  request: Request;
  sinks: Sinks;
  store: StoreData;
}

/**
 * 只分发到自定义 transports。console/file 由 pail 处理，不在这里。
 * @internal
 */
export const emit = ({
  contextStore,
  data,
  level,
  options,
  request,
  sinks,
  store,
}: EmitInput): void => {
  if (!(sinks.hasTransports && shouldLogForOptions(level, options))) {
    return;
  }

  const dataWithContext = mergeLogDataContext(
    data,
    contextStore.peekContext(request)
  );
  const precomputed = computePrecomputedLogParts(store, request, true);

  logToTransports({
    data: dataWithContext,
    level,
    precomputed,
    request,
    store,
    transports: resolveTransports(options),
  });
};
