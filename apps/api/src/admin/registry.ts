import type { AdminAction, AdminColumn, AdminField, ColumnType, ModuleKey } from "@lush/types";
import type { SessionUser } from "../common/http";
import { resetTwoStep } from "../auth/two-step";
import { badRequest, forbidden } from "../common/http";
import type { Db } from "../db/database";
import type { Audit, Notifier, Points, Settings } from "../services/core";

export interface Ctx { db: Db; user: SessionUser; points: Points; notify: Notifier; settings: Settings; audit: Audit; bus: { emit(e: string, v: unknown): unknown } }
type Col = AdminColumn & { sql: string };
type Action = AdminAction & { run(c: Ctx, id: string, input: Record<string, any>, reason: string): Promise<unknown> };
export interface Resource {
  key: ModuleKey; title: string; description: string; from: string; id: string; where?: string; columns: Col[]; search?: string[]; date?: { sql: string; label: string }; sort: string;
  table?: string; pk?: string; fields?: AdminField[]; create?: boolean; edit?: boolean; remove?: boolean; actions?: Action[]; note?: string; touch?: boolean; idType?: "uuid" | "text";
  beforeSave?(v: Record<string, any>, isNew: boolean): void;
}
const opt = (...v: string[]) => v.map((x) => ({ value: x, label: x.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()) }));
const c = (key: string, sql: string, label: string, type: ColumnType = "text", o: Partial<Col> = {}): Col => ({ key, sql, label, type, sortable: type !== "json" && type !== "tags", ...o });
const st = (key: string, sql: string, label: string, ...values: string[]) => c(key, sql, label, "status", { filter: opt(...values) });
const f = (key: string, label: string, type: AdminField["type"] = "text", o: Partial<AdminField> = {}): AdminField => ({ key, label, type, ...o });
const pair = (key: string, label: string, type: "text" | "textarea" = "text", required = true) => [f(key, `${label} (English)`, type, { required }), f(`${key}_ar`, `${label} (Arabic)`, type, { required, dir: "rtl" })];
const DIFF = [{ value: "1", label: "Easy" }, { value: "2", label: "Medium" }, { value: "3", label: "Hard" }];
const setStatus = (table: string, status: string, extra = "") => async (x: Ctx, id: string) => x.db.run(`update ${table} set status = $2${extra} where id::text = $1`, [id, status]);

