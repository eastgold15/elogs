import { createElogs, globalLogger } from "@eastgold15/elogs";
import Elysia, { t } from "elysia";
import { aiMetricsRouter } from "./ai-metrics";
import { boomRouter } from "./boom";
import { customRouter } from "./custom";
import { dbRouter } from "./db";
import { otelRouter } from "./otel";
import { requestContextRouter } from "./request-context";
import { statusRouter } from "./status";

export const routers = new Elysia()
  .use(
    createElogs({
      config: {
        logFilePath: "./logs/example.log",
        // logFilter: { level: ["ERROR", "WARNING"] },
        logRotation: {
          compress: true,
          interval: "1d",
          maxFiles: "7d",
          maxSize: "10M",
        },

        autoRedact: true,
        service: "my-api",
        showStartupMessage: true,
      },
      preset: "dev", // 'dev' | 'prod' | 'json'，或自定义
    })
  )
  .get("/log", {}, ({ log }) => {
    console.log("Check console logs for log output");
    log.info("Hello from Elysia with Elogs");
    globalLogger.info("Hello from Elysia with Elogs");
  })
  .get(
    "/health",
    {
      body: t.Object({
        message: t.String(),
      }),
    },
    ({ body }) => ({
      message: body.message,
      status: "ok",
    })
  )
  .get(
    "/",
    {
      detail: {},
    },
    () => ({
      summary: "Welcome to Basic Elysia with Elogs",
    })
  )
  .use(customRouter)
  .use(requestContextRouter)
  .use(aiMetricsRouter)
  .use(otelRouter)
  .use(statusRouter)
  .use(boomRouter)
  .use(dbRouter);
