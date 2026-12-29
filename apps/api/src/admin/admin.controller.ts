import { Body, Controller, Delete, Get, Headers, HttpCode, Inject, Param, Patch, Post, Put, Query, Res } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import type { Response } from "express";
import { ADMIN_MODULES, type Action, type AdminField, type AdminResource } from "@lush/types";
import { loginSchema, twoFactorSchema } from "@lush/validation";
import { AuthService } from "../auth/auth.service";
import { MeService } from "../controllers/auth.controller";
import { ApiError, badRequest, forbidden, Ip, notFound, Public, Require, User, zod, type SessionUser } from "../common/http";
import { config, integrations } from "../config";
import { Db } from "../db/database";
import { Rooms } from "../rooms/rooms";
import { Audit, Bus, Mailer, Notifier, Points, Presence, Settings } from "../services/core";
import { byKey, type Ctx, type Resource } from "./registry";

const need = (u: SessionUser, key: string, action: Action) => { if (!u.permissions.has(`${key}.${action}`)) throw forbidden("permission", `This needs the "${key}.${action}" permission.`); };
const bootedAt = Date.now();

@ApiTags("Administration") @Controller("admin")
export class AdminController {
  private readonly ctx: Omit<Ctx, "user">;
  constructor(@Inject(Db) private readonly db: Db, @Inject(AuthService) private readonly auth: AuthService, @Inject(MeService) private readonly me: MeService, @Inject(Audit) private readonly audit: Audit, @Inject(Points) points: Points, @Inject(Notifier) private readonly notify: Notifier,
    @Inject(Settings) private readonly settings: Settings, @Inject(Bus) bus: Bus, @Inject(Rooms) private readonly rooms: Rooms, @Inject(Presence) private readonly presence: Presence, @Inject(Mailer) private readonly mail: Mailer) { this.ctx = { db, points, notify, settings, audit, bus }; }

  @Public() @HttpCode(200) @Post("auth/login") login(@Body(zod(loginSchema)) d: any, @Res({ passthrough: true }) res: Response, @Ip() ip: string, @Headers("user-agent") ua = "") { return this.auth.login(d.email, d.password, "admin", res, { ip, ua }); }
  @Public() @HttpCode(200) @Post("auth/login/2fa") async second(@Body(zod(twoFactorSchema)) d: any, @Res({ passthrough: true }) res: Response, @Ip() ip: string, @Headers("user-agent") ua = "") { await this.auth.loginSecondStep(d.challenge, d.code, "admin", res, { ip, ua }); return { ok: true }; }
  @Public() @HttpCode(200) @Post("auth/logout") async logout(@User() u: SessionUser | undefined, @Res({ passthrough: true }) res: Response) { await this.auth.logout(u, "admin", res); return { ok: true }; }
  @Public() @Get("auth/me") async current(@User() u?: SessionUser) { return u?.roles.length ? this.me.load(u) : null; }

