import { afterAll, beforeAll, describe, expect, it } from "vitest";
import memory from "@lush/memory-clash";
import xo, { houseMove } from "@lush/xo-clash";
import { Rng } from "@lush/game-sdk";
import { checkTotp, totp } from "../../apps/api/src/auth/crypto";
import { boot, Client, demoPassword, playInstantly, register } from "./helpers";

let srv: Awaited<ReturnType<typeof boot>>;
beforeAll(async () => { srv = await boot(); });
afterAll(() => srv.close());
const mailCode = async (email: string) => (await srv.db.one("select subject from email_outbox where to_email = $1 order by created_at desc limit 1", [email]))!.subject.match(/\d{6}/)[0] as string;

describe("authentication", () => {
  it("registers, signs in, verifies email and never stores the password", async () => {
    const c = new Client();
    expect((await c.post("/auth/register", register())).status).toBe(201);
    const me = (await c.get("/auth/me")).data;
    expect(me).toMatchObject({ username: "new_player", emailVerified: false, points: 100, plan: "free" });
    expect((await c.post("/auth/verify", { code: "000000" })).data.code).toBe("badCode");
    expect((await c.post("/auth/verify", { code: await mailCode("new@lush.test") })).status).toBe(200);
    expect((await c.get("/auth/me")).data.emailVerified).toBe(true);
    const row = await srv.db.one("select encrypted_password from auth.users where email = 'new@lush.test'");
    expect(row!.encrypted_password).toMatch(/^scrypt\$/);
  });
  it("rejects under-age players, closed regions, weak passwords, missing consent and duplicates", async () => {
    const c = new Client();
    const year = new Date().getFullYear();
    const cases: [object, number, string][] = [
      [{ email: "a@lush.test", username: "aaa1", dateOfBirth: `${year - 17}-12-31` }, 403, "tooYoung"], [{ email: "b@lush.test", username: "bbb1", country: "DE" }, 403, "region"],
      [{ email: "c@lush.test", username: "ccc1", password: "short1" }, 422, "validation"], [{ email: "d@lush.test", username: "ddd1", acceptTerms: false }, 422, "validation"],
      [{ username: "other_name" }, 409, "emailTaken"], [{ email: "e@lush.test" }, 409, "usernameTaken"],
    ];
    for (const [o, status, code] of cases) { const r = await c.post("/auth/register", register(o)); expect([r.status, r.data.code]).toEqual([status, code]); }
  });
  it("locks an account after repeated failures, and a reset code opens it again", async () => {
    const c = new Client();
    for (let i = 0; i < 5; i++) expect((await c.post("/auth/login", { email: "new@lush.test", password: "wrong" })).status).toBe(401);
    expect((await c.post("/auth/login", { email: "new@lush.test", password: "correct horse 42" })).data.code).toBe("locked");
    expect((await c.post("/auth/forgot", { email: "nobody@lush.test" })).data).toEqual((await c.post("/auth/forgot", { email: "new@lush.test" })).data);
    expect((await c.post("/auth/reset", { email: "new@lush.test", code: await mailCode("new@lush.test"), password: "another good 7" })).status).toBe(200);
    expect((await c.post("/auth/login", { email: "new@lush.test", password: "another good 7" })).status).toBe(200);
  });
  it("supports two-step sign-in", async () => {
    expect(totp("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ", 1)).toBe("287082"); // RFC 6238 test vector
    const c = await new Client().login("player1@lush.test");
    const { secret } = (await c.post("/auth/2fa/begin")).data;
    const now = () => totp(secret, Math.floor(Date.now() / 30_000));
    expect((await c.post("/auth/2fa/enable", { code: now() })).status).toBe(200);
    const d = new Client();
    const r = await d.post("/auth/login", { email: "player1@lush.test", password: demoPassword });
    expect(r.data.challenge).toBeTruthy();
    expect((await d.get("/auth/me")).data).toBe("");
    expect((await d.post("/auth/login/2fa", { challenge: r.data.challenge, code: "123456" })).status === 200).toBe(checkTotp(secret, "123456"));
    expect((await d.post("/auth/login/2fa", { challenge: r.data.challenge, code: now() })).status).toBe(200);
    expect((await d.get("/auth/me")).data.username).toBe("noor_plays");
    expect((await c.post("/auth/2fa/disable", { password: demoPassword })).status).toBe(200);
  });
  it("blocks cross-site requests and unauthenticated access", async () => {
    const c = await new Client().login("player1@lush.test");
    expect((await c.req("POST", "/account/membership/cancel", {}, { origin: "https://evil.example" })).data.code).toBe("origin");
    expect((await c.req("POST", "/account/membership/cancel", {}, { "x-lush-client": "" })).data.code).toBe("csrf");
    expect((await new Client().get("/account/wallet")).status).toBe(401);
  });
  it("deletes an account and all personal data", async () => {
    const c = new Client();
    await c.post("/auth/login", { email: "new@lush.test", password: "another good 7" });
    const id = (await c.get("/auth/me")).data.id;
    expect((await c.post("/auth/delete-account", { password: "nope" })).data.code).toBe("wrongPassword");
    expect((await c.post("/auth/delete-account", { password: "another good 7" })).status).toBe(200);
    for (const t of ["profile_private", "user_preferences", "points_ledger", "notifications"]) expect((await srv.db.one(`select count(*)::int as n from ${t} where user_id = $1`, [id]))!.n).toBe(0);
  });
});

