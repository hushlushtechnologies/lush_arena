import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readConnection } from "../../apps/api/src/connection";
import type { Db } from "../../apps/api/src/db/database";
import { fakeSupabase } from "./fake-supabase";
import { boot, Client, register } from "./helpers";

describe("connection settings", () => {
  const root = mkdtempSync(join(tmpdir(), "lush-env-"));
  mkdirSync(join(root, "supabase"));
  const good = { SUPABASE_URL: "https://abcdefgh.supabase.co", SUPABASE_SECRET_KEY: "sb_secret_x", DATABASE_URL: "postgresql://postgres.abcdefgh:[YOUR-PASSWORD]@aws-0-ap-south-1.pooler.supabase.com:5432/postgres?sslmode=disable", DATABASE_PASSWORD: "p@ss/w#rd:1" };
  const read = (over: object = {}) => readConnection({ ...good, ...over }, root);
  it("stays on the local copy when nothing is set, and when tests or LUSH_DB=local ask for it", () => {
    expect(readConnection({}, root)).toEqual({ databaseUrl: null, ssl: null, supabase: null });
    expect(() => readConnection({ NODE_ENV: "production" }, root)).toThrow(/Online the API needs its database/); // never a throwaway one on a host
    for (const LUSH_DB of ["memory", "local"]) expect(read({ LUSH_DB }).databaseUrl).toBeNull();
  });
  it("requires the server certificate, encodes the password and never turns encryption off", () => {
    expect(() => read()).toThrow(/certificate is missing/);
    writeFileSync(join(root, "supabase", "prod-ca.crt"), "-----BEGIN CERTIFICATE-----\n");
    const c = read();
    expect(new URL(c.databaseUrl!).password).toBe(encodeURIComponent(good.DATABASE_PASSWORD).replaceAll("!", "%21"));
    expect(decodeURIComponent(new URL(c.databaseUrl!).password)).toBe(good.DATABASE_PASSWORD);
    expect(c.databaseUrl).not.toMatch(/sslmode/);
    expect(c.ssl!.ca).toMatch(/BEGIN CERTIFICATE/);
  });
  it("explains each common mistake without printing a secret", () => {
    const cases: [object, RegExp][] = [
      [{ SUPABASE_SECRET_KEY: "" }, /Still missing:\s+SUPABASE_SECRET_KEY/], [{ SUPABASE_URL: "", SUPABASE_SECRET_KEY: "" }, /SUPABASE_URL[\s\S]+SUPABASE_SECRET_KEY/], [{ SUPABASE_SECRET_KEY: "sb_publishable_x" }, /publishable key/],
      [{ SUPABASE_SECRET_KEY: "eyJhbGciOi" }, /sb_secret_/], [{ DATABASE_PASSWORD: "" }, /DATABASE_PASSWORD line/], [{ SUPABASE_URL: "https://zzzzzzzz.supabase.co" }, /two different/],
      [{ DATABASE_URL: good.DATABASE_URL.replace(":5432", ":6543") }, /Session pooler/], [{ SUPABASE_URL: "http://abcdefgh.supabase.co" }, /https/], [{ DATABASE_URL: "hello" }, /could not be read/],
    ];
    for (const [over, why] of cases) { expect(() => read(over)).toThrow(why); try { read(over); } catch (e) { expect(String(e)).not.toMatch(/p@ss|eyJhbGciOi|sb_secret_x/); } }
  });
});