export const resources: Resource[] = [
  {
    key: "users", title: "Users", description: "Every registered account.", from: "profiles p join auth.users u on u.id = p.id left join points_accounts a on a.user_id = p.id left join subscriptions s on s.user_id = p.id and s.status = 'active'", id: "p.id", sort: "-created_at",
    columns: [c("username", "p.username", "Username"), c("display_name", "p.display_name", "Name"), c("email", "u.email", "Email"), c("verified", "u.email_confirmed_at is not null", "Email confirmed", "boolean"), c("country", "p.country", "Country"), st("plan", "coalesce(s.plan_id,'free')", "Plan", "free", "plus", "elite"),
      c("balance", "a.balance", "Virtual points", "points"), st("status", "p.status", "Status", "active", "suspended", "closed"), c("status_reason", "p.status_reason", "Status reason", "text", { hidden: true }), c("is_demo", "p.is_demo", "Demo", "boolean", { filter: [{ value: "true", label: "Demo" }, { value: "false", label: "Real" }] }), c("last_seen_at", "p.last_seen_at", "Last seen", "datetime"), c("created_at", "p.created_at", "Joined", "datetime")],
    search: ["p.username", "p.display_name", "u.email"], date: { sql: "p.created_at", label: "Joined" }, table: "profiles", edit: true, fields: [f("display_name", "Display name", "text", { required: true }), f("username", "Username", "text", { required: true, help: "3 to 20 letters, numbers or underscores." })],
    actions: [
      { key: "suspend", label: "Suspend", tone: "danger", permission: "edit", confirm: "The player is signed out and cannot sign in until reactivated.", needsReason: true, bulk: true, when: { column: "status", in: ["active"] }, run: async (x, id, _i, reason) => { if (id === x.user.id) throw badRequest("self", "You cannot suspend yourself."); await x.db.run("update profiles set status = 'suspended', status_reason = $2 where id::text = $1", [id, reason]); await x.db.run("update app_auth.sessions set revoked_at = now() where user_id::text = $1 and revoked_at is null", [id]); x.bus.emit("signout", id); } },
      { key: "reactivate", label: "Reactivate", tone: "default", permission: "edit", confirm: "The player can sign in again.", needsReason: true, bulk: true, when: { column: "status", in: ["suspended"] }, run: async (x, id) => x.db.run("update profiles set status = 'active', status_reason = null where id::text = $1", [id]) },
    ],
  },
  {
    key: "verifications", title: "Account verification", description: "Age declarations made at registration. Approve or reject after review.", from: "account_verifications v join profiles p on p.id = v.user_id join profile_private x on x.user_id = p.id left join profiles r on r.id = v.reviewed_by", id: "v.id", sort: "-created_at",
    columns: [c("username", "p.username", "Player"), c("kind", "v.kind", "Check", "label"), c("age", "extract(year from age(x.date_of_birth))::int", "Declared age", "number"), c("country", "p.country", "Country"), st("status", "v.status", "Status", "pending", "approved", "rejected"), c("note", "v.note", "Note"), c("reviewer", "r.username", "Reviewed by"), c("created_at", "v.created_at", "Submitted", "datetime")],
    search: ["p.username"], date: { sql: "v.created_at", label: "Submitted" }, note: "Players declare their own date of birth. Document checks need an identity provider, which is not connected.",
    actions: [
      { key: "approve", label: "Approve", tone: "default", permission: "approve", confirm: "Marks the declaration as reviewed and accepted.", bulk: true, when: { column: "status", in: ["pending", "rejected"] }, run: (x, id) => x.db.run("update account_verifications set status = 'approved', reviewed_by = $2, reviewed_at = now() where id::text = $1", [id, x.user.id]) },
      { key: "reject", label: "Reject", tone: "danger", permission: "approve", confirm: "The reason is stored with the record.", needsReason: true, bulk: true, when: { column: "status", in: ["pending", "approved"] }, run: (x, id, _i, reason) => x.db.run("update account_verifications set status = 'rejected', note = $3, reviewed_by = $2, reviewed_at = now() where id::text = $1", [id, x.user.id, reason]) },
    ],
  },
  {
    key: "reports", title: "Player reports", description: "Reports players filed about each other.", from: "player_reports r join profiles t on t.id = r.reported_id left join profiles f on f.id = r.reporter_id left join profiles h on h.id = r.handled_by", id: "r.id", sort: "-created_at",
    columns: [c("reported", "t.username", "Reported player"), st("reason", "r.reason", "Reason", "cheating", "abusive_chat", "inappropriate_name", "unsporting", "other"), c("detail", "r.detail", "Detail"), c("reporter", "f.username", "Reported by"), st("status", "r.status", "Status", "open", "actioned", "dismissed"), c("handler", "h.username", "Handled by"), c("created_at", "r.created_at", "Received", "datetime")],
    search: ["t.username", "f.username", "r.detail"], date: { sql: "r.created_at", label: "Received" },
    actions: [["action", "Mark as actioned", "actioned"], ["dismiss", "Dismiss", "dismissed"]].map(([key, label, status]) => ({ key: key!, label: label!, tone: "default" as const, permission: "edit" as const, confirm: "Closes the report. Suspend the account separately in Users if needed.", needsReason: true, bulk: true, when: { column: "status", in: ["open"] }, run: (x: Ctx, id: string) => x.db.run("update player_reports set status = $2, handled_by = $3, handled_at = now() where id::text = $1", [id, status, x.user.id]) })),
  },
  {
    key: "responsible", title: "Responsible gaming", description: "Limits, breaks and self-exclusions set by players. Staff can see these but never shorten them.", from: "responsible_limits l join profiles p on p.id = l.user_id", id: "l.user_id", sort: "-updated_at",
    columns: [c("username", "p.username", "Player"), st("state", "case when l.excluded_until > now() then 'self_excluded' when l.break_until > now() then 'on_break' when l.daily_minutes is not null then 'limited' else 'none' end", "State", "self_excluded", "on_break", "limited", "none"), c("daily_minutes", "l.daily_minutes", "Daily limit (minutes)", "number"), c("played_today", "(select coalesce(sum(duration_ms),0)/60000 from match_results r where r.user_id = l.user_id and r.created_at >= date_trunc('day', now()))::int", "Played today (minutes)", "number"), c("break_until", "l.break_until", "Break until", "datetime"), c("excluded_until", "l.excluded_until", "Excluded until", "datetime"), c("updated_at", "l.updated_at", "Updated", "datetime")],
    search: ["p.username"],
  },
  {
    key: "games", title: "Games", description: "The catalogue shown to players. Changes appear on the site at once.", from: "games g join game_categories k on k.id = g.category_id", id: "g.id", sort: "position", table: "games", create: true, edit: true, touch: true, idType: "text",
    columns: [c("name", "g.name", "Game"), c("category", "k.name", "Category"), st("status", "g.status", "Status", "draft", "coming_soon", "published", "maintenance", "retired"), c("is_playable", "g.is_playable", "Engine ready", "boolean", { filter: [{ value: "true", label: "Ready" }, { value: "false", label: "Not built" }] }), c("is_featured", "g.is_featured", "Featured", "boolean"), c("plays", "(select count(*) from match_results r where r.game_id = g.id)::int", "Results", "number"), c("players", "g.min_players || '-' || g.max_players", "Players"), c("difficulty", "g.difficulty", "Difficulty", "label"), c("version", "g.version", "Version"), c("position", "g.position", "Order", "number"), c("updated_at", "g.updated_at", "Updated", "datetime")],
    search: ["g.name", "g.name_ar", "g.id"], note: "A game can be published only after its engine has shipped with the application. Until then it can be a draft or coming soon.",
    fields: [f("id", "Game ID", "text", { required: true, createOnly: true, help: "Lower-case letters, numbers and dashes. Also used as the web address." }), ...pair("name", "Name"), ...pair("short_description", "Short description"), ...pair("description", "Description", "textarea"), ...pair("instructions", "Rules", "textarea", false),
      f("category_id", "Category ID", "text", { required: true, help: "For example arcade, puzzle, brain, classic, sports, racing or originals." }), f("also_in", "Also shown in", "tags"), f("provider_id", "Provider ID", "text", { required: true, help: "Use lush-originals for in-house games." }), f("artwork", "Artwork key", "text", { required: true, help: "Name of an artwork in the library. Unknown names show the arena emblem." }),
      f("min_players", "Minimum players", "number", { min: 1, max: 4, required: true }), f("max_players", "Maximum players", "number", { min: 1, max: 4, required: true }), f("duration_seconds", "Match length (seconds)", "number", { min: 10, max: 3600, required: true }), f("difficulty", "Difficulty", "select", { options: opt("easy", "medium", "hard"), required: true }), f("modes", "Modes", "tags", { help: "solo, multiplayer" }), f("version", "Version", "text", { required: true }), f("release_date", "Release date", "date"), f("is_featured", "Featured on the homepage", "boolean"), f("position", "Order", "number", { min: 0 }), f("accessibility", "Accessibility notes", "textarea")],
    beforeSave(v, isNew) { if (isNew) { if (!/^[a-z0-9-]{3,40}$/.test(v.id)) throw badRequest("validation", "Game ID can use lower-case letters, numbers and dashes."); v.slug = v.id; } },
    actions: [
      { key: "publish", label: "Publish", tone: "default", permission: "publish", confirm: "Players can start this game immediately.", bulk: true, when: { column: "status", in: ["draft", "coming_soon", "maintenance", "retired"] }, run: async (x, id) => { if (!(await x.db.run("update games set status = 'published', release_date = coalesce(release_date, current_date), updated_at = now() where id = $1 and is_playable", [id]))) throw badRequest("noEngine", "This game has no engine yet, so it cannot be published."); } },
      { key: "maintenance", label: "Put in maintenance", tone: "danger", permission: "publish", confirm: "New matches are blocked. Matches already running can finish.", needsReason: true, bulk: true, when: { column: "status", in: ["published"] }, run: (x, id) => x.db.run("update games set status = 'maintenance', updated_at = now() where id = $1", [id]) },
      { key: "coming_soon", label: "Set to coming soon", tone: "default", permission: "publish", confirm: "The game page stays visible but nobody can play.", bulk: true, when: { column: "status", in: ["draft", "published", "maintenance", "retired"] }, run: (x, id) => x.db.run("update games set status = 'coming_soon', updated_at = now() where id = $1", [id]) },
      { key: "retire", label: "Retire", tone: "danger", permission: "publish", confirm: "The game disappears from the site. Results and history are kept.", needsReason: true, when: { column: "status", in: ["draft", "coming_soon", "published", "maintenance"] }, run: (x, id) => x.db.run("update games set status = 'retired', updated_at = now() where id = $1", [id]) },
    ],
  },
  {
    key: "categories", title: "Categories", description: "Groups used by navigation and filters.", from: "game_categories k", id: "k.id", sort: "position", table: "game_categories", create: true, edit: true, remove: true, idType: "text",
    columns: [c("id", "k.id", "ID"), c("name", "k.name", "Name"), c("name_ar", "k.name_ar", "Arabic name"), c("games", "(select count(*) from games g where g.category_id = k.id or k.id = any(g.also_in))::int", "Games", "number"), c("is_active", "k.is_active", "Active", "boolean"), c("position", "k.position", "Order", "number")], search: ["k.name", "k.id"],
    fields: [f("id", "ID", "text", { required: true, createOnly: true }), ...pair("name", "Name"), f("icon", "Icon name", "text", { help: "A Lucide icon name." }), f("position", "Order", "number"), f("is_active", "Active", "boolean")],
  },
  {
    key: "providers", title: "Providers", description: "Who supplies each game. Licensed providers need a licence reference before activation.", from: "game_providers v", id: "v.id", sort: "name", table: "game_providers", create: true, edit: true, remove: true, idType: "text",
    columns: [c("id", "v.id", "ID"), c("name", "v.name", "Name"), st("kind", "v.kind", "Kind", "internal", "licensed"), c("games", "(select count(*) from games g where g.provider_id = v.id)::int", "Games", "number"), c("licence_reference", "v.licence_reference", "Licence reference"), c("is_active", "v.is_active", "Active", "boolean"), c("created_at", "v.created_at", "Added", "datetime")], search: ["v.name"],
    fields: [f("id", "ID", "text", { required: true, createOnly: true }), f("name", "Name", "text", { required: true }), f("kind", "Kind", "select", { options: opt("internal", "licensed"), required: true }), f("website", "Website"), f("licence_reference", "Licence reference"), f("is_active", "Active", "boolean")],
    beforeSave(v) { if (v.kind === "licensed" && v.is_active && !v.licence_reference) throw badRequest("licence", "Add a licence reference before activating a licensed provider."); },
  },
  {
    key: "matches", title: "Matches", description: "Every match, solo and multiplayer.", from: "matches m join games g on g.id = m.game_id left join profiles w on w.id = m.winner_id", id: "m.id", sort: "-started_at",
    columns: [c("game", "g.name", "Game"), st("mode", "m.mode", "Mode", "solo", "multiplayer"), st("status", "m.status", "Status", "in_progress", "completed", "cancelled", "abandoned"), c("players", "(select string_agg(p.username, ', ' order by x.seat) from match_participants x join profiles p on p.id = x.user_id where x.match_id = m.id)", "Players"), c("winner", "case when m.is_draw then 'Draw' else w.username end", "Winner"), c("is_demo", "m.is_demo", "Demo", "boolean", { filter: [{ value: "true", label: "Demo" }, { value: "false", label: "Real" }] }), c("seed", "m.seed", "Seed", "number", { hidden: true }), c("cancel_reason", "m.cancel_reason", "Cancel reason", "text", { hidden: true }), c("started_at", "m.started_at", "Started", "datetime"), c("ended_at", "m.ended_at", "Ended", "datetime")],
    search: ["g.name", "w.username", "m.id::text"], date: { sql: "m.started_at", label: "Started" },
    actions: [{ key: "cancel", label: "Cancel match", tone: "danger", permission: "manage", confirm: "Cancels a match that is still running. No result is recorded.", needsReason: true, bulk: true, when: { column: "status", in: ["in_progress"] }, run: (x, id, _i, reason) => x.db.run("update matches set status = 'cancelled', ended_at = now(), cancel_reason = $2 where id::text = $1 and status = 'in_progress'", [id, reason]) }],
  },
  {
    key: "results", title: "Match results", description: "Verified results. The database refuses any edit or deletion.", from: "match_results r join profiles p on p.id = r.user_id join games g on g.id = r.game_id left join lateral (select status, reason from result_reviews v where v.result_id = r.id order by created_at desc limit 1) v on true", id: "r.id", sort: "-created_at",
    columns: [c("game", "g.name", "Game"), c("player", "p.username", "Player"), c("score", "r.score", "Score", "number"), c("stats", "r.stats", "Details", "json"), st("verification", "r.verification", "Verified by", "replay", "server_authoritative", "demo_seed"), c("difficulty", "r.difficulty", "Difficulty", "number"), st("review", "coalesce(v.status, 'none')", "Review", "none", "open", "upheld", "excluded"), c("created_at", "r.created_at", "Recorded", "datetime")],
    search: ["p.username", "g.name"], date: { sql: "r.created_at", label: "Recorded" }, note: "To act on a disputed result, open a review. Excluding a result hides it from leaderboards but keeps the record and the audit trail.",
    actions: [
      { key: "review", label: "Open review", tone: "default", permission: "approve", confirm: "Starts a review of this result. The result itself does not change.", needsReason: true, when: { column: "review", in: ["none", "upheld"] }, run: (x, id, _i, reason) => x.db.run("insert into result_reviews (result_id, raised_by, reason) values ($1::uuid,$2,$3)", [id, x.user.id, reason]) },
      ...(["uphold", "exclude"] as const).map((k) => ({ key: k, label: k === "uphold" ? "Uphold result" : "Exclude from leaderboards", tone: k === "uphold" ? ("default" as const) : ("danger" as const), permission: "approve" as const, confirm: "A second person must decide: the reviewer who opened it cannot close it.", needsReason: true, when: { column: "review", in: ["open"] },
        run: async (x: Ctx, id: string) => { if (!(await x.db.run("update result_reviews set status = $2, decided_by = $3, decided_at = now() where result_id::text = $1 and status = 'open' and raised_by is distinct from $3", [id, k === "uphold" ? "upheld" : "excluded", x.user.id]))) throw badRequest("fourEyes", "Someone other than the person who opened the review must decide."); } })),
    ],
  },
  {
    key: "anti_cheat", title: "Anti-cheat", description: "Results that failed verification or look implausible.", from: "anti_cheat_flags a join profiles p on p.id = a.user_id left join games g on g.id = a.game_id", id: "a.id", sort: "-created_at",
    columns: [c("player", "p.username", "Player"), c("game", "g.name", "Game"), c("rule", "a.rule", "Rule", "label"), c("detail", "a.detail", "Detail"), st("severity", "a.severity", "Severity", "low", "medium", "high"), st("status", "a.status", "Status", "open", "cleared", "confirmed"), c("flags", "(select count(*) from anti_cheat_flags z where z.user_id = a.user_id)::int", "Flags for player", "number"), c("created_at", "a.created_at", "Raised", "datetime")],
    search: ["p.username", "a.rule", "a.detail"], date: { sql: "a.created_at", label: "Raised" },
    actions: [["clear", "Clear", "cleared"], ["confirm", "Confirm", "confirmed"]].map(([key, label, s]) => ({ key: key!, label: label!, tone: s === "confirmed" ? ("danger" as const) : ("default" as const), permission: "approve" as const, confirm: "Records your decision. It does not change the result or the account.", needsReason: true, bulk: true, when: { column: "status", in: ["open"] }, run: (x: Ctx, id: string) => x.db.run("update anti_cheat_flags set status = $2, reviewed_by = $3, reviewed_at = now() where id::text = $1", [id, s, x.user.id]) })),
  },
  {
    key: "wallets", title: "Virtual wallets", description: "Virtual points balances. They have no monetary value.", from: "points_accounts a join profiles p on p.id = a.user_id", id: "a.user_id", sort: "-balance",
    columns: [c("username", "p.username", "Player"), c("balance", "a.balance", "Balance", "points"), c("earned", "(select coalesce(sum(amount),0) from points_ledger l where l.user_id = a.user_id and amount > 0)::int", "Earned", "points"), c("spent", "(select coalesce(-sum(amount),0) from points_ledger l where l.user_id = a.user_id and amount < 0)::int", "Used", "points"), c("is_demo", "p.is_demo", "Demo", "boolean"), c("updated_at", "a.updated_at", "Last change", "datetime")], search: ["p.username"],
    actions: [{ key: "adjust", label: "Adjust points", tone: "default", permission: "manage", confirm: "Writes a permanent ledger entry with your name and reason.", needsReason: true, fields: [f("amount", "Points to add or remove", "number", { required: true, min: -10000, max: 10000, help: "Use a minus sign to remove points." })], run: async (x, id, i, reason) => { const n = Math.trunc(Number(i.amount)); if (!n || Math.abs(n) > 10_000) throw badRequest("validation", "Enter a whole number between -10,000 and 10,000."); if ((await x.points.move(id, n, "adjustment", `Adjustment: ${reason}`, { by: x.user.id })) === null) throw badRequest("notEnoughPoints", "The balance cannot go below zero."); } }],
  },
  {
    key: "ledger", title: "Points records", description: "Append-only record of every points change.", from: "points_ledger l join profiles p on p.id = l.user_id left join profiles b on b.id = l.created_by", id: "l.id", sort: "-created_at",
    columns: [c("reference", "l.reference", "Reference"), c("player", "p.username", "Player"), c("amount", "l.amount", "Change", "points"), c("balance_after", "l.balance_after", "Balance after", "points"), st("category", "l.category", "Category", "welcome", "match", "win", "achievement", "event", "cosmetic", "adjustment"), c("description", "l.description", "Description"), c("by", "b.username", "Adjusted by"), c("created_at", "l.created_at", "Date", "datetime")],
    search: ["l.reference", "p.username", "l.description"], date: { sql: "l.created_at", label: "Date" },
  },
  {
    key: "plans", title: "Membership plans", description: "Prices and features shown on the membership page. New prices apply to new periods only.", from: "membership_plans m", id: "m.id", sort: "position", table: "membership_plans", edit: true, idType: "text",
    columns: [c("name", "m.name", "Plan"), c("monthly_aed", "m.monthly_aed", "Monthly", "money"), c("annual_aed", "m.annual_aed", "Annual", "money"), c("members", "(select count(*) from subscriptions s where s.plan_id = m.id and s.status = 'active')::int", "Active members", "number"), c("features", "m.features", "Features", "tags"), c("is_active", "m.is_active", "Active", "boolean"), c("position", "m.position", "Order", "number", { hidden: true })],
    fields: [...pair("name", "Name"), ...pair("tagline", "Tagline"), f("monthly_aed", "Monthly price (AED)", "number", { min: 0, required: true }), f("annual_aed", "Annual price (AED)", "number", { min: 0, required: true }), f("features", "Features (English)", "tags"), f("features_ar", "Features (Arabic)", "tags", { dir: "rtl" }), f("is_active", "Active", "boolean")],
  },
  {
    key: "subscriptions", title: "Subscriptions", description: "Sandbox subscriptions. No payment provider is connected and no money moves.", from: "subscriptions s join profiles p on p.id = s.user_id join membership_plans m on m.id = s.plan_id", id: "s.id", sort: "-started_at",
    columns: [c("player", "p.username", "Player"), c("plan", "m.name", "Plan"), st("period", "s.period", "Billing", "monthly", "annual"), c("price_aed", "s.price_aed", "Price", "money"), st("status", "s.status", "Status", "active", "cancelled", "expired"), c("cancel_at_period_end", "s.cancel_at_period_end", "Ends at renewal", "boolean"), st("provider", "s.provider", "Source", "sandbox", "demo_seed"), c("started_at", "s.started_at", "Started", "datetime"), c("renews_at", "s.renews_at", "Renews", "datetime")],
    search: ["p.username"], date: { sql: "s.started_at", label: "Started" },
    actions: [{ key: "cancel", label: "Cancel at renewal", tone: "danger", permission: "manage", confirm: "The member keeps access until the end of the current period.", needsReason: true, when: { column: "status", in: ["active"] }, run: async (x, id) => { const s = await x.db.one("update subscriptions set cancel_at_period_end = true, next_plan_id = null where id::text = $1 and status = 'active' returning user_id", [id]); if (s) await x.notify.send(s.user_id, { category: "membership", title: "Your membership will not renew", titleAr: "لن تتجدد عضويتك", link: "/membership" }); } }],
  },
  {
    key: "products", title: "Digital products", description: "Avatars, accents and badges. Cosmetic only.", from: "cosmetic_products x", id: "x.id", sort: "position", table: "cosmetic_products", create: true, edit: true, remove: true, idType: "text",
    columns: [c("name", "x.name", "Name"), st("kind", "x.kind", "Kind", "avatar", "accent", "badge"), st("required_plan", "x.required_plan", "Plan needed", "free", "plus", "elite"), c("points_price", "x.points_price", "Virtual points", "points"), c("owners", "(select count(*) from user_cosmetics u where u.product_id = x.id)::int", "Used by", "number"), c("is_active", "x.is_active", "Active", "boolean"), c("position", "x.position", "Order", "number")], search: ["x.name"],
    fields: [f("id", "ID", "text", { required: true, createOnly: true }), ...pair("name", "Name"), f("kind", "Kind", "select", { options: opt("avatar", "accent", "badge"), required: true }), f("value", "Asset value", "text", { required: true, help: "Avatars use crest-01 to crest-12. Accents: gold, rose, platinum, emerald." }), f("required_plan", "Plan needed", "select", { options: opt("free", "plus", "elite"), required: true }), f("points_price", "Virtual points price", "number", { min: 0 }), f("position", "Order", "number"), f("is_active", "Active", "boolean")],
  },
  {
    key: "banners", title: "Banners", description: "Homepage hero and strip banners.", from: "banners b", id: "b.id", sort: "position", table: "banners", create: true, edit: true, remove: true, touch: true,
    columns: [c("title", "b.title", "Title"), st("placement", "b.placement", "Placement", "hero", "strip"), c("cta_link", "b.cta_link", "Link"), c("is_published", "b.is_published", "Published", "boolean"), c("starts_at", "b.starts_at", "From", "datetime"), c("ends_at", "b.ends_at", "Until", "datetime"), c("position", "b.position", "Order", "number")], search: ["b.title"],
    fields: [...pair("title", "Title"), ...pair("subtitle", "Subtitle", "textarea"), ...pair("cta_label", "Button text"), f("cta_link", "Button link", "text", { required: true, help: "Start with / for a page on this site." }), f("artwork", "Artwork key", "text", { required: true, help: "arena, membership, new-games, or any game ID. arena, lush-hunt, lush-escape, lush-clash, membership and new-games have wide banner pictures." }), f("placement", "Placement", "select", { options: opt("hero", "strip"), required: true }), f("position", "Order", "number"), f("starts_at", "Show from", "datetime"), f("ends_at", "Show until", "datetime"), f("is_published", "Published", "boolean")],
    beforeSave(v) { if (v.cta_link && !/^(\/|https:\/\/)/.test(v.cta_link)) throw badRequest("validation", "Links start with / or https://"); },
  },
  {
    key: "content", title: "Content pages", description: "Editorial pages such as About and Play well.", from: "content_pages x", id: "x.slug", sort: "slug", table: "content_pages", pk: "slug", create: true, edit: true, remove: true, touch: true, idType: "text",
    columns: [c("slug", "x.slug", "Address"), c("title", "x.title", "Title"), c("title_ar", "x.title_ar", "Arabic title"), c("is_published", "x.is_published", "Published", "boolean"), c("updated_at", "x.updated_at", "Updated", "datetime")], search: ["x.title", "x.slug"],
    fields: [f("slug", "Address", "text", { required: true, createOnly: true, help: "Shown at /page/address" }), ...pair("title", "Title"), ...pair("body", "Text", "textarea"), f("is_published", "Published", "boolean")],
  },
  {
    key: "promotions", title: "Events and promotions", description: "Free-entry events. Joining is always free and rewards are virtual points.", from: "events e join games g on g.id = e.game_id", id: "e.id", sort: "-starts_at", table: "events", create: true, edit: true, remove: true,
    columns: [c("name", "e.name", "Event"), c("game", "g.name", "Game"), st("state", "case when now() < e.starts_at then 'upcoming' when now() > e.ends_at then 'ended' else 'live' end", "State", "upcoming", "live", "ended"), c("entrants", "(select count(*) from event_entries x where x.event_id = e.id)::int", "Players", "number"), c("points_reward", "e.points_reward", "Reward", "points"), c("is_published", "e.is_published", "Published", "boolean"), c("starts_at", "e.starts_at", "Starts", "datetime"), c("ends_at", "e.ends_at", "Ends", "datetime")], search: ["e.name"],
    fields: [...pair("name", "Name"), ...pair("description", "Description", "textarea"), f("game_id", "Game ID", "text", { required: true }), f("difficulty", "Difficulty", "select", { options: DIFF, required: true }), f("starts_at", "Starts", "datetime", { required: true }), f("ends_at", "Ends", "datetime", { required: true }), f("points_reward", "Virtual points for taking part", "number", { min: 0, max: 1000 }), f("is_published", "Published", "boolean")],
  },
  {
    key: "ads", title: "Advertisements", description: "Sponsored messages shown to Free members.", from: "ads a", id: "a.id", sort: "-created_at", table: "ads", create: true, edit: true, remove: true,
    columns: [c("sponsor", "a.sponsor", "Sponsor"), c("headline", "a.headline", "Headline"), st("placement", "a.placement", "Placement", "home", "game"), c("impressions", "a.impressions", "Views", "number"), c("clicks", "a.clicks", "Clicks", "number"), c("is_active", "a.is_active", "Active", "boolean"), c("created_at", "a.created_at", "Added", "datetime")], search: ["a.sponsor", "a.headline"],
    fields: [f("sponsor", "Sponsor", "text", { required: true }), ...pair("headline", "Headline"), f("link", "Link", "text", { required: true }), f("placement", "Placement", "select", { options: opt("home", "game"), required: true }), f("is_active", "Active", "boolean")], note: "Do not accept gambling, betting or alcohol sponsors on the free-play platform without legal approval.",
    beforeSave(v) { if (v.link && !/^(\/|https:\/\/)/.test(v.link)) throw badRequest("validation", "Links start with / or https://"); },
  },
  {
    key: "broadcasts", title: "Notifications", description: "Messages sent to players' notification centres.", from: "notification_broadcasts b", id: "b.id", sort: "-created_at", table: "notification_broadcasts", create: true, edit: true, remove: true,
    columns: [c("title", "b.title", "Title"), st("audience", "b.audience", "Audience", "all", "free", "plus", "elite"), st("status", "b.status", "Status", "draft", "sent"), c("recipients", "b.recipients", "Recipients", "number"), c("sent_at", "b.sent_at", "Sent", "datetime"), c("created_at", "b.created_at", "Created", "datetime")], search: ["b.title"],
    fields: [...pair("title", "Title"), ...pair("body", "Message", "textarea"), f("link", "Link", "text", { help: "Optional. Start with /" }), f("audience", "Audience", "select", { options: opt("all", "free", "plus", "elite"), required: true })],
    actions: [{ key: "send", label: "Send now", tone: "default", permission: "publish", confirm: "Every matching player who allows news receives this. It cannot be recalled.", when: { column: "status", in: ["draft"] }, run: async (x, id) => {
      const b = await x.db.one("update notification_broadcasts set status = 'sent', sent_at = now() where id::text = $1 and status = 'draft' returning *", [id]);
      if (!b) throw badRequest("alreadySent", "This message was already sent.");
      const users = await x.db.many("select p.id from profiles p left join subscriptions s on s.user_id = p.id and s.status = 'active' where p.status = 'active' and ($1 = 'all' or coalesce(s.plan_id, 'free') = $1)", [b.audience]);
      for (const u of users) await x.notify.send(u.id, { category: "news", title: b.title, titleAr: b.title_ar, body: b.body, bodyAr: b.body_ar, link: b.link ?? undefined });
      await x.db.run("update notification_broadcasts set recipients = $2 where id::text = $1", [id, users.length]);
    } }],
  },
  {
    key: "email_templates", title: "Email templates", description: "Wording of automatic emails. Words in {{braces}} are filled in when sent.", from: "email_templates t", id: "t.id", sort: "name", table: "email_templates", edit: true, touch: true, idType: "text",
    columns: [c("name", "t.name", "Template"), c("subject", "t.subject", "Subject"), c("sent", "(select count(*) from email_outbox o where o.template_id = t.id)::int", "Written to outbox", "number"), c("updated_at", "t.updated_at", "Updated", "datetime")], search: ["t.name", "t.subject"], note: "No email provider is connected. Messages are written to a local outbox instead of being delivered.",
    fields: [...pair("subject", "Subject"), ...pair("body", "Message", "textarea")],
  },
  {
    key: "translations", title: "Languages", description: "Override any interface text without a release. Changes appear within a minute.", from: "translations t", id: "t.id", sort: "key", table: "translations", create: true, edit: true, remove: true, touch: true,
    columns: [c("key", "t.key", "Text key"), st("locale", "t.locale", "Language", "en", "ar"), c("value", "t.value", "Text"), c("updated_at", "t.updated_at", "Updated", "datetime")], search: ["t.key", "t.value"],
    fields: [f("locale", "Language", "select", { options: [{ value: "en", label: "English" }, { value: "ar", label: "Arabic" }], required: true }), f("key", "Text key", "text", { required: true, help: "For example nav.home. Keys are listed in apps/web/messages." }), f("value", "Text", "textarea", { required: true })],
  },
  {
    key: "partners", title: "Partners", description: "Sponsors, technology, content and media partners.", from: "partners p", id: "p.id", sort: "-created_at", table: "partners", create: true, edit: true, remove: true,
    columns: [c("name", "p.name", "Partner"), st("kind", "p.kind", "Kind", "sponsor", "technology", "content", "media"), st("stage", "p.stage", "Stage", "prospect", "negotiating", "active", "ended"), c("contact_email", "p.contact_email", "Contact"), c("is_demo", "p.is_demo", "Demo", "boolean"), c("created_at", "p.created_at", "Added", "datetime")], search: ["p.name", "p.contact_email"],
    fields: [f("name", "Name", "text", { required: true }), f("kind", "Kind", "select", { options: opt("sponsor", "technology", "content", "media"), required: true }), f("contact_email", "Contact email"), f("stage", "Stage", "select", { options: opt("prospect", "negotiating", "active", "ended"), required: true }), f("notes", "Notes", "textarea")],
  },
  ...(["support", "complaints"] as const).map((key): Resource => ({
    key, title: key === "support" ? "Customer support" : "Complaints", description: key === "support" ? "All tickets. Open one to reply." : "Disputed results, account and subscription complaints.", from: "support_tickets t join profiles p on p.id = t.user_id left join profiles a on a.id = t.assigned_to", id: "t.id", sort: "-updated_at", where: key === "complaints" ? "t.category in ('game_result','account','subscription')" : undefined,
    columns: [c("number", "t.number", "Ticket"), c("subject", "t.subject", "Subject"), c("player", "p.username", "Player"), st("category", "t.category", "Category", ...(key === "support" ? ["technical", "game_result", "account", "subscription", "feedback", "other"] : ["game_result", "account", "subscription"])), st("priority", "t.priority", "Priority", "low", "normal", "high", "urgent"), st("status", "t.status", "Status", "open", "waiting_player", "resolved", "closed"), c("assignee", "a.username", "Assigned to"), c("first_reply", "round(extract(epoch from t.first_response_at - t.created_at) / 3600, 1)", "First reply (hours)", "number"), c("created_at", "t.created_at", "Opened", "datetime"), c("updated_at", "t.updated_at", "Updated", "datetime")],
    search: ["t.subject", "p.username", "t.number::text"], date: { sql: "t.created_at", label: "Opened" },
    actions: [
      { key: "assign", label: "Assign to me", tone: "default", permission: "edit", confirm: "You become responsible for the ticket.", bulk: true, run: (x, id) => x.db.run("update support_tickets set assigned_to = $2, updated_at = now() where id::text = $1", [id, x.user.id]) },
      { key: "priority", label: "Change priority", tone: "default", permission: "edit", confirm: "Changes the order of work.", fields: [f("priority", "Priority", "select", { options: opt("low", "normal", "high", "urgent"), required: true })], run: async (x, id, i) => { if (!["low", "normal", "high", "urgent"].includes(i.priority)) throw badRequest("validation", "Choose a priority."); await x.db.run("update support_tickets set priority = $2, updated_at = now() where id::text = $1", [id, i.priority]); } },
      { key: "resolve", label: "Resolve", tone: "default", permission: "edit", confirm: "The player can still reply to reopen it.", bulk: true, when: { column: "status", in: ["open", "waiting_player"] }, run: (x, id) => x.db.run("update support_tickets set status = 'resolved', resolved_at = now(), updated_at = now() where id::text = $1", [id]) },
    ],
  })),
  {
    key: "regions", title: "Regional availability", description: "Where players can register.", from: "regions r", id: "r.code", sort: "name", table: "regions", pk: "code", edit: true, touch: true, idType: "text",
    columns: [c("code", "r.code", "Code"), c("name", "r.name", "Country"), c("name_ar", "r.name_ar", "Arabic name"), c("is_available", "r.is_available", "Open", "boolean", { filter: [{ value: "true", label: "Open" }, { value: "false", label: "Closed" }] }), c("players", "(select count(*) from profiles p where p.country = r.code)::int", "Players", "number"), c("note", "r.note", "Note"), c("updated_at", "r.updated_at", "Updated", "datetime")], search: ["r.name", "r.code"],
    fields: [f("is_available", "Open for registration", "boolean"), f("note", "Note", "textarea")], note: "This covers the free-play product only. Any monetary product needs its own legal assessment per country.",
  },
  {
    key: "legal", title: "Legal documents", description: "Versioned documents. Publishing a version archives the previous one.", from: "legal_documents d", id: "d.id", sort: "-updated_at", table: "legal_documents", create: true, edit: true, touch: true,
    columns: [c("slug", "d.slug", "Document", "label"), c("version", "d.version", "Version"), c("title", "d.title", "Title"), st("status", "d.status", "Status", "draft", "published", "archived"), c("effective_at", "d.effective_at", "Effective", "date"), c("updated_at", "d.updated_at", "Updated", "datetime")], search: ["d.title", "d.slug"],
    fields: [f("slug", "Document key", "text", { required: true, createOnly: true, help: "terms, privacy or subscriptions" }), f("version", "Version", "text", { required: true }), ...pair("title", "Title"), ...pair("body", "Text", "textarea"), f("effective_at", "Effective date", "date")],
    actions: [{ key: "publish", label: "Publish", tone: "default", permission: "publish", confirm: "Replaces the version players see now.", needsReason: true, when: { column: "status", in: ["draft"] }, run: (x, id) => x.db.tx(async () => { const d = await x.db.one("select slug from legal_documents where id::text = $1", [id]); await x.db.run("update legal_documents set status = 'archived' where slug = $1 and status = 'published'", [d!.slug]); await x.db.run("update legal_documents set status = 'published', effective_at = coalesce(effective_at, current_date), updated_at = now() where id::text = $1", [id]); }) }],
  },
  {
    key: "audit", title: "Audit logs", description: "Every change made in this portal. Entries cannot be edited or removed.", from: "audit_logs l left join profiles p on p.id = l.actor_id", id: "l.id", sort: "-created_at",
    columns: [c("created_at", "l.created_at", "When", "datetime"), c("actor", "p.username", "Who"), c("actor_role", "l.actor_role", "Role", "tags", { sortable: true }), c("action", "l.action", "Action", "label"), c("entity", "l.entity", "Module", "module"), c("entity_id", "l.entity_id", "Record"), c("reason", "l.reason", "Reason"), c("before", "l.before", "Before", "json", { hidden: true }), c("after", "l.after", "After", "json", { hidden: true })],
    search: ["p.username", "l.action", "l.entity", "l.entity_id", "l.reason"], date: { sql: "l.created_at", label: "When" },
  },
  {
    key: "security", title: "Security monitoring", description: "Sign-ins, failures and account security changes.", from: "security_events e left join profiles p on p.id = e.user_id", id: "e.id", sort: "-created_at",
    columns: [c("created_at", "e.created_at", "When", "datetime"), c("player", "p.username", "Account"), c("kind", "e.kind", "Event", "label"), st("severity", "e.severity", "Severity", "info", "warning", "critical"), c("ip", "e.ip", "IP address"), c("user_agent", "e.user_agent", "Device", "text", { hidden: true }), c("detail", "e.detail", "Detail")], search: ["p.username", "e.kind", "e.ip"], date: { sql: "e.created_at", label: "When" },
    actions: [{ key: "signout", label: "Sign out everywhere", tone: "danger", permission: "manage", confirm: "Ends every session for this account.", needsReason: true, run: async (x, id) => { const e = await x.db.one("select user_id from security_events where id::text = $1", [id]); if (!e?.user_id) throw badRequest("noUser", "This event has no account."); await x.db.run("update app_auth.sessions set revoked_at = now() where user_id = $1 and revoked_at is null", [e.user_id]); x.bus.emit("signout", e.user_id); } }],
  },
  {
    key: "employees", title: "Employees", description: "Staff accounts and their roles.", from: "profiles p join auth.users u on u.id = p.id join lateral (select string_agg(r.name, ', ' order by r.position) as roles, max(x.granted_at) as granted_at from user_roles x join roles r on r.id = x.role_id where x.user_id = p.id having count(*) > 0) s on true left join app_auth.totp t on t.user_id = p.id", id: "p.id", sort: "username",
    columns: [c("username", "p.username", "Username"), c("display_name", "p.display_name", "Name"), c("email", "u.email", "Email"), c("roles", "s.roles", "Roles"), c("two_step", "t.enabled_at is not null", "Two-step sign-in", "boolean"), st("status", "p.status", "Status", "active", "suspended"), c("last_seen_at", "p.last_seen_at", "Last seen", "datetime"), c("granted_at", "s.granted_at", "Role granted", "datetime")], search: ["p.username", "p.display_name", "u.email"],
    note: "Give someone access with the Grant role button. They sign in with their normal account. Online, the portal asks them to connect an authenticator app the first time, unless the code is optional (see System health).",
    actions: [{ key: "reset_two_step", label: "Reset two-step sign-in", tone: "danger", permission: "manage", when: { column: "two_step", in: ["true"] }, needsReason: true,
      confirm: "For a lost or new phone. Make sure it is really this person who asks. Every session ends, and at the next sign-in to the portal they connect a new authenticator app.",
      run: async (x, id) => {
        if (id === x.user.id) throw badRequest("self", "Another Super Admin has to do this for you.");
        const roles = (await x.db.many("select role_id from user_roles where user_id = $1", [id])).map((r) => r.role_id);
        if (roles.includes("super_admin") && !x.user.roles.includes("super_admin")) throw forbidden("superAdmin", "Only a Super Admin can do this for a Super Admin.");
        await resetTwoStep(x.db, x.audit, x.notify, id);
        x.bus.emit("signout", id);
      } }],
  },
  {
    key: "expenses", title: "Expenses", description: "Operating costs used by profit and loss.", from: "expenses e", id: "e.id", sort: "-incurred_on", table: "expenses", create: true, edit: true, remove: true,
    columns: [c("incurred_on", "e.incurred_on", "Date", "date"), st("category", "e.category", "Category", "hosting", "staff", "marketing", "licensing", "support", "other"), c("description", "e.description", "Description"), c("amount_aed", "e.amount_aed", "Amount", "money"), c("is_demo", "e.is_demo", "Demo", "boolean", { filter: [{ value: "true", label: "Demo" }, { value: "false", label: "Real" }] })], search: ["e.description"], date: { sql: "e.incurred_on", label: "Date" },
    fields: [f("incurred_on", "Date", "date", { required: true }), f("category", "Category", "select", { options: opt("hosting", "staff", "marketing", "licensing", "support", "other"), required: true }), f("description", "Description", "text", { required: true }), f("amount_aed", "Amount (AED)", "number", { required: true, min: 0.01 })],
  },
  {
    key: "maintenance", title: "Maintenance", description: "Planned windows. Players see a notice 24 hours ahead.", from: "maintenance_windows m", id: "m.id", sort: "-starts_at", table: "maintenance_windows", create: true, edit: true, remove: true,
    columns: [c("title", "m.title", "Notice"), st("state", "case when not m.is_active then 'off' when now() < m.starts_at then 'upcoming' when now() > m.ends_at then 'ended' else 'live' end", "State", "upcoming", "live", "ended", "off"), c("blocks_play", "m.blocks_play", "Pauses play", "boolean"), c("starts_at", "m.starts_at", "Starts", "datetime"), c("ends_at", "m.ends_at", "Ends", "datetime")], search: ["m.title"],
    fields: [...pair("title", "Notice"), f("starts_at", "Starts", "datetime", { required: true }), f("ends_at", "Ends", "datetime", { required: true }), f("blocks_play", "Pause all play during the window", "boolean"), f("is_active", "Active", "boolean")],
  },
];
export const byKey = new Map(resources.map((r) => [r.key as string, r]));
