"use client";
import { Avatar, Badge, Button, cn, Dialog, DialogContent, DialogTrigger, Input, Skeleton, toast } from "@lush/ui";
import { Runner, type Difficulty, type InputEvent } from "@lush/game-sdk";
import { sound, useMusic, type Translate } from "@lush/game-sdk/client";
import { XoBoard, xoCellLabel } from "@lush/xo-clash/client";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Copy, Crown, Eye, Flag, Plus, RotateCcw, Send, UserPlus, Wifi, WifiOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Game, PlayerCard, RoomChat, RoomState } from "@lush/types";
import { Link, useRouter } from "@/i18n/routing";
import { ApiFailure, useErrorText, useGet, useMe } from "@/lib/api";
import { useFmt } from "@/lib/format";
import { emit, getSocket } from "@/lib/socket";
import { BotFailure, BotState } from "../bot";
import { Panel } from "../panel";
import { NeedsAccount } from "../shell";
import { ReportDialog } from "../report";
import { useGameClient } from "./clients";
import { Clock, Countdown, MatchScreen, ResultCard, StatusChip, useFullScreen, useGo, type Side } from "./match";
import { Stage } from "./stage";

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
    let on = true, again: ReturnType<typeof setTimeout>;
    const enter = async () => { clearTimeout(again); try { const r = await emit<{ room: RoomState; chat: RoomChat[] }>(watch ? "room:watch" : "room:join", { code }); if (!on) return; take(r.room); setChat(r.chat); setOnline(true); setError(null); } catch (e) { if (!on) return; setError(e as ApiFailure); if ((e as ApiFailure).code === "realtime") again = setTimeout(() => void enter(), 2000); } }; // the message says "reconnecting", so keep trying
    const state = (r: RoomState) => { if (r.code === code) take(r); };
    const scores = (m: Record<string, number>) => setRoom((r) => r && { ...r, players: r.players.map((p) => ({ ...p, score: m[p.id] ?? p.score })) });
    const say = (m: RoomChat) => setChat((c) => (c.some((x) => x.id === m.id) ? c : [...c.slice(-99), m]));
    const react = (r: Reaction) => { setReactions((x) => [...x.slice(-7), r]); setTimeout(() => setReactions((x) => x.filter((y) => y.id !== r.id)), 2600); };
    const down = () => setOnline(false);
    const up = () => void enter();
    s.on("room:state", state); s.on("game:scores", scores); s.on("room:chat", say); s.on("room:reaction", react); s.on("disconnect", down); s.on("connect", up);
    if (s.connected) void enter(); else s.connect();
    return () => { on = false; clearTimeout(again); s.off("room:state", state); s.off("game:scores", scores); s.off("room:chat", say); s.off("room:reaction", react); s.off("disconnect", down); s.off("connect", up); };
  }, [code, watch, enabled, take]);
  return { room, chat, reactions, error, online, offset };
}

export function Room({ code, watch, games }: { code: string; watch: boolean; games: Game[] }) {
  const me = useMe();
  if (!me && !watch) return <NeedsAccount>{null}</NeedsAccount>;
  return <RoomInner code={code} watch={watch} games={games} meId={me?.id ?? ""} />;
}
/** Everything the frame around the field needs, the same in every phase of a room. */
type Frame = Omit<Parameters<typeof MatchScreen>[0], "children" | "overlay" | "clock" | "plain" | "running">;
type Act = (event: string, body?: unknown) => Promise<boolean>;
interface Ctx { room: RoomState; meId: string; offset: number; act: Act; frame: Frame; sides: Side[]; float: ReactNode; result: ReactNode }
const FINAL = 1200; // the last move stays in view before the result covers it