describe("verified results", () => {
  const winXo = (seed: number) => playInstantly(xo, seed, 1, (s) => (s.turn === s.you && !s.outcome ? [houseMove(s.board, s.you, 3, new Rng(1))] : null));
  it("records the score the server calculates, and only once", async () => {
    const c = await new Client().login("player1@lush.test");
    const s = (await c.post("/play/xo-clash/start", { difficulty: 1 })).data;
    const run = winXo(s.seed);
    await srv.db.run("update matches set started_at = now() - interval '2 minutes' where id = $1", [s.matchId]); // stand-in for real time passing
    const before = (await c.get("/auth/me")).data.points;
    const r = await c.post(`/play/matches/${s.matchId}/finish`, { log: run.log, score: 999_999 });
    expect(r.status).toBe(200);
    expect(r.data).toMatchObject({ score: run.score, saved: true });
    expect((await c.get("/auth/me")).data.points).toBe(before + r.data.pointsEarned);
    expect((await c.post(`/play/matches/${s.matchId}/finish`, { log: run.log })).data.code).toBe("alreadyFinished");
  });
  it("rejects a game finished faster than real time and flags it", async () => {
    const c = await new Client().login("player2@lush.test");
    const s = (await c.post("/play/memory-clash/start", { difficulty: 1 })).data;
    const run = playInstantly(memory, s.seed, 1, () => null); // waits out the 90 second clock instantly
    expect((await c.post(`/play/matches/${s.matchId}/finish`, { log: run.log })).data.code).toBe("invalidReplay");
    expect((await srv.db.one("select rule from anti_cheat_flags where match_id = $1", [s.matchId]))!.rule).toBe("clock_speed");
  });
  it("rejects malformed logs, unfinished games and other people's matches", async () => {
    const a = await new Client().login("player2@lush.test");
    const b = await new Client().login("player3@lush.test");
    const s = (await a.post("/play/memory-clash/start", { difficulty: 1 })).data;
    expect((await a.post(`/play/matches/${s.matchId}/finish`, { log: [[50, 1], [2, 1]] })).data.code).toBe("invalidReplay");
    expect((await b.post(`/play/matches/${s.matchId}/finish`, { log: [] })).status).toBe(404);
    expect((await a.post("/play/lush-hunt/start")).status).toBe(404);
  });
  it("cannot be edited or deleted, even directly in the database", async () => {
    await expect(srv.db.run("update match_results set score = 1")).rejects.toThrow(/append-only/);
    await expect(srv.db.run("delete from points_ledger")).rejects.toThrow(/append-only/);
    await expect(srv.db.run("update audit_logs set reason = 'x'")).resolves.toBeDefined(); // no rows yet
  });
  it("keeps every balance equal to its ledger", async () => {
    expect(await srv.db.many("select a.user_id from points_accounts a left join points_ledger l on l.user_id = a.user_id group by a.user_id, a.balance having a.balance <> coalesce(sum(l.amount), 0)")).toEqual([]);
  });
});

