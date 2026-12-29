import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { totp } from "../../apps/api/src/auth/crypto";
import { VISITOR } from "@lush/types/visitor";
import { boot, Client, demoPassword } from "./helpers";

/** Online, but with both codes optional, as for a review without real emails: STAFF_TWO_STEP=optional and EMAIL_CODE=optional. */
const secret = randomBytes(32).toString("base64url");
let srv: Awaited<ReturnType<typeof boot>>;
let config: { staffTwoStep: boolean; emailCode: boolean };
beforeAll(async () => {
  srv = await boot(undefined, { visitorSecret: secret, staffTwoStep: false, emailCode: false });
  ({ config } = await import("../../apps/api/src/config")); // only after boot, which first points everything at a throwaway database
});
afterAll(() => srv.close());
let last = 0;
const from = () => new Client({ [VISITOR.key]: secret, [VISITOR.address]: `203.0.113.${++last}` });
const enter = (c: Client, who: string, password = demoPassword) => c.post("/admin/auth/login", { email: `${who}@lush.test`, password });
const room = { gameId: "xo-clash", visibility: "public", capacity: 2, difficulty: 2 };
const step = () => Math.floor(Date.now() / 30_000);

describe("optional codes", () => {
  it("open the portal with a password, to staff only", async () => {
    const c = from(), r = await enter(c, "support");
    expect([r.status, r.data]).toEqual([200, {}]);
    expect((await c.get("/admin/auth/me")).data).toMatchObject({ username: "arena_support", twoFactor: false, twoFactorLocked: false });
    expect((await enter(from(), "support", "wrong")).status).toBe(401);
    expect((await enter(from(), "player1")).data.code).toBe("notStaff");
    expect((await from().get("/admin/resources/users/rows")).status).toBe(401);
    expect((await new Client().post("/admin/auth/login", {})).data.code).toBe("direct"); // still nothing without the website's key
  });
  it("still ask whoever has an authenticator app connected", async () => {
    const c = await from().login("admin@lush.test"), { secret: key } = (await c.post("/auth/2fa/begin")).data;
    expect((await c.post("/auth/2fa/enable", { code: totp(key, step()) })).status).toBe(200);
    const p = from(), r = await enter(p, "admin");
    expect(Object.keys(r.data)).toEqual(["challenge"]);
    expect(p.cookie).toBe("");
    expect((await p.post("/admin/auth/login/2fa", { challenge: r.data.challenge, code: totp(key, step()) })).status).toBe(200);
    expect((await p.get("/admin/health")).data.codes).toEqual({ staff: false, email: false });
  });
  it("lock again after five wrong passwords", async () => {
    for (let i = 0; i < 5; i++) expect((await enter(from(), "finance", "wrong")).status).toBe(401);
    expect((await enter(from(), "finance")).data.code).toBe("locked");
  });
  it("let a new player into rooms, without calling the email confirmed", async () => {
    const c = from(), name = "review_guest";
    expect((await c.get("/auth/options")).data.emailCodeOptional).toBe(true);
    const r = await c.post("/auth/register", { email: "review@example.com", password: "Review-pass-2026!", username: name, displayName: "Review Guest", country: "AE", dateOfBirth: "1990-01-01", acceptTerms: true, acceptPrivacy: true, marketing: false, locale: "en" });
    expect(r.data).toEqual({ ok: true });
    expect((await c.get("/auth/me")).data).toMatchObject({ username: name, emailVerified: false, emailCodeOptional: true });
    const s = c.socket(); await s.until(() => s.io.connected);
    expect((await s.call("room:create", room)).ok).toBe(true);
    await s.call("room:leave");
    config.emailCode = true; // the review is over
    expect(await s.call("room:create", room)).toMatchObject({ ok: false });
    expect((await c.get("/auth/me")).data.emailCodeOptional).toBe(false);
    config.emailCode = false; s.io.disconnect();
  });
  it("end password-only portal sessions as soon as the rule is back", async () => {
    const c = from(); await enter(c, "auditor");
    expect((await c.get("/admin/auth/me")).data.username).toBe("arena_auditor");
    config.staffTwoStep = true;
    expect((await c.get("/admin/auth/me")).data).toBe("");
    expect((await enter(from(), "auditor")).data.setup.secret).toBeTruthy();
    config.staffTwoStep = false;
  });
});
