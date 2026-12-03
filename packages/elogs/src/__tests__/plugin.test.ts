/**
 * createElogs 插件集成测试
 */

import { beforeEach, describe, expect, test as it } from "bun:test";
import { Elysia, HTTPError } from "elysia";
import { resetGlobalLogger } from "../global-logger";
import { createElogs } from "../plugin";

beforeEach(() => {
  resetGlobalLogger();
});

// ============================================================
// 辅助
// ============================================================
// Elysia 链式调用后的泛型非常宽，这里用宽松类型避免测试文件被泛型噪声淹没
const handle = (app: any, path: string, init?: RequestInit) =>
  app.handle(new Request(`http://localhost${path}`, init)) as Promise<Response>;

// Elysia 2: HTTPError 是抽象类，必须用 HTTPError.id() 创建具体子类
class NotFound extends HTTPError.id("NOT_FOUND", 404) {}
class PaymentRequired extends HTTPError.id("PAYMENT_REQUIRED", 402) {}

// ============================================================
// 1. 基础启动
// ============================================================
describe("createElogs()", () => {
  it("插件挂载不报错", () => {
    expect(() => new Elysia().use(createElogs())).not.toThrow();
  });

  it("返回 200 正常响应", async () => {
    const app = new Elysia()
      .use(createElogs({ config: { disableInternalLogger: true } }))
      .get("/hello", () => "ok");

    const res = await handle(app, "/hello");
    expect(res.status).toBe(200);
  });
});

// ============================================================
// 2. request-id
// ============================================================
describe("request-id", () => {
  it("自动生成并回显 X-Request-Id", async () => {
    const app = new Elysia()
      .use(
        createElogs({
          config: { disableInternalLogger: true, requestId: true },
        })
      )
      .get("/", () => "ok");

    const res = await handle(app, "/");
    expect(res.headers.get("x-request-id")).toBeTruthy();
  });

  it("错误响应也回显 X-Request-Id", async () => {
    const app = new Elysia()
      .use(
        createElogs({
          config: { disableInternalLogger: true, requestId: true },
        })
      )
      .get("/fail", () => {
        throw new NotFound("not found");
      });

    const res = await handle(app, "/fail");
    expect(res.status).toBe(404);
    expect(res.headers.get("x-request-id")).toBeTruthy();
  });

  it("透传客户端传入的 X-Request-Id", async () => {
    const app = new Elysia()
      .use(
        createElogs({
          config: { disableInternalLogger: true, requestId: true },
        })
      )
      .get("/", () => "ok");

    const res = await handle(app, "/", {
      headers: { "x-request-id": "test-id-123" },
    });
    expect(res.headers.get("x-request-id")).toBe("test-id-123");
  });
});

// ============================================================
// 3. onError 不劫持响应
// ============================================================
describe("onError 不劫持", () => {
  it("路由抛出 HTTPError 子类时，状态码由 Elysia 决定", async () => {
    const app = new Elysia()
      .use(createElogs({ config: { disableInternalLogger: true } }))
      .get("/fail", () => {
        throw new NotFound("not found");
      });

    const res = await handle(app, "/fail");
    expect(res.status).toBe(404);
  });

  it("路由抛出普通 Error 时，返回 500", async () => {
    const app = new Elysia()
      .use(createElogs({ config: { disableInternalLogger: true } }))
      .get("/crash", () => {
        throw new Error("boom");
      });

    const res = await handle(app, "/crash");
    expect(res.status).toBe(500);
  });

  it("插件的 onError 不改变响应体格式（仍是 Elysia 的 problem+json）", async () => {
    const app = new Elysia()
      .use(createElogs({ config: { disableInternalLogger: true } }))
      .get("/custom", () => {
        throw new PaymentRequired("pay up");
      });

    const res = await handle(app, "/custom");
    expect(res.status).toBe(402);
    expect(res.headers.get("content-type")).toContain(
      "application/problem+json"
    );
    const body = (await res.json()) as { code: string; status: number };
    expect(body.code).toBe("PAYMENT_REQUIRED");
    expect(body.status).toBe(402);
  });

  it("用户的 .onError(Class, fn) 仍能自定义响应", async () => {
    class MyErr extends Error {}

    const app = new Elysia()
      .use(createElogs({ config: { disableInternalLogger: true } }))
      // 注意：Elysia 2 的 .onError 必须在路由注册**之前**声明
      .onError(MyErr, () => new Response("handled", { status: 422 }))
      .get("/custom", () => {
        throw new MyErr("boom");
      });

    const res = await handle(app, "/custom");
    expect(res.status).toBe(422);
    expect(await res.text()).toBe("handled");
  });

  it("用户的 .onError 抢先 return 时，插件仍然记录了错误日志", async () => {
    class MyErr extends Error {}
    const logged: Record<string, unknown>[] = [];

    const app = new Elysia()
      .use(
        createElogs({
          config: { disableInternalLogger: true },
          transports: [
            {
              log: (_level, _msg, meta) => {
                if (meta) {
                  logged.push(meta);
                }
              },
            },
          ],
        })
      )
      .onError(MyErr, () => new Response("handled", { status: 422 }))
      .get("/custom", () => {
        throw new MyErr("boom");
      });

    const res = await handle(app, "/custom");
    expect(res.status).toBe(422);

    // 错误日志不能因为用户 handler 抢先 return 而丢失
    expect(logged.length).toBe(1);
    expect(logged[0]?.status).toBe(422);
    expect(logged[0]?.message).toBe("boom");
  });
});

// ============================================================
// 4. context.log 注入
// ============================================================
describe("context.log", () => {
  it("derive 注入了 log 对象", async () => {
    let hasLog = false;
    const app = new Elysia()
      .use(createElogs({ config: { disableInternalLogger: true } }))
      .get("/check", ({ log }) => {
        hasLog = typeof log?.info === "function";
        return "ok";
      });

    await handle(app, "/check");
    expect(hasLog).toBe(true);
  });

  it("log.mergeContext 合并的数据不影响响应", async () => {
    const app = new Elysia()
      .use(createElogs({ config: { disableInternalLogger: true } }))
      .get("/ctx", ({ log }) => {
        log.mergeContext({ userId: "u1" });
        return { ok: true };
      });

    const res = await handle(app, "/ctx");
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok: boolean };
    expect(body.ok).toBe(true);
  });
});
