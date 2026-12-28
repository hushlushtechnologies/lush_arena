// npm run supabase:check [-- --demo]  Proves the connection end to end with a throwaway account, which it deletes again.
import { randomBytes } from "node:crypto";
import type { SupabaseIdentity } from "../auth/identity";
import { chooseProject } from "./project";
import type { Db } from "../db/database";

const ok = (s: string) => console.log(`  OK    ${s}`);
const todo: string[] = [];
let db: Db | undefined, auth: SupabaseIdentity | undefined, id: string | undefined, failed = false;
const step = async <T>(name: string, fn: () => Promise<T>) => { try { const r = await fn(); ok(name); return r; } catch (e: any) { throw Object.assign(new Error(`${name}: ${e?.message ?? e}`, { cause: e }), { name: e?.name }); } };
const must = (v: unknown, why: string) => { if (!v) throw new Error(why); };
console.log("\n  Checking Supabase\n");
try {
  chooseProject();
  const { config } = await import("../config");
  if (!config.supabase) throw new Error("No Supabase values found. Fill in the .env file first (docs/supabase-setup.md). If LUSH_DB=local is set there, remove it.");
  const { Db } = await import("../db/database");
  const { SupabaseIdentity } = await import("../auth/identity");
  ok(`Settings read for ${new URL(config.supabase.url).hostname}`);
  db = await step("Database password and certificate accepted", () => new Db().open());
  const t = performance.now(); for (let i = 0; i < 5; i++) await db.one("select 1 as x");
  ok(`Database replies in ${Math.round((performance.now() - t) / 5)} ms`);
  const applied = await step("Tables are in place", () => db!.migrate());
  if (applied.length) console.log(`        created now: ${applied.join(", ")}`);
  const open = await db.many("select tablename as t from pg_tables where schemaname = 'public' and not rowsecurity");
  must(!open.length, `Row-level security is off on: ${open.map((r) => r.t).join(", ")}`); ok("Row-level security is on for every table");

  const loose = await db.many(`select distinct c.relname as t from pg_class c join pg_namespace n on n.oid = c.relnamespace, unnest(array['anon','authenticated']) as r, unnest(array['insert','update','delete','truncate']) as p
    where n.nspname = 'public' and c.relkind in ('r','p','v','m') and c.relname <> 'game_favourites' and has_table_privilege(r, c.oid, p)`);
  must(!loose.length, `Browsers could change: ${loose.map((r) => r.t).join(", ")}`); ok("Browsers cannot change any table directly, except a player's own favourites");

  const pub = await fetch(`${config.supabase.url}/auth/v1/settings`, { headers: { apikey: config.supabase.secretKey }, signal: AbortSignal.timeout(12_000) }).then((r) => r.json() as any, () => null);
  if (pub?.disable_signup === false) todo.push("Turn off \"Allow new users to sign up\" under Authentication, Sign In / Providers. Until then, accounts can be made without the age and region checks.");

  auth = new SupabaseIdentity(config.supabase);
  const email = `check-${randomBytes(5).toString("hex")}@example.com`, first = `Aa1-${randomBytes(9).toString("hex")}`, second = `Bb2-${randomBytes(9).toString("hex")}`;
  id = await step("Secret key accepted and a test account made", () => auth!.create(email, first, ""));
  const a = { id, email };
  await step("Unconfirmed account: right password accepted, wrong one refused", async () => { must(await auth!.check(a, first, ""), "the right password was refused"); must(!(await auth!.check(a, second, "")), "a wrong password was accepted"); });
  await step("6-digit code confirms the email and keeps the password", async () => {
    await auth!.useCode(a, "verify_email", await auth!.issueCode(a, "verify_email"), "");
    must((await db!.one("select email_confirmed_at from auth.users where id = $1", [id]))?.email_confirmed_at, "the email was not marked as confirmed");
    must(await auth!.check(a, first, ""), "the password stopped working after confirming");
  });
  await step("Reset code and new password work, and the code works once", async () => {
    const code = await auth!.issueCode(a, "reset_password");
    await auth!.useCode(a, "reset_password", code, ""); await auth!.setPassword(id!, second);
    must((await auth!.check(a, second, "")) && !(await auth!.check(a, first, "")), "the new password did not replace the old one");
    must(await auth!.useCode(a, "reset_password", code, "").then(() => false, () => true), "a used code worked twice");
  });
} catch (e: any) { failed = true; console.error(`\n  STOP  ${e?.cause?.reason ?? e?.message ?? e}\n`); } finally {
  if (id && auth) await auth.remove(id).then(() => ok("Test account deleted"), (e) => { failed = true; console.error(`  The test account could not be deleted (${e.message}). Remove the check-…@example.com user in the dashboard.`); });
  await db?.close();
}
for (const t of todo) console.log(`  TO DO ${t}`);
if (!failed) console.log("\n  Supabase is connected. Start the app with npm run dev or start.cmd.\n");
process.exit(failed ? 1 : 0);
