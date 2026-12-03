[**@eastgold15/elogs**](../README.md)

***

[@eastgold15/elogs](../README.md) / Logger

# Interface: Logger

Defined in: [packages/elogs/src/interfaces.ts:261](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L261)

Logger 实例（插件内部使用）。

面向用户的是 `.derive()` 注入的 `ctx.log`（`RequestScopedLogger`）和导出的
`globalLogger` —— 它们已经绑定当前请求，不需要传 `request`。

这里的 `Logger` 方法接收 `Request`，用于自动关联请求 ID 和链路追踪信息。

## Example

```typescript
// 用户侧:handler 里直接用 derive 出来的 log
app.get('/user', ({ log }) => {
  log.info('Fetching user data', { userId: '123' });
});
```

## Properties

### debug

> **debug**: (`request`, `message`, `context?`) => `void`

Defined in: [packages/elogs/src/interfaces.ts:274](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L274)

记录 DEBUG 级别的调试日志。

#### Parameters

##### request

`Request`

当前请求对象（必填），用于关联请求上下文

##### message

`string`

日志消息（必填），简要描述事件

##### context?

`Record`\<`string`, `unknown`\>

可选，额外的结构化上下文数据，会被合并到日志记录中

#### Returns

`void`

#### Example

```typescript
logger.debug(request, 'Cache lookup', { cacheKey: 'user:123', hit: true });
```

***

### error

> **error**: (`request`, `message`, `context?`) => `void`

Defined in: [packages/elogs/src/interfaces.ts:301](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L301)

记录 ERROR 级别的错误日志。
通常用于记录需要立即关注的异常或失败情况。

#### Parameters

##### request

`Request`

当前请求对象（必填），用于关联请求上下文

##### message

`string`

错误消息（必填），描述发生了什么错误

##### context?

`Record`\<`string`, `unknown`\>

可选，额外的错误上下文，如错误码、堆栈信息等

#### Returns

`void`

#### Example

```typescript
try {
  await riskyOperation();
} catch (err) {
  logger.error(request, 'Database query failed', {
    query: 'SELECT * FROM users',
    error: err.message,
    stack: err.stack
  });
}
```

***

### getContext

> **getContext**: (`request`) => `Readonly`\<`Record`\<`string`, `unknown`\>\>

Defined in: [packages/elogs/src/interfaces.ts:323](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L323)

获取当前请求累积的 per-request 上下文数据。

上下文数据通过 `mergeContext` 方法累积，会在 access log 中输出。
返回的对象是只读的，不应直接修改。

#### Parameters

##### request

`Request`

当前请求对象（必填）

#### Returns

`Readonly`\<`Record`\<`string`, `unknown`\>\>

当前请求累积的上下文对象的只读快照

#### Example

```typescript
const ctx = logger.getContext(request);
console.log('Current request context:', ctx);
// 输出: { userId: '123', apiVersion: 'v2', processingTime: 45 }
```

***

### info

> **info**: (`request`, `message`, `context?`) => `void`

Defined in: [packages/elogs/src/interfaces.ts:342](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L342)

记录 INFO 级别的信息日志。

通常用于记录重要的业务事件或系统状态变化。

#### Parameters

##### request

`Request`

当前请求对象（必填），用于关联请求上下文

##### message

`string`

信息消息（必填），描述事件

##### context?

`Record`\<`string`, `unknown`\>

可选，额外的上下文数据

#### Returns

`void`

#### Example

```typescript
logger.info(request, 'User logged in successfully', {
  userId: '123',
  loginMethod: 'oauth'
});
```

***

### log

> **log**: (`level`, `request`, `data`, `store`) => `void`

Defined in: [packages/elogs/src/interfaces.ts:364](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L364)

记录指定级别的日志（通用方法）。

适用于需要动态指定日志级别的场景，比使用 `debug`、`info` 等快捷方法更灵活。

#### Parameters

##### level

`LogLevel`

日志级别（必填），必须是 'debug' | 'info' | 'warn' | 'error' 之一

##### request

`Request`

当前请求对象（必填）

##### data

`Record`\<`string`, `unknown`\>

要记录的日志数据对象（必填）

##### store

`StoreData`

存储数据（必填），包含日志器等上下文信息

#### Returns

`void`

#### Example

```typescript
const level = isProduction ? 'error' : 'debug';
logger.log(level, request, { event: 'UserAction', action: 'click' }, store);
```

***

### mergeContext

> **mergeContext**: (`request`, `partial`) => `void`

Defined in: [packages/elogs/src/interfaces.ts:394](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L394)

合并额外的数据到当前请求的上下文中。

这些数据会在后续的 access log 中自动包含，非常适合在请求处理过程中
逐步累积上下文信息（如经过认证后注入用户 ID）。

#### Parameters

##### request

`Request`

当前请求对象（必填）

##### partial

`Record`\<`string`, `unknown`\>

要合并的部分上下文对象（必填），会与现有上下文进行浅合并

#### Returns

`void`

#### Example

```typescript
// 在认证中间件中记录用户信息
app.use(({ log }) => {
  const user = authenticate(...);
  log.mergeContext({
    userId: user.id,
    userRole: user.role,
    authenticated: true
  });
  // 这些数据会在后续的 access log 中自动出现
});
```

***

### warn

> **warn**: (`request`, `message`, `context?`) => `void`

Defined in: [packages/elogs/src/interfaces.ts:415](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L415)

记录 WARNING 级别的警告日志。

用于记录非致命的异常情况、过时功能的使用或潜在问题，
需要关注但不至于立即影响系统运行。

#### Parameters

##### request

`Request`

当前请求对象（必填）

##### message

`string`

警告消息（必填），描述警告内容

##### context?

`Record`\<`string`, `unknown`\>

可选，额外的上下文数据

#### Returns

`void`

#### Example

```typescript
logger.warn(request, 'Deprecated API version used', {
  apiVersion: 'v1',
  deprecatedSince: '2025-01-01',
  recommendedVersion: 'v2'
});
```
