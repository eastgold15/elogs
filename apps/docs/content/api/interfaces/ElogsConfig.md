[**@eastgold15/elogs**](../README.md)

***

[@eastgold15/elogs](../README.md) / ElogsConfig

# Interface: ElogsConfig

Defined in: [packages/elogs/src/interfaces.ts:155](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L155)

新版(上游 main)配置 — 所有 createElogs 行为参数集中在 `config` 字段下。
同时保留 root-level 字段(legacy + 旧测试)以便向后兼容。

## Properties

### autoRedact?

> `optional` **autoRedact?**: `boolean`

Defined in: [packages/elogs/src/interfaces.ts:157](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L157)

自动 redact 敏感信息(headers, body, query string)

***

### disableFileLogging?

> `optional` **disableFileLogging?**: `boolean`

Defined in: [packages/elogs/src/interfaces.ts:159](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L159)

禁用文件日志(即使有 logFilePath)

***

### disableInternalLogger?

> `optional` **disableInternalLogger?**: `boolean`

Defined in: [packages/elogs/src/interfaces.ts:161](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L161)

禁用内置控制台 logger

***

### disableWebSocketLogging?

> `optional` **disableWebSocketLogging?**: `boolean`

Defined in: [packages/elogs/src/interfaces.ts:163](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L163)

禁用 WebSocket 日志

***

### ip?

> `optional` **ip?**: `boolean`

Defined in: [packages/elogs/src/interfaces.ts:165](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L165)

在日志中显示 IP(x-forwarded-for / x-real-ip)

***

### logFilePath?

> `optional` **logFilePath?**: `string`

Defined in: [packages/elogs/src/interfaces.ts:167](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L167)

日志文件路径

***

### logFilter?

> `optional` **logFilter?**: `LogFilter`

Defined in: [packages/elogs/src/interfaces.ts:169](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L169)

日志级别过滤

***

### logQueryParams?

> `optional` **logQueryParams?**: `boolean`

Defined in: [packages/elogs/src/interfaces.ts:171](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L171)

在 pathname 中包含 query string

***

### logRotation?

> `optional` **logRotation?**: `LogRotationConfig`

Defined in: [packages/elogs/src/interfaces.ts:173](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L173)

日志轮转

***

### requestId?

> `optional` **requestId?**: `boolean` \| `RequestIdConfig`

Defined in: [packages/elogs/src/interfaces.ts:175](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L175)

request-id 跟踪

***

### service?

> `optional` **service?**: `string`

Defined in: [packages/elogs/src/interfaces.ts:177](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L177)

服务名(显示在日志中)

***

### showIp?

> `optional` **showIp?**: `boolean`

Defined in: [packages/elogs/src/interfaces.ts:179](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L179)

显示 IP(等价于 ip)

***

### showStartupMessage?

> `optional` **showStartupMessage?**: `boolean`

Defined in: [packages/elogs/src/interfaces.ts:181](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L181)

是否显示启动消息

***

### slowThreshold?

> `optional` **slowThreshold?**: `number`

Defined in: [packages/elogs/src/interfaces.ts:183](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L183)

慢请求阈值(ms),超过显示慢请求标记

***

### startupMessageFormat?

> `optional` **startupMessageFormat?**: `"simple"` \| `"banner"`

Defined in: [packages/elogs/src/interfaces.ts:185](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L185)

启动消息格式

***

### transports?

> `optional` **transports?**: `Transport`[]

Defined in: [packages/elogs/src/interfaces.ts:187](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L187)

透传 transport 列表(emit 用;`transports` 也可以在 root,但 emit 只看 config)

***

### useAsyncLocalStorage?

> `optional` **useAsyncLocalStorage?**: `boolean`

Defined in: [packages/elogs/src/interfaces.ts:203](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L203)

启用 AsyncLocalStorage,让 `useLogger()` 在深调用栈拿得到 logger。

**实现细节**:在 Elysia 2 的 `.onRequest()` 钩子内用 `loggerStorage.enterWith(...)`
设置 scope。这会**透传**到后续的路由 handler / `.onAfterHandle()`(只要 Elysia
自己在它们之间不再额外 `als.run()`)。

**限制**:
- Elysia 2 升级后如果在内部多次 `als.run()`,此机制会失效,`useLogger()` 退回
  NOOP_LOGGER,日志被吞。
- `enterWith` 不影响"已在运行的 async 树",只影响"从此处之后"新发起的 async。

**推荐**:深调用栈场景优先用 `({ log })` derive(Elysia 自己的 context 机制,
不依赖 ALS);`useLogger()` 仅在"想拿 logger 但不想改签名"的便利场景使用。

***

### useTransportsOnly?

> `optional` **useTransportsOnly?**: `boolean`

Defined in: [packages/elogs/src/interfaces.ts:205](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L205)

只使用 transports,禁用控制台 + 文件

***

### verySlowThreshold?

> `optional` **verySlowThreshold?**: `number`

Defined in: [packages/elogs/src/interfaces.ts:207](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L207)

极慢请求阈值(ms),超过显示更严重标记
