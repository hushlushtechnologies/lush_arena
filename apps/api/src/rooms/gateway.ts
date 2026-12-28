import { Inject, Logger } from "@nestjs/common";
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer, type OnGatewayConnection, type OnGatewayDisconnect, type OnGatewayInit } from "@nestjs/websockets";
import type { Server, Socket } from "socket.io";
import { chatSchema, finishSchema, roomCode, roomCreateSchema } from "@lush/validation";
import { AuthService } from "../auth/auth.service";
import { ApiError, limiter, parse, type SessionUser } from "../common/http";
import { config } from "../config";
import { Db } from "../db/database";
import { Bus, Notifier, Presence } from "../services/core";
import { Rooms } from "./rooms";
import type { InputEvent } from "@lush/game-sdk";

type Reply = { ok: true; data?: unknown } | { ok: false; code: string; message: string; extra?: unknown };

// No cookies here. A page that opens the connection must show a ticket, so another website cannot use someone's sign-in.
@WebSocketGateway({ cors: { origin: [config.webOrigin] }, allowRequest: (r, answer) => answer(null, !r.headers.origin || r.headers.origin === config.webOrigin), maxHttpBufferSize: 400_000 })
export class Gateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  private readonly log = new Logger("Gateway");
  @WebSocketServer() io: Server;
  constructor(@Inject(Rooms) private readonly rooms: Rooms, @Inject(AuthService) private readonly auth: AuthService, @Inject(Bus) private readonly bus: Bus, @Inject(Presence) private readonly presence: Presence, @Inject(Db) private readonly db: Db, @Inject(Notifier) private readonly notify: Notifier) {}
  afterInit(io: Server) {
    io.use(async (s, next) => {
      const t = this.auth.takeTicket(s.handshake.auth.ticket);
      if (!t) return next(new Error("ticket"));
      try { s.data.sessionId = t.sessionId; s.data.user = await this.auth.live(t.sessionId); next(); } catch (e) { this.log.error(e); next(new Error("server")); }
    });
    this.bus.on("user", (m) => io.to(`user:${m.userId}`).emit(m.event, m.data));
    this.bus.on("room", (m) => io.to(`room:${m.code}`).emit(m.event, m.data));
    this.bus.on("signout", (id: string) => io.in(`user:${id}`).disconnectSockets(true));
  }
  handleConnection(s: Socket) { const u = s.data.user as SessionUser | null; if (u) { void s.join(`user:${u.id}`); this.presence.up(u.id); } }
  handleDisconnect(s: Socket) { const u = s.data.user as SessionUser | null; if (u) this.presence.down(u.id); this.rooms.drop(u?.id ?? null, s.id); }

  private async run(s: Socket, fn: (u: SessionUser) => unknown, guest = false): Promise<Reply> {
    try {
      const u = s.data.user as SessionUser | null;
      if (!u && !guest) throw new ApiError(401, "signIn", "Sign in to play with others.");
      if (!limiter.take(`ws:${s.id}`, 60, 5_000)) throw new ApiError(429, "tooMany", "Slow down a little.");
      return { ok: true, data: (await fn(u!)) ?? undefined };
    } catch (e) {
      if (e instanceof ApiError) { const { code, message, ...extra } = e.getResponse() as { code: string; message: string }; return { ok: false, code, message, extra }; }
      this.log.error(e);
      return { ok: false, code: "server", message: "Something went wrong on our side." };
    }
  }
  /** Sessions can change while a socket is open (email confirmed, roles, sign-out), so sensitive calls re-check. */
  private async fresh(s: Socket) { const u = await this.auth.live(s.data.sessionId); s.data.user = u; if (!u) throw new ApiError(401, "signIn", "Sign in to play with others."); return u; }

  @SubscribeMessage("room:create") create(@ConnectedSocket() s: Socket, @MessageBody() b: unknown) { return this.run(s, async () => ({ code: await this.rooms.create(await this.fresh(s), parse(roomCreateSchema, b)) })); }
  @SubscribeMessage("room:join") join(@ConnectedSocket() s: Socket, @MessageBody() b: { code?: string }) {
    return this.run(s, async () => { const code = parse(roomCode, b?.code); const u = await this.fresh(s); await s.join(`room:${code}`); try { return { room: await this.rooms.join(u, code, s.id), chat: this.rooms.chatOf(code) }; } catch (e) { await s.leave(`room:${code}`); throw e; } });
  }
  @SubscribeMessage("room:watch") watch(@ConnectedSocket() s: Socket, @MessageBody() b: { code?: string }) { return this.run(s, async () => { const code = parse(roomCode, b?.code); const room = this.rooms.watch(code, s.id); await s.join(`room:${code}`); return { room, chat: [] }; }, true); }
  @SubscribeMessage("room:leave") leave(@ConnectedSocket() s: Socket) { return this.run(s, async (u) => { for (const r of s.rooms) if (r.startsWith("room:")) await s.leave(r); await this.rooms.leave(u.id); }); }
  @SubscribeMessage("room:ready") ready(@ConnectedSocket() s: Socket, @MessageBody() b: { ready?: boolean }) { return this.run(s, (u) => this.rooms.ready(u, Boolean(b?.ready))); }
  @SubscribeMessage("room:start") start(@ConnectedSocket() s: Socket) { return this.run(s, (u) => this.rooms.start(u)); }
  @SubscribeMessage("room:rematch") rematch(@ConnectedSocket() s: Socket) { return this.run(s, (u) => this.rooms.rematch(u)); }
  @SubscribeMessage("room:reopen") reopen(@ConnectedSocket() s: Socket) { return this.run(s, (u) => this.rooms.reopen(u)); }
  @SubscribeMessage("room:chat") chat(@ConnectedSocket() s: Socket, @MessageBody() b: unknown) { return this.run(s, (u) => this.rooms.say(u, parse(chatSchema, b).body)); }
  @SubscribeMessage("room:react") react(@ConnectedSocket() s: Socket, @MessageBody() b: { kind?: string }) { return this.run(s, (u) => this.rooms.react(u, String(b?.kind))); }
  @SubscribeMessage("room:invite") invite(@ConnectedSocket() s: Socket, @MessageBody() b: { friendId?: string }) {
    return this.run(s, async (u) => {
      const r = await this.rooms.invite(u, String(b?.friendId));
      const g = await this.db.one("select name, name_ar from games where id = $1", [r.gameId]);
      await this.notify.send(String(b.friendId), { category: "matches", title: `${u.displayName} invited you to ${g!.name}`, titleAr: `${u.displayName} يدعوك إلى ${g!.name_ar}`, body: `Room ${r.code}`, bodyAr: `الغرفة ${r.code}`, link: `/room/${r.code}` });
    });
  }
  @SubscribeMessage("game:progress") progress(@ConnectedSocket() s: Socket, @MessageBody() b: { score?: number }) { return this.run(s, (u) => this.rooms.progress(u, Number(b?.score))); }
  @SubscribeMessage("game:finish") finish(@ConnectedSocket() s: Socket, @MessageBody() b: unknown) { return this.run(s, (u) => this.rooms.submit(u, parse(finishSchema, b).log as unknown as InputEvent[])); }
  @SubscribeMessage("xo:move") move(@ConnectedSocket() s: Socket, @MessageBody() b: { cell?: number }) { return this.run(s, (u) => this.rooms.xoMove(u, Number(b?.cell))); }
  @SubscribeMessage("queue:join") queue(@ConnectedSocket() s: Socket, @MessageBody() b: { gameId?: string }) { return this.run(s, async () => this.rooms.enqueue(await this.fresh(s), String(b?.gameId))); }
  @SubscribeMessage("queue:leave") unqueue(@ConnectedSocket() s: Socket) { return this.run(s, (u) => this.rooms.dequeue(u.id)); }
}
