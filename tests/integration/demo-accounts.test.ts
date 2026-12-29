import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { hasProject } from "../../apps/api/src/setup/project";
import { boot, Client, register } from "./helpers";

/** Runs the real commands on a throwaway folder, types the answers and reads the screen. */
const dir = join(mkdtempSync(join(tmpdir(), "lush-demo-")), "pg");
const run = (file: string, answers: string[], args: string[] = [], env: Record<string, string> = {}) => new Promise<{ code: number | null; screen: string }>((done) => {
  const c = spawn(process.execPath, ["--import", "tsx", resolve(`apps/api/src/setup/${file}.ts`), ...args], { cwd: resolve("apps/api"), env: { ...process.env, LUSH_DB: "local", LUSH_DATA_DIR: dir, DATABASE_URL: "", SUPABASE_URL: "", SUPABASE_SECRET_KEY: "", NODE_ENV: "production", ...env } });
  let screen = "";
  for (const s of [c.stdout, c.stderr]) s.on("data", (b: Buffer) => { screen += b; });
  c.on("exit", (code) => done({ code, screen }));
  c.stdin.end(answers.map((a) => `${a}\n`).join(""));
});
const pw = () => `demo ${randomBytes(9).toString("hex")} 7`;
const boss = pw(), guest = pw(), changed = pw();
const cleanup: (() => Promise<unknown>)[] = [];
afterAll(async () => { for (const f of cleanup) await f(); rmSync(join(dir, ".."), { recursive: true, force: true }); });

it("an empty .env.demo doesn't count as a project, so nothing lands in the copy on this computer", () => {
  for (const s of ["", "SUPABASE_URL=\r\nDATABASE_PASSWORD=\"\"\r\n", "SUPABASE_URL=\nSUPABASE_SECRET_KEY=\"\"\nDATABASE_URL= # from Connect", "# SUPABASE_URL=https://x.supabase.co"]) expect(hasProject(s), s).toBe(false);
  for (const s of ["SUPABASE_URL=https://x.supabase.co", "# demo\r\nDATABASE_URL = \"postgresql://x\""]) expect(hasProject(s), s).toBe(true);
});
describe("npm run demo:accounts", () => {
  let first: Awaited<ReturnType<typeof run>>;
  beforeAll(async () => {
    first = await run("demo-accounts", [
      "a b", "demo_boss", "Demo Boss", "", "short", "onlyletters", boss, `${boss}x`, boss, boss, // a bad name, two weak passwords, then two that differ
      "demo_guest", "", "Guest@Example.com", guest, guest,
      "another_one", "", "guest@example.com", // taken, so nothing is made
      "", "demo_boss", "", // done, Super Admin, close registration
    ]);
  });
  it("makes the accounts and never shows a password", () => {
    expect(first.code, first.screen).toBe(0);
    for (const s of ["demo_boss signs in as demo_boss@example.com", "demo_guest signs in as guest@example.com", "Use 3 to 20 letters", "Use at least 10 characters", "Add a digit", "The two were different", "Another account uses this email", "demo_boss is Super Admin", "Registration is closed"]) expect(first.screen).toContain(s);
    for (const s of [boss, guest]) expect(first.screen).not.toContain(s);
  });
  it("gives a forgotten password a new one and signs that account out", async () => {
    const r = await run("demo-accounts", ["DEMO_guest", "y", changed, changed, ""]);
    expect(r.code, r.screen).toBe(0);
    expect(r.screen).toContain("signed out everywhere");
    expect(r.screen).not.toContain(changed);
  });
  it("leaves accounts that work online: confirmed, marked as demo, and closed to newcomers", async () => {
    const srv = await boot(undefined, { dataDir: dir, seedDemo: false, staffTwoStep: true });
    try {
      const c = new Client();
      expect((await c.post("/auth/login", { email: "guest@example.com", password: guest })).status).toBe(401);
      expect((await c.post("/auth/login", { email: "guest@example.com", password: changed })).status).toBe(200);
      expect((await c.get("/auth/me")).data).toMatchObject({ username: "demo_guest", emailVerified: true, isDemo: true, points: 100, roles: [] });
      expect((await new Client().post("/admin/auth/login", { email: "guest@example.com", password: changed })).data.code).toBe("notStaff");
      expect((await new Client().post("/admin/auth/login", { email: "demo_boss@example.com", password: boss })).data.setup.secret).toBeTruthy();
      expect((await c.get("/auth/options")).data.registrationOpen).toBe(false);
      expect((await new Client().post("/auth/register", register())).data.code).toBe("registrationClosed");
      expect((await srv.db.one("select count(*)::int as n from profiles"))!.n).toBe(2);
      expect((await srv.db.many("select action from audit_logs where actor_role = 'setup command' order by id")).map((x) => x.action)).toEqual(["create", "create", "grant", "edit"]);
      const saved = JSON.stringify([await srv.db.many("select * from audit_logs"), await srv.db.many("select * from security_events"), await srv.db.many("select * from auth.users")]);
      for (const s of [boss, guest, changed]) expect(saved).not.toContain(s);
      await srv.db.run("update app_auth.totp set enabled_at = now()"); // for the next test: the boss connected a phone
      await srv.db.run("update profiles set is_demo = false where username = 'demo_guest'"); // and a real person joined
    } finally { await srv.close(); await srv.db.close(); }
  });
  it("refuses a project that holds real accounts", async () => {
    const r = await run("demo-accounts", ["someone_new", "", "", boss, boss, ""]);
    expect(r.code).toBe(1);
    expect(r.screen).toContain("not a demo project");
    expect(r.screen).toContain("Nothing was changed");
  });
  it("gives the only Super Admin with a lost phone a way back, from the server alone", async () => {
    expect((await run("reset-two-step", [], ["guest@example.com"])).screen).toContain("No member of staff");
    const r = await run("reset-two-step", [], ["Demo_Boss@example.com"]);
    expect(r.code, r.screen).toBe(0);
    expect((await run("reset-two-step", [], ["demo_boss@example.com"])).screen).toContain("not on for this account");
    expect((await run("grant-admin", [], ["guest@example.com"])).screen).toContain("There is a Super Admin already");
  });
});