describe("accounts kept by Supabase Auth", () => {
  let srv: Awaited<ReturnType<typeof boot>>, fake: Awaited<ReturnType<typeof fakeSupabase>>, db: Db | undefined;
  beforeAll(async () => {
    fake = await fakeSupabase(() => db!);
    const { config } = await import("../../apps/api/src/config");
    srv = await boot(() => Object.assign(config, { seedDemo: false }), { supabase: { url: fake.url, secretKey: fake.key } });
    db = srv.db;
  });
  afterAll(async () => { await srv.close(); await fake.close(); });
  const code = async (to: string) => (await srv.db.one("select subject from email_outbox where to_email = $1 order by created_at desc limit 1", [to]))!.subject.match(/\d{6}/)[0] as string;
  const signIn = (email: string, password: string) => new Client().post("/auth/login", { email, password });

  it("asks Supabase for a confirmed account only in the demo command", async () => {
    const { Identity } = await import("../../apps/api/src/auth/identity");
    const auth = srv.app.get(Identity) as InstanceType<typeof Identity>;
    for (const [email, confirmed] of [["plain@lush.test", undefined], ["demo@lush.test", true]] as const) {
      const id = await auth.create(email, "correct horse 42", "", confirmed);
      expect((await srv.db.one("select email_confirmed_at is not null as ok from auth.users where id = $1", [id]))!.ok).toBe(Boolean(confirmed));
      await auth.remove(id);
    }
  });
  it("registers, signs in before confirming, confirms with a code and keeps the password", async () => {
    const c = new Client();
    expect((await c.post("/auth/register", register())).status).toBe(201);
    expect((await c.get("/auth/me")).data).toMatchObject({ username: "new_player", emailVerified: false, points: 100 });
    expect((await srv.db.one("select encrypted_password as p from auth.users"))!.p).toBe("kept by supabase");
    expect((await signIn("new@lush.test", "correct horse 42")).status).toBe(200);
    expect((await signIn("new@lush.test", "wrong horse 42")).data.code).toBe("badLogin");
    expect((await c.post("/auth/verify", { code: "000000" })).data.code).toBe("badCode");
    expect((await c.post("/auth/verify", { code: await code("new@lush.test") })).status).toBe(200);
    expect((await c.get("/auth/me")).data.emailVerified).toBe(true);
    expect((await signIn("new@lush.test", "correct horse 42")).status).toBe(200);
    expect((await signIn("nobody@lush.test", "correct horse 42")).data.code).toBe("badLogin");
  });
  it("resets and changes a password, and signs other devices out", async () => {
    const old = new Client(); await old.post("/auth/login", { email: "new@lush.test", password: "correct horse 42" });
    await new Client().post("/auth/forgot", { email: "new@lush.test" });
    const otp = await code("new@lush.test");
    const reset = (password: string) => new Client().post("/auth/reset", { email: "new@lush.test", code: otp, password });
    expect((await reset("brand new horse 7")).status).toBe(200);
    expect((await reset("another horse 8")).data.code).toBe("badCode");
    expect((await old.get("/auth/me")).data).toBeFalsy();
    const c = new Client(); expect((await c.post("/auth/login", { email: "new@lush.test", password: "brand new horse 7" })).status).toBe(200);
    expect((await c.post("/auth/password", { current: "nope nope 1", password: "third horse 99" })).data.code).toBe("wrongPassword");
    expect((await c.post("/auth/password", { current: "brand new horse 7", password: "third horse 99" })).status).toBe(200);
    expect((await signIn("new@lush.test", "third horse 99")).status).toBe(200);
  });
  it("shows password rules on the form and leaves no half-made account behind", async () => {
    const make = (over: object) => new Client().post("/auth/register", register({ email: "two@lush.test", username: "player_two", ...over }));
    expect((await make({ password: "password 12345" })).data.fields).toEqual({ password: "passwordWeak" });
    expect((await make({ password: "كلمة".repeat(12) + "1" })).data.fields).toEqual({ password: "tooLong" });
    const run = srv.db.run.bind(srv.db);
    srv.db.run = async (sql, p) => { if (sql.includes("into points_accounts")) throw new Error("test: disk full"); return run(sql, p); };
    expect((await make({})).status).toBe(500);
    srv.db.run = run;
    expect(await srv.db.one("select 1 as x from auth.users where email = 'two@lush.test'")).toBeNull();
    expect((await make({})).status).toBe(201);
  });
  it("says sign-in is unavailable when Supabase does not answer, and never lets anyone in", async () => {
    fake.setBroken(true);
    const r = await signIn("new@lush.test", "third horse 99");
    expect([r.status, r.data.code]).toEqual([503, "authDown"]); expect(r.headers.getSetCookie()).toEqual([]);
    fake.setBroken(false);
  });
  it("passes on the player's address, loads no demo accounts, and deletes for good", async () => {
    expect(fake.seen.some((s) => s.path.includes("/token") && s.ip)).toBe(true);
    expect((await new Client().get("/auth/local/demo-accounts")).data).toEqual([]);
    const c = new Client(); await c.post("/auth/login", { email: "new@lush.test", password: "third horse 99" });
    expect((await c.post("/auth/delete-account", { password: "third horse 99" })).status).toBe(200);
    expect(await srv.db.one("select 1 as x from profiles where username = 'new_player'")).toBeNull();
  });
});

describe.runIf(process.env.TEST_DATABASE_URL)("a project that already holds other tables", () => {
  it("is left exactly as it was", async () => {
    const { default: pg } = await import("pg");
    const url = new URL(process.env.TEST_DATABASE_URL!), name = `lush_other_${Date.now()}`;
    const admin = new pg.Client(url.href); await admin.connect(); await admin.query(`create database ${name}`); await admin.end();
    url.pathname = name;
    const c = new pg.Client(url.href); await c.connect(); await c.query("create table public.invoices (id int)");
    const { config } = await import("../../apps/api/src/config"); const { Db } = await import("../../apps/api/src/db/database");
    Object.assign(config, { databaseUrl: url.href, supabase: { url: "https://x.supabase.co", secretKey: "x" } });
    const db = await new Db().open();
    await expect(db.migrate()).rejects.toThrow(/already holds other tables \(invoices\)/);
    expect((await c.query("select schemaname, tablename from pg_tables where schemaname not in ('pg_catalog','information_schema')")).rows).toEqual([{ schemaname: "public", tablename: "invoices" }]);
    await db.close(); await c.end();
  });
});
