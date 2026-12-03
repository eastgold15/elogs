import { defineConfig } from "tsdown";

export default defineConfig({
  clean: true,
  dts: true,
  entry: ["src/index.ts", "src/otel.ts", "src/ai.ts"],
  format: ["esm"],
  target: "es2020",
  deps: {
    neverBundle: ["elysia", "chalk"],
  },
});