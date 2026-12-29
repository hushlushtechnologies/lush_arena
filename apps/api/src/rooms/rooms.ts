import { randomInt, randomUUID } from "node:crypto";
import { Inject, Injectable, Logger, type OnModuleDestroy } from "@nestjs/common";
import type { Difficulty, InputEvent } from "@lush/game-sdk";
import type { RoomChat, RoomPhase, RoomPlayer, RoomResult, RoomState } from "@lush/types";
import { isFull, other, winningLine, type Cell } from "@lush/xo-clash";
import { ApiError, badRequest, forbidden, notFound, type SessionUser } from "../common/http";
import { config } from "../config";
import { Db } from "../db/database";
import { Bus, Presence } from "../services/core";
import { Membership } from "../services/membership";
import { ENGINES, Limits, newSeed, PlayService } from "../services/play";

const COUNTDOWN = 3_500, TURN = 15_000, GRACE_PLAY = 20_000, GRACE_LOBBY = 12_000, SUBMIT_WINDOW = 6_000, IDLE = 15 * 60_000;
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const REACTIONS = ["clap", "fire", "laugh", "wow", "gg", "heart"];
/** Small starter list. Replace with a maintained moderation service before launch (docs/known-issues.md). */
const BLOCKED = /\b(fuck\w*|shit\w*|bitch\w*|cunt\w*|nigg\w*|fagg\w*)\b/gi;

interface Seat extends RoomPlayer { sockets: Set<string>; dropTimer?: NodeJS.Timeout; forfeit: boolean; submission?: { score: number; stats: Record<string, number>; durationMs: number; log: InputEvent[] } }
interface Room {
  id: string; code: string; gameId: string; visibility: "public" | "private" | "matchmaking"; capacity: number; difficulty: Difficulty; hostId: string; phase: RoomPhase; seats: Map<string, Seat>; watchers: Set<string>;
  startsAt: number | null; endsAt: number | null; matchId: string | null; seed: number | null; xo: { board: Cell[]; turn: string; marks: Record<string, 1 | 2>; turnEndsAt: number; line: readonly number[] | null } | null;
  results: RoomResult[] | null; note: string | null; timers: Set<NodeJS.Timeout>; touched: number; chat: RoomChat[]; settling: boolean; round: number;
}

/**
 * Authoritative room and match state. One process owns all rooms; docs/adr/0003-multiplayer.md records
 * why this was chosen over Nakama for the MVP and what would trigger the move.
 */
@Injectable()
export class Rooms implements OnModuleDestroy {
  private readonly log = new Logger("Rooms");
  private readonly rooms = new Map<string, Room>();
  private readonly seatOf = new Map<string, string>();
  private readonly queues = new Map<string, { id: string; since: number }[]>();
  private readonly sweeper = setInterval(() => this.sweep(), 60_000);
  constructor(@Inject(Db) private readonly db: Db, @Inject(PlayService) private readonly play: PlayService, @Inject(Limits) private readonly limits: Limits,
    @Inject(Membership) private readonly membership: Membership, @Inject(Bus) private readonly bus: Bus, @Inject(Presence) private readonly presence: Presence) {}
  onModuleDestroy() { clearInterval(this.sweeper); for (const r of this.rooms.values()) r.timers.forEach(clearTimeout); }