describe("play limits", () => {
  it("a break blocks play and cannot be shortened", async () => {
    const c = await new Client().login("player3@lush.test");
    const week = (await c.post("/account/limits/break", { kind: "week" })).data.breakUntil;
    expect((await c.post("/account/limits/break", { kind: "day" })).data.breakUntil).toBe(week);
    expect((await c.post("/play/xo-clash/start")).data.code).toBe("onBreak");
    await srv.db.run("delete from responsible_limits");
  });
});

describe("membership", () => {
  it("upgrades at once, schedules downgrades, and gates cosmetics on the server", async () => {
    const c = await new Client().login("player1@lush.test");
    expect((await c.post("/account/cosmetics/crest-11/equip")).data.code).toBe("needsElite");
    expect((await c.post("/account/membership/subscribe", { planId: "plus", period: "monthly" })).data.effect).toBe("started");
    expect((await c.post("/account/membership/subscribe", { planId: "elite", period: "annual" })).data.effect).toBe("started");
    expect((await c.post("/account/cosmetics/crest-11/equip")).status).toBe(200);
    expect((await c.post("/account/membership/subscribe", { planId: "plus", period: "monthly" })).data.effect).toBe("scheduled");
    const m = (await c.get("/account/membership")).data;
    expect(m.current).toMatchObject({ plan: "elite", nextPlan: "plus", priceAed: 490 });
    expect(m.invoices.every((i: any) => i.status === "sandbox_paid")).toBe(true);
    await srv.db.run("update subscriptions set renews_at = now() - interval '1 minute' where id = $1", [m.current.id]);
    expect((await c.get("/account/membership")).data.current.plan).toBe("plus");
  });
});

describe("social and support", () => {
  it("friend requests, blocking and search respect each other", async () => {
    const a = new Client(); const b = new Client();
    await a.post("/auth/register", register({ email: "s1@lush.test", username: "social_one" }));
    await b.post("/auth/register", register({ email: "s2@lush.test", username: "social_two" }));
    expect((await a.post("/social/requests/social_two")).status).toBe(200);
    const req = (await b.get("/social/friends")).data.incoming[0];
    expect((await a.post(`/social/requests/${req.requestId}/accept`)).status).toBe(404); // the sender cannot accept
    expect((await b.post(`/social/requests/${req.requestId}/accept`)).data.friends).toBe(true);
    const bId = (await b.get("/auth/me")).data.id;
    await a.put(`/social/blocks/${bId}`);
    expect((await a.get("/social/friends")).data.friends).toHaveLength(0);
    expect((await b.get("/social/search?q=social_one")).data).toHaveLength(0);
    expect((await b.get("/social/players/social_one")).status).toBe(404);
  });
  it("tickets are private to their owner and staff notes stay internal", async () => {
    const p = await new Client().login("player1@lush.test");
    const other = await new Client().login("player2@lush.test");
    const s = await new Client().login("support@lush.test", true);
    const t = (await p.post("/support/tickets", { category: "technical", subject: "Button missing", body: "The play button is missing on my phone." })).data;
    expect((await other.get(`/support/tickets/${t.id}`)).status).toBe(404);
    await s.post(`/admin/tickets/${t.id}/reply`, { body: "internal remark", internal: true });
    await s.post(`/admin/tickets/${t.id}/reply`, { body: "Thanks, we are looking into it." });
    const msgs = (await p.get(`/support/tickets/${t.id}`)).data.messages;
    expect(msgs.map((m: any) => m.body)).toEqual(["The play button is missing on my phone.", "Thanks, we are looking into it."]);
  });
});

