import { readFileSync } from "node:fs";
import pg from "pg";
import { io, type Socket } from "socket.io-client";
import { Runner, type Difficulty, type GameLogic } from "@lush/game-sdk";
import { demoAccounts } from "../../supabase/seed/demo";

/** Set TEST_DATABASE_URL to a throwaway PostgreSQL server to run these tests on it, with --no-file-parallelism. Each file makes its own database there. */
const server = process.env.TEST_DATABASE_URL;
Object.assign(process.env, { LUSH_DB: server ? "" : "memory", DATABASE_URL: "", SUPABASE_URL: "", SUPABASE_SECRET_KEY: "", SEED_DEMO_DATA: "true", NODE_ENV: "test", WEB_ORIGIN: "http://localhost:3000", ADMIN_ORIGIN: "http://localhost:3001" });
export const demoPassword = demoAccounts[0]!.password;
let base = "";
export async function boot(prepare?: () => void, over: object = {}) {
  if (server) {
    const name = `lush_test_${Date.now()}_${Math.floor(Math.random() * 1e6)}`, admin = new pg.Client(server), url = new URL(server);
    await admin.connect(); await admin.query(`create database ${name}`); await admin.end();
    url.pathname = name; process.env.DATABASE_URL = url.href;
    if ("supabase" in over) { const c = new pg.Client(url.href); await c.connect(); await c.query(readFileSync("supabase/local/0000_supabase_shim.sql", "utf8")); await c.end(); } // a real project comes with these; the API must not make them
  }
  Object.assign((await import("../../apps/api/src/config")).config, { ...(server && { databaseUrl: process.env.DATABASE_URL }), ...over }); prepare?.();
  const { createApp } = await import("../../apps/api/src/server");
  const { Db } = await import("../../apps/api/src/db/database");
  const { app } = await createApp();
  await app.listen(0);
  base = `http://localhost:${(app.getHttpServer().address() as { port: number }).port}`;
  return { app, db: app.get(Db) as InstanceType<typeof Db>, close: async () => { await app.close(); } };
}
export const address = () => base;
export class Client {
  cookie = "";
  constructor(/** Sent with every request, for example the headers a website adds. */ readonly headers: Record<string, string> = {}) {}
  async req(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
    const r = await fetch(base + path, { method, headers: { "content-type": "application/json", "x-lush-client": "test", cookie: this.cookie, ...this.headers, ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
    for (const c of r.headers.getSetCookie()) this.cookie = c.split(";")[0]!;
    const text = await r.text();
    let data: any = text;
    try { data = JSON.parse(text); } catch { /* csv */ }
    return { status: r.status, data, headers: r.headers };
  }
  get(p: string) { return this.req("GET", p); }
  post(p: string, b: unknown = {}) { return this.req("POST", p, b); }
  put(p: string, b: unknown = {}) { return this.req("PUT", p, b); }
  async login(email: string, admin = false) { const r = await this.post(`${admin ? "/admin" : ""}/auth/login`, { email, password: demoPassword }); if (r.status !== 200) throw new Error(JSON.stringify(r.data)); return this; }
  async ticket() { return (await this.post("/auth/live-ticket")).data.ticket as string; }
  /** Connects the way the website does: with a ticket, and without the cookie. */
  socket() { return new Sock(io(base, { auth: (send) => { void this.ticket().then((ticket) => send({ ticket })); }, transports: ["websocket"], forceNew: true })); }
}
export class Sock {
  room: any = null;
  events: [string, any][] = [];
  constructor(readonly io: Socket) { io.on("room:state", (r) => (this.room = r)); io.onAny((e, d) => this.events.push([e, d])); }
  call(e: string, d: unknown = {}): Promise<any> { return this.io.timeout(5000).emitWithAck(e, d); }
  async until(fn: () => unknown, ms = 12_000) { const end = Date.now() + ms; while (!fn()) { if (Date.now() > end) throw new Error(`timeout: ${fn}`); await new Promise((r) => setTimeout(r, 20)); } }
}
/** Plays to the end without real time passing. Useful for logic, and exactly what a speed-hacked client would send. */
export function playInstantly(logic: GameLogic<any>, seed: number, d: Difficulty, act: (s: any, t: number) => number[] | null) {
  const run = new Runner(logic, seed, d);
  run.start(0);
  for (let ms = 0; !run.finished; ms += 1000 / logic.hz) { run.advanceTo(ms); const a = act(run.state, run.tick); if (a) run.input(ms, ...a); }
  return run;
}
export const register = (over: object = {}) => ({ email: "new@lush.test", password: "correct horse 42", username: "new_player", displayName: "New Player", country: "AE", dateOfBirth: "1995-04-02", acceptTerms: true, acceptPrivacy: true, ...over });
