import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Post, Put, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import type { Locale, Privacy } from "@lush/types";
import { breakSchema, groupSchema, limitsSchema, notificationPrefsSchema, privacySchema, profileSchema, replySchema, reportSchema, subscribeSchema, ticketSchema } from "@lush/validation";
import { ApiError, ApiZod, badRequest, forbidden, limit, Loc, notFound, Public, User, zod, type SessionUser } from "../common/http";
import { Db } from "../db/database";
import { Notifier, Points, Presence, Settings } from "../services/core";
import { Membership } from "../services/membership";
import { Limits, PlayService } from "../services/play";

const PAGE = 20;
const CARD = `p.id, p.username, p.display_name as "displayName", p.avatar, p.country, p.is_demo as "isDemo"`;

@ApiTags("Account") @Controller("account")
export class AccountController {
  constructor(@Inject(Db) private readonly db: Db, @Inject(Points) private readonly points: Points, @Inject(Limits) private readonly limits: Limits, @Inject(Membership) private readonly membership: Membership, @Inject(Settings) private readonly settings: Settings) {}

  @Put("profile") @ApiZod(profileSchema) async profile(@User() u: SessionUser, @Body(zod(profileSchema)) d: any) {
    if (await this.db.one("select 1 as x from profiles where lower(username) = lower($1) and id <> $2", [d.username, u.id])) throw new ApiError(409, "usernameTaken", "This username is taken.", { fields: { username: "usernameTaken" } });
    if (!(await this.db.one("select 1 as x from regions where code = $1", [d.country]))) throw badRequest("region", "Unknown country.");
    await this.db.run("update profiles set username = $2, display_name = $3, country = $4 where id = $1", [u.id, d.username, d.displayName, d.country]);
    return { ok: true };
  }
  @Put("privacy") async privacy(@User() u: SessionUser, @Body(zod(privacySchema)) d: any) { await this.db.run("update user_preferences set privacy = $2::jsonb where user_id = $1", [u.id, JSON.stringify(d)]); return { ok: true }; }
  @Put("notifications") async prefs(@User() u: SessionUser, @Body(zod(notificationPrefsSchema)) d: any) { await this.db.run("update user_preferences set notifications = $2::jsonb where user_id = $1", [u.id, JSON.stringify(d)]); return { ok: true }; }
  @Put("locale/:locale") async locale(@User() u: SessionUser, @Param("locale") l: string) { await this.db.run("update user_preferences set locale = $2 where user_id = $1", [u.id, l === "ar" ? "ar" : "en"]); return { ok: true }; }

  /* Virtual wallet */
  @Get("wallet") async wallet(@User() u: SessionUser, @Query() q: Record<string, string>) {
    const p: unknown[] = [u.id];
    const w = ["user_id = $1"];
    if (q.category) { p.push(q.category); w.push(`category = $${p.length}`); }
    if (q.q) { p.push(`%${q.q.slice(0, 60)}%`); w.push(`(description ilike $${p.length} or reference ilike $${p.length})`); }
    const page = Math.max(1, Number(q.page) || 1);
    const s = this.settings;
    const [acc, rows, total, sums, game, win, cap, welcome] = await Promise.all([
      this.db.one("select balance from points_accounts where user_id = $1", [u.id]),
      this.db.many(`select reference, amount, balance_after as "balanceAfter", category, description, match_id as "matchId", created_at as "createdAt" from points_ledger where ${w.join(" and ")} order by id desc limit ${PAGE} offset ${(page - 1) * PAGE}`, p),
      this.db.one(`select count(*)::int as n from points_ledger where ${w.join(" and ")}`, p),
      this.db.one("select coalesce(sum(amount) filter (where amount > 0),0)::int as earned, coalesce(-sum(amount) filter (where amount < 0),0)::int as spent, coalesce(sum(amount) filter (where created_at > now() - interval '7 days' and amount > 0),0)::int as week from points_ledger where user_id = $1", [u.id]),
      // The amounts the site is using now, so the page that explains them can't go out of date.
      s.get("points_per_game", 10), s.get("points_per_win", 25), s.get("points_daily_cap", 500), s.get("points_welcome", 100),
    ]);
    return { balance: Number(acc?.balance ?? 0), ...sums, rules: { game, win, cap, welcome }, items: rows, total: total!.n, page, size: PAGE };
  }
  @Get("matches") async matches(@User() u: SessionUser, @Loc() loc: Locale, @Query() q: Record<string, string>) {
    const page = Math.max(1, Number(q.page) || 1);
    const rows = await this.db.many(`select r.match_id as id, r.game_id as "gameId", ${loc === "ar" ? "g.name_ar" : "g.name"} as "gameName", g.slug, m.mode, r.score, r.stats, r.duration_ms as "durationMs", r.difficulty, mp.outcome, r.created_at as "createdAt",
      coalesce((select array_agg(p.display_name) from match_participants o join profiles p on p.id = o.user_id where o.match_id = m.id and o.user_id <> $1), '{}') as opponents, count(*) over ()::int as total
      from match_results r join matches m on m.id = r.match_id join games g on g.id = r.game_id join match_participants mp on mp.match_id = r.match_id and mp.user_id = r.user_id
      where r.user_id = $1 and ($2::text = '' or r.game_id = $2::text) and ($3::text = '' or m.mode = $3::text) order by r.created_at desc limit ${PAGE} offset ${(page - 1) * PAGE}`, [u.id, q.game ?? "", q.mode ?? ""]);
    return { items: rows.map(({ total: _t, ...r }) => r), total: rows[0]?.total ?? 0, page, size: PAGE };
  }

