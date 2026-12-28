// npm run admin:grant -- [--demo] you@company.com  Makes a registered, confirmed player the first Super Admin.
import { chooseProject } from "./project";

const stop = (m: string): never => { console.error(`\n  ${m}\n`); process.exit(1); };
try {
  const email = chooseProject()[0]?.trim().toLowerCase();
  if (!email) stop("Add the email of the account, for example:  npm run admin:grant -- you@company.com");
  const { Db } = await import("../db/database");
  const { makeFirstAdmin } = await import("./first-admin");
  const db = await new Db().open();
  const problem = await makeFirstAdmin(db, email!);
  await db.close();
  if (problem) stop(problem);
  console.log("\n  Done. Sign in to the admin portal with this account. Online it asks you to connect an authenticator app the first time. On this computer you can turn two-step sign-in on yourself, on the player site under Settings, Security.\n");
} catch (e: any) { stop(String(e?.message ?? e)); }
process.exit(0);
