import { randomInt } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import basket from "@lush/basket-clash";
import blocks from "@lush/block-battle";
import { InvalidReplay, replay, type Difficulty, type GameLogic, type InputEvent } from "@lush/game-sdk";
import memory from "@lush/memory-clash";
import reflex from "@lush/reflex-battle";
import tower from "@lush/tower-clash";
import type { VerifiedResult } from "@lush/types";
import xo from "@lush/xo-clash";
import { ApiError, badRequest, forbidden, notFound } from "../common/http";
import { Db } from "../db/database";
import { Audit, Notifier, Points, Settings } from "./core";

export const ENGINES: Record<string, GameLogic<any>> = Object.fromEntries([xo, memory, reflex, tower, basket, blocks].map((g) => [g.id, g]));
export const newSeed = () => randomInt(1, 2 ** 32 - 1);
const CLOCK_TOLERANCE_MS = 1500;
export type Outcome = "win" | "loss" | "draw" | "finished" | "forfeit";
interface Recorded { matchId: string; userId: string; gameId: string; score: number; stats: Record<string, number>; durationMs: number; difficulty: number; mode: "solo" | "multiplayer"; outcome: Outcome; verification: "replay" | "server_authoritative"; log?: readonly InputEvent[]; rating?: number }

@Injectable()
export class Limits {
  constructor(@Inject(Db) private readonly db: Db) {}
  async status(userId: string) {
    const l = await this.db.one("select daily_minutes, break_until, excluded_until from responsible_limits where user_id = $1", [userId]);
    const t = await this.db.one("select coalesce(sum(duration_ms), 0)::bigint as ms from match_results where user_id = $1 and created_at >= date_trunc('day', now())", [userId]);
    return { dailyMinutes: (l?.daily_minutes ?? null) as number | null, breakUntil: l?.break_until ?? null, excludedUntil: l?.excluded_until ?? null, playedMinutesToday: Math.floor(Number(t!.ms) / 60_000) };
  }
  /** Every way into a game passes through here: solo, rooms and matchmaking. */
  async assertCanPlay(userId: string) {
    const s = await this.status(userId);
    if (s.excludedUntil && new Date(s.excludedUntil) > new Date()) throw forbidden("excluded", "You chose to exclude yourself from play.");
    if (s.breakUntil && new Date(s.breakUntil) > new Date()) throw forbidden("onBreak", "You are taking a break.");
    if (s.dailyMinutes !== null && s.playedMinutesToday >= s.dailyMinutes) throw forbidden("dailyLimit", "You have reached the daily limit you set.");
  }
}

@Injectable()
export class PlayService {
  constructor(@Inject(Db) private readonly db: Db, @Inject(Points) private readonly points: Points, @Inject(Settings) private readonly settings: Settings,
    @Inject(Notifier) private readonly notify: Notifier, @Inject(Limits) private readonly limits: Limits, @Inject(Audit) private readonly audit: Audit) {}