  /* Avatars, accents and badges */
  @Get("cosmetics") async cosmetics(@User() u: SessionUser, @Loc() loc: Locale) {
    const plan = await this.membership.plan(u.id);
    const rank: Record<string, number> = { free: 0, plus: 1, elite: 2 };
    const rows = await this.db.many(`select c.id, ${loc === "ar" ? "c.name_ar" : "c.name"} as name, c.kind, c.value, c.required_plan as plan, c.points_price as price, uc.user_id is not null as owned, coalesce(uc.equipped, false) as equipped from cosmetic_products c left join user_cosmetics uc on uc.product_id = c.id and uc.user_id = $1 where c.is_active order by c.position`, [u.id]);
    return rows.map((r) => ({ ...r, locked: rank[r.plan]! > rank[plan.id]!, owned: r.owned || r.price === 0 }));
  }
  @HttpCode(200) @Post("cosmetics/:id/equip") async equip(@User() u: SessionUser, @Param("id") id: string) {
    const c = await this.db.one("select * from cosmetic_products where id = $1 and is_active", [id]);
    if (!c) throw notFound("Item");
    const rank: Record<string, number> = { free: 0, plus: 1, elite: 2 };
    if (rank[c.required_plan]! > rank[(await this.membership.plan(u.id)).id]!) throw new ApiError(403, c.required_plan === "elite" ? "needsElite" : "needsPlus", "This item needs a higher plan.", { plan: c.required_plan });
    await this.db.tx(async () => {
      const owned = await this.db.one("select 1 as x from user_cosmetics where user_id = $1 and product_id = $2", [u.id, id]);
      if (!owned && c.points_price > 0 && (await this.points.move(u.id, -c.points_price, "cosmetic", `Unlocked ${c.name}`)) === null) throw badRequest("notEnoughPoints", "You do not have enough virtual points.");
      await this.db.run("update user_cosmetics set equipped = false where user_id = $1 and product_id in (select id from cosmetic_products where kind = $2)", [u.id, c.kind]);
      await this.db.run("insert into user_cosmetics (user_id, product_id, equipped) values ($1,$2,true) on conflict (user_id, product_id) do update set equipped = true", [u.id, id]);
      if (c.kind === "avatar") await this.db.run("update profiles set avatar = $2 where id = $1", [u.id, c.value]);
    });
    return { ok: true };
  }

  /* Play limits */
  @Get("limits") limitsGet(@User() u: SessionUser) { return this.limits.status(u.id); }
  @Put("limits") async limitsSet(@User() u: SessionUser, @Body(zod(limitsSchema)) d: any) { await this.db.run("insert into responsible_limits (user_id, daily_minutes) values ($1,$2) on conflict (user_id) do update set daily_minutes = excluded.daily_minutes, updated_at = now()", [u.id, d.dailyMinutes]); return this.limits.status(u.id); }
  @HttpCode(200) @Post("limits/break") async takeBreak(@User() u: SessionUser, @Body(zod(breakSchema)) d: any) {
    const span = { day: "1 day", week: "7 days", month: "1 month", six_months: "6 months", year: "1 year" }[d.kind as "day"];
    const col = d.kind === "six_months" || d.kind === "year" ? "excluded_until" : "break_until";
    // greatest(): a break can be extended but never shortened, including by the player.
    await this.db.run(`insert into responsible_limits (user_id, ${col}) values ($1, now() + $2::interval) on conflict (user_id) do update set ${col} = greatest(responsible_limits.${col}, excluded.${col}), updated_at = now()`, [u.id, span]);
    return this.limits.status(u.id);
  }

