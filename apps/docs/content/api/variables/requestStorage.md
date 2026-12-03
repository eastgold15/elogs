[**@eastgold15/elogs**](../README.md)

***

[@eastgold15/elogs](../README.md) / requestStorage

# Variable: requestStorage

> `const` **requestStorage**: `AsyncLocalStorage`\<`Request`\>

Defined in: [packages/elogs/src/context/storage.ts:18](https://github.com/eastgold15/elogs/blob/4012ee1db82f00784d1dc520267f5461de48a5a6/packages/elogs/src/context/storage.ts#L18)

Carries the **bare Request** so `globalLogger` (no-request API) can auto-pick
up the current request from inside async call stacks. Populated alongside
`loggerStorage` in `plugin.ts` so the two are always set/unset together.
