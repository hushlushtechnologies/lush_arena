import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { VISITOR, forStaff, passOn, visitorHeaders } from "@lush/types/visitor";
import { totp } from "../../apps/api/src/auth/crypto";
import { readSecret } from "../../apps/api/src/connection";
import { boot, Client, demoPassword } from "./helpers";

/** The rules that only an online host switches on: the visitor's own address, and two steps for staff. */
const secret = randomBytes(32).toString("base64url");
let srv: Awaited<ReturnType<typeof boot>>;
beforeAll(async () => { srv = await boot(undefined, { visitorSecret: secret, staffTwoStep: true, version: "abc1234" }); });
afterAll(() => srv.close());
let last = 0;
/** A visitor behind the website, each at an address of their own. */
const from = (ip = `203.0.113.${++last}`) => new Client({ [VISITOR.key]: secret, [VISITOR.address]: ip });
const lastIp = async () => (await srv.db.one("select ip from security_events order by id desc limit 1"))!.ip;
const wrong = { email: "nobody@lush.test", password: "wrong" };

describe("the visitor's address", () => {
  it("is passed on by the websites, which drop whatever a visitor wrote there", () => {
    const sent = new Headers({ "x-forwarded-for": "198.51.100.7", [VISITOR.key]: "guess", [VISITOR.address]: "1.2.3.4", cookie: "la_session=a", "x-lush-client": "web" });
    const online = passOn(sent, secret);
    expect([online.get(VISITOR.key), online.get(VISITOR.address), online.get("cookie"), online.get("x-lush-client")]).toEqual([secret, "198.51.100.7", "la_session=a", "web"]);
    const local = passOn(sent, undefined);
    expect([local.has(VISITOR.key), local.has(VISITOR.address), local.get("cookie")]).toEqual([false, false, "la_session=a"]);
    expect(visitorHeaders(new Headers({ "x-forwarded-for": "9.9.9.9, 198.51.100.8" }), secret)[VISITOR.address]).toBe("198.51.100.8"); // the first one could be invented
    expect(visitorHeaders(sent, "")).toEqual({});
  });
  it("does not lead to the portal's addresses through the website", () => {
    for (const p of ["/api/admin", "/api/admin/auth/login", "/api/ADMIN/auth/login", "/api//admin/health", "/api/%61dmin/health", "/api/%2Fadmin", "/api/%zz"]) expect([p, forStaff(p)]).toEqual([p, true]);
    for (const p of ["/api/games", "/api/auth/login", "/api/administrators", "/api/content/admin"]) expect([p, forStaff(p)]).toEqual([p, false]);
  });
  it("closes the API to everyone who does not know the secret", async () => {
    for (const h of [{}, { [VISITOR.key]: "" }, { [VISITOR.key]: `${secret}x` }, { [VISITOR.address]: "203.0.113.200" }]) {
      const c = new Client(h);
      expect((await c.get("/games")).data).toMatchObject({ code: "direct" });
      expect((await c.post("/auth/login", wrong)).status).toBe(403);
    }
    const open = await new Client().get("/content/status"); // hosts ask this to see whether the API is up, and `npm run live` which version runs
    expect([open.status, open.data.version]).toEqual([200, "abc1234"]);
    expect((await from().get("/games")).status).toBe(200);
  });
  it("counts and records people, not the website's host", async () => {
    const a = from("198.51.100.20"), b = from("198.51.100.21");
    for (let i = 0; i < 30; i++) expect((await a.post("/auth/login", wrong)).status).toBe(401);
    expect((await a.post("/auth/login", wrong)).status).toBe(429);
    expect((await b.post("/auth/login", wrong)).status).toBe(401); // somebody else is not blocked
    expect(await lastIp()).toBe("198.51.100.21");
    await from("::ffff:198.51.100.22").post("/auth/login", wrong);
    expect(await lastIp()).toBe("198.51.100.22");
    await from("2001:db8::7").post("/auth/login", wrong);
    expect(await lastIp()).toBe("2001:db8::7");
    await from("<script>").post("/auth/login", wrong);
    expect(await lastIp()).not.toContain("script");
  });
  it("refuses a secret that could be guessed", () => {
    expect(() => readSecret("short")).toThrow(/too short/);
    expect([readSecret(undefined), readSecret("  "), readSecret(secret)]).toEqual([null, null, secret]);
  });
  it("leaves the live connection open to players, who bring a ticket from the website", async () => {
    const s = (await from().login("player1@lush.test")).socket();
    await s.until(() => s.io.connected);
    expect((await s.call("room:create", { gameId: "xo-clash", visibility: "public", capacity: 2, difficulty: 2 })).ok).toBe(true);
    await s.call("room:leave"); s.io.disconnect();
  });
});

