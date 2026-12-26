import { defineConfig } from "vitest/config";
export default defineConfig({
  test: { env: { LUSH_DB: "memory" }, include: ["apps/web/src/**/*.test.ts", "games/**/*.test.ts", "packages/**/*.test.{ts,tsx}", "tests/integration/**/*.test.ts"], testTimeout: 60_000, hookTimeout: 120_000 },
});
