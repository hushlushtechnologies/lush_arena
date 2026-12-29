import { Inject, Injectable, Logger, type CanActivate, type ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Response } from "express";
import type { z } from "zod";
import type { registerSchema } from "@lush/validation";
import { ApiError, badRequest, cookies, forbidden, limit, PERMISSION, PUBLIC, type Req, type SessionUser } from "../common/http";
import { config } from "../config";
import { Db } from "../db/database";
import { Audit, Mailer, Notifier, Points, Settings } from "../services/core";
import { checkTotp, newTotpSecret, sha256, token, totpStep } from "./crypto";
import { Identity, type CodeKind } from "./identity";
import { addProfile } from "./profile";
import { LiveTickets } from "./tickets";

export type Audience = "web" | "admin";
export const COOKIE = { web: "la_session", admin: "la_admin" } as const;
const TTL = { web: 30 * 86_400_000, admin: 12 * 3_600_000 };
interface Client { ip: string; ua: string }

/**
 * Accounts, sessions, lockouts and two-step sign-in. Passwords and email codes belong to Identity, which is either
 * the local provider or Supabase Auth. Sessions are our own HttpOnly cookies in both cases (docs/adr/0002-local-auth.md).
 */
@Injectable()
export class AuthService {
  private readonly log = new Logger("Auth");
  private readonly tickets = new LiveTickets();
  /** The last authenticator code each person signed in with. In memory, like the limits: a code is dead after 90 seconds anyway. */
  private readonly spent = new Map<string, number>();
  constructor(@Inject(Db) private readonly db: Db, @Inject(Identity) private readonly identity: Identity, @Inject(Mailer) private readonly mail: Mailer, @Inject(Audit) private readonly audit: Audit,
    @Inject(Points) private readonly points: Points, @Inject(Settings) private readonly settings: Settings, @Inject(Notifier) private readonly notify: Notifier) {}

  async resolve(cookieHeader: string | undefined, audience: Audience): Promise<SessionUser | null> {
    const raw = cookies(cookieHeader)[COOKIE[audience]];
    return raw ? this.session("token_hash", sha256(raw), audience) : null;
  }
  /** Who a live connection belongs to now. Asked again before anything that matters, because the session may have ended since. */
  live(sessionId: string | null) { return sessionId ? this.session("id", sessionId, "web") : Promise.resolve(null); }
  liveTicket(u: SessionUser | undefined, ip: string) { limit(`ticket:${ip}`, 240, 60_000); return this.tickets.issue(u?.sessionId ?? null); }
  takeTicket(raw: unknown) { return this.tickets.take(raw); }

  private async session(by: "token_hash" | "id", value: string, audience: Audience): Promise<SessionUser | null> {
    const s = await this.db.one(`select s.id as sid, u.id, u.email, u.email_confirmed_at, p.username, p.display_name, p.status, s.last_seen_at,
      array(select ur.role_id from user_roles ur where ur.user_id = u.id) as roles, array(select distinct rp.permission_id from user_roles ur join role_permissions rp on rp.role_id = ur.role_id where ur.user_id = u.id) as permissions,
      exists (select 1 from app_auth.totp t where t.user_id = u.id and t.enabled_at is not null) as two_step from app_auth.sessions s
      join auth.users u on u.id = s.user_id join profiles p on p.id = u.id where s.${by} = $1 and s.audience = $2 and s.revoked_at is null and s.expires_at > now()`, [value, audience]);
    if (!s || s.status !== "active") return null;
    if (audience === "admin" && config.staffTwoStep && !s.two_step) return null; // also ends a portal session from before the rule, or from before a reset
    if (Date.now() - new Date(s.last_seen_at).getTime() > 60_000) {
      await this.db.run("update app_auth.sessions set last_seen_at = now() where id = $1", [s.sid]);
      await this.db.run("update profiles set last_seen_at = now() where id = $1", [s.id]);
    }
    return { id: s.id, sessionId: s.sid, email: s.email, emailVerified: Boolean(s.email_confirmed_at), username: s.username, displayName: s.display_name, roles: s.roles as string[], permissions: new Set(s.permissions as string[]) };
  }

  private async open(res: Response, userId: string, audience: Audience, c: Client) {
    const raw = token();
    await this.db.run("insert into app_auth.sessions (user_id, token_hash, audience, user_agent, ip, expires_at) values ($1,$2,$3,$4,$5,$6)", [userId, sha256(raw), audience, c.ua.slice(0, 200), c.ip, new Date(Date.now() + TTL[audience])]);
    res.cookie(COOKIE[audience], raw, { httpOnly: true, sameSite: "lax", secure: config.production, path: "/", maxAge: TTL[audience] });
  }

