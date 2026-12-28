import type { Db } from "../db/database";

/** Makes a confirmed account the first Super Admin. Returns why not, or null when it is done. Later staff are added in the portal, so that it is recorded who did it. */
export async function makeFirstAdmin(db: Db, email: string): Promise<string | null> {
  const u = await db.one("select u.id, u.email_confirmed_at as ok, p.status, exists (select 1 from user_roles r where r.user_id = u.id and r.role_id = 'super_admin') as already from auth.users u join profiles p on p.id = u.id where lower(u.email) = $1", [email]);
  if (!u) return "No player has this email. Register on the player site first, then run this again.";
  if (u.status !== "active") return "This account is not active.";
  if (!u.ok) return "Confirm the email first: sign in on the player site and enter the code.";
  if (u.already) return "This account is already a Super Admin.";
  if ((await db.one("select count(*)::int as n from user_roles where role_id = 'super_admin'"))!.n > 0) return "There is a Super Admin already. They can add more staff in the admin portal, under Employees, so that it is recorded under their name.";
  await db.tx(async () => {
    await db.run("insert into user_roles (user_id, role_id) values ($1, 'super_admin')", [u.id]);
    await db.run("insert into audit_logs (actor_id, actor_role, action, entity, entity_id, reason) values (null, 'setup command', 'grant', 'user_roles', $1, 'First Super Admin, granted from the server command line')", [u.id]);
  });
  return null;
}