function RoomInner({ code, watch, games, meId }: { code: string; watch: boolean; games: Game[]; meId: string }) {
  const t = useTranslations("rooms");
  const p = useTranslations("play");
  const text = useErrorText();
  const router = useRouter();
  const go = useGo();
  const screen = useFullScreen();
  const { room, chat, reactions, error, online, offset } = useRoom(code, watch, true);
  const act: Act = async (event, body) => { try { await emit(event, body); return true; } catch (e) { toast.error(text(e)); return false; } };
  const [shown, setShown] = useState(false);
  const over = room?.phase === "results";
  useEffect(() => { if (!over) { setShown(false); return; } const id = setTimeout(() => setShown(true), FINAL); return () => clearTimeout(id); }, [over, room?.matchId]);
  // On a phone the chat sits below the match, so someone who was writing would miss the start.
  const starting = room?.phase === "countdown";
  useEffect(() => { if (starting) window.scrollTo({ top: 0, behavior: "instant" }); }, [starting]);
  if (error && !room) return <BotState pose={error.code === "notFound" ? "search" : "oops"} heading="h1" title={text(error)} action={<>{error.code === "alreadyInRoom" && typeof error.extra.room === "string" && <Button asChild size="sm"><Link href={`/room/${error.extra.room}`}>{t("goToRoom")}</Link></Button>}{error.code === "verifyEmail" && <Button asChild size="sm"><Link href="/verify">{t("verifyNow")}</Link></Button>}<Button asChild size="sm" variant="secondary"><Link href="/multiplayer">{t("backToLobby")}</Link></Button></>}>{error.code === "notFound" ? t("goneHint") : undefined}</BotState>;
  if (!room) return <div aria-busy className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_320px]"><Skeleton className="h-[480px] rounded-xl" /><Skeleton className="h-80 rounded-xl" /></div>;
  const game = games.find((g) => g.id === room.gameId);
  if (room.phase === "closed" || !game) return <BotState pose="sleep" heading="h1" title={t("closed")} action={<Button asChild size="sm"><Link href="/multiplayer">{t("backToLobby")}</Link></Button>}>{room.note && t.has(`notes.${room.note}` as never) ? t(`notes.${room.note}` as never) : room.note}</BotState>;
  const mine = room.players.find((x) => x.id === meId);
  const playing = room.phase === "playing" || room.phase === "countdown";
  const xo = room.gameId === "xo-clash";
  // You always stand on the left, or on the right in Arabic: the side where reading starts.
  const sides: Side[] = [...room.players].sort((a, b) => Number(b.id === meId) - Number(a.id === meId) || a.seat - b.seat).map((x) => ({
    id: x.id, name: x.displayName, avatar: x.avatar, me: x.id === meId, away: !x.connected, active: room.phase === "playing" && room.xo?.turn === x.id,
    ...(xo ? { mark: room.xo?.marks[x.id] === 1 ? "X" : room.xo?.marks[x.id] === 2 ? "O" : undefined } : { score: x.score }), note: !x.connected ? t("away") : !xo && room.phase === "playing" && x.finished ? t("finished") : undefined,
  }));
  const leave = async (to?: string) => { if (!watch) await act("room:leave"); if (to) go(to); else router.push("/multiplayer"); };
  const frame: Frame = {
    game, screen, players: sides, leave: { ask: playing && mine ? { title: p("askRoom.title"), body: p("askRoom.body"), action: t("forfeit") } : null, onLeave: (to) => void leave(to) },
    sub: <><span className="truncate">{t(`visibility.${room.visibility}`)}</span>{room.spectators > 0 && <span className="flex shrink-0 items-center gap-1"><Eye className="size-3.5" aria-hidden />{t("watching", { n: room.spectators })}</span>}</>,
    status: <>{watch && <StatusChip><Eye className="size-3.5" aria-hidden /><span className="max-md:sr-only">{t("spectating")}</span></StatusChip>}{online ? <StatusChip><Wifi className="size-4 text-ok" aria-hidden /><span className="max-md:sr-only">{t("connected")}</span></StatusChip> : <StatusChip warn><WifiOff className="size-3.5" aria-hidden />{t("reconnecting")}</StatusChip>}</>,
  };
  const float = <div className="pointer-events-none absolute inset-x-0 bottom-6 z-20 flex justify-center gap-3" aria-live="polite">{reactions.map((r) => <span key={r.id} className="animate-in rounded-lg bg-black/75 px-3 py-1.5 text-center text-xl text-champagne">{REACT[r.kind]}<span className="block text-[11px] text-white">{room.players.find((x) => x.id === r.userId)?.displayName}</span></span>)}</div>;
  const ctx: Ctx = { room, meId, offset: offset.current, act, frame, sides, float, result: shown ? <Results room={room} meId={meId} act={act} game={game} /> : null };
  return (
    <div className={cn("grid gap-2 md:gap-3", mine && !screen.full && "lg:grid-cols-[minmax(0,1fr)_320px]")}>
      {playing || over ? (xo ? <XoMatch {...ctx} /> : mine ? <ScoreMatch key={room.matchId} {...ctx} /> : <Watching {...ctx} />) : <Waiting {...ctx} />}
      {mine && !screen.full && <ChatBox chat={chat} meId={meId} act={act} />}
    </div>
  );
}
function Waiting({ room, meId, act, frame, float }: Ctx) {
  const t = useTranslations("rooms");
  const g = useTranslations("games");
  const mine = room.players.find((p) => p.id === meId);
  const host = room.hostId === meId;
  const canStart = room.players.length >= 2 && room.players.every((p) => p.ready || p.id === room.hostId);
  const share = async () => { const url = `${location.origin}/room/${room.code}`; try { if (navigator.share && matchMedia("(pointer: coarse)").matches) await navigator.share({ title: "LUSH ARENA", url }); else { await navigator.clipboard.writeText(url); toast.success(t("copied")); } } catch (e) { if ((e as Error).name !== "AbortError") toast.error(t("copyFailed", { url })); } };
  return (
    <MatchScreen {...frame} plain><div className="w-full max-w-2xl p-4 md:p-8">
      {room.visibility !== "matchmaking" && <div className="mb-7 text-center"><p className="text-sm font-medium">{t("code")}</p><p className="mt-1.5 inline-block rounded-lg bg-black/45 px-5 py-2.5 font-display text-4xl font-bold leading-none tracking-[0.16em] md:text-5xl" dir="ltr">{room.code}</p>
        <div className="mt-3 flex flex-wrap justify-center gap-2"><Button size="sm" variant="secondary" className={QUIET} onClick={share}><Copy />{t("copyLink")}</Button>{mine && <InviteDialog act={act} />}</div></div>}
      <ul className="mx-auto grid gap-2 md:gap-3" style={{ gridTemplateColumns: `repeat(${Math.min(room.capacity, 4)}, minmax(0, 1fr))` }}>
        {Array.from({ length: room.capacity }, (_, i) => { const p = room.players[i]; const set = p && (p.ready || p.id === room.hostId); return <li key={i} className={cn("grid content-center justify-items-center gap-2 rounded-xl px-2 py-5 text-center", p ? "bg-black/45" : "border-2 border-dashed border-white/40")}>{p ? <><Avatar crest={p.avatar} name="" className="size-14 rounded-full [&>svg]:rounded-full" /><span className="w-full truncate text-sm font-semibold">{p.displayName}</span><span className="flex items-center gap-1 text-xs text-white/90">{p.id === room.hostId ? <Crown className="size-3.5 text-champagne" aria-hidden /> : set && <Check className="size-3.5 text-ok" strokeWidth={3} aria-hidden />}{p.id === room.hostId ? t("host") : p.ready ? t("ready") : t("notReady")}</span></> : <><span className="grid size-14 place-items-center"><Plus className="size-6" aria-hidden /></span><span className="text-sm">{t("emptySeat")}</span></>}</li>; })}
      </ul>
      <p className="mt-5 text-center text-sm">{room.gameId !== "xo-clash" && <>{t("difficulty")}: {g((["easy", "medium", "hard"] as const)[room.difficulty - 1]!)} · </>}{t("sameGame")}</p>
      {mine && <div className="mt-5 flex flex-col items-center gap-2">{host ? <><Button size="lg" disabled={!canStart} onClick={() => act("room:start")}>{t("start")}</Button>{!canStart && <p className="text-sm">{t(room.players.length < 2 ? "waitPlayers" : "waitReady")}</p>}</> : <><Button size="lg" variant={mine.ready ? "secondary" : "primary"} className={mine.ready ? QUIET : ""} aria-pressed={mine.ready} onClick={() => act("room:ready", { ready: !mine.ready })}>{mine.ready ? t("unready") : t("imReady")}</Button>{mine.ready && <p className="text-sm">{t("waitHost")}</p>}</>}</div>}
    </div>{float}</MatchScreen>
  );
}
const QUIET = "bg-black/45 text-white hover:bg-black/70";
function InviteDialog({ act }: { act: Act }) {
  const t = useTranslations("rooms");
  const p = useTranslations("play");
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState<string[]>([]);
  const r = useGet<{ friends: PlayerCard[] }>(open ? "/social/friends" : null);
  return <Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild><Button size="sm" variant="secondary" className={QUIET}><UserPlus />{t("invite")}</Button></DialogTrigger><DialogContent title={t("invite")} description={t("inviteHint")} closeLabel={p("close")}>{r.isPending ? <Skeleton className="h-24" /> : !r.data?.friends.length ? <BotState bare small pose="wave" title={t("noFriends")} action={<Button asChild size="sm" variant="secondary"><Link href="/friends">{t("findFriends")}</Link></Button>} /> : <ul className="grid gap-1">{r.data.friends.map((x) => <li key={x.id} className="flex items-center gap-3 py-2"><Avatar crest={x.avatar} name="" online={x.online} /><span className="min-w-0 flex-1 truncate font-medium">{x.displayName}<span className="block text-xs font-normal text-muted">{x.online ? t("online") : t("offline")}</span></span><Button size="sm" variant="secondary" disabled={sent.includes(x.id)} onClick={async () => { if (await act("room:invite", { friendId: x.id })) setSent((s) => [...s, x.id]); }}>{sent.includes(x.id) ? t("invited") : t("inviteCta")}</Button></li>)}</ul>}</DialogContent></Dialog>;
}
function ChatBox({ chat, meId, act }: { chat: RoomChat[]; meId: string; act: Act }) {
  const t = useTranslations("rooms");
  const [body, setBody] = useState("");
  const end = useRef<HTMLUListElement>(null);
  useEffect(() => { end.current?.scrollTo({ top: end.current.scrollHeight }); }, [chat.length]);
  return (
    <Panel aria-labelledby="chat" className="flex flex-col p-4 md:p-4"><h2 id="chat" className="mb-2 text-base">{t("chat")}</h2>
      <ul ref={end} aria-live="polite" className="h-36 space-y-1.5 overflow-y-auto text-sm lg:h-0 lg:flex-1" tabIndex={0}>{chat.length === 0 ? <li className="text-muted">{t("chatEmpty")}</li> : chat.map((m) => <li key={m.id} className="break-words"><span className={cn("font-medium", m.userId === meId ? "text-accent" : "text-ink")}>{m.name}</span> <bdi className="text-ink/85">{m.body}</bdi></li>)}</ul>
      <div className="mt-2 flex gap-1" role="group" aria-label={t("reactions")}>{Object.entries(REACT).map(([k, v]) => <button key={k} type="button" onClick={() => act("room:react", { kind: k })} aria-label={t(`react.${k as keyof typeof REACT}`)} className="grid h-11 flex-1 place-items-center rounded-md text-base font-bold hover:bg-elevated">{v}</button>)}</div>
      <form className="mt-2 flex gap-2" onSubmit={async (e) => { e.preventDefault(); const v = body.trim(); if (v && (await act("room:chat", { body: v }))) setBody(""); }}><Input aria-label={t("message")} placeholder={t("message")} maxLength={200} value={body} onChange={(e) => setBody(e.target.value)} autoComplete="off" enterKeyHint="send" /><Button type="submit" size="icon" variant="secondary" aria-label={t("send")}><Send className="rtl:-scale-x-100" /></Button></form>
    </Panel>
  );
}
function useSeconds(until: number | null, offset: number) {
  const [n, set] = useState(0);
  useEffect(() => { if (until === null) return; const f = () => set(Math.max(0, Math.ceil((until - offset - Date.now()) / 1000))); f(); const id = setInterval(f, 200); return () => clearInterval(id); }, [until, offset]);
  return n;
}
/** Everyone's score, best first, while there is nothing left to do but watch. */
function Standings({ room, meId, title }: { room: RoomState; meId: string; title: ReactNode }) {
  const f = useFmt();
  const best = Math.max(1, ...room.players.map((p) => p.score));
  return <div className="w-full max-w-md"><p role="status" className="mb-4 text-center text-lg font-semibold">{title}</p><ol className="grid gap-2">{[...room.players].sort((a, b) => b.score - a.score || a.seat - b.seat).map((p, _, all) => <li key={p.id} className="relative isolate flex items-center gap-3 overflow-hidden rounded-lg bg-black/45 px-3 py-2.5"><span aria-hidden className="absolute inset-y-0 start-0 -z-10 bg-white/15 transition-[width] duration-500" style={{ width: `${Math.max(0, (p.score / best) * 100)}%` }} /><span className="w-5 text-center font-display font-semibold tabular">{all.findIndex((x) => x.score === p.score) + 1}</span><Avatar crest={p.avatar} name="" className="size-8 rounded-full" /><span className={cn("min-w-0 flex-1 truncate font-medium", p.id === meId && "text-champagne")}>{p.displayName}</span><span className="font-display text-lg font-bold tabular">{f.num(p.score)}</span></li>)}</ol></div>;
}
function XoMatch({ room, meId, offset, act, frame, sides, float, result }: Ctx) {
  const t = useTranslations("play");
  const r = useTranslations("rooms");
  const { xo } = room;
  const start = useSeconds(room.phase === "countdown" ? room.startsAt : null, offset);
  const turn = useSeconds(xo && room.phase === "playing" ? xo.turnEndsAt : null, offset);
  const filled = xo?.board.filter(Boolean).length ?? 0;
  useEffect(() => { if (filled) sound.play("tap"); }, [filled]);
  useEffect(() => { if (room.phase === "countdown" && start > 0 && start <= 3) sound.play("count"); }, [start, room.phase]);
  useMusic(room.phase === "playing");
  const mine = room.phase === "playing" && xo?.turn === meId;
  const whose = room.players.find((p) => p.id === xo?.turn);
  return (
    <MatchScreen {...frame} running={room.phase === "playing"} clock={<Clock value={room.phase === "playing" ? turn : "–"} label={t("roundN", { n: room.round })} warn={room.phase === "playing" && turn <= 5} />} overlay={result}>
      <div className="mx-auto w-[min(100%,calc(var(--play)-32px),560px)] p-4"><p aria-live="polite" className="mb-3 text-center text-[15px] font-semibold">{room.phase === "countdown" ? r("startsIn", { n: start }) : room.phase === "playing" ? (mine ? t("xo.yourTurn") : r("turnOf", { name: whose?.displayName ?? "" })) : r("over")}</p>
        <XoBoard board={xo?.board ?? Array(9).fill(0)} line={xo?.line ?? null} canPlay={Boolean(mine)} onPick={(cell) => act("xo:move", { cell })} label={t("xo.board")} cellLabel={xoCellLabel(t as unknown as Translate)} /></div>
      {room.phase === "countdown" && <div className="absolute inset-0 grid"><Countdown n={start} players={sides} /></div>}{float}
    </MatchScreen>
  );
}
function Watching({ room, meId, offset, frame, sides, float, result }: Ctx) {
  const t = useTranslations("rooms");
  const p = useTranslations("play");
  const start = useSeconds(room.phase === "countdown" ? room.startsAt : null, offset);
  return <MatchScreen {...frame} clock={<Clock value={room.round} label={p("hud.round")} />} overlay={result}><div className="grid w-full justify-items-center gap-4 p-5"><Standings room={room} meId={meId} title={p("standings")} /><p className="max-w-[44ch] text-center text-sm">{t("spectateScores")}</p></div>{room.phase === "countdown" && <div className="absolute inset-0 grid"><Countdown n={start} players={sides} /></div>}{float}</MatchScreen>;
}
function ScoreMatch({ room, meId, offset, act, frame, sides, float, result }: Ctx) {
  const t = useTranslations("rooms");
  const p = useTranslations("play");
  const f = useFmt();
  const { client, failed, retry } = useGameClient(room.gameId);
  const key = `lush-match-${room.matchId}`;
  const [sent, setSent] = useState<"no" | "busy" | "yes" | "failed">("no");
  // Same seed for everyone. Saved inputs bring a reloaded page back to exactly where it was.
  const match = useMemo(() => {
    if (!client || room.seed === null || room.startsAt === null) return null;
    const runner = new Runner(client.logic, room.seed, room.difficulty as Difficulty);
    try { const saved = sessionStorage.getItem(key); if (saved) runner.restore(JSON.parse(saved) as InputEvent[]); } catch { /* unreadable save: start from the current clock */ }
    return { runner, startAt: performance.now() + (room.startsAt - offset - Date.now()) };
  }, [client, room.seed, room.startsAt, room.difficulty, key]); // eslint-disable-line react-hooks/exhaustive-deps
  if (failed) return <MatchScreen {...frame}><BotFailure bare className="[&_p]:text-white" title={t("loadFailed")} retry={retry} retryLabel={t("retry")} /></MatchScreen>;
  if (!client || !match) return <MatchScreen {...frame}><p role="status" className="p-8">{t("loading")}</p></MatchScreen>;
  const finish = async (log: readonly InputEvent[]) => {
    setSent("busy");
    if (!(await act("game:finish", { log }))) { setSent("failed"); return; }
    setSent("yes");
    try { sessionStorage.removeItem(key); } catch { /* storage blocked */ }
  };
  return (
    <Stage client={client} runner={match.runner} startAt={match.startAt} storageKey={key} onProgress={(score) => { if (room.phase === "playing") void emit("game:progress", { score }).catch(() => null); }} onFinish={(log) => void finish(log)}>{(l) => (
      <MatchScreen {...frame} players={sides.map((s) => (s.me ? { ...s, score: l.score } : s))} running={l.live && sent === "no"} clock={<Clock value={l.left === null ? `${l.items[0]?.value ?? ""}` : Math.max(0, l.left)} label={l.left === null && l.items[0] ? p(`hud.${l.items[0].key}` as never) : p("roundN", { n: room.round })} warn={l.left !== null && l.left <= 10 && l.live} />}
        overlay={result ?? (room.phase === "playing" && sent === "yes" ? <Standings room={room} meId={meId} title={t("waitOthers")} /> : room.phase === "playing" && sent === "failed" ? <BotState alert pose="oops" title={t("notSent")} action={<Button size="sm" onClick={() => void finish(match.runner.log)}><RotateCcw />{p("sendAgain")}</Button>}>{t("notSentHint")}</BotState> : null)}>
        {l.field}
        <p className="pointer-events-none absolute start-3 top-3 flex flex-wrap gap-x-3 text-xs font-medium max-md:hidden">{l.items.slice(l.left === null ? 1 : 0).map((h) => <span key={h.key}>{p(`hud.${h.key}` as never)} <b className="font-semibold tabular">{typeof h.value === "number" ? f.num(h.value) : <bdi>{h.value}</bdi>}</b></span>)}</p>
        {l.count !== null && <div className="absolute inset-0 grid"><Countdown n={l.count} players={sides} /></div>}{float}
      </MatchScreen>)}</Stage>
  );
}
function Results({ room, meId, act, game }: { room: RoomState; meId: string; act: Act; game: Game }) {
  const t = useTranslations("rooms");
  const p = useTranslations("play");
  const f = useFmt();
  const qc = useQueryClient();
  const mine = room.players.find((x) => x.id === meId);
  useEffect(() => { for (const k of ["/auth/me", "/recent", "/achievements", "/account/wallet", "/account/matches", "/leaderboards"]) void qc.invalidateQueries({ queryKey: [k] }); }, [room.matchId, qc]);
  type Row = NonNullable<RoomState["results"]>[number];
  const order = (a: Row, b: Row) => Number(b.outcome === "win") - Number(a.outcome === "win") || Number(a.outcome === "forfeit") - Number(b.outcome === "forfeit") || b.score - a.score;
  const res = [...(room.results ?? [])].sort(order);
  const own = res.find((r) => r.userId === meId);
  useEffect(() => { if (own) sound.play(own.outcome === "win" ? "win" : own.outcome === "draw" ? "good" : "bad"); }, [own?.outcome]); // eslint-disable-line react-hooks/exhaustive-deps
  const note = room.note && t.has(`notes.${room.note}` as never) ? t(`notes.${room.note}` as never) : null;
  if (!res.length) return <ResultCard label={p("result")} pose="think" title={t("cancelled")} actions={mine && room.hostId === meId && <Button size="sm" onClick={() => act("room:reopen")}>{t("backToRoom")}</Button>}><p className="mt-1.5 text-sm text-muted">{note ?? t("cancelledHint")}</p></ResultCard>;
  const score = game.id !== "xo-clash";
  const alone = room.players.length < 2; // nobody is left to play again with
  return (
    <ResultCard label={p("result")} pose={!own || own.outcome === "win" ? "win" : own.outcome === "draw" ? "think" : "oops"} title={own ? t(`outcome.${own.outcome}`) : t("over")}
      actions={mine && <>{!alone && <Button onClick={() => act("room:rematch")} disabled={mine.wantsRematch}>{mine.wantsRematch ? t("rematchAsked") : t("rematch")}</Button>}{room.hostId === meId && <Button variant={alone ? "primary" : "secondary"} onClick={() => act("room:reopen")}>{t("backToRoom")}</Button>}<Button asChild variant="ghost"><Link href={`/leaderboards?game=${game.id}`}>{t("seeBoard")}</Link></Button></>}>
      {(note || (own && own.pointsEarned > 0)) && <p className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-muted max-md:justify-center">{own && own.pointsEarned > 0 && <Badge tone="gold">{t("pointsEarned", { n: own.pointsEarned })}</Badge>}{note}</p>}
      <ol className="mt-4 grid gap-1 text-start">{res.map((r) => { const x = room.players.find((q) => q.id === r.userId); return <li key={r.userId} className={cn("flex items-center gap-3 rounded-lg px-3 py-2", r.userId === meId ? "bg-elevated" : "")}><span className="w-4 text-center font-display font-semibold tabular text-muted">{res.findIndex((x) => order(x, r) === 0) + 1}</span>{x && <Avatar crest={x.avatar} name="" className="size-8 rounded-full" />}<span className="min-w-0 flex-1 truncate font-medium">{x?.displayName ?? t("leftPlayer")}<span className="block text-xs font-normal text-muted">{t(`outcome.${r.outcome}Short`)}</span></span>{x?.wantsRematch && x.id !== meId && <Badge tone="accent">{t("wantsRematch")}</Badge>}{score && <span className="font-display text-lg font-semibold tabular">{f.num(r.score)}</span>}{x && x.id !== meId && meId && <ReportDialog username={x.username} matchId={room.matchId ?? undefined} trigger={<Button variant="ghost" size="icon-sm" aria-label={t("report", { name: x.displayName })}><Flag /></Button>} />}</li>; })}</ol>
    </ResultCard>
  );
}
