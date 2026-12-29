import { Body, Controller, Delete, Get, HttpCode, Inject, Injectable, Param, Post, Put, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import type { Difficulty, InputEvent } from "@lush/game-sdk";
import type { Game, Locale } from "@lush/types";
import { finishSchema, startSchema } from "@lush/validation";
import { ApiZod, Loc, notFound, Public, User, zod, type SessionUser } from "../common/http";
import { config } from "../config";
import { Db } from "../db/database";
import { Rooms } from "../rooms/rooms";
import { Presence, Settings } from "../services/core";
import { PlayService } from "../services/play";

const L = (loc: Locale, col: string, t = "") => (loc === "ar" ? `coalesce(nullif(${t}${col}_ar, ''), ${t}${col})` : `${t}${col}`);
@Injectable()
export class Catalog {
  constructor(@Inject(Db) private readonly db: Db, @Inject(Presence) private readonly presence: Presence) {}
  async games(loc: Locale, where = "", params: unknown[] = [], tail = "order by g.position"): Promise<Game[]> {
    const rows = await this.db.many(`select g.id, g.slug, ${L(loc, "name", "g.")} as name, ${L(loc, "short_description", "g.")} as short, ${L(loc, "description", "g.")} as description, ${L(loc, "instructions", "g.")} as instructions,
      g.category_id as category, ${L(loc, "name", "c.")} as "categoryName", g.also_in as "alsoIn", g.provider_id as provider, v.name as "providerName", g.developer, g.artwork, g.devices, g.min_players as "minPlayers", g.max_players as "maxPlayers", g.duration_seconds as "durationSeconds",
      g.difficulty, g.modes, g.release_date as "releaseDate", g.version, g.status, (g.is_playable and g.status = 'published') as playable, g.is_featured as featured, g.is_original as original, g.popularity, g.accessibility
      from games g join game_categories c on c.id = g.category_id join game_providers v on v.id = g.provider_id where g.status in ('published','coming_soon','maintenance') ${where} ${tail}`, params);
    return rows.map((g) => ({ ...g, playingNow: this.presence.playingNow(g.id) })) as unknown as Game[];
  }
}

@ApiTags("Catalogue") @Controller()
export class CatalogController {
  constructor(@Inject(Db) private readonly db: Db, @Inject(Catalog) private readonly catalog: Catalog, @Inject(PlayService) private readonly play: PlayService, @Inject(Settings) private readonly settings: Settings, @Inject(Rooms) private readonly rooms: Rooms) {}

  @Public() @Get("games") async list(@Loc() loc: Locale, @Query() q: Record<string, string>) {
    const where: string[] = [];
    const p: unknown[] = [];
    const add = (sql: string, v: unknown) => { p.push(v); where.push(sql.replaceAll("?", `$${p.length}`)); };
    if (q.q) add("(g.name ilike ? or g.name_ar ilike ? or g.short_description ilike ?)", `%${q.q.slice(0, 60).replace(/[%_\\]/g, "\\$&")}%`);
    if (q.category) add("(g.category_id = ?::text or ?::text = any(g.also_in))", q.category);
    if (q.provider) add("g.provider_id = ?", q.provider);
    if (q.mode === "solo" || q.mode === "multiplayer") add("?::text = any(g.modes)", q.mode);
    if (q.available === "1") where.push("g.is_playable and g.status = 'published'");
    if (q.ids) add("g.id = any(?::text[])", q.ids.split(",").slice(0, 60));
    const sort = { name: "g.name", newest: "g.release_date desc nulls last, g.position", popular: "g.popularity desc, g.position" }[q.sort ?? ""] ?? "(g.status = 'published') desc, g.position";
    const size = Math.min(48, Math.max(1, Number(q.size) || 24));
    const page = Math.max(1, Number(q.page) || 1);
    const all = await this.catalog.games(loc, where.length ? `and ${where.join(" and ")}` : "", p, `order by ${sort}`);
    return { items: all.slice((page - 1) * size, page * size), total: all.length, page, size };
  }
  @Public() @Get("games/:slug") async one(@Param("slug") slug: string, @Loc() loc: Locale, @User() u?: SessionUser) {
    const [g] = await this.catalog.games(loc, "and g.slug = $1", [slug]);
    if (!g) throw notFound("Game");
    const related = await this.catalog.games(loc, "and g.id <> $1 and (g.category_id = $2 or $2 = any(g.also_in))", [g.id, g.category], "order by (g.status = 'published') desc, g.position limit 6");
    const mine = u ? await this.db.one(`select played, wins, losses, draws, best_score as "best", rating, case when played > 0 then (total_score / played)::int else 0 end as average from player_stats where user_id = $1 and game_id = $2`, [u.id, g.id]) : null;
    const versions = await this.db.many(`select version, notes, released_at as "releasedAt" from game_versions where game_id = $1 order by released_at desc limit 5`, [g.id]);
    return { game: g, related, mine, versions };
  }
  @Public() @Get("categories") categories(@Loc() loc: Locale) {
    return this.db.many(`select c.id, ${L(loc, "name", "c.")} as name, c.icon, (select count(*)::int from games g where g.status in ('published','coming_soon','maintenance') and (g.category_id = c.id or c.id = any(g.also_in))) as count from game_categories c where c.is_active order by c.position`);
  }
  @Public() @Get("providers") providers() { return this.db.many("select p.id, p.name from game_providers p where p.is_active and exists (select 1 from games g where g.provider_id = p.id) order by p.name"); }

  @Public() @Get("home") async home(@Loc() loc: Locale, @User() u?: SessionUser) {
    const [games, banners, announcements, events, plans] = await Promise.all([
      this.catalog.games(loc),
      this.db.many(`select id, ${L(loc, "title")} as title, ${L(loc, "subtitle")} as subtitle, ${L(loc, "cta_label")} as "ctaLabel", cta_link as "ctaLink", artwork, placement from banners where is_published and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()) order by position`),
      this.db.many(`select id, ${L(loc, "title")} as title, ${L(loc, "body")} as body, published_at as "publishedAt" from announcements where is_published and published_at <= now() order by published_at desc limit 3`),
      this.events(loc, u), this.plans(loc),
    ]);
    const recent = u ? (await this.db.many("select game_id from recently_played where user_id = $1 order by played_at desc limit 8", [u.id])).map((r) => r.game_id as string) : [];
    return { games, banners, announcements, events, plans, recent };
  }
  @Public() @Get("events") events(@Loc() loc: Locale, @User() u?: SessionUser) {
    return this.db.many(`select e.id, ${L(loc, "name", "e.")} as name, ${L(loc, "description", "e.")} as description, e.game_id as "gameId", ${L(loc, "name", "g.")} as "gameName", g.slug, g.artwork, e.difficulty, e.starts_at as "startsAt", e.ends_at as "endsAt", e.points_reward as reward,
      (select count(*)::int from event_entries x where x.event_id = e.id) as entrants, exists (select 1 from event_entries x where x.event_id = e.id and x.user_id = $1::uuid) as joined,
      case when now() < e.starts_at then 'upcoming' when now() > e.ends_at then 'ended' else 'live' end as state from events e join games g on g.id = e.game_id where e.is_published and e.ends_at > now() - interval '14 days' order by (e.ends_at > now()) desc, e.starts_at`, [u?.id ?? null]);
  }
  @Public() @Get("events/:id/board") board(@Param("id") id: string) {
    return this.db.many(`select row_number() over (order by max(s.score) desc)::int as rank, s.user_id as id, s.username, s.display_name as "displayName", s.avatar, s.country, max(s.score)::int as score from events e join event_entries x on x.event_id = e.id join leaderboard_scores s on s.user_id = x.user_id and s.game_id = e.game_id and s.difficulty = e.difficulty
      and s.created_at between greatest(e.starts_at, x.joined_at) and e.ends_at where e.id = $1 group by s.user_id, s.username, s.display_name, s.avatar, s.country order by score desc limit 20`, [id]);
  }
  @HttpCode(200) @Post("events/:id/join") async join(@Param("id") id: string, @User() u: SessionUser) {
    if (!(await this.db.one("select 1 as x from events where id = $1 and is_published and ends_at > now()", [id]))) throw notFound("Event");
    await this.db.run("insert into event_entries (event_id, user_id) values ($1,$2) on conflict do nothing", [id, u.id]);
    return { ok: true };
  }
  @Public() @Get("plans") plans(@Loc() loc: Locale) { return this.db.many(`select id, ${L(loc, "name")} as name, ${L(loc, "tagline")} as tagline, monthly_aed as monthly, annual_aed as annual, ${loc === "ar" ? "features_ar" : "features"} as features from membership_plans where is_active order by position`); }

  @Put("games/:id/favourite") async favourite(@Param("id") id: string, @User() u: SessionUser) { await this.db.run("insert into game_favourites (user_id, game_id) select $1, id from games where id = $2 on conflict do nothing", [u.id, id]); return { ok: true }; }
  @Delete("games/:id/favourite") async unfavourite(@Param("id") id: string, @User() u: SessionUser) { await this.db.run("delete from game_favourites where user_id = $1 and game_id = $2", [u.id, id]); return { ok: true }; }
  @Get("recent") async recent(@Loc() loc: Locale, @User() u: SessionUser) {
    const rows = await this.db.many(`select game_id, played_at from recently_played where user_id = $1 order by played_at desc limit 24`, [u.id]);
    const games = await this.catalog.games(loc, "and g.id = any($1::text[])", [rows.map((r) => r.game_id)]);
    return rows.flatMap((r) => { const g = games.find((x) => x.id === r.game_id); return g ? [{ ...g, playedAt: r.played_at }] : []; });
  }
  @Post("play/:gameId/start") @ApiZod(startSchema) start(@Param("gameId") id: string, @User() u: SessionUser, @Body(zod(startSchema)) d: any) { return this.play.startSolo(u.id, id, d.difficulty as Difficulty); }
  @HttpCode(200) @Post("play/matches/:id/finish") @ApiZod(finishSchema) finish(@Param("id") id: string, @User() u: SessionUser, @Body(zod(finishSchema)) d: any) { return this.play.finishSolo(u.id, id, d.log as InputEvent[]); }
  @Public() @Get("rooms") roomList(@Query("game") game?: string) { return this.rooms.list(game); }

  @Public() @Get("leaderboards") async leaderboards(@Query() q: Record<string, string>, @User() u?: SessionUser) {
    const since = { week: "7 days", month: "30 days" }[q.period ?? ""];
    const demo = await this.settings.get("include_demo_data", true);
    const p: unknown[] = [u?.id ?? null];
    const w = ["true"];
    const add = (sql: string, v: unknown) => { p.push(v); w.push(sql.replace("?", `$${p.length}`)); };
    if (q.game) add("s.game_id = ?", q.game);
    if (since) add("s.created_at > now() - ?::interval", since);
    if (q.country) add("s.country = ?", q.country);
    if (!demo) w.push("not s.is_demo and not s.player_is_demo");
    if (q.scope === "friends") w.push("(s.user_id = $1 or exists (select 1 from friendships f where $1::uuid in (f.user_a, f.user_b) and s.user_id in (f.user_a, f.user_b)))");
    // One game: best score. All games: sum of each player's best per game, so breadth counts and grinding does not.
    const rows = await this.db.many(`with best as (select s.user_id, s.game_id, max(s.score)::int as score, count(*)::int as games, bool_or(s.player_is_demo) as demo from leaderboard_scores s where ${w.join(" and ")} group by 1, 2),
      t as (select user_id, sum(score)::int as score, sum(games)::int as games, bool_or(demo) as demo from best group by 1), r as (select t.*, rank() over (order by score desc)::int as rank from t)
      select r.rank, r.score, r.games, r.demo as "isDemo", p.id, p.username, p.display_name as "displayName", p.avatar, p.country, p.id = $1::uuid as me,
      ${q.game ? `(select rating from player_stats x where x.user_id = p.id and x.game_id = '${/^[a-z0-9-]+$/.test(q.game) ? q.game : ""}')` : "null"} as rating
      from r join profiles p on p.id = r.user_id where r.rank <= 50 or p.id = $1::uuid order by r.rank, p.username limit 60`, p);
    return { rows, includesDemo: rows.some((r) => r.isDemo) };
  }
  @Public() @Get("achievements") achievements(@Loc() loc: Locale, @User() u?: SessionUser) {
    return this.db.many(`select a.id, ${L(loc, "name", "a.")} as name, ${L(loc, "description", "a.")} as description, a.icon, a.points, ua.earned_at as "earnedAt" from achievements a left join user_achievements ua on ua.achievement_id = a.id and ua.user_id = $1::uuid where a.is_active order by a.position`, [u?.id ?? null]);
  }

  /* Managed content */
  @Public() @Get("content/pages/:slug") async page(@Param("slug") slug: string, @Loc() loc: Locale) { const r = await this.db.one(`select ${L(loc, "title")} as title, ${L(loc, "body")} as body, updated_at as "updatedAt" from content_pages where slug = $1 and is_published`, [slug]); if (!r) throw notFound("Page"); return r; }
  @Public() @Get("content/legal/:slug") async legal(@Param("slug") slug: string, @Loc() loc: Locale) { const r = await this.db.one(`select ${L(loc, "title")} as title, ${L(loc, "body")} as body, version, effective_at as "effectiveAt", updated_at as "updatedAt" from legal_documents where slug = $1 and status = 'published' order by updated_at desc limit 1`, [slug]); if (!r) throw notFound("Document"); return r; }
  @Public() @Get("content/faqs") faqs(@Loc() loc: Locale) { return this.db.many(`select id, topic, ${L(loc, "question")} as question, ${L(loc, "answer")} as answer from faqs where is_published order by position`); }
  @Public() @Get("content/translations") async translations(@Loc() loc: Locale) { return Object.fromEntries((await this.db.many("select key, value from translations where locale = $1", [loc])).map((r) => [r.key, r.value])); }
  @Public() @Get("content/status") async status(@Loc() loc: Locale) {
    return {
      maintenance: await this.db.one(`select ${L(loc, "title")} as title, starts_at as "startsAt", ends_at as "endsAt", blocks_play as "blocksPlay" from maintenance_windows where is_active and ends_at > now() and starts_at < now() + interval '24 hours' order by starts_at limit 1`),
      supportEmail: await this.settings.get("support_email", ""), localTools: config.localTools, version: config.version,
    };
  }
  @Public() @Get("ads/:placement") async ad(@Param("placement") placement: string, @Loc() loc: Locale) {
    return this.db.one(`update ads set impressions = impressions + 1 where id = (select id from ads where is_active and placement = $1 order by random() limit 1) returning id, sponsor, ${L(loc, "headline")} as headline, link`, [placement]);
  }
  @Public() @HttpCode(200) @Post("ads/:id/click") async click(@Param("id") id: string) { await this.db.run("update ads set clicks = clicks + 1 where id::text = $1", [id]); return { ok: true }; }
}
