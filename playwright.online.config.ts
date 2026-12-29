import { randomBytes } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig } from "@playwright/test";

/**
 * npm run test:online  The whole product as it runs online, on this computer: all three parts in production mode, accounts
 * made by the demo command, the shared secret set, and the live server on another address (127.0.0.1, not localhost), so
 * the sign-in cookie never reaches it. Own ports, a new secret, new passwords and a throwaway database every time.
 */
const api = 4200, front = 4201, web = 3200, admin = 3201;
const once = (name: string, make: () => string) => (process.env[name] ??= make()); // the test workers read this file again and must get the same values
once("ONLINE_SECRET", () => randomBytes(32).toString("base64url"));
for (const who of ["BOSS", "ONE", "TWO"]) once(`ONLINE_${who}`, () => `${randomBytes(9).toString("hex")} a1`);
once("ONLINE_DATA", () => join(mkdtempSync(join(tmpdir(), "lush-online-")), "pg"));
process.env.ONLINE_WEB = `http://localhost:${web}`; process.env.ONLINE_ADMIN = `http://localhost:${admin}`; process.env.ONLINE_API = `http://127.0.0.1:${api}`;
process.env.ONLINE_HOST = `http://127.0.0.1:${front}`; // the websites reach the API through a host that can fall asleep
const site = { NEXT_DIST_DIR: ".next-online", API_URL: process.env.ONLINE_HOST, NEXT_PUBLIC_REALTIME_URL: process.env.ONLINE_API, VISITOR_SECRET: process.env.ONLINE_SECRET! };
const review = process.env.ONLINE_REVIEW === "1"; // npm run test:review
export default defineConfig({
  testDir: "tests/online", testMatch: review ? "review.spec.ts" : ["online.spec.ts", "waking.spec.ts"], timeout: 120_000, expect: { timeout: 15_000 }, workers: 1, reporter: [["list"]],
  use: { baseURL: process.env.ONLINE_WEB, channel: process.env.E2E_CHANNEL ?? "msedge", trace: "retain-on-failure", launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] } },
  webServer: [
    { command: "node tests/online/api.mjs", url: `${process.env.ONLINE_API}/content/status`, timeout: 180_000, env: { ...(review && { STAFF_TWO_STEP: "optional", EMAIL_CODE: "optional" }), NODE_ENV: "production", API_PORT: String(api), API_HOST: "127.0.0.1", LUSH_DB: "local", LUSH_DATA_DIR: process.env.ONLINE_DATA!, DATABASE_URL: "", WEB_ORIGIN: process.env.ONLINE_WEB, ADMIN_ORIGIN: process.env.ONLINE_ADMIN, VISITOR_SECRET: process.env.ONLINE_SECRET! } },
    { command: `npm run build -w @lush/web && npx -w @lush/web next start -p ${web} -H localhost`, url: `${process.env.ONLINE_WEB}/login`, timeout: 400_000, env: site },
    { command: `npm run build -w @lush/admin && npx -w @lush/admin next start -p ${admin} -H localhost`, url: `${process.env.ONLINE_ADMIN}/login`, timeout: 400_000, env: site },
  ],
});
