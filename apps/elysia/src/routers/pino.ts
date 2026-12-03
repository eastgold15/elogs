import { type CreateElogs } from "@eastgold15/elogs";

export const pinoRouter = <App extends CreateElogs>(app: App) =>
  app.get("/pino", {}, () => {
    // info({ at: Date.now(), feature: "pino" }, "pino log example");
    return { ok: true };
  });