  async register(d: z.infer<typeof registerSchema>, res: Response, c: Client) {
    limit(`register:${c.ip}`, 10, 3_600_000);
    if (!(await this.settings.get("registration_open", true))) throw forbidden("registrationClosed", "Registration is paused.");
    const minAge = await this.settings.get("min_age", 18);
    const born = new Date(d.dateOfBirth);
    const cutoff = new Date();
    cutoff.setUTCFullYear(cutoff.getUTCFullYear() - minAge);
    if (born > cutoff) throw new ApiError(403, "tooYoung", `You must be at least ${minAge} to create an account.`, { minAge });
    const region = await this.db.one("select is_available from regions where code = $1", [d.country]);
    if (!region?.is_available) throw forbidden("region", "Nexora Gaming is not available in this country yet.");
    const taken = await this.db.one("select (select 1 from auth.users where lower(email) = $1::text) as e, (select 1 from profiles where lower(username) = lower($2::text)) as u", [d.email, d.username]);
    if (taken?.e) throw new ApiError(409, "emailTaken", "An account with this email already exists.", { fields: { email: "emailTaken" } });
    if (taken?.u) throw new ApiError(409, "usernameTaken", "This username is taken.", { fields: { username: "usernameTaken" } });
    const terms = await this.settings.get("terms_version", "0.1-draft");
    // A remote provider saves the account on its own, so it goes first: no database connection waits for the network.
    const remote = this.identity.remote ? await this.identity.create(d.email, d.password, c.ip) : null;
    const id = await this.db.tx(async () => {
      const u = { id: remote ?? (await this.identity.create(d.email, d.password, c.ip)) };
      await addProfile(this.db, this.points, { ...d, id: u.id, terms, welcome: await this.settings.get("points_welcome", 100) });
      return u.id;
    }).catch(async (e) => { // and if the profile then fails, that account is taken away again
      if (remote) await this.identity.remove(remote).catch((x) => this.log.error(`Account ${remote} was left without a profile: ${x?.message}`));
      throw e;
    });
    await this.audit.security(id, "registered", "info", c.ip, c.ua);
    await this.open(res, id, "web", c);
    await this.sendCode(id, "verify_email").catch((e) => this.log.error(`First code not sent, the player can ask again: ${e?.message}`)); // the account exists by now, so a mail problem must not look like a failed sign-up
  }

