// npm run db:rename [-- --demo]  Once, for a project filled when the product was still called LUSH ARENA. Shows what will change and asks first.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { chooseProject } from "./project";

const stop = (m: string): never => { console.error(`\n  ${m}\n`); process.exit(1); };
try {
  chooseProject();
  const { ROOT } = await import("../config");
  const { Db } = await import("../db/database");
  const { Audit } = await import("../services/core");
  const { asker } = await import("./ask");
  const db = await new Db().open();
  const old = (await db.many("select 'Game' as what, name as text, 1 as n from games where name like 'LUSH %' union all select 'Page', title, 2 from content_pages where title || body like '%LUSH ARENA%' union all select 'Legal text', title, 3 from legal_documents where body like '%LUSH ARENA%' union all select 'Category', name, 4 from game_categories where name like 'LUSH %' union all select 'Banner', title, 5 from banners where title like '%LUSH %' union all select 'Email', subject, 6 from email_templates where subject || body like '%LUSH ARENA%' order by 3, 2"));
  if (!old.length) { await db.close(); console.log("\n  This project already uses the name Nexora Gaming. Nothing to do.\n"); process.exit(0); }
  console.log(`\n  Database: ${db.engine}\n  These still carry the old name:\n${old.map((r) => `    ${r.what}: ${r.text}`).join("\n")}\n\n  Only the name changes. Players, matches, messages and records are not touched.\n`);
  const ask = asker(), go = await ask.yes("Change the name to Nexora Gaming in this project?", false); ask.close();
  if (!go) { await db.close(); stop("Nothing was changed."); }
  // One statement at a time would leave half a rename behind if the connection dropped, so all of it is one transaction.
  await db.script(`begin;\n${readFileSync(resolve(ROOT, "supabase/updates/nexora_gaming.sql"), "utf8")}\ncommit;`);
  await new Audit(db).log({ actor: null, role: "setup command", action: "rename_product", entity: "settings", entityId: "nexora-gaming", reason: "Product renamed from LUSH ARENA to Nexora Gaming" });
  await db.close();
  console.log("\n  Done. Reload the website to see the new name.\n");
} catch (e: any) { stop(String(e?.message ?? e)); }
process.exit(0);
