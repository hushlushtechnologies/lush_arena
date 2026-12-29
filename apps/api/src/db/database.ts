import { AsyncLocalStorage } from "node:async_hooks";
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import type { Server } from "node:net";
import { config, ROOT } from "../config";
import { SetupError } from "../connection";
import { lockFolder } from "./lock";

export type Row = Record<string, any>;
interface Executor { run(sql: string, params: unknown[]): Promise<{ rows: Row[]; count: number }> }
const asIs = (v: string) => v;
const ROOMS = 724111; // the number of the mark in ownsRooms()
const parsers = { 20: Number, 1700: Number, 1082: asIs };

/**
 * One small interface over embedded Postgres (local default) and a real Postgres/Supabase connection.
 * Queries made inside tx() join the transaction automatically, even from other services, so a nested call
 * can neither deadlock the single embedded connection nor escape the rollback.
 */
export class Db {
  private readonly scope = new AsyncLocalStorage<Executor>();
  private lite?: PGlite;
  private pool?: pg.Pool;
  private lock?: Server;
  private claim?: pg.Client;
  private closing = false;
  engine = "";

  async open(dataDir: string | null = config.dataDir) {
    if (config.databaseUrl) {
      for (const [oid, fn] of Object.entries(parsers)) pg.types.setTypeParser(Number(oid), fn as never);
      this.pool = new pg.Pool({ connectionString: config.databaseUrl, max: config.databasePool, connectionTimeoutMillis: 15_000, ...(config.databaseSsl && { ssl: config.databaseSsl }) });
      this.pool.on("error", (e) => console.error(`Database connection dropped, it will reconnect: ${e.message}`)); // without a listener, one lost idle connection would stop the API
      this.engine = config.supabase ? "Supabase" : "PostgreSQL";
      await this.pool.query("select 1").catch((e) => { throw connectError(e); });
    } else {
      if (dataDir) { this.lock = await lockFolder(dataDir); mkdirSync(dataDir, { recursive: true }); }
      try { this.lite = await PGlite.create({ dataDir: dataDir ?? undefined, parsers }); } catch (e) {
        throw new Error(`The local database in ${dataDir} did not open. Your code is fine: run "npm run db:reset" to rebuild it with fresh demo data (local accounts and matches are lost), or restore a copy of that folder.`, { cause: e });
      }
      this.engine = "Embedded PostgreSQL (PGlite)";
    }
    return this;
  }
  private get root(): Executor {
    if (this.lite) { const l = this.lite; return { run: async (s, p) => { const r = await l.query<Row>(s, p); return { rows: r.rows, count: r.affectedRows ?? r.rows.length }; } }; }
    const p = this.pool!;
    return { run: async (s, a) => { const r = await p.query(s, a); return { rows: r.rows, count: r.rowCount ?? 0 }; } };
  }
  private exec(sql: string, params: unknown[]) { return (this.scope.getStore() ?? this.root).run(sql, params); }
  async many<T extends Row = Row>(sql: string, params: unknown[] = []) { return (await this.exec(sql, params)).rows as T[]; }
  async one<T extends Row = Row>(sql: string, params: unknown[] = []) { return ((await this.exec(sql, params)).rows[0] ?? null) as T | null; }
  async run(sql: string, params: unknown[] = []) { return (await this.exec(sql, params)).count; }

  async tx<T>(fn: () => Promise<T>): Promise<T> {
    if (this.scope.getStore()) return fn();
    if (this.lite) {
      return this.lite.transaction(async (t) => this.scope.run({ run: async (s, p) => { const r = await t.query<Row>(s, p); return { rows: r.rows, count: r.affectedRows ?? r.rows.length }; } }, fn)) as Promise<T>;
    }
    const c = await this.pool!.connect();
    try {
      await c.query("begin");
      const out = await this.scope.run({ run: async (s, p) => { const r = await c.query(s, p); return { rows: r.rows, count: r.rowCount ?? 0 }; } }, fn);
      await c.query("commit");
      return out;
    } catch (e) { await c.query("rollback"); throw e; } finally { c.release(); }
  }
  async script(sql: string) { if (this.lite) await this.lite.exec(sql); else await this.pool!.query(sql); }
  async close() { this.closing = true; await this.claim?.end().catch(() => undefined); await this.lite?.close(); await this.pool?.end(); this.lock?.close(); }

