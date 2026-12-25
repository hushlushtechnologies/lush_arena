// npm run admin:grant -- you@company.com  Makes a registered, confirmed player the first Super Admin.
const email = process.argv[2]?.trim().toLowerCase();
const stop = (m: string): never => { console.error(`\n  ${m}\n`); process.exit(1); };
if (!email) stop("Add the email of the account, for example:  npm run admin:grant -- you@company.com");
try {
  const { Db } = await import("../db/database");
  const db = await new Db().open();
  const u = await db.one("select u.id, u.email_confirmed_at as ok, p.status, exists (select 1 from user_roles r where r.user_id = u.id and r.role_id = 'super_admin') as already from auth.users u join profiles p on p.id = u.id where lower(u.email) = $1", [email]);
  if (!u) stop("No player has this email. Register on the player site first, then run this again.");
  if (u!.status !== "active") stop("This account is not active.");
  if (!u!.ok) stop("Confirm the email first: sign in on the player site and enter the code.");
  if (u!.already) stop("This account is already a Super Admin.");
  const others = await db.one("select count(*)::int as n from user_roles where role_id = 'super_admin'");
  if (others!.n > 0) stop("There is a Super Admin already. They can add more staff in the admin portal, under Employees, so that it is recorded under their name.");
  await db.tx(async () => {
    await db.run("insert into user_roles (user_id, role_id) values ($1, 'super_admin')", [u!.id]);
    await db.run("insert into audit_logs (actor_id, actor_role, action, entity, entity_id, reason) values (null, 'setup command', 'grant', 'user_roles', $1, 'First Super Admin, granted from the server command line')", [u!.id]);
  });
  await db.close();
  console.log("\n  Done. Sign in to the admin portal with this account, then turn on two-step sign-in on the player site under Settings, Security.\n");
} catch (e: any) { stop(e?.name === "SetupError" ? e.message : String(e?.message ?? e)); }
process.exit(0);
export {};
