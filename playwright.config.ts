import { defineConfig } from "@playwright/test";

/**
 * End-to-end tests run against their own production build, ports and throwaway database,
 * so they never touch the data you see in `npm run dev`. Set E2E_WEB to test a running copy instead.
 */
const api = 4100, web = 3100, admin = 3101;
const own = !process.env.E2E_WEB;
process.env.E2E_WEB ??= `http://localhost:${web}`;
process.env.E2E_ADMIN ??= `http://localhost:${admin}`;
process.env.E2E_API ??= `http://localhost:${api}`;
const app = { NEXT_DIST_DIR: ".next-e2e", API_URL: `http://localhost:${api}`, NEXT_PUBLIC_REALTIME_URL: `http://localhost:${api}` };
export default defineConfig({
  testDir: "tests/e2e", timeout: 120_000, expect: { timeout: 12_000 }, workers: 1, reporter: [["list"]],
  use: { baseURL: process.env.E2E_WEB, channel: process.env.E2E_CHANNEL ?? "msedge", trace: "retain-on-failure", launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] } },
  webServer: own ? [
    { command: "npm run start -w @lush/api", url: `http://localhost:${api}/content/status`, timeout: 120_000, env: { API_PORT: String(api), LUSH_DB: "memory", WEB_ORIGIN: `http://localhost:${web}`, ADMIN_ORIGIN: `http://localhost:${admin}`, SEED_DEMO_DATA: "true", DATABASE_URL: "" } },
    { command: `npm run build -w @lush/web && npx -w @lush/web next start -p ${web}`, url: `http://localhost:${web}/login`, timeout: 400_000, env: app },
    { command: `npm run build -w @lush/admin && npx -w @lush/admin next start -p ${admin}`, url: `http://localhost:${admin}/login`, timeout: 400_000, env: app },
  ] : undefined,
});