  /* Notifications */
  @Get("notifications") async list(@User() u: SessionUser, @Loc() loc: Locale, @Query() q: Record<string, string>) {
    const page = Math.max(1, Number(q.page) || 1);
    const ar = loc === "ar";
    const rows = await this.db.many(`select id, category, ${ar ? "title_ar" : "title"} as title, ${ar ? "body_ar" : "body"} as body, link, read_at as "readAt", created_at as "createdAt", count(*) over ()::int as total from notifications where user_id = $1 and ($2::text = '' or category = $2::text) and ($3::boolean is false or read_at is null) order by created_at desc limit ${PAGE} offset ${(page - 1) * PAGE}`, [u.id, q.category ?? "", q.unread === "1"]);
    return { items: rows.map(({ total: _t, ...r }) => r), total: rows[0]?.total ?? 0, page, size: PAGE };
  }
  @HttpCode(200) @Post("notifications/read") async read(@User() u: SessionUser, @Body() b: { id?: string }) { await this.db.run("update notifications set read_at = now() where user_id = $1 and read_at is null and ($2::uuid is null or id = $2::uuid)", [u.id, b?.id ?? null]); return { ok: true }; }
  @Delete("notifications/:id") async del(@User() u: SessionUser, @Param("id") id: string) { await this.db.run("delete from notifications where id = $1 and user_id = $2", [id, u.id]); return { ok: true }; }

  /* Membership */
  @Get("membership") async member(@User() u: SessionUser) {
    const current = await this.membership.current(u.id);
    const [history, invoices] = await Promise.all([
      this.db.many(`select s.id, s.plan_id as plan, s.period, s.status, s.price_aed as "priceAed", s.started_at as "startedAt", coalesce(s.ended_at, s.renews_at) as "endsAt" from subscriptions s where s.user_id = $1 order by s.started_at desc limit 24`, [u.id]),
      this.db.many(`select number, description, amount_aed as "amountAed", status, issued_at as "issuedAt" from subscription_invoices where user_id = $1 order by issued_at desc limit 24`, [u.id]),
    ]);
    return { current, history, invoices };
  }
  @HttpCode(200) @Post("membership/subscribe") @ApiZod(subscribeSchema) subscribe(@User() u: SessionUser, @Loc() loc: Locale, @Body(zod(subscribeSchema)) d: any) { return this.membership.subscribe(u.id, d.planId, d.period, loc); }
  @HttpCode(200) @Post("membership/cancel") cancel(@User() u: SessionUser) { return this.membership.cancel(u.id); }
}

@ApiTags("Social") @Controller("social")
export class SocialController {
  constructor(@Inject(Db) private readonly db: Db, @Inject(Notifier) private readonly notify: Notifier, @Inject(Presence) private readonly presence: Presence, @Inject(PlayService) private readonly play: PlayService, @Inject(Membership) private readonly membership: Membership) {}
  private withPresence(rows: any[]) { return rows.map(({ privacy, ...r }) => ({ ...r, badge: r.badge ?? null, online: privacy?.showOnline !== false && this.presence.online(r.id) })); }
  private areFriends(a: string, b: string) { return this.db.one("select 1 as x from friendships where user_a = least($1::uuid,$2::uuid) and user_b = greatest($1::uuid,$2::uuid)", [a, b]); }