  private later(r: Room, ms: number, fn: () => unknown) {
    const t = setTimeout(async () => { r.timers.delete(t); try { await fn(); } catch (e) { this.log.error(e); } }, ms);
    r.timers.add(t);
    return t;
  }
  private get(code: string) { const r = this.rooms.get(code); if (!r) throw notFound("Room"); return r; }
  private roomOf(userId: string) { const c = this.seatOf.get(userId); const r = c && this.rooms.get(c); if (!r) throw badRequest("notInRoom", "You are not in a room."); return { room: r, seat: r.seats.get(userId)! }; }
  view(r: Room): RoomState {
    return {
      code: r.code, gameId: r.gameId, visibility: r.visibility, capacity: r.capacity, difficulty: r.difficulty, hostId: r.hostId, phase: r.phase, spectators: r.watchers.size, startsAt: r.startsAt, endsAt: r.endsAt, matchId: r.matchId, seed: r.phase === "lobby" ? null : r.seed,
      players: [...r.seats.values()].map(({ sockets: _s, dropTimer: _d, forfeit: _f, submission: _x, ...p }) => p), xo: r.xo ? { ...r.xo, line: r.xo.line ? [...r.xo.line] : null } : null, results: r.results, note: r.note, round: r.round, serverNow: Date.now(),
    };
  }
  private push(r: Room) { r.touched = Date.now(); this.bus.emit("room", { code: r.code, event: "room:state", data: this.view(r) }); }
  list(gameId?: string) { return [...this.rooms.values()].filter((r) => r.visibility === "public" && r.phase === "lobby" && r.seats.size < r.capacity && (!gameId || r.gameId === gameId)).map((r) => this.view(r)); }
  all() { return [...this.rooms.values()].map((r) => this.view(r)); }
  peek(code: string) { return this.view(this.get(code)); }
  chatOf(code: string) { return this.get(code).chat; }

