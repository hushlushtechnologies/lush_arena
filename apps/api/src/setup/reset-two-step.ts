// npm run admin:reset-two-step -- [--demo] you@company.com  For the only Super Admin with a lost phone. Everyone else asks a Super Admin, who does it in the portal under Employees.
import { chooseProject } from "./project";

const stop = (m: string): never => { console.error(`\n  ${m}\n`); process.exit(1); };
try {
  const email = chooseProject()[0]?.trim().toLowerCase();
  if (!email) stop("Add the email of the account, for example:  npm run admin:reset-two-step -- you@company.com");
  const { Db } = await import("../db/database");
  const { Audit } = await import("../services/core");
  const { resetTwoStep } = await import("../auth/two-step");
  const db = await new Db().open(), audit = new Audit(db);
  const u = await db.one("select u.id, exists (select 1 from user_roles r where r.user_id = u.id) as staff, exists (select 1 from app_auth.totp t where t.user_id = u.id and t.enabled_at is not null) as two_step from auth.users u where lower(u.email) = $1", [email]);
  if (!u?.staff) stop("No member of staff has this email.");
  if (!u!.two_step) stop("Two-step sign-in is not on for this account, so there is nothing to reset.");
  await db.tx(async () => { await resetTwoStep(db, audit, null, u!.id); await audit.log({ actor: null, role: "setup command", action: "reset_two_step", entity: "employees", entityId: u!.id, reason: "Reset from the server command line" }); });
  await db.close();
  console.log("\n  Done. Every session of this account has ended. Sign in to the admin portal with your password and connect your new phone.\n");
} catch (e: any) { stop(String(e?.message ?? e)); }
process.exit(0);
