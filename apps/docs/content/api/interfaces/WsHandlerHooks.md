[**@eastgold15/elogs**](../README.md)

---

[@eastgold15/elogs](../README.md) / WsHandlerHooks

# Interface: WsHandlerHooks\<TMessage, TWs\>

Defined in: [packages/elogs/src/websocket/wrap-ws.ts:11](https://github.com/eastgold15/elogs/blob/f3e1df2d248ac19dd1dc03b0cb734cf780f1cf11/packages/elogs/src/websocket/wrap-ws.ts#L11)

## Type Parameters

### TMessage

`TMessage` = `unknown`

### TWs

`TWs` _extends_ [`WebSocketLike`](WebSocketLike.md) = [`WebSocketLike`](WebSocketLike.md)

## Properties

### close?

> `optional` **close?**: (`ws`) => `void`

Defined in: [packages/elogs/src/websocket/wrap-ws.ts:15](https://github.com/eastgold15/elogs/blob/f3e1df2d248ac19dd1dc03b0cb734cf780f1cf11/packages/elogs/src/websocket/wrap-ws.ts#L15)

#### Parameters

##### ws

`TWs`

#### Returns

`void`

---

### message?

> `optional` **message?**: (`ws`, `message`) => `void`

Defined in: [packages/elogs/src/websocket/wrap-ws.ts:16](https://github.com/eastgold15/elogs/blob/f3e1df2d248ac19dd1dc03b0cb734cf780f1cf11/packages/elogs/src/websocket/wrap-ws.ts#L16)

#### Parameters

##### ws

`TWs`

##### message

`TMessage`

#### Returns

`void`

---

### open?

> `optional` **open?**: (`ws`) => `void`

Defined in: [packages/elogs/src/websocket/wrap-ws.ts:17](https://github.com/eastgold15/elogs/blob/f3e1df2d248ac19dd1dc03b0cb734cf780f1cf11/packages/elogs/src/websocket/wrap-ws.ts#L17)

#### Parameters

##### ws

`TWs`

#### Returns

`void`
