import { isIP } from "node:net";
import { Logger } from "@nestjs/common";
import { ApiError, badRequest, limit } from "../common/http";
import type { Db } from "../db/database";
import { hashPassword, sha256, sixDigits, verifyPassword } from "./crypto";

export type CodeKind = "verify_email" | "reset_password";
export interface Account { id: string; email: string }

/**
 * Who owns passwords and email codes. AuthService keeps everything else (profiles, sessions, two-step sign-in,
 * lockouts, audit), so the two providers behave the same to the rest of the app. See docs/adr/0002-local-auth.md.
 */
export abstract class Identity {
  /** True when accounts are saved by another service, outside our transactions. */
  readonly remote: boolean = false;
  /** `confirmed` is for the demo command only: there no email is sent, so no code could arrive. */
  abstract create(email: string, password: string, ip: string, confirmed?: boolean): Promise<string>;
  /** Pass null when no account matched, so a wrong email takes as long as a wrong password where we control it. */
  abstract check(account: Account | null, password: string, ip: string): Promise<boolean>;
  abstract setPassword(id: string, password: string): Promise<void>;
  /** Returns the code. The caller sends it with our own bilingual email. */
  abstract issueCode(account: Account, kind: CodeKind): Promise<string>;
  /** Throws badCode unless the code is right, unused and in time. */
  abstract useCode(account: Account, kind: CodeKind, code: string, ip: string): Promise<void>;
  abstract remove(id: string): Promise<void>;
}
const wrongCode = () => badRequest("badCode", "That code is not right or has expired.");

const DUMMY = hashPassword("timing-equaliser-1");
/** Accounts kept in the app's own database: scrypt hashes and hashed one-time codes. */
export class LocalIdentity extends Identity {
  constructor(private readonly db: Db) { super(); }
  async create(email: string, password: string, _ip = "", confirmed = false) { return (await this.db.one("insert into auth.users (email, encrypted_password, email_confirmed_at) values ($1,$2, case when $3::boolean then now() end) returning id", [email, await hashPassword(password), confirmed]))!.id as string; }
  async check(a: Account | null, password: string) {
    const u = a && (await this.db.one("select encrypted_password as h from auth.users where id = $1", [a.id]));
    return (await verifyPassword(password, u?.h ?? (await DUMMY))) && Boolean(u);
  }
  async setPassword(id: string, password: string) { await this.db.run("update auth.users set encrypted_password = $2 where id = $1", [id, await hashPassword(password)]); }
  async issueCode(a: Account, kind: CodeKind) {
    const code = sixDigits();
    await this.db.run("update app_auth.one_time_codes set used_at = now() where user_id = $1 and kind = $2 and used_at is null", [a.id, kind]);
    await this.db.run("insert into app_auth.one_time_codes (user_id, kind, code_hash, expires_at) values ($1,$2,$3, now() + interval '30 minutes')", [a.id, kind, sha256(`${a.id}:${code}`)]);
    return code;
  }
  async useCode(a: Account, kind: CodeKind, code: string) {
    const r = await this.db.one("update app_auth.one_time_codes set attempts = attempts + 1 where user_id = $1 and kind = $2 and used_at is null and expires_at > now() and attempts < 5 returning id, code_hash", [a.id, kind]);
    if (!r || r.code_hash !== sha256(`${a.id}:${code}`)) throw wrongCode();
    await this.db.run("update app_auth.one_time_codes set used_at = now() where id = $1", [r.id]);
    if (kind === "verify_email") await this.db.run("update auth.users set email_confirmed_at = now() where id = $1", [a.id]);
  }
  async remove(id: string) { await this.db.run("delete from auth.users where id = $1", [id]); }
}

interface Reply { ok: boolean; status: number; code: string; body: any }
/**
 * Accounts in a Supabase project. Only this server talks to Supabase Auth, with the secret key; the browser
 * keeps using our HttpOnly cookie and never sees a Supabase token.
 */
export class SupabaseIdentity extends Identity {
  override readonly remote = true;
  private readonly log = new Logger("SupabaseAuth");
  constructor(private readonly project: { url: string; secretKey: string }) { super(); }