  async assertOpen(gameId: string) {
    const g = await this.db.one("select status, is_playable, modes, max_players from games where id = $1", [gameId]);
    if (!g || !ENGINES[gameId]) throw notFound("Game");
    if (g.status === "maintenance") throw new ApiError(503, "gameMaintenance", "This game is under maintenance.");
    if (g.status !== "published" || !g.is_playable) throw badRequest("notPlayable", "This game is not available yet.");
    if (await this.db.one("select 1 as x from maintenance_windows where is_active and blocks_play and now() between starts_at and ends_at limit 1")) throw new ApiError(503, "maintenance", "Play is paused for maintenance.");
    return g as { modes: string[]; max_players: number };
  }
  async startSolo(userId: string, gameId: string, difficulty: Difficulty) {
    await this.assertOpen(gameId);
    await this.limits.assertCanPlay(userId);
    await this.db.run("update matches set status = 'abandoned', ended_at = now() where status = 'in_progress' and mode = 'solo' and id in (select match_id from match_participants where user_id = $1)", [userId]);
    const seed = newSeed();
    const m = await this.createMatch(gameId, "solo", difficulty, seed, [userId]);
    return { matchId: m, seed, difficulty };
  }
  createMatch(gameId: string, mode: "solo" | "multiplayer", difficulty: number, seed: number, players: string[], roomId: string | null = null) {
    return this.db.tx(async () => {
      const m = await this.db.one("insert into matches (game_id, room_id, mode, difficulty, seed, engine_version) values ($1,$2,$3,$4,$5,$6) returning id", [gameId, roomId, mode, difficulty, seed, ENGINES[gameId]!.version]);
      for (const [seat, id] of players.entries()) await this.db.run("insert into match_participants (match_id, user_id, seat) values ($1,$2,$3)", [m!.id, id, seat]);
      return m!.id as string;
    });
  }
  /**
   * The integrity gate. Replays the log, then compares simulated time with real time on the server clock:
   * nobody can finish a 60-second game in 10 seconds, so an accelerated client is rejected here.
   */
  async verify(o: { userId: string; matchId: string; gameId: string; seed: number; difficulty: Difficulty; log: InputEvent[]; startedAt: number }) {
    const logic = ENGINES[o.gameId]!;
    const flag = (rule: string, detail: string, severity: string) => this.db.run("insert into anti_cheat_flags (user_id, match_id, game_id, rule, detail, severity) values ($1,$2,$3,$4,$5,$6)", [o.userId, o.matchId, o.gameId, rule, detail, severity]);
    let r;
    try { r = replay(logic, o.seed, o.difficulty, o.log); } catch (e) {
      if (!(e instanceof InvalidReplay)) throw e;
      await flag("invalid_replay", e.message, "high");
      throw badRequest("invalidReplay", "This result could not be verified.");
    }
    if (!r.finished) throw badRequest("unfinished", "This game is not finished.");
    const simulated = (r.ticks / logic.hz) * 1000;
    const real = Date.now() - o.startedAt;
    if (simulated > real + CLOCK_TOLERANCE_MS) {
      await flag("clock_speed", `Simulated ${Math.round(simulated)} ms in ${real} ms of real time`, "high");
      throw badRequest("invalidReplay", "This result could not be verified.");
    }
    // Plausibility checks never reject a result by themselves. A person reviews them in the admin portal.
    if (o.gameId === "reflex-battle" && (r.stats.hits ?? 0) >= 6 && (r.stats.avgMs ?? 999) < 120) await flag("superhuman_reaction", `Average reaction ${r.stats.avgMs} ms over ${r.stats.hits} hits`, "medium");
    if (o.gameId === "memory-clash" && (r.stats.misses ?? 1) === 0 && (r.stats.pairs ?? 0) >= 8) await flag("perfect_memory", "Cleared the board without a single miss", "medium");
    if (o.gameId === "tower-clash" && (r.stats.perfects ?? 0) >= 18) await flag("perfect_timing", `${r.stats.perfects} perfect drops in one run`, "low");
    return { ...r, durationMs: Math.round(simulated) };
  }
  async finishSolo(userId: string, matchId: string, log: InputEvent[]): Promise<VerifiedResult> {
    const m = await this.db.one("select m.* from matches m join match_participants p on p.match_id = m.id where m.id = $1 and p.user_id = $2 and m.mode = 'solo'", [matchId, userId]);
    if (!m) throw notFound("Match");
    if (m.status !== "in_progress") throw badRequest("alreadyFinished", "This match has already ended.");
    const v = await this.verify({ userId, matchId, gameId: m.game_id, seed: Number(m.seed), difficulty: m.difficulty, log, startedAt: new Date(m.started_at).getTime() });
    return this.db.tx(async () => {
      // Claiming the match first makes a double submission harmless.
      if (!(await this.db.run("update matches set status = 'completed', ended_at = now() where id = $1 and status = 'in_progress'", [matchId]))) throw badRequest("alreadyFinished", "This match has already ended.");
      return this.record({ matchId, userId, gameId: m.game_id, score: v.score, stats: v.stats, durationMs: v.durationMs, difficulty: m.difficulty, mode: "solo", outcome: "finished", verification: "replay", log });
    });
  }
  record(r: Recorded): Promise<VerifiedResult> {
    return this.db.tx(async () => {
      const before = await this.db.one("select best_score from player_stats where user_id = $1 and game_id = $2", [r.userId, r.gameId]);
      const previousBest = before?.best_score ?? 0;
      await this.db.run("insert into match_results (match_id, user_id, game_id, score, stats, duration_ms, verification, difficulty) values ($1,$2,$3,$4,$5::jsonb,$6,$7,$8)", [r.matchId, r.userId, r.gameId, r.score, JSON.stringify(r.stats), r.durationMs, r.verification, r.difficulty]);
      if (r.log) await this.db.run("insert into match_replays (match_id, user_id, log) values ($1,$2,$3::jsonb)", [r.matchId, r.userId, JSON.stringify(r.log)]);
      await this.db.run("update match_participants set outcome = $3 where match_id = $1 and user_id = $2", [r.matchId, r.userId, r.outcome]);
      await this.db.run(`insert into player_stats (user_id, game_id, played, wins, losses, draws, best_score, total_score, rating) values ($1,$2,1,$3,$4,$5,$6::int,$6::int,1000 + $7::int)
        on conflict (user_id, game_id) do update set played = player_stats.played + 1, wins = player_stats.wins + $3, losses = player_stats.losses + $4, draws = player_stats.draws + $5,
        best_score = greatest(player_stats.best_score, $6::int), total_score = player_stats.total_score + $6::int, rating = greatest(100, player_stats.rating + $7::int), updated_at = now()`,
        [r.userId, r.gameId, Number(r.outcome === "win"), Number(r.outcome === "loss" || r.outcome === "forfeit"), Number(r.outcome === "draw"), r.score, r.rating ?? 0]);
      await this.db.run("insert into recently_played (user_id, game_id) values ($1,$2) on conflict (user_id, game_id) do update set played_at = now()", [r.userId, r.gameId]);
      let earned = r.outcome === "forfeit" ? 0 : await this.awardPlay(r);
      earned += await this.awardEvents(r);
      const unlocked = r.outcome === "forfeit" ? [] : await this.achievements(r.userId, r);
      earned += unlocked.reduce((n, a) => n + a.points, 0);
      return { matchId: r.matchId, score: r.score, stats: r.stats, previousBest, personalBest: r.score > previousBest, pointsEarned: earned, achievements: unlocked.map(({ id, name, icon }) => ({ id, name, icon })), saved: true };
    });
  }
  private async awardPlay(r: Recorded) {
    const [per, win, cap] = await Promise.all([this.settings.get("points_per_game", 10), this.settings.get("points_per_win", 25), this.settings.get("points_daily_cap", 500)]);
    const today = await this.db.one("select coalesce(sum(amount), 0)::int as n from points_ledger where user_id = $1 and category in ('match','win') and created_at >= date_trunc('day', now())", [r.userId]);
    let left = Math.max(0, cap - today!.n);
    let total = 0;
    for (const [amount, cat, text] of [[per, "match", "Verified result"], [r.outcome === "win" ? win : 0, "win", "Match won"]] as const) {
      const n = Math.min(amount, left);
      if (n <= 0) continue;
      await this.points.move(r.userId, n, cat, text, { matchId: r.matchId });
      left -= n;
      total += n;
    }
    return total;
  }
  /** Free-entry events: joined players earn the event reward once, with their first verified result in the window. */
  private async awardEvents(r: Recorded) {
    const events = await this.db.many(`select e.id, e.name, e.points_reward from events e join event_entries x on x.event_id = e.id and x.user_id = $1 where e.game_id = $2 and e.difficulty = $3 and e.is_published and now() between e.starts_at and e.ends_at
      and (select count(*) from match_results m where m.user_id = $1 and m.game_id = $2 and m.difficulty = $3 and m.created_at >= greatest(e.starts_at, x.joined_at)) = 1`, [r.userId, r.gameId, r.difficulty]);
    for (const e of events) await this.points.move(r.userId, e.points_reward, "event", `Event: ${e.name}`, { matchId: r.matchId });
    return events.reduce((n, e) => n + e.points_reward, 0);
  }
  async achievements(userId: string, r?: Pick<Recorded, "gameId" | "score" | "stats">) {
    const open = await this.db.many("select a.* from achievements a where a.is_active and not exists (select 1 from user_achievements u where u.user_id = $1 and u.achievement_id = a.id) order by a.position", [userId]);
    const t = await this.db.one("select coalesce(sum(played),0)::int as played, coalesce(sum(wins),0)::int as wins, count(*)::int as games, (select count(*)::int from friendships where $1 in (user_a, user_b)) as friends from player_stats where user_id = $1", [userId]);
    const won = open.filter(({ rule }) => {
      switch (rule.type) {
        case "played": return t!.played >= rule.count;
        case "wins": return t!.wins >= rule.count;
        case "distinct_games": return t!.games >= rule.count;
        case "friends": return t!.friends >= rule.count;
        case "score": return r?.gameId === rule.game && r!.score >= rule.min;
        case "stat": return r?.gameId === rule.game && (r!.stats[rule.stat] ?? 0) >= rule.min;
        case "reflex": return r?.gameId === "reflex-battle" && (r.stats.hits ?? 0) > 0 && r.stats.avgMs! < rule.maxAvg && r.stats.accuracy! >= rule.minAccuracy;
        default: return false;
      }
    });
    for (const a of won) {
      await this.db.run("insert into user_achievements (user_id, achievement_id) values ($1,$2) on conflict do nothing", [userId, a.id]);
      if (a.points) await this.points.move(userId, a.points, "achievement", `Achievement: ${a.name}`);
      await this.notify.send(userId, { category: "matches", title: `Achievement unlocked: ${a.name}`, titleAr: `إنجاز جديد: ${a.name_ar}`, body: a.description, bodyAr: a.description_ar, link: "/achievements" });
    }
    return won as { id: string; name: string; icon: string; points: number }[];
  }
  /** Settles a multiplayer match: ranks, ratings, results and winner in one transaction. */
  async settle(o: { matchId: string; gameId: string; difficulty: number; entries: { userId: string; score: number; stats: Record<string, number>; durationMs: number; forfeit: boolean; log?: InputEvent[] }[]; verification: "replay" | "server_authoritative" }) {
    const valid = o.entries.filter((e) => !e.forfeit);
    const top = Math.max(-1, ...valid.map((e) => e.score));
    const leaders = valid.filter((e) => e.score === top);
    const outcome = (e: (typeof o.entries)[number]): Outcome => (e.forfeit ? "forfeit" : e.score < top ? "loss" : leaders.length > 1 ? "draw" : "win");
    return this.db.tx(async () => {
      if (!(await this.db.run("update matches set status = $2, ended_at = now(), winner_id = $3, is_draw = $4 where id = $1 and status = 'in_progress'", [o.matchId, valid.length ? "completed" : "cancelled", leaders.length === 1 ? leaders[0]!.userId : null, leaders.length > 1]))) return null;
      if (!valid.length) return [];
      const ratings = new Map((await this.db.many("select user_id, rating from player_stats where game_id = $1 and user_id = any($2::uuid[])", [o.gameId, o.entries.map((e) => e.userId)])).map((r) => [r.user_id as string, r.rating as number]));
      const strength = (e: (typeof o.entries)[number]) => (e.forfeit ? -1 : e.score);
      const out = [];
      for (const e of o.entries) {
        let delta = 0;
        for (const x of o.entries) if (x !== e) {
          const expected = 1 / (1 + 10 ** (((ratings.get(x.userId) ?? 1000) - (ratings.get(e.userId) ?? 1000)) / 400));
          delta += (strength(e) > strength(x) ? 1 : strength(e) === strength(x) ? 0.5 : 0) - expected;
        }
        const oc = outcome(e);
        const v = await this.record({ matchId: o.matchId, userId: e.userId, gameId: o.gameId, score: e.score, stats: e.stats, durationMs: e.durationMs, difficulty: o.difficulty, mode: "multiplayer", outcome: oc, verification: o.verification, log: e.log, rating: Math.round((24 * delta) / Math.max(1, o.entries.length - 1)) });
        out.push({ userId: e.userId, score: e.score, stats: e.stats, outcome: oc as "win" | "loss" | "draw" | "forfeit", pointsEarned: v.pointsEarned });
      }
      return out.sort((a, b) => Number(a.outcome === "forfeit") - Number(b.outcome === "forfeit") || b.score - a.score);
    });
  }
}
