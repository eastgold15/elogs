import { type CreateElogs, globalLogger } from "@eastgold15/elogs";
import { injectTraceContext } from "@eastgold15/elogs/otel";

export const otelRouter = <App extends CreateElogs>(app: App) =>
  app
    .onRequest(() => {
      injectTraceContext(globalLogger);
    })
    .get("/trace", {}, () => ({
      note: "When @opentelemetry/api is installed and a span is active, trace_id / span_id appear in logs",
      ok: true,
    }));
