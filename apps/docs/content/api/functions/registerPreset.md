[**@eastgold15/elogs**](../README.md)

***

[@eastgold15/elogs](../README.md) / registerPreset

# Function: registerPreset()

> **registerPreset**(`name`, `defaults`): `void`

Defined in: [packages/elogs/src/config/preset-registry.ts:42](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/config/preset-registry.ts#L42)

注册一个用户 preset。重复同名 → 抛错。

## Parameters

### name

`string`

### defaults

[`ElogsConfig`](../interfaces/ElogsConfig.md)

## Returns

`void`

## Example

```ts
import { registerPreset } from "@eastgold15/elogs";

registerPreset("staging", {
  autoRedact: true,
  requestId: true,
});

app.use(createElogs({ preset: "staging" }));
```
