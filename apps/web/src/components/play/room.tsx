"use client";
import { Avatar, Badge, Button, Card, cn, Dialog, DialogContent, DialogTrigger, Empty, Input, Skeleton, toast } from "@lush/ui";
import { Runner, type Difficulty, type InputEvent } from "@lush/game-sdk";
import { sound, type Translate } from "@lush/game-sdk/client";
import { XoBoard, xoCellLabel } from "@lush/xo-clash/client";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Copy, Crown, Eye, Flag, LogOut, Send, Trophy, UserPlus, WifiOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Game, PlayerCard, RoomChat, RoomPlayer, RoomState } from "@lush/types";
import { Link, useRouter } from "@/i18n/routing";
import { ApiFailure, useErrorText, useGet, useMe } from "@/lib/api";
import { useFmt } from "@/lib/format";
import { emit, getSocket } from "@/lib/socket";
import { NeedsAccount } from "../shell";
import { ReportDialog } from "../report";
import { useGameClient } from "./clients";
import { Stage, Stat, Table } from "./stage";

const REACT = { clap: "👏", fire: "🔥", laugh: "😄", wow: "😮", gg: "GG", heart: "💛" } as const;
type Reaction = { id: string; userId: string; kind: keyof typeof REACT };

function useRoom(code: string, watch: boolean, enabled: boolean) {
  const [room, setRoom] = useState<RoomState | null>(null);
  const [chat, setChat] = useState<RoomChat[]>([]);
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [error, setError] = useState<ApiFailure | null>(null);
  const [online, setOnline] = useState(true);
  const offset = useRef(0); // server clock minus ours
  const take = useCallback((r: RoomState) => { offset.current = r.serverNow - Date.now(); setRoom(r); }, []);
  useEffect(() => {
    if (!enabled) return;
    const s = getSocket();
    let on = true;
    const enter = async () => { try { const r = await emit<{ room: RoomState; chat: RoomChat[] }>(watch ? "room:watch" : "room:join", { code }); if (!on) return; take(r.room); setChat(r.chat); setOnline(true); setError(null); } catch (e) { if (on) setError(e as ApiFailure); } };
    const state = (r: RoomState) => { if (r.code === code) take(r); };
    const scores = (m: Record<string, number>) => setRoom((r) => r && { ...r, players: r.players.map((p) => ({ ...p, score: m[p.id] ?? p.score })) });
    const say = (m: RoomChat) => setChat((c) => (c.some((x) => x.id === m.id) ? c : [...c.slice(-99), m]));
    const react = (r: Reaction) => { setReactions((x) => [...x.slice(-7), r]); setTimeout(() => setReactions((x) => x.filter((y) => y.id !== r.id)), 2600); };
    const down = () => setOnline(false);
    const up = () => void enter();
    s.on("room:state", state); s.on("game:scores", scores); s.on("room:chat", say); s.on("room:reaction", react); s.on("disconnect", down); s.on("connect", up);
    if (s.connected) void enter(); else s.connect();
    return () => { on = false; s.off("room:state", state); s.off("game:scores", scores); s.off("room:chat", say); s.off("room:reaction", react); s.off("disconnect", down); s.off("connect", up); };
  }, [code, watch, enabled, take]);
  return { room, chat, reactions, error, online, offset };
}