  @Get("friends") async friends(@User() u: SessionUser) {
    const [friends, incoming, outgoing, blocked] = await Promise.all([
      this.db.many(`select ${CARD}, pr.privacy, p.last_seen_at as "lastSeenAt" from friendships f join profiles p on p.id = case when f.user_a = $1 then f.user_b else f.user_a end join user_preferences pr on pr.user_id = p.id where $1 in (f.user_a, f.user_b) order by p.display_name`, [u.id]),
      this.db.many(`select r.id as "requestId", ${CARD}, r.created_at as "createdAt" from friend_requests r join profiles p on p.id = r.from_user where r.to_user = $1 and r.status = 'pending' order by r.created_at desc`, [u.id]),
      this.db.many(`select r.id as "requestId", ${CARD}, r.created_at as "createdAt" from friend_requests r join profiles p on p.id = r.to_user where r.from_user = $1 and r.status = 'pending' order by r.created_at desc`, [u.id]),
      this.db.many(`select ${CARD} from user_blocks b join profiles p on p.id = b.blocked where b.blocker = $1 order by b.created_at desc`, [u.id]),
    ]);
    return { friends: this.withPresence(friends).sort((a, b) => Number(b.online) - Number(a.online)), incoming, outgoing, blocked };
  }
  @Get("search") async search(@User() u: SessionUser, @Query("q") q = "") {
    limit(`search:${u.id}`, 60, 60_000);
    if (q.trim().length < 2) return [];
    return this.withPresence(await this.db.many(`select ${CARD}, pr.privacy, exists (select 1 from friendships f where f.user_a = least(p.id, $1::uuid) and f.user_b = greatest(p.id, $1::uuid)) as "isFriend", exists (select 1 from friend_requests r where r.status = 'pending' and p.id in (r.from_user, r.to_user) and $1::uuid in (r.from_user, r.to_user)) as pending
      from profiles p join user_preferences pr on pr.user_id = p.id where p.id <> $1 and p.status = 'active' and pr.privacy->>'profile' <> 'private' and (p.username ilike $2 or p.display_name ilike $2) and not exists (select 1 from user_blocks b where (b.blocker = p.id and b.blocked = $1) or (b.blocker = $1 and b.blocked = p.id)) order by (lower(p.username) = lower($3)) desc, p.username limit 20`, [u.id, `%${q.trim().slice(0, 30).replace(/[%_\\]/g, "\\$&")}%`, q.trim()]));
  }
  @HttpCode(200) @Post("requests/:username") async request(@User() u: SessionUser, @Param("username") name: string) {
    limit(`friend:${u.id}`, 30, 3_600_000);
    const t = await this.db.one("select p.id, pr.privacy from profiles p join user_preferences pr on pr.user_id = p.id where lower(p.username) = lower($1) and p.status = 'active'", [name]);
    if (!t || t.id === u.id) throw notFound("Player");
    if (await this.areFriends(u.id, t.id)) throw badRequest("alreadyFriends", "You are already friends.");
    if (await this.db.one("select 1 as x from user_blocks where (blocker = $1 and blocked = $2) or (blocker = $2 and blocked = $1)", [u.id, t.id])) throw notFound("Player");
    const reverse = await this.db.one("select id from friend_requests where from_user = $1 and to_user = $2 and status = 'pending'", [t.id, u.id]);
    if (reverse) return this.decide(u, reverse.id, "accept");
    if (t.privacy?.friendRequests === false) throw forbidden("noRequests", "This player is not accepting friend requests.");
    if (!(await this.db.run("insert into friend_requests (from_user, to_user) values ($1,$2) on conflict do nothing", [u.id, t.id]))) throw badRequest("alreadyRequested", "A request is already waiting.");
    await this.notify.send(t.id, { category: "social", title: `${u.displayName} wants to be friends`, titleAr: `${u.displayName} يريد إضافتك صديقًا`, link: "/friends" });
    return { ok: true };
  }
  @HttpCode(200) @Post("requests/:id/:decision") async decide(@User() u: SessionUser, @Param("id") id: string, @Param("decision") d: string): Promise<{ ok: true; friends?: true }> {
    const status = { accept: "accepted", decline: "declined", cancel: "cancelled" }[d];
    if (!status) throw badRequest("invalid", "Unknown decision.");
    const r = await this.db.one(`update friend_requests set status = $3, decided_at = now() where id = $1 and ${d === "cancel" ? "from_user" : "to_user"} = $2 and status = 'pending' returning from_user, to_user`, [id, u.id, status]);
    if (!r) throw notFound("Request");
    if (d !== "accept") return { ok: true };
    await this.db.run("insert into friendships (user_a, user_b) values (least($1::uuid,$2::uuid), greatest($1::uuid,$2::uuid)) on conflict do nothing", [r.from_user, r.to_user]);
    await this.notify.send(r.from_user, { category: "social", title: `${u.displayName} accepted your friend request`, titleAr: `${u.displayName} قبل طلب الصداقة`, link: `/player/${u.username}` });
    for (const p of [r.from_user, r.to_user]) await this.play.achievements(p);
    return { ok: true, friends: true };
  }
  @Delete("friends/:id") async remove(@User() u: SessionUser, @Param("id") id: string) { await this.db.run("delete from friendships where user_a = least($1::uuid,$2::uuid) and user_b = greatest($1::uuid,$2::uuid)", [u.id, id]); return { ok: true }; }
  @Put("blocks/:id") async block(@User() u: SessionUser, @Param("id") id: string) {
    if (id === u.id) throw badRequest("invalid", "You cannot block yourself.");
    await this.db.tx(async () => {
      await this.db.run("insert into user_blocks (blocker, blocked) values ($1,$2) on conflict do nothing", [u.id, id]);
      await this.db.run("delete from friendships where user_a = least($1::uuid,$2::uuid) and user_b = greatest($1::uuid,$2::uuid)", [u.id, id]);
      await this.db.run("update friend_requests set status = 'cancelled', decided_at = now() where status = 'pending' and $1::uuid in (from_user, to_user) and $2::uuid in (from_user, to_user)", [u.id, id]);
    });
    return { ok: true };
  }
  @Delete("blocks/:id") async unblock(@User() u: SessionUser, @Param("id") id: string) { await this.db.run("delete from user_blocks where blocker = $1 and blocked = $2", [u.id, id]); return { ok: true }; }
  @Post("reports") @ApiZod(reportSchema) async report(@User() u: SessionUser, @Body(zod(reportSchema)) d: any) {
    limit(`report:${u.id}`, 10, 3_600_000);
    const t = await this.db.one("select id from profiles where lower(username) = lower($1)", [d.username]);
    if (!t || t.id === u.id) throw notFound("Player");
    await this.db.run("insert into player_reports (reporter_id, reported_id, match_id, reason, detail) values ($1,$2,(select id from matches where id = $3::uuid),$4,$5)", [u.id, t.id, d.matchId ?? null, d.reason, d.detail]);
    return { ok: true };
  }
  @Public() @Get("players/:username") async player(@Param("username") name: string, @Loc() loc: Locale, @User() u?: SessionUser) {
    const p = await this.db.one(`select ${CARD}, p.created_at as "createdAt", pr.privacy from profiles p join user_preferences pr on pr.user_id = p.id where lower(p.username) = lower($1) and p.status = 'active'`, [name]);
    if (!p) throw notFound("Player");
    const privacy = p.privacy as Privacy;
    const self = u?.id === p.id;
    const friend = u ? Boolean(await this.areFriends(u.id, p.id)) : false;
    if (u && !self && (await this.db.one("select 1 as x from user_blocks where blocker = $1 and blocked = $2", [p.id, u.id]))) throw notFound("Player");
    const plan = await this.membership.plan(p.id);
    const base = { ...this.withPresence([{ ...p, badge: plan.entitlements.includes("elite_badge") ? "elite" : null }])[0], self, friend, plan: plan.id };
    if (!self && !(privacy.profile === "public" || (privacy.profile === "friends" && friend))) return { ...base, hidden: true, country: null, createdAt: null };
    const n = loc === "ar" ? "name_ar" : "name";
    const [stats, achievements, totals, trend] = await Promise.all([
      this.db.many(`select s.game_id as "gameId", g.${n} as "gameName", g.slug, g.artwork, s.played, s.wins, s.losses, s.draws, s.best_score as best, s.rating, case when s.played > 0 then (s.total_score / s.played)::int else 0 end as average from player_stats s join games g on g.id = s.game_id where s.user_id = $1 order by s.played desc`, [p.id]),
      this.db.many(`select a.id, a.${n} as name, a.icon, ua.earned_at as "earnedAt" from user_achievements ua join achievements a on a.id = ua.achievement_id where ua.user_id = $1 order by ua.earned_at desc`, [p.id]),
      this.db.one("select coalesce(sum(played),0)::int as played, coalesce(sum(wins),0)::int as wins, coalesce(sum(losses),0)::int as losses, coalesce(sum(draws),0)::int as draws from player_stats where user_id = $1", [p.id]),
      // Advanced statistics are a Plus feature, shown to the owner only.
      self && plan.entitlements.includes("advanced_stats") ? this.db.many(`select game_id as "gameId", score, created_at as "createdAt" from (select * from match_results where user_id = $1 order by created_at desc limit 60) x order by created_at`, [p.id]) : null,
    ]);
    return { ...base, stats, achievements, totals, trend };
  }

