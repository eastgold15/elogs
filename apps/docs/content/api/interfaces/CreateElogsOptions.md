[**@eastgold15/elogs**](../README.md)

***

[@eastgold15/elogs](../README.md) / CreateElogsOptions

# Interface: CreateElogsOptions

Defined in: [packages/elogs/src/interfaces.ts:217](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L217)

Elogs 插件配置

新版推荐:`{ config: {...}, preset?: 'dev' | 'prod' | 'json' }`
同时兼容 root-level 字段(legacy tests)

## Properties

### config?

> `optional` **config?**: [`ElogsConfig`](ElogsConfig.md)

Defined in: [packages/elogs/src/interfaces.ts:219](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L219)

新版配置块

***

### error?

> `optional` **error?**: `ErrorConfig`

Defined in: [packages/elogs/src/interfaces.ts:221](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L221)

错误处理配置

***

### file?

> `optional` **file?**: `false` \| `FileConfig`

Defined in: [packages/elogs/src/interfaces.ts:223](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L223)

文件日志配置(legacy)

***

### format?

> `optional` **format?**: `FormatConfig`

Defined in: [packages/elogs/src/interfaces.ts:225](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L225)

日志格式配置(legacy)

***

### logLevel?

> `optional` **logLevel?**: `LogLevel`[]

Defined in: [packages/elogs/src/interfaces.ts:227](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L227)

日志级别过滤 (root-level 别名,等价于 `config.logFilter.level`)

***

### preset?

> `optional` **preset?**: `"dev"` \| `"prod"` \| `"json"` \| `string` & `object`

Defined in: [packages/elogs/src/interfaces.ts:233](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L233)

预设,应用一组默认 config 值。
内置:`"dev"` / `"prod"` / `"json"`(IDE 自动补全)。
任意字符串都行 —— 通过 `registerPreset(name, defaults)` 加自己的。

***

### startup?

> `optional` **startup?**: `StartupConfig`

Defined in: [packages/elogs/src/interfaces.ts:235](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L235)

启动消息配置(legacy)

***

### transports?

> `optional` **transports?**: `Transport`[] \| `TransportsConfig`

Defined in: [packages/elogs/src/interfaces.ts:237](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/interfaces.ts#L237)

自定义传输(legacy)