  async login(emailAddr: string, pw: string, audience: Audience, res: Response, c: Client): Promise<{ challenge?: string; setup?: { secret: string; uri: string } }> {
    limit(`login:${c.ip}`, 30, 900_000);
    const u = await this.db.one("select u.id, u.email, p.status, t.enabled_at from auth.users u join profiles p on p.id = u.id left join app_auth.totp t on t.user_id = u.id where lower(u.email) = $1", [emailAddr]);
    if (u) {
      const f = await this.db.one("select count(*)::int as n from security_events where user_id = $1 and kind = 'login_failed' and created_at > now() - interval '15 minutes' and created_at > coalesce((select max(created_at) from security_events where user_id = $1 and kind in ('login','password_changed')), '-infinity')", [u.id]);
      if (f!.n >= 5) { await this.audit.security(u.id, "login_locked", "critical", c.ip, c.ua); throw new ApiError(429, "locked", "Too many failed attempts. Try again in 15 minutes or reset your password."); }
    }
    const ok = await this.identity.check(u && { id: u.id, email: u.email }, pw, c.ip);
    if (!u || !ok) { await this.audit.security(u?.id ?? null, "login_failed", "warning", c.ip, c.ua); throw new ApiError(401, "badLogin", "That email and password do not match."); }
    if (u.status === "suspended") throw forbidden("suspended", "This account is suspended. Contact support.");
    if (u.status !== "active") throw forbidden("closed", "This account is closed.");
    if (audience === "admin" && !(await this.db.one("select 1 as x from user_roles where user_id = $1", [u.id]))) throw forbidden("notStaff", "This account does not have staff access.");
    const first = audience === "admin" && config.staffTwoStep && !u.enabled_at; // the password was right, now this person connects an authenticator app
    if (u.enabled_at || first) {
      const challenge = token();
      await this.db.run("insert into app_auth.one_time_codes (user_id, kind, code_hash, expires_at) values ($1,'login_2fa',$2, now() + interval '5 minutes')", [u.id, sha256(challenge)]);
      return first ? { challenge, setup: await this.newSecret(u.id, u.email) } : { challenge };
    }
    await this.finishLogin(u.id, audience, res, c);
    return {};
  }
  async loginSecondStep(challenge: string, code: string, audience: Audience, res: Response, c: Client) {
    const row = await this.db.one("update app_auth.one_time_codes set attempts = attempts + 1 where kind = 'login_2fa' and code_hash = $1 and used_at is null and expires_at > now() and attempts < 5 returning id, user_id", [sha256(challenge)]);
    if (!row) throw new ApiError(401, "codeExpired", "This sign-in expired. Start again.");
    limit(`2fa:${row.user_id}`, 10, 900_000); // a new sign-in gives five new tries, so the person is counted as well
    const t = await this.db.one("select t.secret, t.enabled_at, exists (select 1 from user_roles r where r.user_id = t.user_id) as staff from app_auth.totp t where t.user_id = $1", [row.user_id]);
    if (audience === "admin" && !t?.staff) throw forbidden("notStaff", "This account does not have staff access.");
    if (!t || (!t.enabled_at && audience !== "admin")) throw new ApiError(401, "codeExpired", "This sign-in expired. Start again.");
    const step = totpStep(t.secret, code);
    if (step === null) { await this.audit.security(row.user_id, "2fa_failed", "warning", c.ip, c.ua); throw badRequest("badCode", "That code is not right."); }
    if (step <= (this.spent.get(row.user_id) ?? 0)) throw badRequest("codeUsed", "This code was used already. Wait for the next one in your app.");
    this.spent.set(row.user_id, step);
    await this.db.run("update app_auth.one_time_codes set used_at = now() where id = $1", [row.id]);
    if (!t.enabled_at) { await this.db.run("update app_auth.totp set enabled_at = now() where user_id = $1", [row.user_id]); await this.audit.security(row.user_id, "2fa_enabled", "info", c.ip, c.ua, "admin"); }
    await this.finishLogin(row.user_id, audience, res, c);
  }
  private async finishLogin(id: string, audience: Audience, res: Response, c: Client) {
    await this.open(res, id, audience, c);
    await this.audit.security(id, "login", "info", c.ip, c.ua, audience);
  }
  async logout(u: SessionUser | undefined, audience: Audience, res: Response) {
    if (u) await this.db.run("update app_auth.sessions set revoked_at = now() where id = $1", [u.sessionId]);
    res.clearCookie(COOKIE[audience], { path: "/" });
  }

  async sendCode(userId: string, kind: CodeKind) {
    limit(`code:${kind}:${userId}`, 5, 3_600_000);
    const u = await this.db.one("select u.email, p.display_name, pr.locale from auth.users u join profiles p on p.id = u.id join user_preferences pr on pr.user_id = p.id where u.id = $1", [userId]);
    const code = await this.identity.issueCode({ id: userId, email: u!.email }, kind);
    await this.mail.send(u!.email, kind, u!.locale, { name: u!.display_name, code });
  }
  async verifyEmail(u: SessionUser, code: string, ip: string) { if (!u.emailVerified) await this.identity.useCode(u, "verify_email", code, ip); }
  async forgot(emailAddr: string, ip: string) {
    limit(`forgot:${ip}`, 10, 3_600_000);
    const u = await this.db.one("select u.id from auth.users u join profiles p on p.id = u.id where lower(u.email) = $1 and p.status <> 'closed'", [emailAddr]);
    if (u) await this.sendCode(u.id, "reset_password"); // the reply is identical either way
  }
  async reset(emailAddr: string, code: string, pw: string, c: Client) {
    limit(`reset:${c.ip}`, 20, 3_600_000);
    const u = await this.db.one("select u.id, u.email from auth.users u join profiles p on p.id = u.id where lower(u.email) = $1", [emailAddr]);
    if (!u) throw badRequest("badCode", "That code is not right or has expired.");
    await this.identity.useCode({ id: u.id, email: u.email }, "reset_password", code, c.ip);
    await this.setPassword(u.id, pw, null, c);
  }
  private async setPassword(userId: string, pw: string, keepSession: string | null, c: Client) {
    await this.identity.setPassword(userId, pw);
    await this.db.run("update app_auth.sessions set revoked_at = now() where user_id = $1 and revoked_at is null and ($2::uuid is null or id <> $2::uuid)", [userId, keepSession]);
    await this.audit.security(userId, "password_changed", "info", c.ip, c.ua);
    await this.notify.send(userId, { category: "security", title: "Your password was changed", titleAr: "تم تغيير كلمة المرور", body: "Other devices were signed out. If this was not you, reset your password now.", bodyAr: "تم تسجيل الخروج من الأجهزة الأخرى. إذا لم تكن أنت فأعد تعيين كلمة المرور الآن.", link: "/settings/security" });
  }
  async confirm(u: SessionUser, pw: string, ip = "") {
    limit(`confirm:${u.id}`, 10, 900_000);
    if (!(await this.identity.check(u, pw, ip))) throw new ApiError(400, "wrongPassword", "That password is not right.", { fields: { password: "wrongPassword", current: "wrongPassword" } });
  }
  async changePassword(u: SessionUser, current: string, pw: string, c: Client) { await this.confirm(u, current, c.ip); await this.setPassword(u.id, pw, u.sessionId, c); }