  private async call(method: string, path: string, body?: object, ip?: string): Promise<Reply> {
    let r: Response;
    try {
      r = await fetch(`${this.project.url}/auth/v1${path}`, {
        method, body: body && JSON.stringify(body), signal: AbortSignal.timeout(12_000),
        // The forwarded address counts limits per player. It takes effect once "IP address forwarding" is on in the project.
        headers: { apikey: this.project.secretKey, "content-type": "application/json", ...(ip && isIP(ip) ? { "sb-forwarded-for": ip } : {}) },
      });
    } catch (e) { return this.down(`${method} ${path}: ${(e as Error).message}`); }
    const data: any = await r.json().catch(() => null);
    const code = String(data?.error_code ?? data?.code ?? "");
    if (r.status === 429) throw new ApiError(429, "tooMany", "Too many attempts. Wait a moment and try again.");
    if (r.status === 401) return this.down("Supabase refused SUPABASE_SECRET_KEY. Copy a secret key again from Settings, API Keys, and check it belongs to this project.");
    if (r.status >= 500) return this.down(`${method} ${path}: ${r.status} ${code} ${data?.msg ?? data?.message ?? ""}`);
    return { ok: r.ok, status: r.status, code, body: data };
  }
  private down(detail: string): never { this.log.error(detail); throw Object.assign(new ApiError(503, "authDown", "Sign-in is not available right now. Try again in a minute."), { reason: detail }); /* reason is for supabase:check only; the error filter never sends it */ }
  private odd(what: string, r: Reply): never { return this.down(`${what}: ${r.status} ${r.code} ${r.body?.msg ?? ""}`); }
  private passwordRule(field: string) { return new ApiError(422, "validation", "Check the highlighted fields.", { fields: { password: field } }); }
  /** Supabase stores passwords with bcrypt, which reads at most 72 bytes (36 Arabic letters). */
  private fits(password: string) { if (Buffer.byteLength(password) > 72) throw this.passwordRule("tooLong"); }

  async create(email: string, password: string, ip: string, confirmed = false) {
    this.fits(password);
    const r = await this.call("POST", "/admin/users", { email, password, ...(confirmed && { email_confirm: true }) }, ip);
    if (r.ok) return r.body.id as string;
    if (r.code === "email_exists" || r.code === "user_already_exists") throw new ApiError(409, "emailTaken", "An account with this email already exists.", { fields: { email: "emailTaken" } });
    if (r.code === "weak_password") throw this.passwordRule("passwordWeak");
    if (r.code === "validation_failed" || r.code === "email_address_invalid") throw new ApiError(422, "validation", "Check the highlighted fields.", { fields: { email: "email" } });
    return this.odd("create account", r);
  }
  async check(a: Account | null, password: string, ip: string) {
    if (!a || Buffer.byteLength(password) > 72) return false;
    const r = await this.call("POST", "/token?grant_type=password", { email: a.email, password }, ip);
    if (r.ok) { // we keep our own session, so the one Supabase just opened is closed again
      void fetch(`${this.project.url}/auth/v1/logout?scope=local`, { method: "POST", headers: { apikey: this.project.secretKey, authorization: `Bearer ${r.body.access_token}` }, signal: AbortSignal.timeout(12_000) }).catch(() => undefined);
      return r.body.user?.id === a.id;
    }
    // Supabase answers this only after the password matched. Players may sign in before confirming; multiplayer still waits for it.
    if (r.code === "email_not_confirmed") return true;
    if (r.code === "invalid_credentials" || r.code === "user_banned") return false;
    return this.odd("check password", r);
  }
  async setPassword(id: string, password: string) {
    this.fits(password);
    const r = await this.call("PUT", `/admin/users/${id}`, { password });
    if (r.code === "weak_password" || r.code === "same_password") throw this.passwordRule("passwordWeak");
    if (!r.ok) this.odd("set password", r);
  }
  async issueCode(a: Account, kind: CodeKind) {
    // "signup", not "magiclink": confirming through a magic link makes Supabase erase the password the player just chose.
    const r = await this.call("POST", "/admin/generate_link", { type: kind === "verify_email" ? "signup" : "recovery", email: a.email });
    if (r.code === "email_exists") throw badRequest("alreadyVerified", "This email is already confirmed.");
    const otp = r.body?.email_otp;
    if (!r.ok || !otp) return this.odd("create code", r);
    if (!/^\d{6}$/.test(otp)) return this.down(`The project sends ${String(otp).length}-digit codes and this app expects 6. Set Email OTP length to 6 under Authentication, Sign In / Providers, Email.`);
    return otp as string;
  }
  async useCode(a: Account, kind: CodeKind, code: string, ip: string) {
    limit(`code-try:${kind}:${a.id}`, 10, 1_800_000);
    const r = await this.call("POST", "/verify", { type: kind === "verify_email" ? "signup" : "recovery", email: a.email, token: code }, ip);
    if (r.ok) return;
    if (r.code === "otp_expired" || r.code === "validation_failed" || r.status === 403) throw wrongCode();
    this.odd("check code", r);
  }
  async remove(id: string) { const r = await this.call("DELETE", `/admin/users/${id}`); if (!r.ok && r.status !== 404) this.odd("delete account", r); }
}
