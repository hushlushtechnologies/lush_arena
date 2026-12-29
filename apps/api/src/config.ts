import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readConnection, readSecret } from "./connection";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const envFile = resolve(ROOT, process.env.LUSH_ENV_FILE ?? ".env"); // the setup commands read .env.demo when they are called with --demo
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
  /** Supabase's free plan allows 15 connections at once. The online API, its successor during an update and a copy on a computer have to fit in together. */
  databasePool: production ? 4 : 5,
  /** Set when a Supabase project holds the accounts. Server only: the key never reaches a browser. */
  supabase: link.supabase,
  dataDir: process.env.LUSH_DB === "memory" ? null : resolve(ROOT, process.env.LUSH_DATA_DIR ?? "apps/api/.data/pg"), // both settings are used by the tests
  /** Demo accounts have published passwords, so they are never loaded into a real project or on an online host. */
  seedDemo: !production && !link.supabase && (process.env.SEED_DEMO_DATA ?? "true") === "true",
  /** The local mailbox and one-click demo sign-in exist only outside production. */
  localTools: !production,
  /** Where the API listens. Outside production always this computer only, because of the local mailbox. */
  host: production ? process.env.API_HOST : "localhost",
  /** Shared with the two websites. Once it is set, the API answers only them and learns each visitor's address. */
  visitorSecret: readSecret(process.env.VISITOR_SECRET),
  /**
   * Staff need an authenticator app to open the portal. Online that is the rule, and only STAFF_TWO_STEP=optional lifts it,
   * for a review. Whoever has an app connected is asked for its code either way. On this computer STAFF_TWO_STEP=true turns the rule on.
   */
  staffTwoStep: production ? process.env.STAFF_TWO_STEP !== "optional" : process.env.STAFF_TWO_STEP === "true",
  /** Players confirm their email address before they play with others. EMAIL_CODE=optional lifts that, for a review while no real emails are sent. */
  emailCode: process.env.EMAIL_CODE !== "optional",
  /** The commit this copy was built from, so `npm run live` can tell when an update has arrived. Render sets it. */
  version: process.env.RENDER_GIT_COMMIT?.slice(0, 7) ?? null,
};
/** Shown in system health and used by the UI to disable what is not connected, instead of faking it. */
export const integrations = {
  "Supabase database and sign-in": Boolean(link.supabase), "Google sign-in": false, "Apple sign-in": false, "SMS codes": false, "Resend email": Boolean(process.env.RESEND_API_KEY),
  "Visitor addresses from the websites": Boolean(config.visitorSecret), "Browser push": false, "Payment provider": false, "Sentry": Boolean(process.env.SENTRY_DSN), "PostHog": Boolean(process.env.POSTHOG_KEY),
};
