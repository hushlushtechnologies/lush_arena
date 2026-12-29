import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

/** A mistake in .env that the person running the app can fix. The message is shown on its own, without a stack trace. */
export class SetupError extends Error { override name = "SetupError"; }
export interface Connection { databaseUrl: string | null; ssl: { ca: string } | null; supabase: { url: string; secretKey: string } | null }

const WHERE = {
  SUPABASE_URL: "Supabase dashboard, Settings, API Keys (or Data API): the Project URL",
  SUPABASE_SECRET_KEY: "Supabase dashboard, Settings, API Keys: a secret key that starts with sb_secret_",
  DATABASE_URL: "Supabase dashboard, Connect button, Session pooler: the connection string",
} as const;
const stop = (m: string): never => { throw new SetupError(`${m}\n  Fix that, then start again. Steps: docs/supabase-setup.md`); };

/**
 * Decides which database and sign-in service to use. All three Supabase values, or none: a half-finished
 * setup stops here instead of mixing local accounts with a real project.
 * LUSH_DB=memory (tests) and LUSH_DB=local (the demo copy) ignore every connection setting.
 */
export function readConnection(env: Record<string, string | undefined>, root: string): Connection {
  const none: Connection = { databaseUrl: null, ssl: null, supabase: null };
  if (env.LUSH_DB === "memory" || env.LUSH_DB === "local") return none;
  const v = { SUPABASE_URL: env.SUPABASE_URL?.trim(), SUPABASE_SECRET_KEY: env.SUPABASE_SECRET_KEY?.trim(), DATABASE_URL: env.DATABASE_URL?.trim() };
  if (!v.SUPABASE_URL && !v.SUPABASE_SECRET_KEY && !v.DATABASE_URL) {
    // A host clears its disk with every update, so a database kept there would lose all accounts without a word.
    if (env.NODE_ENV === "production" && !env.LUSH_DB) stop("Online the API needs its database. SUPABASE_URL, SUPABASE_SECRET_KEY, DATABASE_URL and DATABASE_PASSWORD are all empty.");
    return none;
  }

  const db = v.DATABASE_URL ? parse(v.DATABASE_URL, env.DATABASE_PASSWORD) : null;
  const hosted = Boolean(db && /\.supabase\.(co|com)$/.test(db.hostname));
  if (db && !hosted && !v.SUPABASE_URL && !v.SUPABASE_SECRET_KEY) return { databaseUrl: db.href, ssl: null, supabase: null }; // any other PostgreSQL server

  const missing = (Object.keys(WHERE) as (keyof typeof WHERE)[]).filter((k) => !v[k]);
  if (missing.length) stop(`Supabase is only partly set up. Still missing:\n${missing.map((k) => `    ${k}  (${WHERE[k]})`).join("\n")}`);
  const key = v.SUPABASE_SECRET_KEY!;
  if (key.startsWith("sb_publishable_")) stop("SUPABASE_SECRET_KEY holds the publishable key. Use the secret key, which starts with sb_secret_.");
  if (!key.startsWith("sb_secret_")) stop("SUPABASE_SECRET_KEY must start with sb_secret_. The older service_role key is being retired by Supabase.");
  let url: URL;
  try { url = new URL(v.SUPABASE_URL!); } catch { return stop("SUPABASE_URL is not a web address. It looks like https://abcdefgh.supabase.co"); }
  if (url.protocol !== "https:") stop("SUPABASE_URL must start with https://");
  const ref = /^([a-z0-9]+)\.supabase\.co$/.exec(url.hostname)?.[1];
  if (ref && hosted && !`${decodeURIComponent(db!.username)} ${db!.hostname}`.includes(ref)) stop("SUPABASE_URL and DATABASE_URL belong to two different Supabase projects.");
  if (hosted && db!.port === "6543") stop("DATABASE_URL uses the Transaction pooler (port 6543). Choose Session pooler in the Connect window, which uses port 5432.");
  return { databaseUrl: db!.href, ssl: hosted ? { ca: certificate(root, env.DATABASE_CA_FILE) } : null, supabase: { url: url.origin, secretKey: key } };
}

/** A short secret could be guessed, and guessing it would let anyone invent a visitor's address. */
export function readSecret(raw: string | undefined) {
  const v = raw?.trim();
  if (!v) return null;
  if (v.length < 32) throw new SetupError("VISITOR_SECRET is too short. Make one with: npm run secret\n  Enter the same value for the API, the website and the admin portal. Steps: docs/deployment.md");
  return v;
}

function parse(raw: string, password?: string) {
  let s = raw;
  if (/\[YOUR-(DATABASE-)?PASSWORD\]/i.test(s)) {
    if (!password) stop("DATABASE_URL still says [YOUR-PASSWORD]. Leave it as it is and put the database password on the DATABASE_PASSWORD line.");
    s = s.replace(/\[YOUR-(DATABASE-)?PASSWORD\]/i, encodeURIComponent(password!));
  }
  let u: URL;
  try { u = new URL(s); } catch { return stop("DATABASE_URL could not be read. Copy it again and keep [YOUR-PASSWORD] in it, then put the password on the DATABASE_PASSWORD line."); }
  if (!/^postgres(ql)?:$/.test(u.protocol)) stop("DATABASE_URL must start with postgresql://");
  if (/\.supabase\.(co|com)$/.test(u.hostname)) for (const k of [...u.searchParams.keys()]) if (k.startsWith("ssl")) u.searchParams.delete(k); // the certificate check below decides, not the address
  return u;
}
/** Encryption alone does not prove who answered, so the server's certificate is always checked. */
function certificate(root: string, custom?: string) {
  const folder = resolve(root, "supabase");
  const found = custom ? resolve(root, custom) : readdirSync(folder).filter((f) => /\.(crt|pem|cer)$/i.test(f)).map((f) => resolve(folder, f))[0];
  if (!found || !existsSync(found)) return stop("Supabase's certificate is missing. In the dashboard open Database, Settings, SSL Configuration, choose Download certificate, and put the file in this project's supabase folder.");
  const ca = readFileSync(found, "utf8");
  if (!ca.includes("BEGIN CERTIFICATE")) stop(`${found} is not a certificate file. Download it again from Supabase.`);
  return ca;
}