  /**
   * Rooms live in the memory of one API, so whatever is still open at a start has ended. That is wrong for a copy on a
   * computer that uses the same database as the website: its start would end the matches people play there. So the
   * online API marks the database as its own for as long as it runs. False means: it is running, leave its rooms alone.
   */
  async ownsRooms() {
    if (!this.pool) return true;
    if (config.production) { await this.claimRooms(); return true; }
    return Boolean((await this.one("select pg_try_advisory_xact_lock($1) as free", [ROOMS]))!.free); // given back at once
  }
  /** Shared, so that an update can start the new API while the old one is still running. */
  private async claimRooms(): Promise<void> {
    const c = new pg.Client({ connectionString: config.databaseUrl!, keepAlive: true, connectionTimeoutMillis: 15_000, ...(config.databaseSsl && { ssl: config.databaseSsl }) });
    let over = false;
    const again = () => { if (over || this.closing) return; over = true; c.end().catch(() => undefined); setTimeout(() => void this.claimRooms(), 10_000).unref(); };
    c.on("error", again); c.on("end", again);
    try { await c.connect(); await c.query("select pg_advisory_lock_shared($1)", [ROOMS]); this.claim = c; } catch { again(); }
  }

  /** Applies new files from supabase/migrations in order. Each file and its record are saved together or not at all. */
  async migrate() {
    const c = this.lite ? null : await this.pool!.connect();
    const exec = async (sql: string) => { if (c) await c.query(sql); else await this.lite!.exec(sql); };
    try {
      if (c) await c.query("select pg_advisory_lock(724110)"); // two servers starting together take turns
      const hosted = !this.lite && Boolean(config.supabase);
      if (!hosted) await exec(readFileSync(resolve(ROOT, "supabase/local/0000_supabase_shim.sql"), "utf8"));
      const fresh = !(await this.one("select 1 as x from pg_tables where schemaname = 'app_meta' and tablename = 'migrations'"));
      if (fresh && hosted) {
        const other = (await this.many("select tablename as t from pg_tables where schemaname = 'public' order by 1")).map((r) => r.t as string);
        if (other.length) throw new SetupError(`This Supabase project already holds other tables (${other.slice(0, 5).join(", ")}${other.length > 5 ? ", …" : ""}). Nexora Gaming changes access rules on every table it finds, so nothing was touched. Create a new, empty project for it.`);
      }
      await exec("create schema if not exists app_meta; create table if not exists app_meta.migrations (name text primary key, applied_at timestamptz not null default now())");
      const done = new Set((await this.many("select name from app_meta.migrations")).map((r) => r.name));
      const dir = resolve(ROOT, "supabase/migrations");
      const applied: string[] = [];
      for (const f of readdirSync(dir).filter((x) => /^\d{4}_\w+\.sql$/.test(x)).sort()) {
        if (done.has(f)) continue;
        try { await exec(`begin;\n${readFileSync(resolve(dir, f), "utf8")}\n;insert into app_meta.migrations (name) values ('${f}');\ncommit;`); } catch (e) { await exec("rollback"); throw e; }
        applied.push(f);
      }
      return applied;
    } finally { if (c) { await c.query("select pg_advisory_unlock(724110)").catch(() => undefined); c.release(); } }
  }
}

/** Turns the usual first-connection failures into something a person can act on. */
function connectError(e: any) {
  const code = String(e?.code ?? ""), text = String(e?.message ?? e);
  const why = /password authentication|SASL|28P01/i.test(code + text) ? "The database password is wrong. Check DATABASE_PASSWORD, or reset it in the Supabase dashboard under Database, Settings."
    : /tenant|user not found/i.test(text) ? "Supabase does not know this project. Copy DATABASE_URL again from the Connect window. A paused project must be resumed first."
    : /certificate|self.signed/i.test(code + text) ? "The server's certificate did not match the file in the supabase folder. Download it again from Database, Settings, SSL Configuration."
    : /ENOTFOUND|ENETUNREACH|EHOSTUNREACH/.test(code) ? "The database address could not be reached. Use the Session pooler address: the direct address needs IPv6, which many home connections lack."
    : "The database did not answer. Check your internet connection and that the project is running.";
  return new SetupError(`${why}\n  (${code || "no code"}: ${text.replace(/postgres(ql)?:\/\/\S+/g, "[address hidden]")})`, { cause: e });
}
