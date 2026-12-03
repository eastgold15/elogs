<div align="center">
  <h1><code>🦊</code> Elogs</h1>
  <strong
    >High-performance logging for Elysia — pail-backed, Elysia 2 native</strong
  >
  <img
    src="https://github.com/PunGrumpy/createElogs/blob/main/apps/docs/app/opengraph-image.png?raw=true"
    alt="Elogs"
    width="100%"
    height="auto"
  >
</div>

## `📩` Installation

```bash
bun add @eastgold15/elogs elysia@next
```

`elysia@next` 对应 [Elysia 2](https://elysiajs.com/integrate/elysia-2.html)。如果你还在 Elysia 1.4,用 1.x 的 `createElogs`(`latest` 标签)。

## `📝` Usage

```ts
import { Elysia } from "elysia";
import { createElogs } from "@eastgold15/elogs";

const app = new Elysia()
  .use(createElogs())
  .get("/", ({ log }) => {
    log.info("Hello World");
    return "Hello World";
  })
  .listen(3000);
```

`createElogs()` 返回一个 Elysia 插件,自动注册 `onStart` / `onRequest` / `onAfterHandle` / `onError` / `onAfterResponse` 钩子,你不用手动接线。请求级的 `log` 通过 `.derive()` 注入 handler context,不需要自己传 `request`。

### 请求作用域日志

```ts
app.get("/users/:id", ({ log, params }) => {
  // 累积到最终 access log 的 context 下
  log.mergeContext({ userId: params.id });
  log.info("profile accessed", { action: "view" });
  return { ok: true };
});
```

深调用栈(服务层、helper)不想逐层传 `log`,用导出的 `globalLogger` —— 请求作用域内自动关联当前 request,作用域外降级为直接输出:

```ts
import { globalLogger } from "@eastgold15/elogs";

globalLogger.mergeContext({ stage: "db" });
globalLogger.info("query started");
```

### Request ID

```ts
createElogs({ config: { requestId: true } });
```

入口读取 `X-Request-Id`,缺失时自动生成(UUID v4),并在响应头回显。也可以自定义:

```ts
createElogs({
  config: {
    requestId: {
      header: "X-Correlation-Id",
      generator: () => crypto.randomUUID(),
    },
  },
});
```

### 自定义传输

```ts
createElogs({
  config: {
    transports: [
      {
        log: (level, message, meta) => {
          // 发送到 Elasticsearch / Slack / Loki……
        },
      },
    ],
  },
});
```

transport 的异常会被吞掉并按 5s 窗口节流,不会拖慢请求。

### With configuration

```ts
app.use(
  createElogs({
    preset: "prod",
    config: {
      service: "my-api",
      showStartupMessage: true,
      autoRedact: true,
      logFilePath: "./logs/example.log",
      logRotation: {
        maxSize: "10M",
        interval: "1d",
        maxFiles: 7,
        compress: true,
      },
      logFilter: { level: ["ERROR", "WARNING"] },
    },
  })
);
```

## `🛠️` Configuration

配置全部集中在一个 `config` 对象里。除此之外还有两个顶层字段:`preset` 和 `error.verbose`。

```ts
createElogs({
  preset: "prod", // 先套预设
  config: {
    service: "my-api", // 显式配置覆盖预设
  },
  error: { verbose: true }, // 错误对象完整序列化
});
```

配置在 `createElogs()` 调用时解析一次,**运行时不会热更新**。

### Presets

| preset | 等价于                                                             |
| ------ | ------------------------------------------------------------------ |
| `dev`  | `{ showStartupMessage: true, startupMessageFormat: "banner" }`     |
| `prod` | `{ autoRedact: true, requestId: true, showStartupMessage: false }` |
| `json` | `{ showStartupMessage: false }`                                    |

`config` 中显式写出的字段优先于 preset。也可以注册自己的 preset:

```ts
import { registerPreset, createElogs } from "@eastgold15/elogs";

registerPreset("staging", {
  autoRedact: true,
  requestId: true,
  showStartupMessage: true,
});

app.use(createElogs({ preset: "staging" }));
```

重复注册同名 preset 会抛错,防止 typo 静默覆盖。

### 输出与文件

| 字段                    | 类型                | 默认    | 说明                                     |
| ----------------------- | ------------------- | ------- | ---------------------------------------- |
| `disableInternalLogger` | `boolean`           | `false` | 关闭控制台输出(`PrettyReporter`)         |
| `disableFileLogging`    | `boolean`           | `false` | 关闭文件输出(即使配置了 `logFilePath`)   |
| `logFilePath`           | `string`            | —       | 日志文件路径,目录会自动递归创建          |
| `logRotation`           | `LogRotationConfig` | —       | 文件轮转,见下表                          |
| `useTransportsOnly`     | `boolean`           | `false` | 只走自定义 `transports`,关闭控制台和文件 |
| `transports`            | `Transport[]`       | —       | 自定义传输目标(Elasticsearch、Slack 等)  |
| `service`               | `string`            | —       | 消息前缀,输出为 `[service] message`      |

`logRotation` 字段(由 `rotating-file-stream` 承担):

| 字段          | 类型               | 说明                                            |
| ------------- | ------------------ | ----------------------------------------------- |
| `interval`    | `string`           | 按时间轮转,如 `"1d"`、`"12h"`、`"30m"`、`"10s"` |
| `maxSize`     | `string \| number` | 单个文件体积上限,如 `"10M"`、`"512K"`,或字节数  |
| `maxFiles`    | `number`           | 保留的轮转文件数量                              |
| `compress`    | `boolean`          | 轮转后压缩,等价于 `"gzip"`(Node 内置 zlib)      |
| `compression` | `"gzip"`           | 显式指定压缩算法                                |

注意体积单位是**大小写敏感**的:`B` / `K` / `M` / `G`,写 `"10m"` 是非法值。时间间隔单位是 `M`(月)/`d`/`h`/`m`/`s`。

### 请求信息

| 字段                | 类型                         | 默认    | 说明                                                   |
| ------------------- | ---------------------------- | ------- | ------------------------------------------------------ |
| `requestId`         | `boolean \| RequestIdConfig` | `false` | 生成 / 透传请求 ID,并回写响应头                        |
| `ip`                | `boolean`                    | `false` | 记录客户端 IP(`x-forwarded-for` 首项,回退 `x-real-ip`) |
| `showIp`            | `boolean`                    | `false` | `ip` 的别名                                            |
| `logQueryParams`    | `boolean`                    | `false` | pathname 中带上 query string                           |
| `slowThreshold`     | `number`                     | `0`     | 慢请求阈值(ms),`0` 表示不启用                          |
| `verySlowThreshold` | `number`                     | `0`     | 极慢请求阈值(ms),`0` 表示不启用                        |

`requestId` 对象形式:

```ts
createElogs({
  config: {
    requestId: {
      header: "X-Trace-Id", // 默认 "X-Request-Id"
      generator: () => crypto.randomUUID(), // 默认 UUID v4
    },
  },
});
```

客户端传入的 ID 会先校验(1–128 位字母、数字、`.`、`_`、`-`),不合法则重新生成,不会原样回显。

### 安全

| 字段         | 类型      | 默认    | 说明                                                              |
| ------------ | --------- | ------- | ----------------------------------------------------------------- |
| `autoRedact` | `boolean` | `false` | 用 `@visulima/redact` 脱敏密码、token、信用卡号、邮箱、IP、SSN 等 |

脱敏在 reporter 之前执行,控制台和文件里看到的都是脱敏后的数据。

### 过滤与启动

| 字段                      | 类型                   | 默认       | 说明                                     |
| ------------------------- | ---------------------- | ---------- | ---------------------------------------- |
| `logFilter.level`         | `LogLevel[]`           | —          | 只输出这些级别;空数组表示不过滤          |
| `showStartupMessage`      | `boolean`              | `true`     | 是否打印启动消息                         |
| `startupMessageFormat`    | `"simple" \| "banner"` | `"banner"` | 启动消息格式                             |
| `disableWebSocketLogging` | `boolean`              | `false`    | 关闭 WebSocket 生命周期日志              |
| `useAsyncLocalStorage`    | `boolean`              | `false`    | 让 `useLogger()` 在深调用栈拿得到 logger |

`LogLevel` 为 `"DEBUG" | "INFO" | "WARNING" | "ERROR"`。

```ts
createElogs({
  config: {
    logFilter: { level: ["ERROR", "WARNING"] }, // 只记录 4xx / 5xx
  },
});
```

### 顶层 legacy 字段

旧版本写在根级的字段仍然可用,新代码建议统一放进 `config`:

| 字段                                           | 等价于                                                      |
| ---------------------------------------------- | ----------------------------------------------------------- |
| `logLevel`                                     | `config.logFilter.level`                                    |
| `format.showIp`                                | `config.showIp`                                             |
| `file: { path, rotation }`                     | `config.logFilePath` + `config.logRotation`                 |
| `startup: { show, format }`                    | `config.showStartupMessage` + `config.startupMessageFormat` |
| `transports: Transport[] \| { only, targets }` | `config.transports` + `config.useTransportsOnly`            |
| `error.verbose`                                | 无 `config` 等价项:错误对象完整 `JSON.stringify` 后写入日志 |

### 完整示例

```ts
import { Elysia } from "elysia";
import { createElogs } from "@eastgold15/elogs";

const app = new Elysia()
  .use(
    createElogs({
      preset: "prod",
      error: { verbose: true },
      config: {
        service: "payment-api",
        autoRedact: true,
        requestId: { header: "X-Request-Id" },
        ip: true,
        logQueryParams: true,
        slowThreshold: 500,
        verySlowThreshold: 2000,
        logFilePath: "./logs/payment.log",
        logRotation: {
          interval: "1d",
          maxSize: "20M",
          maxFiles: 14,
          compress: true,
        },
      },
    })
  )
  .get("/health", () => "ok");
```

完整字段见 [Configuration](https://elogs.vercel.app/docs/configuration)。预设见 [Presets](https://elogs.vercel.app/docs/features/presets)。

## `🔍` 设计:纯观察者

Elogs 只**记录**日志,不参与错误响应的构造:

- 不生成、不翻译、不替换错误 —— 响应格式、状态码完全由 Elysia 和你自己的 `.onError(Class, fn)` 决定。
- **错误日志在 `onAfterResponse` 里写**。Elysia 2 的 error hook 按链式顺序执行,一旦你的 `.onError()` 提前 `return` 一个响应,后续钩子就会被短路;放在响应发送之后记录,日志不会被吞。
- 日志写入全部包在 `try/catch` 里,日志系统自身出问题不会劫持请求或错误传播。
- 访问日志只在没有自定义记录时输出 —— 你在 handler 里调用了 `log.info()` 等,插件就不再重复记一条。

## `⚠️` Elysia 2 注意事项

**`.onError()` 必须在路由注册之前声明。** Elysia 2 在注册路由时快照当时的 hook 链,后声明的 `.onError()` 不会作用于已注册的路由:

```ts
new Elysia()
  .use(createElogs())
  .onError(MyErr, () => new Response("handled", { status: 422 })) // ✅ 在前
  .get("/fail", () => {
    throw new MyErr();
  });

// ❌ 这样写不会触发 onError
new Elysia()
  .use(createElogs())
  .get("/fail", () => {
    throw new MyErr();
  })
  .onError(MyErr, () => new Response("handled", { status: 422 }));
```

### WebSocket logging

WebSocket 生命周期走独立的 `createWsHandlerWrapper`(Elysia 2 的 `#private` brand 不让 plugin 实例上挂额外字段):

```ts
import { Elysia } from "elysia";
import { createElogs, createWsHandlerWrapper } from "@eastgold15/elogs";

const wrapWs = createWsHandlerWrapper();

new Elysia().use(createElogs()).ws(
  "/chat",
  wrapWs({
    open(ws) {
      ws.send("connected");
    },
    message(ws, payload) {
      ws.send(payload);
    },
  })
);
```

## `⚙️` Plugins & integrations

- **`mergeAIMetrics`** — `createElogs/ai` 把 AI SDK 用量挂到 access log 的 `context.ai`
- **`injectTraceContext`** — `createElogs/otel` 把 active span 的 `trace_id` / `span_id` 合并进请求 context

## `📚` Documentation

完整文档:[elogs.vercel.app](https://elogs.vercel.app)

- [Usage](https://elogs.vercel.app/docs/usage)
- [Configuration](https://elogs.vercel.app/docs/configuration)
- [WebSocket](https://elogs.vercel.app/docs/features/websocket)
- [OpenTelemetry](https://elogs.vercel.app/docs/integrations/otel)
- [AI SDK](https://elogs.vercel.app/docs/integrations/ai)

## `📄` License

Licensed under the [MIT License](LICENSE).
