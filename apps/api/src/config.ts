import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readConnection } from "./connection";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const envFile = resolve(ROOT, ".env");
if (existsSync(envFile)) process.loadEnvFile(envFile);

const link = readConnection(process.env, ROOT);
const production = process.env.NODE_ENV === "production";
export const config = {
  production,
  /** Online hosts hand out the port in PORT. On this computer only API_PORT counts, so another program's PORT cannot move it. */
  port: Number(process.env.API_PORT ?? (production ? process.env.PORT : undefined) ?? 4000),
  webOrigin: process.env.WEB_ORIGIN ?? "http://localhost:3000",
  adminOrigin: process.env.ADMIN_ORIGIN ?? "http://localhost:3001",
  databaseUrl: link.databaseUrl,
  databaseSsl: link.ssl,
  /** Set when a Supabase project holds the accounts. Server only: the key never reaches a browser. */
  supabase: link.supabase,
  dataDir: process.env.LUSH_DB === "memory" ? null : resolve(ROOT, "apps/api/.data/pg"), // "memory" is used by the tests
  /** Demo accounts have published passwords, so they are never loaded into a real project or on an online host. */
  seedDemo: !production && !link.supabase && (process.env.SEED_DEMO_DATA ?? "true") === "true",
  /** The local mailbox and one-click demo sign-in exist only outside production. */
  localTools: !production,
};
/** Shown in system health and used by the UI to disable what is not connected, instead of faking it. */
export const integrations = {
  "Supabase database and sign-in": Boolean(link.supabase), "Google sign-in": false, "Apple sign-in": false, "SMS codes": false, "Resend email": Boolean(process.env.RESEND_API_KEY),
  "Browser push": false, "Payment provider": false, "Sentry": Boolean(process.env.SENTRY_DSN), "PostHog": Boolean(process.env.POSTHOG_KEY),
};