describe("two steps for staff", () => {
  const step = () => Math.floor(Date.now() / 30_000);
  const enter = (c: Client, who: string) => c.post("/admin/auth/login", { email: `${who}@lush.test`, password: demoPassword });
  const second = (c: Client, challenge: string, code: string) => c.post("/admin/auth/login/2fa", { challenge, code });
  /** First sign-in of a member of staff. Uses the code before the current one, so the current one is still unused. */
  const connect = async (who: string) => { const c = from(), r = await enter(c, who); expect((await second(c, r.data.challenge, totp(r.data.setup.secret, step() - 1))).status).toBe(200); return { c, secret: r.data.setup.secret as string }; };
  let admin: Awaited<ReturnType<typeof connect>>;

  it("opens the portal only after an authenticator app is connected", async () => {
    const c = from(), r = await enter(c, "support");
    expect(Object.keys(r.data).sort()).toEqual(["challenge", "setup"]);
    expect(r.data.setup.uri).toContain(`secret=${r.data.setup.secret}`);
    expect(c.cookie).toBe("");
    expect((await c.get("/admin/auth/me")).data).toBe("");
    expect((await c.get("/admin/resources/users/rows")).status).toBe(401);
    expect((await second(c, r.data.challenge, "abcdef")).status).toBe(422);
    expect((await second(c, r.data.challenge, totp(r.data.setup.secret, step() + 40))).data.code).toBe("badCode");
    expect((await second(c, r.data.challenge, totp(r.data.setup.secret, step() - 1))).status).toBe(200);
    expect((await c.get("/admin/auth/me")).data).toMatchObject({ username: "arena_support", twoFactor: true, twoFactorLocked: true });
    const again = await enter(from(), "support");
    expect(Object.keys(again.data)).toEqual(["challenge"]); // the key is shown once and never again
  });
  it("accepts a code once, and a challenge once", async () => {
    admin = await connect("admin");
    const c = from(), r = await enter(c, "admin"), code = totp(admin.secret, step());
    expect((await second(c, r.data.challenge, totp(admin.secret, step() - 1))).data.code).toBe("codeUsed"); // someone who looked over the shoulder
    expect((await second(c, r.data.challenge, code)).status).toBe(200);
    expect((await second(from(), r.data.challenge, code)).data.code).toBe("codeExpired");
  });
  it("keeps players out, also with a second step from the player site", async () => {
    const p = from();
    expect((await enter(p, "player1")).data.code).toBe("notStaff");
    await p.login("player2@lush.test");
    const { secret: key } = (await p.post("/auth/2fa/begin")).data;
    expect((await p.post("/auth/2fa/enable", { code: totp(key, step()) })).status).toBe(200);
    const q = from(), r = await q.post("/auth/login", { email: "player2@lush.test", password: demoPassword });
    expect((await second(q, r.data.challenge, totp(key, step()))).data.code).toBe("notStaff");
    expect(q.cookie).toBe("");
    expect((await p.post("/auth/2fa/disable", { password: demoPassword })).status).toBe(200); // a player may still switch it off
  });
  it("does not let an unfinished setup open the player site", async () => {
    const c = from(), r = await enter(c, "finance");
    expect((await c.post("/auth/login/2fa", { challenge: r.data.challenge, code: totp(r.data.setup.secret, step()) })).data.code).toBe("codeExpired");
    expect(c.cookie).toBe("");
  });
  it("ends portal sessions from before the rule, and staff cannot switch it off", async () => {
    const id = (await srv.db.one("select id from auth.users where email = 'auditor@lush.test'"))!.id;
    const { sha256 } = await import("../../apps/api/src/auth/crypto");
    await srv.db.run("insert into app_auth.sessions (user_id, token_hash, audience, user_agent, ip, expires_at) values ($1,$2,'admin','old','', now() + interval '1 hour')", [id, sha256("old-token")]);
    const old = from(); old.cookie = "la_admin=old-token";
    expect((await old.get("/admin/resources/users/rows")).status).toBe(401);
    const c = from(), r = await c.post("/auth/login", { email: "admin@lush.test", password: demoPassword });
    expect((await c.post("/auth/login/2fa", { challenge: r.data.challenge, code: totp(admin.secret, step() + 1) })).status).toBe(200);
    expect((await c.post("/auth/2fa/disable", { password: demoPassword })).data.code).toBe("staffTwoStep");
    expect((await c.post("/auth/2fa/begin")).data.code).toBe("already2fa");
  });
  it("stops guessing, also when every guess starts a new sign-in", async () => {
    await connect("auditor");
    const seen: number[] = [];
    for (let i = 0; i < 12; i++) { const c = from(), r = await enter(c, "auditor"); seen.push((await second(c, r.data.challenge, "000000")).status); }
    expect(seen.slice(0, 9).every((x) => x === 400)).toBe(true);
    expect(seen.slice(-2)).toEqual([429, 429]);
  });
  it("gives a lost phone a way back, through a Super Admin only", async () => {
    const who = async (name: string) => (await srv.db.one("select id from profiles where username = $1", [name]))!.id as string;
    const reset = (c: Client, id: string, reason = "New phone, checked in person") => c.post("/admin/resources/employees/actions/reset_two_step", { ids: [id], reason });
    const support = await srv.db.one("select user_id from app_auth.totp where user_id = $1", [await who("arena_support")]);
    expect(support).toBeTruthy();
    expect((await reset(admin.c, await who("arena_admin"))).data.code).toBe("self");
    expect((await reset(admin.c, await who("arena_support"), "")).status).toBe(400);
    // Somebody who may manage employees but is no Super Admin cannot weaken a Super Admin.
    await srv.db.run("insert into role_permissions (role_id, permission_id) select 'finance_manager', id from permissions where id like 'employees.%' on conflict do nothing");
    const finance = await connect("finance");
    expect((await reset(finance.c, await who("arena_admin"))).data.code).toBe("superAdmin");
    expect((await reset(admin.c, await who("arena_support"))).status).toBe(200);
    expect(await srv.db.one("select 1 as x from app_auth.totp where user_id = $1", [await who("arena_support")])).toBeNull();
    expect(await srv.db.one("select 1 as x from app_auth.sessions where user_id = $1 and revoked_at is null", [await who("arena_support")])).toBeNull();
    expect(await srv.db.one("select reason from audit_logs where action = 'reset_two_step' and entity_id = $1", [await who("arena_support")])).toMatchObject({ reason: "New phone, checked in person" });
    expect((await enter(from(), "support")).data.setup.secret).toBeTruthy();
  });
});
