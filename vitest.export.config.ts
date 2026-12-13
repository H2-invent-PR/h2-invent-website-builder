import { defineConfig } from "vitest/config";

// Prüft den fertigen Export in out/ (nach npm run build)
export default defineConfig({ test: { include: ["tests/export/**/*.test.ts"], environment: "node" } });
