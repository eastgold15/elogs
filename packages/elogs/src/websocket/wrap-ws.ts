import type { RequestContextStore } from "../context/request-context";
import { getGlobalLoggerInternals } from "../global-logger";
import type { CreateElogsOptions, Logger, StoreData } from "../interfaces";

/** @public */
export interface WebSocketLike {
  readonly id?: string;
}

/** @public */
export interface WsHandlerHooks<
  TMessage = unknown,
  TWs extends WebSocketLike = WebSocketLike,
> {
  close?: (ws: TWs) => void;
  message?: (ws: TWs, message: TMessage) => void;
  open?: (ws: TWs) => void;
}

const wsSyntheticRequest = (path: string): Request =>
  new Request(`http://createElogs.local${path}`, { method: "WS" });

/** @public */
export const createWsHandlerWrapper = (
  options?: CreateElogsOptions,
  logger?: Logger,
  contextStore?: RequestContextStore
) => {
  // 三个参数都可以省略 —— 默认复用 `initGlobalLogger` 保存的插件内部对象,
  // 这样 `.use(createElogs())` 之后直接 `createWsHandlerWrapper()` 即可。
  const internals = getGlobalLoggerInternals();
  const resolvedOptions = options ?? internals.options ?? {};
  const resolvedLogger = logger ?? internals.logger;
  const resolvedContextStore = contextStore ?? internals.contextStore;

  if (!resolvedLogger) {
    throw new Error(
      "[elogs] createWsHandlerWrapper: no logger available. Call createElogs() first, or pass a logger explicitly."
    );
  }

  const wsTimings = new WeakMap<object, bigint>();

  const logWs = (
    level: "INFO" | "WARNING" | "ERROR",
    ws: WebSocketLike,
    path: string,
    message: string,
    extra?: Record<string, unknown>
  ): void => {
    const key = ws as object;
    const beforeTime = wsTimings.get(key) ?? process.hrtime.bigint();
    const store: StoreData = { beforeTime, pathname: path };
    const accumulated = resolvedContextStore.getContext(key);
    const context =
      Object.keys(accumulated).length > 0 || extra
        ? { ...accumulated, ...extra, wsId: ws.id }
        : { wsId: ws.id };

    resolvedLogger.log(
      level,
      wsSyntheticRequest(path),
      { context, message, status: 200 },
      store
    );
  };

  return <
    TMessage,
    TWs extends WebSocketLike,
    const THooks extends WsHandlerHooks<TMessage, TWs>,
  >(
    path: string,
    hooks: THooks
  ): THooks =>
    ({
      ...hooks,
      close(ws) {
        hooks.close?.(ws);
        if (resolvedOptions.config?.disableWebSocketLogging !== true) {
          logWs("INFO", ws, path, "WebSocket closed");
        }
        resolvedContextStore.clearContext(ws as object);
        wsTimings.delete(ws as object);
      },
      message(ws, message) {
        hooks.message?.(ws, message);
        if (resolvedOptions.config?.disableWebSocketLogging !== true) {
          logWs("INFO", ws, path, "WebSocket message", {
            payloadType: typeof message,
          });
        }
      },
      open(ws) {
        wsTimings.set(ws as object, process.hrtime.bigint());
        hooks.open?.(ws);
        if (resolvedOptions.config?.disableWebSocketLogging !== true) {
          logWs("INFO", ws, path, "WebSocket opened");
        }
      },
    }) as THooks;
};
