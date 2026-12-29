import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import "./helpers"; // makes sure that no .env file is read
import { Db } from "../../apps/api/src/db/database";
import { seedReference } from "../../apps/api/src/db/seed";

/** A project filled under the old name, on a throwaway folder. The real command changes it. */
const dir = join(mkdtempSync(join(tmpdir(), "lush-rename-")), "pg");
const run = (...answers: string[]) => new Promise<{ code: number | null; screen: string }>((done) => {
  const c = spawn(process.execPath, ["--import", "tsx", resolve("apps/api/src/setup/rename.ts")], { cwd: resolve("apps/api"), env: { ...process.env, LUSH_DB: "local", LUSH_DATA_DIR: dir, DATABASE_URL: "", SUPABASE_URL: "", SUPABASE_SECRET_KEY: "" } });
  let screen = ""; for (const s of [c.stdout, c.stderr]) s.on("data", (b: Buffer) => { screen += b; });
  c.on("exit", (code) => done({ code, screen })); c.stdin.end(answers.map((a) => `${a}\n`).join(""));
});
const inDb = async <T>(fn: (db: Db) => Promise<T>) => { const db = await new Db().open(dir); try { return await fn(db); } finally { await db.close(); } };
const game = (db: Db) => db.one("select id, slug, artwork, name, name_ar from games where id = 'lush-hunt'");
const OLD = { id: "lush-hunt", slug: "lush-hunt", artwork: "lush-hunt", name: "LUSH HUNT", name_ar: "لاش هنت" };

beforeAll(() => inDb(async (db) => {
  await db.migrate(); await seedReference(db);
  await db.run("update games set slug = id, name = 'LUSH HUNT', name_ar = 'لاش هنت' where id = 'lush-hunt'");
  await db.run("update content_pages set body = 'LUSH ARENA by Hush Lush Technologies. A line that staff added.', body_ar = 'لعبة لاش كلاش ونيكسورا كلاش إلى الأبد، كلاش هنت' where slug = 'about'");
  await db.run("update banners set cta_link = '/games/lush-hunt' where artwork = 'lush-hunt'");
}));
afterAll(() => rmSync(join(dir, ".."), { recursive: true, force: true }));

describe("npm run db:rename", () => {
  it("shows what it would change, and changes nothing without a yes", async () => {
    const r = await run("");
    expect(r.code).toBe(1); expect(r.screen).toContain("Game: LUSH HUNT"); expect(r.screen).toContain("Nothing was changed");
    expect(await inDb(game)).toEqual(OLD);
  });
  it("changes the name and keeps IDs, pictures, the company and staff edits", async () => {
    const r = await run("y"); expect(r.code, r.screen).toBe(0);
    await inDb(async (db) => {
      expect(await game(db)).toEqual({ ...OLD, slug: "nexora-hunt", name: "NEXORA HUNT", name_ar: "نيكسورا هنت" });
      expect((await db.one("select body from content_pages where slug = 'about'"))!.body).toBe("Nexora Gaming by Hush Lush Technologies. A line that staff added.");
      expect((await db.one("select body_ar from content_pages where slug = 'about'"))!.body_ar).toBe("لعبة نيكسورا كلاش ونيكسورا كلاش إلى الأبد، كلاش هنت"); // "كلاش" ends like the old name and stays whole
      expect((await db.one("select cta_link from banners where artwork = 'lush-hunt'"))!.cta_link).toBe("/games/nexora-hunt");
      expect(await db.one("select 1 as x from audit_logs where action = 'rename_product'")).not.toBeNull();
    });
  });
  it("has nothing left to do the second time", async () => { const r = await run(); expect(r.code).toBe(0); expect(r.screen).toContain("already uses the name"); });
});
