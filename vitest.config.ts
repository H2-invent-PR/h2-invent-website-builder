import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: {
    include: ["tests/unit/**/*.test.ts"],
    environment: "node",
    coverage: {
      provider: "v8",
      include: [
        "src/lib/**/*.ts",
        "scripts/postbuild.mjs",
        "scripts/llm-export.mjs",
        "scripts/fetch-versions.mjs",
        "chat-proxy/src/handler.mjs",
      ],
      exclude: ["src/lib/pages.ts"],
      thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 },
    },
  },
});