  async beginTotp(u: SessionUser) {
    const has = await this.db.one("select enabled_at from app_auth.totp where user_id = $1", [u.id]);
    if (has?.enabled_at) throw badRequest("already2fa", "Two-step sign-in is already on.");
    return this.newSecret(u.id, u.email);
  }
  private async newSecret(userId: string, email: string) {
    const secret = newTotpSecret();
    await this.db.run("insert into app_auth.totp (user_id, secret) values ($1,$2) on conflict (user_id) do update set secret = excluded.secret, enabled_at = null where app_auth.totp.enabled_at is null", [userId, secret]); // never replaces one that is in use
    return { secret, uri: `otpauth://totp/Nexora%20Gaming:${encodeURIComponent(email)}?secret=${secret}&issuer=Nexora%20Gaming` };
  }
  async enableTotp(u: SessionUser, code: string, c: Client) {
    const t = await this.db.one("select secret from app_auth.totp where user_id = $1 and enabled_at is null", [u.id]);
    if (!t || !checkTotp(t.secret, code)) throw badRequest("badCode", "That code is not right.");
    await this.db.run("update app_auth.totp set enabled_at = now() where user_id = $1", [u.id]);
    await this.audit.security(u.id, "2fa_enabled", "info", c.ip, c.ua);
  }
  async disableTotp(u: SessionUser, pw: string, c: Client) { if (config.staffTwoStep && u.roles.length) throw forbidden("staffTwoStep", "Staff accounts keep two-step sign-in on."); await this.confirm(u, pw, c.ip); await this.db.run("delete from app_auth.totp where user_id = $1", [u.id]); await this.audit.security(u.id, "2fa_disabled", "warning", c.ip, c.ua); }
  sessions(u: SessionUser) { return this.db.many(`select id, audience, user_agent as "userAgent", ip, created_at as "createdAt", last_seen_at as "lastSeenAt", id = $2::uuid as current from app_auth.sessions where user_id = $1 and revoked_at is null and expires_at > now() order by last_seen_at desc`, [u.id, u.sessionId]); }
  revoke(u: SessionUser, id: string) { return this.db.run("update app_auth.sessions set revoked_at = now() where id = $1 and user_id = $2", [id, u.id]); }
  async deleteAccount(u: SessionUser, pw: string, res: Response) {
    await this.confirm(u, pw);
    if (u.roles.length) throw forbidden("staffDelete", "Remove staff roles before deleting this account.");
    await this.identity.remove(u.id); // cascades through every personal table
    res.clearCookie(COOKIE.web, { path: "/" });
  }
}

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(@Inject(AuthService) private readonly auth: AuthService, @Inject(Reflector) private readonly reflector: Reflector) {}
  async canActivate(c: ExecutionContext) {
    if (c.getType() !== "http") return true;
    const req = c.switchToHttp().getRequest<Req>();
    const targets = [c.getHandler(), c.getClass()];
    const audience: Audience = req.path.startsWith("/admin") ? "admin" : "web";
    req.user = (await this.auth.resolve(req.headers.cookie, audience)) ?? undefined;
    if (this.reflector.getAllAndOverride<boolean>(PUBLIC, targets)) return true;
    if (!req.user) throw new ApiError(401, "signIn", "Sign in to continue.");
    const need = this.reflector.getAllAndOverride<string>(PERMISSION, targets);
    if (audience === "admin" && !req.user.roles.length) throw forbidden("notStaff", "Staff only.");
    if (need && !req.user.permissions.has(need)) throw forbidden("permission", `This needs the "${need}" permission.`);
    return true;
  }
}
