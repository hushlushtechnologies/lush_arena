import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { randomInt, randomUUID } from "node:crypto";
import type { Db } from "../../apps/api/src/db/database";

/**
 * A stand-in for the six Supabase Auth calls we use, written from the rules in supabase/auth (internal/api).
 * It keeps the traps: wrong keys are refused, unconfirmed sign-ins answer email_not_confirmed only after the password
 * matched, codes work once, and confirming through a magic link erases the password. It is not Supabase:
 * "npm run supabase:check" runs the same steps against the real project.
 */
export async function fakeSupabase(getDb: () => Db) {
  const key = "sb_secret_test_only";
  const pw = new Map<string, string | null>(), codes = new Map<string, string>(); // `${userId}:${column}` -> code
  const seen: { path: string; ip?: string }[] = [];
  let broken = false;
  const find = (email: string) => getDb().one("select id, email, email_confirmed_at as ok from auth.users where lower(email) = lower($1)", [email]);
  const server = createServer(async (req, res) => {
    const send = (status: number, body: object) => { res.writeHead(status, { "content-type": "application/json" }); res.end(JSON.stringify(body)); };
    const no = (status: number, error_code: string) => send(status, { code: status, error_code, msg: error_code });
    let raw = ""; for await (const c of req) raw += c;
    const d = raw ? JSON.parse(raw) : {}, path = `${req.method} ${req.url!.replace("/auth/v1", "")}`;
    seen.push({ path, ip: req.headers["sb-forwarded-for"] as string | undefined });
    if (broken) return no(503, "unexpected_failure");
    if (req.headers.apikey !== key) return no(401, "bad_jwt");
    const id = /\/admin\/users\/([\w-]+)/.exec(req.url!)?.[1];
    if (path === "POST /admin/users") {
      if (await find(d.email)) return no(422, "email_exists");
      if (/^password/i.test(d.password)) return no(422, "weak_password");
      const u = { id: randomUUID(), email: d.email };
      await getDb().run("insert into auth.users (id, email, encrypted_password, email_confirmed_at) values ($1,$2,'kept by supabase', case when $3::boolean then now() end)", [u.id, u.email, d.email_confirm === true]);
      pw.set(u.id, d.password);
      return send(200, u);
    }
    if (req.method === "PUT" && id) { pw.set(id, d.password); return send(200, { id }); }
    if (req.method === "DELETE" && id) { await getDb().run("delete from auth.users where id = $1", [id]); return send(200, {}); }
    if (path === "POST /admin/generate_link") {
      const u = await find(d.email);
      if (!u) return no(404, "user_not_found");
      if (d.type === "signup" && u.ok) return no(422, "email_exists");
      const email_otp = String(randomInt(100_000, 1_000_000));
      codes.set(`${u.id}:${d.type === "signup" ? "confirmation" : "recovery"}`, email_otp);
      return send(200, { id: u.id, email_otp });
    }
    if (path === "POST /verify") {
      const u = await find(d.email), slot = `${u?.id}:${d.type === "signup" ? "confirmation" : "recovery"}`;
      if (!u || !codes.has(slot) || codes.get(slot) !== d.token) return no(403, "otp_expired");
      codes.delete(slot);
      if (d.type !== "signup" && !u.ok) pw.set(u.id, null);
      await getDb().run("update auth.users set email_confirmed_at = coalesce(email_confirmed_at, now()) where id = $1", [u.id]);
      return send(200, { access_token: "t", user: { id: u.id } });
    }
    if (path === "POST /token?grant_type=password") {
      const u = await find(d.email);
      if (!u || !pw.get(u.id) || pw.get(u.id) !== d.password) return no(400, "invalid_credentials");
      return u.ok ? send(200, { access_token: "t", user: { id: u.id } }) : no(400, "email_not_confirmed");
    }
    if (req.url!.includes("/logout")) { res.writeHead(204); return res.end(); }
    no(404, "not_found");
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  return { url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, key, seen, passwords: pw, setBroken: (b: boolean) => { broken = b; }, close: () => new Promise((r) => server.close(r)) };
}