  private async blockedPair(a: string, others: string[]) {
    return others.length > 0 && Boolean(await this.db.one("select 1 as x from user_blocks where (blocker = $1 and blocked = any($2::uuid[])) or (blocked = $1 and blocker = any($2::uuid[])) limit 1", [a, others]));
  }
  private async assertPlayer(u: SessionUser, gameId: string) {
    const g = await this.play.assertOpen(gameId);
    if (!g.modes.includes("multiplayer")) throw badRequest("soloOnly", "This game has no multiplayer mode.");
    if (config.emailCode && !u.emailVerified) throw forbidden("verifyEmail", "Confirm your email address to play with others.");
    await this.limits.assertCanPlay(u.id);
    const held = this.seatOf.get(u.id);
    const old = held ? this.rooms.get(held) : undefined;
    // A finished match, or a lobby whose tab was closed, must not trap the player: that seat is given up quietly.
    if (old && (old.phase === "results" || (old.phase === "lobby" && !old.seats.get(u.id)?.connected))) await this.leave(u.id);
    else if (old) throw new ApiError(409, "alreadyInRoom", "You are already in a room.", { room: held });
    return g;
  }
  async create(u: SessionUser, o: { gameId: string; visibility: "public" | "private" | "matchmaking"; capacity: number; difficulty: Difficulty }) {
    const g = await this.assertPlayer(u, o.gameId);
    if (o.visibility === "private" && !(await this.membership.can(u.id, "private_rooms"))) throw new ApiError(403, "needsPlus", "Private rooms are part of Plus.", { plan: "plus" });
    if (o.difficulty !== 2 && o.visibility !== "matchmaking" && !(await this.membership.can(u.id, "custom_rooms"))) throw new ApiError(403, "needsElite", "Choosing the difficulty is part of Elite.", { plan: "elite" });
    let code = "";
    do code = Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join(""); while (this.rooms.has(code));
    const capacity = Math.min(o.capacity, g.max_players);
    const row = await this.db.one("insert into rooms (code, game_id, host_id, visibility, capacity, difficulty) values ($1,$2,$3,$4,$5,$6) returning id", [code, o.gameId, u.id, o.visibility, capacity, o.difficulty]);
    this.rooms.set(code, { id: row!.id, code, ...o, capacity, hostId: u.id, phase: "lobby", seats: new Map(), watchers: new Set(), startsAt: null, endsAt: null, matchId: null, seed: null, xo: null, results: null, note: null, timers: new Set(), touched: Date.now(), chat: [], settling: false, round: 0 });
    return code;
  }
  /** Joining and reconnecting are the same call: a player who still holds a seat simply gets it back. */
  async join(u: SessionUser, code: string, socket: string) {
    const r = this.get(code);
    const mine = r.seats.get(u.id);
    if (mine) {
      clearTimeout(mine.dropTimer);
      mine.sockets.add(socket);
      mine.connected = true;
      this.push(r);
      return this.view(r);
    }
    await this.assertPlayer(u, r.gameId);
    if (r.phase !== "lobby") throw badRequest("started", "This match has already started.");
    if (await this.blockedPair(u.id, [...r.seats.keys()])) throw forbidden("cannotJoin", "You cannot join this room.");
    const p = await this.db.one("select avatar from profiles where id = $1", [u.id]);
    const badge = (await this.membership.can(u.id, "elite_badge")) ? "elite" : null;
    if (r.seats.size >= r.capacity) throw badRequest("full", "This room is full."); // checked after awaits so two joins cannot race
    const used = new Set([...r.seats.values()].map((s) => s.seat));
    const seat = [0, 1, 2, 3].find((n) => !used.has(n))!;
    r.seats.set(u.id, { id: u.id, username: u.username, displayName: u.displayName, avatar: p!.avatar, seat, ready: r.visibility === "matchmaking", connected: true, score: 0, finished: false, wantsRematch: false, badge, sockets: new Set([socket]), forfeit: false });
    this.seatOf.set(u.id, code);
    this.push(r);
    if (r.visibility === "matchmaking" && r.seats.size === r.capacity) await this.begin(r);
    return this.view(r);
  }
  watch(code: string, socket: string) {
    const r = this.get(code);
    if (r.visibility === "private") throw forbidden("private", "This room is private.");
    r.watchers.add(socket);
    this.push(r);
    return this.view(r);
  }
  drop(userId: string | null, socket: string) {
    for (const r of this.rooms.values()) if (r.watchers.delete(socket)) this.push(r);
    if (!userId) return;
    for (const q of this.queues.values()) { const i = q.findIndex((x) => x.id === userId); if (i >= 0 && !this.presence.online(userId)) q.splice(i, 1); }
    const r = this.rooms.get(this.seatOf.get(userId) ?? "");
    const s = r?.seats.get(userId);
    if (!r || !s || !s.sockets.delete(socket) || s.sockets.size) return;
    s.connected = false;
    s.dropTimer = this.later(r, r.phase === "playing" || r.phase === "countdown" ? GRACE_PLAY : GRACE_LOBBY, () => this.leave(userId));
    this.push(r);
  }
  async leave(userId: string) {
    const code = this.seatOf.get(userId);
    const r = code ? this.rooms.get(code) : undefined;
    const s = r?.seats.get(userId);
    if (!r || !s) return;
    clearTimeout(s.dropTimer);
    this.seatOf.delete(userId);
    this.presence.playing.delete(userId);
    if (r.phase === "playing" || r.phase === "countdown") {
      s.connected = false;
      if (!s.finished) { s.forfeit = true; s.finished = true; }
      this.push(r);
      await this.maybeSettle(r);
      return;
    }
    r.seats.delete(userId);
    if (!r.seats.size) return this.close(r, null);
    if (r.hostId === userId) r.hostId = [...r.seats.keys()][0]!;
    if (r.visibility === "matchmaking" && r.phase === "lobby") return this.close(r, "opponentLeft");
    this.push(r);
  }
  async close(r: Room, note: string | null) {
    r.phase = "closed";
    r.note = note;
    r.timers.forEach(clearTimeout);
    for (const id of r.seats.keys()) { this.seatOf.delete(id); this.presence.playing.delete(id); }
    this.push(r);
    this.rooms.delete(r.code);
    await this.db.run("update rooms set status = 'closed', closed_at = now() where id = $1", [r.id]);
  }
  /** Admin action: ends a room and cancels its match without recording results. */
  async forceClose(code: string, reason: string) {
    const r = this.get(code);
    if (r.matchId && r.phase !== "results") await this.db.run("update matches set status = 'cancelled', ended_at = now(), cancel_reason = $2 where id = $1 and status = 'in_progress'", [r.matchId, reason]);
    r.settling = true;
    await this.close(r, "closedByStaff");
  }
  async ready(u: SessionUser, ready: boolean) {
    const { room, seat } = this.roomOf(u.id);
    if (room.phase !== "lobby") return;
    seat.ready = ready;
    this.push(room);
  }
  async start(u: SessionUser) {
    const { room } = this.roomOf(u.id);
    if (room.hostId !== u.id) throw forbidden("hostOnly", "Only the host can start the match.");
    if (room.phase !== "lobby") throw badRequest("started", "This match has already started.");
    if (room.seats.size < 2) throw badRequest("needPlayers", "You need at least two players.");
    if (![...room.seats.values()].every((s) => s.ready || s.id === room.hostId)) throw badRequest("notReady", "Everyone must be ready first.");
    await this.begin(room);
  }
  private async begin(r: Room) {
    if (r.phase === "countdown" || r.phase === "playing") return;
    const engine = ENGINES[r.gameId]!;
    r.phase = "countdown"; // set before the first await so a second start is ignored
    r.seed = newSeed();
    r.results = null;
    r.note = null;
    r.settling = false;
    r.startsAt = Date.now() + COUNTDOWN;
    r.endsAt = r.startsAt + (engine.maxTicks / engine.hz) * 1000 + SUBMIT_WINDOW;
    const players = [...r.seats.values()].sort((a, b) => a.seat - b.seat);
    for (const s of players) { Object.assign(s, { score: 0, finished: false, wantsRematch: false, forfeit: false, submission: undefined }); this.presence.playing.set(s.id, r.gameId); }
    r.round += 1; // shown on the match screen, and used for nothing else
    r.matchId = await this.play.createMatch(r.gameId, "multiplayer", r.difficulty, r.seed, players.map((p) => p.id), r.id);
    await this.db.run("update rooms set status = 'playing' where id = $1", [r.id]);
    if (r.gameId === "xo-clash") {
      const first = players[r.seed % 2]!;
      const second = players[(r.seed + 1) % 2]!;
      r.endsAt = null;
      r.xo = { board: Array<Cell>(9).fill(0), turn: first.id, marks: { [first.id]: 1, [second.id]: 2 }, turnEndsAt: r.startsAt + TURN, line: null };
    }
    this.push(r);
    this.later(r, COUNTDOWN, () => { if (r.phase !== "countdown") return; r.phase = "playing"; this.push(r); if (r.xo) this.armTurn(r); return this.maybeSettle(r); });
    if (r.endsAt) { const match = r.matchId; this.later(r, r.endsAt - Date.now(), () => { if (r.matchId !== match) return; for (const s of r.seats.values()) if (!s.finished) { s.finished = true; s.forfeit = true; } return this.maybeSettle(r); }); }
  }
  private armTurn(r: Room) {
    const x = r.xo!;
    x.turnEndsAt = Date.now() + TURN;
    const [turn, match, filled] = [x.turn, r.matchId, x.board.filter(Boolean).length];
    this.later(r, TURN + 400, async () => {
      if (r.matchId !== match || r.xo !== x || x.turn !== turn || x.board.filter(Boolean).length !== filled || r.phase !== "playing") return;
      r.note = "turnTimeout";
      await this.finishXo(r, r.seats.size ? [...r.seats.keys()].find((id) => id !== turn) ?? null : null, turn);
    });
  }
  async xoMove(u: SessionUser, cell: number) {
    const { room: r } = this.roomOf(u.id);
    const x = r.xo;
    if (!x || r.phase !== "playing") throw badRequest("notPlaying", "The match is not running.");
    if (x.turn !== u.id) throw badRequest("notYourTurn", "Wait for your turn.");
    if (!Number.isInteger(cell) || x.board[cell] !== 0) throw badRequest("illegalMove", "That square is taken.");
    const mark = x.marks[u.id]!;
    x.board[cell] = mark;
    x.line = winningLine(x.board);
    if (x.line) return this.finishXo(r, u.id, null);
    if (isFull(x.board)) return this.finishXo(r, null, null);
    x.turn = Object.keys(x.marks).find((id) => x.marks[id] === other(mark))!;
    this.armTurn(r);
    this.push(r);
  }
  private async finishXo(r: Room, winner: string | null, forfeiter: string | null) {
    const durationMs = Math.max(0, Date.now() - r.startsAt!);
    for (const s of r.seats.values()) {
      s.finished = true;
      s.forfeit ||= s.id === forfeiter;
      s.score = s.id === winner ? 200 : winner ? 0 : 80;
      s.submission = { score: s.score, stats: { outcome: s.id === winner ? 1 : winner ? -1 : 0, moves: r.xo!.board.filter((c) => c === r.xo!.marks[s.id]).length }, durationMs, log: [] };
    }
    await this.maybeSettle(r);
  }
  /** Live scores shown to opponents are provisional. Only the replayed score counts. */
  progress(u: SessionUser, score: number) {
    const { room, seat } = this.roomOf(u.id);
    if (room.phase !== "playing" || seat.finished || !Number.isFinite(score)) return;
    seat.score = Math.max(0, Math.min(1_000_000, Math.round(score)));
    this.bus.emit("room", { code: room.code, event: "game:scores", data: Object.fromEntries([...room.seats.values()].map((s) => [s.id, s.score])) });
  }
  async submit(u: SessionUser, log: InputEvent[]) {
    const { room: r, seat } = this.roomOf(u.id);
    if (r.phase !== "playing" || r.xo || seat.finished) throw badRequest("alreadyFinished", "This match has already ended.");
    seat.finished = true;
    try {
      const v = await this.play.verify({ userId: u.id, matchId: r.matchId!, gameId: r.gameId, seed: r.seed!, difficulty: r.difficulty, log, startedAt: r.startsAt! });
      seat.submission = { score: v.score, stats: v.stats, durationMs: v.durationMs, log };
      seat.score = v.score;
    } catch (e) { seat.forfeit = true; seat.score = 0; throw e; } finally { this.push(r); await this.maybeSettle(r); }
  }
  private async maybeSettle(r: Room) {
    const seats = [...r.seats.values()];
    const standing = seats.filter((s) => !s.forfeit);
    const lastOneStanding = Boolean(r.xo) && standing.length <= 1 && r.phase === "playing";
    if (r.settling || !(r.phase === "playing" || r.phase === "countdown") || !(seats.every((s) => s.finished) || lastOneStanding)) return;
    r.settling = true;
    if (lastOneStanding && standing[0] && !standing[0].submission) standing[0].submission = { score: 200, stats: { outcome: 1, moves: 0 }, durationMs: Math.max(0, Date.now() - r.startsAt!), log: [] };
    const results = await this.play.settle({
      matchId: r.matchId!, gameId: r.gameId, difficulty: r.difficulty, verification: r.xo ? "server_authoritative" : "replay",
      entries: seats.map((s) => ({ userId: s.id, forfeit: s.forfeit, score: s.forfeit ? 0 : s.submission?.score ?? 0, stats: s.submission?.stats ?? {}, durationMs: s.submission?.durationMs ?? 0, log: r.xo || s.forfeit ? undefined : s.submission?.log })),
    });
    r.results = results?.length ? results : null;
    if (!r.results) r.note = "cancelled";
    r.phase = "results";
    for (const s of seats) { const res = r.results?.find((x) => x.userId === s.id); if (res) s.score = res.score; this.presence.playing.delete(s.id); s.ready = false; if (!this.seatOf.has(s.id)) r.seats.delete(s.id); }
    if (!r.seats.size) return this.close(r, null);
    if (!r.seats.has(r.hostId)) r.hostId = [...r.seats.keys()][0]!;
    await this.db.run("update rooms set status = 'open' where id = $1", [r.id]);
    this.push(r);
  }
  async rematch(u: SessionUser) {
    const { room: r, seat } = this.roomOf(u.id);
    if (r.phase !== "results") return;
    await this.limits.assertCanPlay(u.id);
    seat.wantsRematch = true;
    if (r.seats.size >= 2 && [...r.seats.values()].every((s) => s.wantsRematch)) { r.xo = null; await this.begin(r); return; }
    this.push(r);
  }
  /** Back to the lobby after a match, for example when someone new should join. */
  async reopen(u: SessionUser) {
    const { room: r } = this.roomOf(u.id);
    if (r.phase !== "results" || r.hostId !== u.id || r.visibility === "matchmaking") return;
    Object.assign(r, { phase: "lobby", xo: null, results: null, note: null, matchId: null, seed: null, startsAt: null, endsAt: null });
    for (const s of r.seats.values()) Object.assign(s, { ready: false, score: 0, finished: false, wantsRematch: false });
    this.push(r);
  }
  async say(u: SessionUser, body: string) {
    const { room: r } = this.roomOf(u.id);
    const clean = body.replace(BLOCKED, (w) => "•".repeat(w.length));
    const row = await this.db.one("insert into room_messages (room_id, user_id, body, was_filtered) values ($1,$2,$3,$4) returning id, created_at", [r.id, u.id, clean, clean !== body]);
    const msg: RoomChat = { id: String(row!.id), userId: u.id, name: u.displayName, body: clean, at: new Date(row!.created_at).toISOString() };
    r.chat = [...r.chat.slice(-49), msg];
    this.bus.emit("room", { code: r.code, event: "room:chat", data: msg });
  }
  react(u: SessionUser, kind: string) { const { room: r } = this.roomOf(u.id); if (REACTIONS.includes(kind)) this.bus.emit("room", { code: r.code, event: "room:reaction", data: { id: randomUUID(), userId: u.id, kind } }); }

