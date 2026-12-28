// npm run demo:accounts  Makes accounts for an online demo, where no email is sent and no sign-up code can arrive.
// You type the passwords here. They are not shown, not printed and not written to a file.
import { displayName, email as emailRule, password as passwordRule, username as usernameRule } from "@lush/validation";
import { chooseProject } from "./project";

const stop = (m: string): never => { console.error(`\n  ${m}\n`); process.exit(1); };
const RULES: Record<string, string> = { passwordShort: "Use at least 10 characters.", passwordLetter: "Add a letter.", passwordDigit: "Add a digit.", tooLong: "That is too long.", passwordWeak: "Supabase finds this password too easy to guess. Choose another." };
try {
  chooseProject(true);
  const { config } = await import("../config");
  const { Db } = await import("../db/database");
  const { seedReference } = await import("../db/seed");
  const { LocalIdentity, SupabaseIdentity } = await import("../auth/identity");
  const { addProfile } = await import("../auth/profile");
  const { Audit, Points, Settings } = await import("../services/core");
  const { makeFirstAdmin } = await import("./first-admin");
  const { asker } = await import("./ask");
  const db = await new Db().open();
  await db.migrate(); await seedReference(db); // a new project may still be empty
  const identity = config.supabase ? new SupabaseIdentity(config.supabase) : new LocalIdentity(db);
  const points = new Points(db), settings = new Settings(db), audit = new Audit(db), ask = asker();

  console.log(`\n  Demo accounts for ${config.supabase ? new URL(config.supabase.url).hostname : "the copy on this computer"}`);
  const real = (await db.one("select count(*)::int as n from profiles where not is_demo"))!.n as number;
  if (real) stop(`This project holds ${real === 1 ? "a real account" : `${real} real accounts`}, so it is not a demo project. Nothing was changed.\n  A demo needs its own Supabase project. See docs/deployment.md.`);

  /** Asks until the password is good and typed the same twice. */
  const newPassword = async () => {
    for (;;) {
      const first = await ask.secret("Password (10 or more characters with a letter and a digit, not shown while you type)");
      const r = passwordRule.safeParse(first);
      if (!r.success) { console.log(`    ${RULES[r.error.issues[0]!.message] ?? "Choose another password."}`); continue; }
      if ((await ask.secret("The same password again")) === first) return first;
      console.log("    The two were different. Try again.");
    }
  };
  const until = async (question: string, fallback: string, ok: (v: string) => boolean, why: string) => { for (;;) { const v = await ask.text(question, fallback); if (ok(v)) return v; console.log(`    ${why}`); } };
  let made = 0;
  for (;;) {
    console.log("");
    const name = await ask.text(`Username${made ? " (leave empty when you are done)" : ""}`);
    if (!name) { if (made || (await ask.yes("No name typed. Finish?", true))) break; continue; }
    if (!usernameRule.safeParse(name).success) { console.log("    Use 3 to 20 letters, digits or underscores."); continue; }
    const old = await db.one("select p.id, u.email from profiles p join auth.users u on u.id = p.id where lower(p.username) = lower($1)", [name]);
    if (old) { // nobody can get a reset email in a demo, so this is the way to a new password
      if (!(await ask.yes(`${name} exists already and signs in as ${old.email}. Give it a new password?`, false))) continue;
      const pw = await newPassword();
      try { await identity.setPassword(old.id, pw); } catch (e: any) { console.log(`    ${RULES[e?.getResponse?.()?.fields?.password] ?? e?.message ?? e}`); continue; }
      await db.run("update app_auth.sessions set revoked_at = now() where user_id = $1 and revoked_at is null", [old.id]);
      await audit.security(old.id, "password_changed", "info", "", "", "demo command");
      console.log(`  Changed. ${name} was signed out everywhere.`); made++; continue;
    }
    const shown = await until("Name that others see", name, (v) => displayName.safeParse(v).success, "Use 2 to 30 characters.");
    // example.com belongs to nobody, so no message can ever reach a stranger.
    const mail = (await until("Email to sign in with (no email is sent, it does not have to exist)", `${name.toLowerCase()}@example.com`, (v) => emailRule.safeParse(v).success, "That is not an email address.")).toLowerCase();
    if (await db.one("select 1 as x from auth.users where lower(email) = $1", [mail])) { console.log("    Another account uses this email."); continue; }
    const pw = await newPassword();
    let id: string | undefined;
    try {
      const terms = await settings.get("terms_version", "0.1-draft"), welcome = await settings.get("points_welcome", 100);
      const country = ((await db.one("select code from regions where is_available order by (code = 'AE') desc, code limit 1"))?.code as string) ?? stop("No country is open in this project.");
      id = await identity.create(mail, pw, "", true);
      await db.tx(async () => {
        // The date of birth is a stand-in: there is no real person behind a demo account.
        await addProfile(db, points, { id: id!, username: name, displayName: shown, country, dateOfBirth: "1990-01-01", terms, welcome, marketing: false, locale: "en", demo: true });
        await audit.log({ actor: null, role: "setup command", action: "create", entity: "users", entityId: id, reason: "Demo account" });
      });
      made++; console.log(`  Made. ${name} signs in as ${mail}.`);
    } catch (e: any) {
      if (id) await identity.remove(id).catch(() => console.log(`    ${mail} was left without a profile. Delete it in the Supabase dashboard.`));
      console.log(`    Not made: ${RULES[e?.getResponse?.()?.fields?.password] ?? e?.message ?? e}`);
    }
  }
  if (made && !(await db.one("select 1 as x from user_roles where role_id = 'super_admin'"))) {
    console.log("");
    const who = await ask.text("Which username opens the admin portal as Super Admin? (leave empty for nobody)");
    const u = who ? await db.one("select u.email from profiles p join auth.users u on u.id = p.id where lower(p.username) = lower($1)", [who]) : null;
    const problem = who ? (u ? await makeFirstAdmin(db, u.email.toLowerCase()) : "No account has that username.") : null;
    if (who) console.log(problem ? `    ${problem}` : `  ${who} is Super Admin. At the first sign-in to the portal it connects an authenticator app.`);
  }
  if ((await settings.get("registration_open", true)) && (await ask.yes("Close registration, so that nobody else can make an account?", true))) {
    await db.tx(async () => { await db.run("update system_settings set value = 'false'::jsonb, updated_at = now() where key = 'registration_open'"); await audit.log({ actor: null, role: "setup command", action: "edit", entity: "settings", entityId: "registration_open", before: { value: true }, after: { value: false }, reason: "Demo" }); });
    console.log("  Registration is closed. You can open it in the portal under General settings.");
  }
  ask.close(); await db.close();
  console.log("\n  Finished.\n");
} catch (e: any) { stop(String(e?.message ?? e)); }
process.exit(0);