  /* ---------- Generic resources ---------- */
  private describe(r: Resource, u: SessionUser): AdminResource {
    const can = (a: Action) => u.permissions.has(`${r.key}.${a}`);
    return {
      key: r.key, title: r.title, description: r.description, columns: r.columns.map(({ sql: _s, ...c }) => c), searchable: Boolean(r.search), dateFilter: r.date?.label ?? null, defaultSort: r.sort, fields: r.fields ?? [], note: r.note,
      can: { create: Boolean(r.create) && can("create"), edit: Boolean(r.edit) && can("edit"), delete: Boolean(r.remove) && can("delete"), export: can("export") }, actions: (r.actions ?? []).filter((a) => can(a.permission)).map(({ run: _r, ...a }) => a),
    };
  }
  private resource(key: string, u: SessionUser, action: Action) { const r = byKey.get(key); if (!r) throw notFound("Module"); need(u, key, action); return r; }
  private query(r: Resource, q: Record<string, string>) {
    const p: unknown[] = [];
    const bind = (v: unknown) => { p.push(v); return `$${p.length}`; };
    const w = [r.where ?? "true"];
    if (q.q && r.search) { const t = bind(`%${q.q.slice(0, 80).replace(/[%_\\]/g, "\\$&")}%`); w.push(`(${r.search.map((s) => `${s} ilike ${t}`).join(" or ")})`); }
    if (r.date && q.from) w.push(`${r.date.sql} >= ${bind(q.from)}::date`);
    if (r.date && q.to) w.push(`${r.date.sql} < ${bind(q.to)}::date + 1`);
    for (const col of r.columns) { const v = q[`f_${col.key}`]; if (v && col.filter) w.push(`(${col.sql})::text = any(string_to_array(${bind(v)}::text, ','))`); }
    const want = q.sort || r.sort;
    const col = r.columns.find((c) => c.key === want.replace(/^-/, "") && c.sortable);
    const way = want.startsWith("-") ? "desc" : "asc";
    const order = `${col ? col.sql : r.id} ${way} nulls last, ${r.id} ${way}`; // rows of the same moment keep the order they were written in
    return { select: `select ${r.id}::text as "_id", ${r.columns.map((c) => `${c.sql} as "${c.key}"`).join(", ")} from ${r.from}`, count: `select count(*)::int as n from ${r.from}`, where: `where ${w.join(" and ")}`, order: `order by ${order}`, p };
  }
  @Get("resources/:key") schema(@Param("key") key: string, @User() u: SessionUser) { return this.describe(this.resource(key, u, "view"), u); }
  @Get("resources/:key/rows") async rows(@Param("key") key: string, @User() u: SessionUser, @Query() q: Record<string, string>) {
    const s = this.query(this.resource(key, u, "view"), q);
    const size = Math.min(100, Math.max(5, Number(q.size) || 20));
    const page = Math.max(1, Number(q.page) || 1);
    const [rows, n] = await Promise.all([this.db.many(`${s.select} ${s.where} ${s.order} limit ${size} offset ${(page - 1) * size}`, s.p), this.db.one(`${s.count} ${s.where}`, s.p)]);
    return { rows, total: n!.n, page, size };
  }
  @Get("resources/:key/export") async export(@Param("key") key: string, @User() u: SessionUser, @Query() q: Record<string, string>, @Res() res: Response, @Ip() ip: string) {
    const r = this.resource(key, u, "export");
    const s = this.query(r, q);
    const rows = await this.db.many(`${s.select} ${s.where} ${s.order} limit 10000`, s.p);
    await this.audit.log({ actor: u.id, role: u.roles.join(","), action: "export", entity: key, after: { rows: rows.length }, ip });
    const cell = (v: unknown) => {
      let t = v === null || v === undefined ? "" : v instanceof Date ? v.toISOString() : typeof v === "object" ? JSON.stringify(v) : String(v);
      if (/^[=+\-@\t]/.test(t) && Number.isNaN(Number(t))) t = `'${t}`; // stops spreadsheets running player-supplied text as a formula
      return /[",\n]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t;
    };
    res.setHeader("content-type", "text/csv; charset=utf-8");
    res.setHeader("content-disposition", `attachment; filename="nexora-gaming-${key}-${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send("\ufeff" + [r.columns.map((c) => cell(c.label)).join(","), ...rows.map((x) => r.columns.map((c) => cell(x[c.key])).join(","))].join("\r\n"));
  }
  @Get("resources/:key/rows/:id") async record(@Param("key") key: string, @Param("id") id: string, @User() u: SessionUser) {
    const r = this.resource(key, u, "view");
    if (!r.table) throw notFound("Record");
    const row = await this.db.one(`select * from ${r.table} where ${r.pk ?? "id"}::text = $1`, [id]);
    if (!row) throw notFound("Record");
    return Object.fromEntries((r.fields ?? []).map((f) => [f.key, row[f.key]]));
  }
  /** What staff changed on one record, newest first. Only for people who may read the audit log. */
  @Get("resources/:key/rows/:id/history") async history(@Param("key") key: string, @Param("id") id: string, @User() u: SessionUser) {
    this.resource(key, u, "view");
    need(u, "audit", "view");
    // Answers to a ticket are always logged under "support", also when the ticket was opened from Complaints.
    return this.db.many(`select l.id::text as id, p.username as actor, l.action, l.reason, l.before, l.after, l.created_at as "createdAt" from audit_logs l left join profiles p on p.id = l.actor_id where l.entity = any($1) and l.entity_id = $2 order by l.created_at desc, l.id desc limit 20`, [["support", "complaints"].includes(key) ? ["support", "complaints"] : [key], id]);
  }
  private clean(r: Resource, body: Record<string, any>, isNew: boolean) {
    const out: Record<string, any> = {};
    const errors: Record<string, string> = {};
    for (const f of (r.fields ?? []) as AdminField[]) {
      if (f.createOnly && !isNew) continue;
      let v = body[f.key];
      if (v === undefined) { if (isNew && f.required) errors[f.key] = "Required"; continue; }
      if (typeof v === "string") v = v.trim();
      if (v === "" || v === null) { if (f.required) { errors[f.key] = "Required"; continue; } if (f.type === "textarea" || (f.type === "text" && !["website", "licence_reference", "contact_email", "link", "note"].includes(f.key))) v = ""; else v = f.type === "boolean" ? false : null; if (f.type === "number" && v === null) continue; }
      else if (f.type === "number") { v = Number(v); if (!Number.isFinite(v) || (f.min !== undefined && v < f.min) || (f.max !== undefined && v > f.max)) { errors[f.key] = `Enter a number${f.min !== undefined ? ` from ${f.min}` : ""}${f.max !== undefined ? ` to ${f.max}` : ""}`; continue; } }
      else if (f.type === "boolean") v = v === true || v === "true";
      else if (f.type === "tags") v = (Array.isArray(v) ? v : String(v).split("\n")).map((x: string) => x.trim()).filter(Boolean);
      else if (f.type === "select") { if (!f.options!.some((o) => o.value === String(v))) { errors[f.key] = "Choose an option"; continue; } if (f.key === "difficulty" && f.options!.some((o) => o.value === "1")) v = Number(v); }
      else if (f.type === "datetime") { if (Number.isNaN(Date.parse(v))) { errors[f.key] = "Enter a date and time"; continue; } v = new Date(v); }
      out[f.key] = v;
    }
    if (Object.keys(errors).length) throw new ApiError(422, "validation", "Some fields need attention.", { fields: errors });
    r.beforeSave?.(out, isNew);
    return out;
  }
  private async guarded<T>(fn: () => Promise<T>): Promise<T> {
    try { return await fn(); } catch (e: any) {
      if (e?.code === "23505") throw badRequest("duplicate", "A record with these details already exists.");
      if (e?.code === "23503") throw badRequest("linked", "This record is linked to others, or refers to one that does not exist.");
      if (e?.code === "23514") throw badRequest("rule", "These values break a rule of this module. Check dates, ranges and status.");
      throw e;
    }
  }
  @Post("resources/:key/rows") async create(@Param("key") key: string, @User() u: SessionUser, @Body() body: Record<string, any>, @Ip() ip: string) {
    const r = this.resource(key, u, "create");
    if (!r.create) throw badRequest("readOnly", "Records cannot be added here.");
    const v = this.clean(r, body, true);
    const k = Object.keys(v);
    const row = await this.guarded(() => this.db.one(`insert into ${r.table} (${k.join(", ")}) values (${k.map((_, i) => `$${i + 1}`).join(", ")}) returning ${r.pk ?? "id"}::text as id`, Object.values(v)));
    await this.audit.log({ actor: u.id, role: u.roles.join(","), action: "create", entity: key, entityId: row!.id, after: v, ip });
    return row;
  }
  @Patch("resources/:key/rows/:id") async update(@Param("key") key: string, @Param("id") id: string, @User() u: SessionUser, @Body() body: Record<string, any>, @Ip() ip: string) {
    const r = this.resource(key, u, "edit");
    if (!r.edit) throw badRequest("readOnly", "This record cannot be edited.");
    if (key === "broadcasts" && (await this.db.one("select status from notification_broadcasts where id::text = $1", [id]))?.status === "sent") throw badRequest("alreadySent", "A sent message cannot be edited.");
    if (key === "legal" && (await this.db.one("select status from legal_documents where id::text = $1", [id]))?.status !== "draft") throw badRequest("published", "Published versions are frozen. Create a new version instead.");
    const v = this.clean(r, body, false);
    const k = Object.keys(v);
    if (!k.length) return { ok: true };
    const before = await this.db.one(`select ${k.join(", ")} from ${r.table} where ${r.pk ?? "id"}::text = $1`, [id]);
    if (!before) throw notFound("Record");
    await this.guarded(() => this.db.run(`update ${r.table} set ${k.map((x, i) => `${x} = $${i + 2}`).join(", ")}${r.touch ? ", updated_at = now()" : ""} where ${r.pk ?? "id"}::text = $1`, [id, ...Object.values(v)]));
    const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b) || String(a) === String(b);
    const changed = k.filter((x) => !same(before[x], v[x]));
    if (changed.length) await this.audit.log({ actor: u.id, role: u.roles.join(","), action: "edit", entity: key, entityId: id, before: Object.fromEntries(changed.map((x) => [x, before[x]])), after: Object.fromEntries(changed.map((x) => [x, v[x]])), ip });
    return { ok: true };
  }
  @Delete("resources/:key/rows/:id") async remove(@Param("key") key: string, @Param("id") id: string, @User() u: SessionUser, @Ip() ip: string) {
    const r = this.resource(key, u, "delete");
    if (!r.remove) throw badRequest("readOnly", "This record cannot be deleted.");
    const before = await this.db.one(`select * from ${r.table} where ${r.pk ?? "id"}::text = $1`, [id]);
    if (!before) throw notFound("Record");
    await this.guarded(() => this.db.run(`delete from ${r.table} where ${r.pk ?? "id"}::text = $1`, [id]));
    await this.audit.log({ actor: u.id, role: u.roles.join(","), action: "delete", entity: key, entityId: id, before, ip });
    return { ok: true };
  }
  @HttpCode(200) @Post("resources/:key/actions/:action") async action(@Param("key") key: string, @Param("action") action: string, @User() u: SessionUser, @Body() b: { ids?: string[]; reason?: string; input?: Record<string, any> }, @Ip() ip: string) {
    const r = this.resource(key, u, "view");
    const a = r.actions?.find((x) => x.key === action);
    if (!a) throw notFound("Action");
    need(u, key, a.permission);
    const ids = [...new Set((b.ids ?? []).map(String))].slice(0, 100);
    if (!ids.length) throw badRequest("noRows", "Choose at least one row.");
    if (ids.length > 1 && !a.bulk) throw badRequest("noBulk", "This action works on one row at a time.");
    const reason = (b.reason ?? "").trim();
    if (a.needsReason && reason.length < 5) throw badRequest("reason", "Give a short reason (at least 5 characters).");
    for (const id of ids) await this.guarded(() => this.db.tx(async () => {
      if (a.when) { const now = await this.db.one(`select ${r.columns.find((c) => c.key === a.when!.column)!.sql} as v from ${r.from} where ${r.id}::text = $1`, [id]); if (!now || !a.when.in.includes(String(now.v))) throw badRequest("stale", "This record has changed. Refresh and try again."); }
      await a.run({ ...this.ctx, user: u }, id, b.input ?? {}, reason);
      await this.audit.log({ actor: u.id, role: u.roles.join(","), action, entity: key, entityId: id, reason, after: b.input, ip });
    }));
    return { ok: true, count: ids.length };
  }

  /* ---------- Support conversations ---------- */
  @Get("tickets/:id") async ticket(@Param("id") id: string, @User() u: SessionUser) {
    const t = await this.db.one(`select t.*, p.username, p.display_name, p.country, p.is_demo from support_tickets t join profiles p on p.id = t.user_id where t.id::text = $1`, [id]);
    if (!t) throw notFound("Ticket");
    if (!u.permissions.has("support.view") && !(u.permissions.has("complaints.view") && ["game_result", "account", "subscription"].includes(t.category))) throw forbidden();
    const messages = await this.db.many(`select m.id, m.body, m.is_staff, m.is_internal, m.created_at, p.username from support_messages m left join profiles p on p.id = m.author_id where m.ticket_id = $1 order by m.created_at`, [t.id]);
    const result = t.match_id ? await this.db.many("select p.username, r.score, r.stats, r.verification from match_results r join profiles p on p.id = r.user_id where r.match_id = $1 order by r.score desc", [t.match_id]) : null;
    return { ...t, messages, result };
  }
  @HttpCode(200) @Post("tickets/:id/reply") async reply(@Param("id") id: string, @User() u: SessionUser, @Body() b: { body?: string; internal?: boolean }, @Ip() ip: string) {
    if (!u.permissions.has("support.edit") && !u.permissions.has("complaints.edit")) throw forbidden();
    const body = (b.body ?? "").trim();
    if (!body || body.length > 4000) throw badRequest("validation", "Write a reply of up to 4,000 characters.");
    const t = await this.db.one("select t.*, u.email, p.display_name, pr.locale from support_tickets t join auth.users u on u.id = t.user_id join profiles p on p.id = t.user_id join user_preferences pr on pr.user_id = t.user_id where t.id::text = $1", [id]);
    if (!t) throw notFound("Ticket");
    if (!u.permissions.has("support.edit") && !["game_result", "account", "subscription"].includes(t.category)) throw forbidden();
    await this.db.tx(async () => {
      await this.db.run("insert into support_messages (ticket_id, author_id, is_staff, is_internal, body) values ($1,$2,true,$3,$4)", [t.id, u.id, Boolean(b.internal), body]);
      if (!b.internal) await this.db.run("update support_tickets set status = 'waiting_player', first_response_at = coalesce(first_response_at, now()), assigned_to = coalesce(assigned_to, $2), updated_at = now() where id = $1", [t.id, u.id]);
      await this.audit.log({ actor: u.id, role: u.roles.join(","), action: b.internal ? "note" : "reply", entity: "support", entityId: t.id, ip });
    });
    if (!b.internal) {
      await this.notify.send(t.user_id, { category: "support", title: `Support replied to ticket #${t.number}`, titleAr: `رد الدعم على التذكرة رقم ${t.number}`, body: t.subject, bodyAr: t.subject, link: `/help/tickets/${t.id}` });
      await this.mail.send(t.email, "ticket_reply", t.locale, { name: t.display_name, number: String(t.number), subject: t.subject });
    }
    return { ok: true };
  }

  /* ---------- Rooms ---------- */
  @Require("rooms.view") @Get("rooms") async liveRooms() {
    const names = new Map((await this.db.many("select id, name from games")).map((g) => [g.id, g.name]));
    return { live: this.rooms.all().map((r) => ({ ...r, gameName: names.get(r.gameId), seed: undefined, xo: undefined })), online: this.presence.total, history: await this.db.many(`select r.code, g.name as game, r.visibility, r.capacity, p.username as host, r.created_at as "createdAt", r.closed_at as "closedAt", (select count(*)::int from matches m where m.room_id = r.id) as matches from rooms r join games g on g.id = r.game_id left join profiles p on p.id = r.host_id order by r.created_at desc limit 50`) };
  }
  @Require("rooms.manage") @HttpCode(200) @Post("rooms/:code/close") async closeRoom(@Param("code") code: string, @User() u: SessionUser, @Body() b: { reason?: string }, @Ip() ip: string) {
    const reason = (b.reason ?? "").trim();
    if (reason.length < 5) throw badRequest("reason", "Give a short reason (at least 5 characters).");
    await this.rooms.forceClose(code, reason);
    await this.audit.log({ actor: u.id, role: u.roles.join(","), action: "close", entity: "rooms", entityId: code, reason, ip });
    return { ok: true };
  }

  /* ---------- Roles, settings, health ---------- */
  @Require("roles.view") @Get("roles") async roles() {
    const [roles, grants] = await Promise.all([this.db.many("select r.id, r.name, r.description, (select count(*)::int from user_roles x where x.role_id = r.id) as members from roles r order by r.position"), this.db.many("select role_id, permission_id from role_permissions")]);
    return { modules: ADMIN_MODULES, roles: roles.map((r) => ({ ...r, permissions: grants.filter((g) => g.role_id === r.id).map((g) => g.permission_id) })) };
  }
  @Require("roles.manage") @Put("roles/:id") async setRole(@Param("id") id: string, @User() u: SessionUser, @Body() b: { permissions?: string[] }, @Ip() ip: string) {
    if (id === "super_admin") throw badRequest("superAdmin", "Super Admin always has full access.");
    if (!(await this.db.one("select 1 as x from roles where id = $1", [id]))) throw notFound("Role");
    const wanted = [...new Set(b.permissions ?? [])];
    await this.db.tx(async () => {
      const before = (await this.db.many("select permission_id from role_permissions where role_id = $1", [id])).map((r) => r.permission_id as string);
      await this.db.run("delete from role_permissions where role_id = $1", [id]);
      await this.db.run("insert into role_permissions (role_id, permission_id) select $1, id from permissions where id = any($2::text[])", [id, wanted]);
      await this.audit.log({ actor: u.id, role: u.roles.join(","), action: "permissions", entity: "roles", entityId: id, before: { removed: before.filter((x) => !wanted.includes(x)) }, after: { added: wanted.filter((x) => !before.includes(x)) }, ip });
    });
    return { ok: true };
  }
  @Require("employees.manage") @HttpCode(200) @Post("employees") async grant(@User() u: SessionUser, @Body() b: { username?: string; role?: string; remove?: boolean }, @Ip() ip: string) {
    const p = await this.db.one("select id from profiles where lower(username) = lower($1)", [b.username ?? ""]);
    if (!p) throw badRequest("noUser", "No account has that username.");
    if (!(await this.db.one("select 1 as x from roles where id = $1", [b.role ?? ""]))) throw badRequest("noRole", "Choose a role.");
    if (b.role === "super_admin" && !u.roles.includes("super_admin")) throw forbidden("superAdmin", "Only a Super Admin can change that role.");
    if (b.remove) {
      if (b.role === "super_admin" && (await this.db.one("select count(*)::int as n from user_roles where role_id = 'super_admin'"))!.n <= 1) throw badRequest("lastAdmin", "At least one Super Admin must remain.");
      await this.db.run("delete from user_roles where user_id = $1 and role_id = $2", [p.id, b.role]);
      await this.db.run("update app_auth.sessions set revoked_at = now() where user_id = $1 and audience = 'admin' and revoked_at is null and not exists (select 1 from user_roles where user_id = $1)", [p.id]);
    } else await this.db.run("insert into user_roles (user_id, role_id, granted_by) values ($1,$2,$3) on conflict do nothing", [p.id, b.role, u.id]);
    await this.audit.log({ actor: u.id, role: u.roles.join(","), action: b.remove ? "revoke_role" : "grant_role", entity: "employees", entityId: p.id, after: { username: b.username, role: b.role }, ip });
    return { ok: true };
  }
  @Require("settings.view") @Get("settings") getSettings() { return this.db.many(`select key, value, label, description, kind, updated_at as "updatedAt" from system_settings order by label`); }
  @Require("settings.manage") @Put("settings/:key") async setSetting(@Param("key") key: string, @User() u: SessionUser, @Body() b: { value?: unknown }, @Ip() ip: string) {
    const s = await this.db.one("select value, kind from system_settings where key = $1", [key]);
    if (!s) throw notFound("Setting");
    const v = s.kind === "number" ? Number(b.value) : s.kind === "boolean" ? b.value === true : String(b.value ?? "").trim();
    if (s.kind === "number" && (!Number.isFinite(v) || (v as number) < 0 || (v as number) > 100_000)) throw badRequest("validation", "Enter a number from 0 to 100,000.");
    if (key === "min_age" && (v as number) < 13) throw badRequest("validation", "The minimum age cannot be below 13.");
    await this.db.run("update system_settings set value = $2::jsonb, updated_at = now() where key = $1", [key, JSON.stringify(v)]);
    this.settings.clear();
    await this.audit.log({ actor: u.id, role: u.roles.join(","), action: "edit", entity: "settings", entityId: key, before: { value: s.value }, after: { value: v }, ip });
    return { ok: true };
  }
  @Require("health.view") @Get("health") async health() {
    const t0 = performance.now();
    await this.db.one("select 1 as x");
    const dbMs = performance.now() - t0;
    const m = process.memoryUsage();
    const [size, counts] = await Promise.all([this.db.one("select pg_database_size(current_database())::bigint as bytes, version() as version"), this.db.one("select (select count(*)::int from matches where status = 'in_progress' and started_at > now() - interval '1 hour') as running, (select count(*)::int from email_outbox) as outbox, (select count(*)::int from app_auth.sessions where revoked_at is null and expires_at > now()) as sessions")]);
    return { uptimeSeconds: Math.round((Date.now() - bootedAt) / 1000), node: process.version, environment: config.production ? "production" : "local", database: { engine: this.db.engine, version: String(size!.version).split(" ").slice(0, 2).join(" "), latencyMs: Math.round(dbMs * 10) / 10, sizeMb: Math.round(Number(size!.bytes) / 1e5) / 10 }, memoryMb: Math.round(m.rss / 1e6), heapMb: Math.round(m.heapUsed / 1e6), online: this.presence.total, rooms: this.rooms.all().length, ...counts, integrations, codes: { staff: config.staffTwoStep, email: config.emailCode } };
  }
}
