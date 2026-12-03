[**@eastgold15/elogs**](../README.md)

***

[@eastgold15/elogs](../README.md) / LogPreset

# Type Alias: LogPreset

> **LogPreset** = `"dev"` \| `"prod"` \| `"json"` \| `string` & `object`

Defined in: [packages/elogs/src/config/resolve-options.ts:11](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/config/resolve-options.ts#L11)

内置 preset 名 —— 给 IDE 自动补全。
任意字符串都能传,运行时从 registry 查表(用户可以通过
`registerPreset` 加自己的 preset)。