  /* Groups */
  @Get("groups") async groups(@User() u: SessionUser) {
    return this.db.many(`select g.id, g.name, g.description, g.owner_id = $1 as owner, (select count(*)::int from group_members m where m.group_id = g.id) as members, exists (select 1 from group_members m where m.group_id = g.id and m.user_id = $1) as joined from groups g order by joined desc, members desc, g.created_at desc limit 40`, [u.id]);
  }
  @Post("groups") async groupCreate(@User() u: SessionUser, @Body(zod(groupSchema)) d: any) {
    if ((await this.db.one("select count(*)::int as n from groups where owner_id = $1", [u.id]))!.n >= 3) throw badRequest("groupLimit", "You can run up to three groups.");
    return this.db.tx(async () => { const g = await this.db.one("insert into groups (name, description, owner_id) values ($1,$2,$3) returning id", [d.name, d.description, u.id]); await this.db.run("insert into group_members (group_id, user_id) values ($1,$2)", [g!.id, u.id]); return g; });
  }
  @Get("groups/:id") async group(@Param("id") id: string) { return this.withPresence(await this.db.many(`select ${CARD}, pr.privacy from group_members m join profiles p on p.id = m.user_id join user_preferences pr on pr.user_id = p.id where m.group_id = $1 order by m.joined_at limit 100`, [id])); }
  @Put("groups/:id/membership") async joinGroup(@User() u: SessionUser, @Param("id") id: string) { await this.db.run("insert into group_members (group_id, user_id) select id, $2 from groups where id = $1 on conflict do nothing", [id, u.id]); return { ok: true }; }
  @Delete("groups/:id/membership") async leaveGroup(@User() u: SessionUser, @Param("id") id: string) {
    const g = await this.db.one("select owner_id from groups where id = $1", [id]);
    if (g?.owner_id === u.id) await this.db.run("delete from groups where id = $1", [id]); else await this.db.run("delete from group_members where group_id = $1 and user_id = $2", [id, u.id]);
    return { ok: true };
  }
}