describe("administration", () => {
  /** One sign-in per member of staff: the limit on sign-in attempts stays on during tests. */
  const signedIn = new Map<string, Promise<Client>>();
  const as = (who: string) => { if (!signedIn.has(who)) signedIn.set(who, new Client().login(`${who}@lush.test`, true)); return signedIn.get(who)!; };
  it("keeps players out and enforces each role on the server", async () => {
    expect((await new Client().post("/admin/auth/login", { email: "player1@lush.test", password: demoPassword })).data.code).toBe("notStaff");
    const player = await new Client().login("player1@lush.test");
    expect((await player.get("/admin/resources/users/rows")).status).toBe(401);
    const support = await as("support");
    expect((await support.get("/admin/resources/users/rows")).status).toBe(200);
    expect((await support.get("/admin/resources/expenses/rows")).status).toBe(403);
    expect((await support.put("/admin/settings/min_age", { value: 13 })).status).toBe(403);
    expect((await support.post("/admin/resources/users/actions/suspend", { ids: ["x"], reason: "testing" })).status).toBe(403);
    const auditor = await as("auditor");
    expect((await auditor.get("/admin/resources/expenses/rows")).status).toBe(200);
    expect((await auditor.post("/admin/resources/expenses/rows", {})).status).toBe(403);
  });
  it("serves every module without a server error, with sorting, search and export", async () => {
    const { ADMIN_MODULES } = await import("@lush/types");
    const { byKey } = await import("../../apps/api/src/admin/registry");
    const a = await as("admin");
    const special: Record<string, string> = { dashboard: "/admin/analytics/overview", user_analytics: "/admin/analytics/users", game_analytics: "/admin/analytics/games", revenue: "/admin/analytics/revenue", pnl: "/admin/analytics/pnl", compliance: "/admin/analytics/compliance", rooms: "/admin/rooms", roles: "/admin/roles", health: "/admin/health", settings: "/admin/settings" };
    expect(ADMIN_MODULES).toHaveLength(42);
    for (const m of ADMIN_MODULES) {
      if (special[m.key]) { expect((await a.get(special[m.key]!)).status, m.key).toBe(200); continue; }
      const def = (await a.get(`/admin/resources/${m.key}`)).data;
      expect(byKey.has(m.key), m.key).toBe(true);
      for (const col of def.columns.filter((c: any) => c.sortable)) expect((await a.get(`/admin/resources/${m.key}/rows?sort=-${col.key}&size=5`)).status, `${m.key} sort ${col.key}`).toBe(200);
      for (const col of def.columns.filter((c: any) => c.filter)) expect((await a.get(`/admin/resources/${m.key}/rows?f_${col.key}=${col.filter[0].value}`)).status, `${m.key} filter ${col.key}`).toBe(200);
      expect((await a.get(`/admin/resources/${m.key}/rows?q=a'%25&from=2026-01-01&to=2030-01-01`)).status, `${m.key} search`).toBe(200);
      expect((await a.get(`/admin/resources/${m.key}/export`)).headers.get("content-type"), m.key).toMatch(/csv/);
    }
  });
  it("audits changes, needs reasons, and refuses to publish a game without an engine", async () => {
    const a = await as("admin");
    expect((await a.post("/admin/resources/games/actions/publish", { ids: ["lush-hunt"] })).data.code).toBe("noEngine");
    await expect(srv.db.run("update games set status = 'published' where id = 'lush-hunt'")).rejects.toThrow(/only_built_games_go_live/);
    expect((await a.post("/admin/resources/games/actions/maintenance", { ids: ["xo-clash"] })).data.code).toBe("reason");
    expect((await a.post("/admin/resources/games/actions/maintenance", { ids: ["xo-clash"], reason: "Checking a report" })).status).toBe(200);
    const p = await new Client().login("player1@lush.test");
    expect((await p.post("/play/xo-clash/start")).data.code).toBe("gameMaintenance");
    await a.post("/admin/resources/games/actions/publish", { ids: ["xo-clash"] });
    const log = (await a.get("/admin/resources/audit/rows?q=maintenance")).data.rows[0];
    expect(log).toMatchObject({ actor: "arena_admin", action: "maintenance", entity_id: "xo-clash", reason: "Checking a report" });
    // The same entries on the record itself, newest first, and only for people who may read the audit log.
    const history = await a.get("/admin/resources/games/rows/xo-clash/history");
    expect(history.data.map((x: any) => x.action)).toEqual(["publish", "maintenance"]);
    expect(history.data[1]).toMatchObject({ actor: "arena_admin", reason: "Checking a report" });
    const support = await as("support");
    expect((await support.get("/admin/resources/users/rows/xo-clash/history")).status).toBe(403); // may open Users, may not read the log
    const finance = await as("finance");
    expect((await finance.get("/admin/resources/games/rows/xo-clash/history")).status).toBe(403); // may not open Games
  });
  it("counts waiting work only for modules the person may open, and compares with the period before", async () => {
    const all = (await (await as("admin")).get("/admin/analytics/overview?from=2026-01-01&to=2026-01-31")).data;
    expect(Object.keys(all.waiting).sort()).toEqual(["anti_cheat", "reports", "results", "support", "verifications"]);
    expect(Object.keys(all.period).sort()).toEqual(["beforeActive", "beforeMatches", "beforeRegistrations", "nowActive", "nowMatches", "nowRegistrations"]);
    const some = (await (await as("finance")).get("/admin/analytics/overview")).data;
    expect(some.waiting).toEqual({});
    // The bars by game add up to the number of finished matches above them.
    expect(some.games.reduce((a: number, g: any) => a + g.matches, 0)).toBe(some.period.nowMatches);
  });
  it("never shows a return rate for days that have not passed yet", async () => {
    for (const c of (await (await as("admin")).get("/admin/analytics/users")).data.cohorts) {
      expect(c.size).toBeGreaterThanOrEqual(c.n1); expect(c.n1).toBeGreaterThanOrEqual(c.n7); expect(c.n7).toBeGreaterThanOrEqual(c.n14);
      for (const n of [1, 7, 14]) expect(c[`n${n}`]).toBeGreaterThanOrEqual(c[`d${n}`]);
    }
    await expect(srv.db.run("delete from audit_logs")).rejects.toThrow(/append-only/);
  });
  it("needs a second person to exclude a result", async () => {
    const a = await as("admin");
    const id = (await a.get("/admin/resources/results/rows?size=5")).data.rows[0]._id;
    await a.post("/admin/resources/results/actions/review", { ids: [id], reason: "Looks unusual" });
    expect((await a.post("/admin/resources/results/actions/exclude", { ids: [id], reason: "Deciding alone" })).data.code).toBe("fourEyes");
  });
  it("creates, edits and deletes records, and reports field errors", async () => {
    const a = await as("admin");
    expect((await a.post("/admin/resources/expenses/rows", { category: "hosting" })).data.fields).toHaveProperty("description");
    const id = (await a.post("/admin/resources/expenses/rows", { category: "hosting", description: "Test", amount_aed: 12.5, incurred_on: "2026-12-01" })).data.id;
    expect((await a.req("PATCH", `/admin/resources/expenses/rows/${id}`, { amount_aed: 20 })).status).toBe(200);
    expect((await a.get(`/admin/resources/expenses/rows/${id}`)).data).toMatchObject({ amount_aed: 20, incurred_on: "2026-12-01" });
    expect((await a.req("DELETE", `/admin/resources/expenses/rows/${id}`)).status).toBe(200);
  });
});