  async enqueue(u: SessionUser, gameId: string) {
    await this.assertPlayer(u, gameId);
    this.dequeue(u.id);
    const q = this.queues.get(gameId) ?? [];
    this.queues.set(gameId, q);
    for (const [i, c] of q.entries()) {
      if (!this.presence.online(c.id) || (await this.blockedPair(u.id, [c.id]))) continue;
      q.splice(i, 1);
      const code = await this.create(u, { gameId, visibility: "matchmaking", capacity: 2, difficulty: 2 });
      for (const id of [u.id, c.id]) this.bus.toUser(id, "queue:matched", { code });
      const r = this.get(code);
      this.later(r, 20_000, () => (r.phase === "lobby" ? this.close(r, "opponentLeft") : undefined));
      return { matched: true, code };
    }
    q.push({ id: u.id, since: Date.now() });
    return { matched: false };
  }
  dequeue(userId: string) { for (const q of this.queues.values()) { const i = q.findIndex((x) => x.id === userId); if (i >= 0) q.splice(i, 1); } }
  waiting(gameId: string) { return this.queues.get(gameId)?.length ?? 0; }
  async invite(u: SessionUser, friendId: string) {
    const { room: r } = this.roomOf(u.id);
    const ok = await this.db.one("select 1 as x from friendships where user_a = least($1::uuid, $2::uuid) and user_b = greatest($1::uuid, $2::uuid)", [u.id, friendId]);
    if (!ok) throw forbidden("notFriends", "You can invite friends only.");
    return { code: r.code, gameId: r.gameId };
  }
  private sweep() { for (const r of this.rooms.values()) if ((r.phase === "lobby" || r.phase === "results") && Date.now() - r.touched > IDLE) void this.close(r, "idle"); }
}