@ApiTags("Support") @Controller("support")
export class SupportController {
  constructor(@Inject(Db) private readonly db: Db) {}
  @Get("tickets") tickets(@User() u: SessionUser) { return this.db.many(`select id, number, category, priority, subject, status, created_at as "createdAt", updated_at as "updatedAt" from support_tickets where user_id = $1 order by updated_at desc limit 100`, [u.id]); }
  @Post("tickets") @ApiZod(ticketSchema) create(@User() u: SessionUser, @Body(zod(ticketSchema)) d: any) {
    limit(`ticket:${u.id}`, 10, 3_600_000);
    return this.db.tx(async () => {
      const t = await this.db.one("insert into support_tickets (user_id, category, priority, subject, match_id) values ($1,$2,$3,$4,(select match_id from match_participants where match_id = $5::uuid and user_id = $1)) returning id, number", [u.id, d.category, d.priority, d.subject, d.matchId ?? null]);
      await this.db.run("insert into support_messages (ticket_id, author_id, body) values ($1,$2,$3)", [t!.id, u.id, d.body]);
      return t;
    });
  }
  @Get("tickets/:id") async ticket(@User() u: SessionUser, @Param("id") id: string) {
    const t = await this.db.one(`select id, number, category, priority, subject, status, match_id as "matchId", created_at as "createdAt" from support_tickets where id::text = $1 and user_id = $2`, [id, u.id]);
    if (!t) throw notFound("Ticket");
    return { ...t, messages: await this.db.many(`select m.id, m.is_staff as "isStaff", m.body, m.created_at as "createdAt" from support_messages m where m.ticket_id = $1 and not m.is_internal order by m.created_at`, [t.id]) };
  }
  @HttpCode(200) @Post("tickets/:id/reply") async reply(@User() u: SessionUser, @Param("id") id: string, @Body(zod(replySchema)) d: any) {
    const t = await this.db.one("update support_tickets set status = 'open', updated_at = now() where id::text = $1 and user_id = $2 and status <> 'closed' returning id", [id, u.id]);
    if (!t) throw badRequest("ticketClosed", "This ticket is closed.");
    await this.db.run("insert into support_messages (ticket_id, author_id, body) values ($1,$2,$3)", [t.id, u.id, d.body]);
    return { ok: true };
  }
  @HttpCode(200) @Post("tickets/:id/close") async close(@User() u: SessionUser, @Param("id") id: string) { await this.db.run("update support_tickets set status = 'closed', resolved_at = coalesce(resolved_at, now()), updated_at = now() where id::text = $1 and user_id = $2", [id, u.id]); return { ok: true }; }
}