export function Room({ code, watch, games }: { code: string; watch: boolean; games: Game[] }) {
  const me = useMe();
  if (!me && !watch) return <NeedsAccount>{null}</NeedsAccount>;
  return <RoomInner code={code} watch={watch} games={games} meId={me?.id ?? ""} />;
}
function RoomInner({ code, watch, games, meId }: { code: string; watch: boolean; games: Game[]; meId: string }) {
  const t = useTranslations("rooms");
  const text = useErrorText();
  const router = useRouter();
  const { room, chat, reactions, error, online, offset } = useRoom(code, watch, true);
  const act = async (event: string, body?: unknown) => { try { await emit(event, body); return true; } catch (e) { toast.error(text(e)); return false; } };
  const leave = async () => { if (!watch) await act("room:leave"); router.push("/multiplayer"); };
  if (error && !room) return <Empty title={text(error)} action={<div className="flex flex-wrap justify-center gap-2">{error.code === "alreadyInRoom" && typeof error.extra.room === "string" && <Button asChild size="sm"><Link href={`/room/${error.extra.room}`}>{t("goToRoom")}</Link></Button>}{error.code === "verifyEmail" && <Button asChild size="sm"><Link href="/verify">{t("verifyNow")}</Link></Button>}<Button asChild size="sm" variant="secondary"><Link href="/multiplayer">{t("backToLobby")}</Link></Button></div>}>{error.code === "notFound" ? t("goneHint") : undefined}</Empty>;
  if (!room) return <div aria-busy className="grid gap-6 lg:grid-cols-[1fr_320px]"><Skeleton className="h-[480px]" /><Skeleton className="h-80" /></div>;
  if (room.phase === "closed") return <Empty title={t("closed")} action={<Button asChild size="sm"><Link href="/multiplayer">{t("backToLobby")}</Link></Button>}>{room.note && t.has(`notes.${room.note}` as never) ? t(`notes.${room.note}` as never) : room.note}</Empty>;
  const game = games.find((g) => g.id === room.gameId);
  const mine = room.players.find((p) => p.id === meId);
  const playing = room.phase === "playing" || room.phase === "countdown";
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3"><div className="min-w-0 flex-1"><h1 className="truncate text-2xl">{game?.name}</h1><p className="flex items-center gap-2 text-sm text-muted">{t(`visibility.${room.visibility}`)}{room.spectators > 0 && <span className="flex items-center gap-1"><Eye className="size-3.5" aria-hidden />{t("watching", { n: room.spectators })}</span>}</p></div>
        {!online && <Badge tone="warn" role="status"><WifiOff />{t("reconnecting")}</Badge>}{watch && <Badge>{t("spectating")}</Badge>}<Button variant="ghost" size="sm" onClick={leave}><LogOut className="rtl:rotate-180" />{playing && mine ? t("forfeit") : t("leave")}</Button></div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="relative min-w-0">
          {playing || room.phase === "results" ? (room.xo || room.gameId === "xo-clash" ? <XoMatch room={room} meId={meId} offset={offset.current} act={act} /> : mine ? <ScoreMatch key={room.matchId} room={room} offset={offset.current} act={act} /> : <Table><p className="p-8 text-center text-[#d8d3c6]">{t("spectateScores")}</p></Table>) : <Waiting room={room} meId={meId} act={act} />}
          {room.phase === "results" && <Results room={room} meId={meId} act={act} game={game} />}
          <div className="pointer-events-none absolute inset-x-0 bottom-20 z-20 flex justify-center gap-3" aria-live="polite">{reactions.map((r) => <span key={r.id} className="animate-in rounded-lg border border-[#d4af3766] bg-lacquer px-3 py-1.5 text-center text-xl text-champagne">{REACT[r.kind]}<span className="block text-[11px] text-[#d8d3c6]">{room.players.find((p) => p.id === r.userId)?.displayName}</span></span>)}</div>
        </div>
        <div className="space-y-4">
          <Card className="p-4"><h2 className="mb-2 text-base">{t("scoreboard")}</h2><ul className="space-y-1">{[...room.players].sort((a, b) => (playing && !room.xo ? b.score - a.score : a.seat - b.seat)).map((p) => <PlayerRow key={p.id} p={p} room={room} meId={meId} />)}</ul></Card>
          {mine && <ChatBox chat={chat} meId={meId} act={act} />}
        </div>
      </div>
    </div>
  );
}
function PlayerRow({ p, room, meId }: { p: RoomPlayer; room: RoomState; meId: string }) {
  const t = useTranslations("rooms");
  const f = useFmt();
  const playing = room.phase === "playing";
  const mark = room.xo?.marks[p.id];
  return (
    <li className={cn("flex items-center gap-2.5 rounded-md px-1.5 py-1.5", room.xo?.turn === p.id && playing && "bg-accent-soft", !p.connected && "opacity-60")}>
      <Avatar crest={p.avatar} name="" className="size-8" online={p.connected} />
      <span className="min-w-0 flex-1"><span className="flex items-center gap-1.5 truncate text-sm font-medium">{p.displayName}{p.id === room.hostId && <Crown className="size-3.5 text-accent" aria-label={t("host")} />}{p.id === meId && <span className="text-xs text-muted">({t("you")})</span>}</span><span className="block text-xs text-muted">{!p.connected ? t("away") : room.phase === "lobby" ? (p.id === room.hostId ? t("host") : p.ready ? t("ready") : t("notReady")) : room.phase === "results" ? (p.wantsRematch ? t("wantsRematch") : "") : room.xo ? (room.xo.turn === p.id ? t("theirTurn") : "") : p.finished ? t("finished") : t("playingNow")}</span></span>
      {mark ? <span className="font-display text-xl font-bold text-accent">{mark === 1 ? "X" : "O"}</span> : room.phase === "lobby" ? (p.ready || p.id === room.hostId) && <Check className="size-5 text-ok" aria-hidden /> : <span className="font-display text-lg font-semibold tabular">{f.num(p.score)}</span>}
    </li>
  );
}
type Act = (event: string, body?: unknown) => Promise<boolean>;
function Waiting({ room, meId, act }: { room: RoomState; meId: string; act: Act }) {
  const t = useTranslations("rooms");
  const g = useTranslations("games");
  const mine = room.players.find((p) => p.id === meId);
  const host = room.hostId === meId;
  const canStart = room.players.length >= 2 && room.players.every((p) => p.ready || p.id === room.hostId);
  const share = async () => { const url = `${location.origin}/room/${room.code}`; try { if (navigator.share && matchMedia("(pointer: coarse)").matches) await navigator.share({ title: "LUSH ARENA", url }); else { await navigator.clipboard.writeText(url); toast.success(t("copied")); } } catch (e) { if ((e as Error).name !== "AbortError") toast.error(t("copyFailed", { url })); } };
  return (
    <div className="rounded-xl border border-[#d4af3740] bg-lacquer p-6 text-[#faf9f6] sm:p-9">
      {room.visibility !== "matchmaking" && <div className="mb-8 text-center"><p className="text-sm text-[#b9b2a0]">{t("code")}</p><p className="gold-text mt-1 inline-block font-display text-5xl font-bold tracking-[0.18em]" dir="ltr">{room.code}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2"><Button size="sm" variant="secondary" className="border-[#d4af3766] bg-transparent text-[#faf9f6] hover:text-champagne" onClick={share}><Copy />{t("copyLink")}</Button>{mine && <InviteDialog act={act} />}</div></div>}
      <ul className="mx-auto grid max-w-xl gap-3" style={{ gridTemplateColumns: `repeat(${Math.min(room.capacity, 4)}, minmax(0, 1fr))` }}>
        {Array.from({ length: room.capacity }, (_, i) => { const p = room.players[i]; return <li key={i} className={cn("flex flex-col items-center gap-2 rounded-lg border px-2 py-4 text-center", p ? "border-[#d4af3766] bg-[#17130c]" : "border-dashed border-[#d4af3740]")}>{p ? <><Avatar crest={p.avatar} name="" className="size-14" /><span className="w-full truncate text-sm font-medium">{p.displayName}</span><span className={cn("text-xs", p.ready || p.id === room.hostId ? "text-[#7fd6a5]" : "text-[#b9b2a0]")}>{p.id === room.hostId ? t("host") : p.ready ? t("ready") : t("notReady")}</span></> : <><span className="grid size-14 place-items-center rounded-md border border-dashed border-[#d4af3740] text-xl text-[#d4af3799]">+</span><span className="text-sm text-[#b9b2a0]">{t("emptySeat")}</span></>}</li>; })}
      </ul>
      <p className="mt-6 text-center text-sm text-[#b9b2a0]">{room.gameId !== "xo-clash" && <>{t("difficulty")}: {g((["easy", "medium", "hard"] as const)[room.difficulty - 1]!)} · </>}{t("sameGame")}</p>
      {mine && <div className="mt-6 flex flex-col items-center gap-2">{host ? <><Button size="lg" disabled={!canStart} onClick={() => act("room:start")}>{t("start")}</Button>{!canStart && <p className="text-sm text-[#b9b2a0]">{t(room.players.length < 2 ? "waitPlayers" : "waitReady")}</p>}</> : <><Button size="lg" variant={mine.ready ? "secondary" : "primary"} className={mine.ready ? "border-[#d4af3766] bg-transparent text-[#faf9f6]" : ""} aria-pressed={mine.ready} onClick={() => act("room:ready", { ready: !mine.ready })}>{mine.ready ? t("unready") : t("imReady")}</Button>{mine.ready && <p className="text-sm text-[#b9b2a0]">{t("waitHost")}</p>}</>}</div>}
    </div>
  );
}
function InviteDialog({ act }: { act: Act }) {
  const t = useTranslations("rooms");
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState<string[]>([]);
  const r = useGet<{ friends: PlayerCard[] }>(open ? "/social/friends" : null);
  return <Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild><Button size="sm" variant="secondary" className="border-[#d4af3766] bg-transparent text-[#faf9f6] hover:text-champagne"><UserPlus />{t("invite")}</Button></DialogTrigger><DialogContent title={t("invite")} description={t("inviteHint")}>{r.isPending ? <Skeleton className="h-24" /> : !r.data?.friends.length ? <Empty icon={UserPlus} title={t("noFriends")} action={<Button asChild size="sm" variant="secondary"><Link href="/friends">{t("findFriends")}</Link></Button>} /> : <ul className="divide-y">{r.data.friends.map((p) => <li key={p.id} className="flex items-center gap-3 py-2.5"><Avatar crest={p.avatar} name="" online={p.online} /><span className="min-w-0 flex-1 truncate font-medium">{p.displayName}<span className="block text-xs font-normal text-muted">{p.online ? t("online") : t("offline")}</span></span><Button size="sm" variant="secondary" disabled={sent.includes(p.id)} onClick={async () => { if (await act("room:invite", { friendId: p.id })) setSent((s) => [...s, p.id]); }}>{sent.includes(p.id) ? t("invited") : t("inviteCta")}</Button></li>)}</ul>}</DialogContent></Dialog>;
}
function ChatBox({ chat, meId, act }: { chat: RoomChat[]; meId: string; act: Act }) {
  const t = useTranslations("rooms");
  const [body, setBody] = useState("");
  const end = useRef<HTMLUListElement>(null);
  useEffect(() => { end.current?.scrollTo({ top: end.current.scrollHeight }); }, [chat.length]);
  return (
    <Card className="flex flex-col p-4"><h2 className="mb-2 text-base">{t("chat")}</h2>
      <ul ref={end} aria-live="polite" className="h-44 space-y-1.5 overflow-y-auto text-sm" tabIndex={0}>{chat.length === 0 ? <li className="text-muted">{t("chatEmpty")}</li> : chat.map((m) => <li key={m.id} className="break-words"><span className={cn("font-medium", m.userId === meId ? "text-accent" : "text-ink")}>{m.name}</span> <bdi className="text-ink/85">{m.body}</bdi></li>)}</ul>
      <div className="mt-2 flex gap-1" role="group" aria-label={t("reactions")}>{Object.entries(REACT).map(([k, v]) => <button key={k} type="button" onClick={() => act("room:react", { kind: k })} aria-label={t(`react.${k as keyof typeof REACT}`)} className="grid h-10 flex-1 place-items-center rounded-md text-base font-bold hover:bg-elevated">{v}</button>)}</div>
      <form className="mt-2 flex gap-2" onSubmit={async (e) => { e.preventDefault(); const v = body.trim(); if (v && (await act("room:chat", { body: v }))) setBody(""); }}><Input aria-label={t("message")} placeholder={t("message")} maxLength={200} value={body} onChange={(e) => setBody(e.target.value)} autoComplete="off" enterKeyHint="send" /><Button type="submit" size="icon" variant="secondary" aria-label={t("send")}><Send className="rtl:-scale-x-100" /></Button></form>
    </Card>
  );
}
function useSeconds(until: number | null, offset: number) {
  const [n, set] = useState(0);
  useEffect(() => { if (until === null) return; const f = () => set(Math.max(0, Math.ceil((until - offset - Date.now()) / 1000))); f(); const id = setInterval(f, 200); return () => clearInterval(id); }, [until, offset]);
  return n;
}
function XoMatch({ room, meId, offset, act }: { room: RoomState; meId: string; offset: number; act: Act }) {
  const t = useTranslations("play");
  const r = useTranslations("rooms");
  const { xo } = room;
  const start = useSeconds(room.phase === "countdown" ? room.startsAt : null, offset);
  const turn = useSeconds(xo && room.phase === "playing" ? xo.turnEndsAt : null, offset);
  const filled = xo?.board.filter(Boolean).length ?? 0;
  useEffect(() => { if (filled) sound.play("tap"); }, [filled]);
  const mine = room.phase === "playing" && xo?.turn === meId;
  const whose = room.players.find((p) => p.id === xo?.turn);
  const mark = xo?.marks[meId];
  return (
    <Table hud={<>{mark && <Stat label={t("hud.mark")} value={mark === 1 ? "X" : "O"} big />}<Stat label={t("hud.turn")} value={room.phase === "playing" ? turn : "–"} warn={mine && turn <= 5} /></>}>
      <div className="mx-auto w-[min(100%,58dvh,460px)] p-4"><p aria-live="polite" className="mb-3 text-center text-sm text-champagne">{room.phase === "countdown" ? r("startsIn", { n: start }) : room.phase === "playing" ? (mine ? t("xo.yourTurn") : r("turnOf", { name: whose?.displayName ?? "" })) : r("over")}</p>
        <XoBoard board={xo?.board ?? Array(9).fill(0)} line={xo?.line ?? null} canPlay={Boolean(mine)} onPick={(cell) => act("xo:move", { cell })} label={t("xo.board")} cellLabel={xoCellLabel(t as unknown as Translate)} /></div>
      {room.phase === "countdown" && <div className="pointer-events-none absolute inset-0 grid place-items-center bg-[#08080899]"><span key={start} className="gold-text animate-in font-display text-8xl font-bold tabular">{start || "–"}</span></div>}
    </Table>
  );
}
function ScoreMatch({ room, offset, act }: { room: RoomState; offset: number; act: Act }) {
  const t = useTranslations("rooms");
  const { client, failed, retry } = useGameClient(room.gameId);
  const key = `lush-match-${room.matchId}`;
  const [sent, setSent] = useState(false);
  // Same seed for everyone. Saved inputs bring a reloaded page back to exactly where it was.
  const match = useMemo(() => {
    if (!client || room.seed === null || room.startsAt === null) return null;
    const runner = new Runner(client.logic, room.seed, room.difficulty as Difficulty);
    try { const saved = sessionStorage.getItem(key); if (saved) runner.restore(JSON.parse(saved) as InputEvent[]); } catch { /* unreadable save: start from the current clock */ }
    return { runner, startAt: performance.now() + (room.startsAt - offset - Date.now()) };
  }, [client, room.seed, room.startsAt, room.difficulty, key]); // eslint-disable-line react-hooks/exhaustive-deps
  if (failed) return <Table><div className="p-8 text-center"><p>{t("loadFailed")}</p><Button className="mt-4" size="sm" onClick={retry}>{t("retry")}</Button></div></Table>;
  if (!client || !match) return <Table><p role="status" className="p-8 text-[#d8d3c6]">{t("loading")}</p></Table>;
  return <Stage client={client} runner={match.runner} startAt={match.startAt} storageKey={key} onProgress={(score) => { if (room.phase === "playing") void emit("game:progress", { score }).catch(() => null); }}
    onFinish={async (log) => { if (await act("game:finish", { log })) setSent(true); try { sessionStorage.removeItem(key); } catch { /* storage blocked */ } }} overlay={sent && room.phase === "playing" ? <p role="status" className="text-center text-lg">{t("waitOthers")}</p> : null} />;
}
function Results({ room, meId, act, game }: { room: RoomState; meId: string; act: Act; game?: Game }) {
  const t = useTranslations("rooms");
  const f = useFmt();
  const qc = useQueryClient();
  const mine = room.players.find((p) => p.id === meId);
  useEffect(() => { for (const k of ["/auth/me", "/recent", "/achievements", "/account/wallet", "/account/matches", "/leaderboards"]) void qc.invalidateQueries({ queryKey: [k] }); }, [room.matchId, qc]);
  const res = [...(room.results ?? [])].sort((a, b) => Number(b.outcome === "win") - Number(a.outcome === "win") || Number(a.outcome === "forfeit") - Number(b.outcome === "forfeit") || b.score - a.score);
  const own = res.find((r) => r.userId === meId);
  useEffect(() => { if (own) sound.play(own.outcome === "win" ? "win" : own.outcome === "draw" ? "good" : "bad"); }, [own?.outcome]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!res.length) return <Card className="mt-4 p-5 text-center"><p className="font-display text-lg font-semibold">{t("cancelled")}</p><p className="text-sm text-muted">{room.note && t.has(`notes.${room.note}` as never) ? t(`notes.${room.note}` as never) : t("cancelledHint")}</p>{mine && room.hostId === meId && <Button className="mt-3" size="sm" onClick={() => act("room:reopen")}>{t("backToRoom")}</Button>}</Card>;
  return (
    <Card className="mt-4 animate-in overflow-hidden" role="status">
      <div className={cn("flex flex-wrap items-center justify-between gap-3 px-5 py-4", own?.outcome === "win" ? "gold-fill" : "border-b")}><p className="flex items-center gap-2.5 font-display text-2xl font-semibold">{own?.outcome === "win" && <Trophy className="size-6" aria-hidden />}{own ? t(`outcome.${own.outcome}`) : t("over")}</p>{own && own.pointsEarned > 0 && <span className="text-sm font-medium">{t("pointsEarned", { n: own.pointsEarned })}</span>}</div>
      <ol className="divide-y px-5">{res.map((r, i) => { const p = room.players.find((x) => x.id === r.userId); return <li key={r.userId} className="flex items-center gap-3 py-3"><span className="w-5 text-center font-display font-semibold tabular text-muted">{i + 1}</span>{p && <Avatar crest={p.avatar} name="" className="size-9" />}<span className="min-w-0 flex-1 truncate font-medium">{p?.displayName ?? t("leftPlayer")}<span className="block text-xs font-normal text-muted">{t(`outcome.${r.outcome}Short`)}</span></span>{room.gameId !== "xo-clash" && <span className="font-display text-lg font-semibold tabular">{f.num(r.score)}</span>}{p && p.id !== meId && meId && <ReportDialog username={p.username} matchId={room.matchId ?? undefined} trigger={<Button variant="ghost" size="icon-sm" aria-label={t("report", { name: p.displayName })}><Flag /></Button>} />}</li>; })}</ol>
      {mine && <div className="flex flex-wrap gap-2 border-t px-5 py-4"><Button onClick={() => act("room:rematch")} disabled={mine.wantsRematch}>{mine.wantsRematch ? t("rematchAsked") : t("rematch")}</Button>{room.hostId === meId && <Button variant="secondary" onClick={() => act("room:reopen")}>{t("backToRoom")}</Button>}{game && <Button asChild variant="ghost"><Link href={`/leaderboards?game=${game.id}`}>{t("seeBoard")}</Link></Button>}</div>}
    </Card>
  );
}