describe("row level security", () => {
  const as = (role: string, sub: string | null, sql: string) => srv.db.tx(async () => {
    await srv.db.run("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(sub ? { sub } : {})]);
    await srv.db.run(`set local role ${role}`);
    return srv.db.many(sql);
  });
  it("every public table has it enabled", async () => {
    expect(await srv.db.many("select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity")).toEqual([]);
  });
  it("anonymous visitors see the catalogue and nothing personal", async () => {
    expect((await as("anon", null, "select id from games")).length).toBeGreaterThan(15);
    for (const t of ["profiles", "points_ledger", "audit_logs", "support_tickets", "email_outbox"]) await expect(as("anon", null, `select * from ${t}`)).rejects.toThrow(/permission denied/);
  });
  it("players see only their own rows and cannot write results or points", async () => {
    const me = (await srv.db.one("select id from profiles where username = 'zayd_vex'"))!.id;
    const rows = await as("authenticated", me, "select distinct user_id from points_ledger");
    expect(rows).toEqual([{ user_id: me }]);
    expect(await as("authenticated", me, "select id from profiles")).toEqual([{ id: me }]);
    await expect(as("authenticated", me, `insert into points_accounts (user_id, balance) values ('${me}', 1)`)).rejects.toThrow(/permission denied/);
    await expect(as("authenticated", me, "select * from user_roles")).rejects.toThrow(/permission denied/);
  });
});
