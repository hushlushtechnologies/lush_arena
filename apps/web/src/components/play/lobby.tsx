"use client";
import { Avatar, Badge, Button, cn, Field, Input, Segmented, Skeleton } from "@lush/ui";
import { Check, Eye, Loader2, Lock, Swords, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import type { Game, RoomState } from "@lush/types";
import { Link, usePathname, useRouter } from "@/i18n/routing";
import { ApiFailure, useErrorText, useGet, useMe } from "@/lib/api";
import { worldOf } from "@/lib/art";
import { emit, getSocket } from "@/lib/socket";
import { Bot, BotState } from "../bot";
import { CoverArt, CoverFace, CoverThumb, useModeLine } from "../cover";
import { Panel, PanelHead } from "../panel";

export function Lobby({ games, initial }: { games: Game[]; initial?: string }) {
  const t = useTranslations("rooms");
  const g = useTranslations("games");
  const me = useMe();
  const router = useRouter();
  const path = usePathname();
  const text = useErrorText();
  const mode = useModeLine();
  const [gameId, setGame] = useState(games.some((x) => x.id === initial) ? initial! : games[0]?.id ?? "");
  const [seconds, setSeconds] = useState<number | null>(null);
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [capacity, setCapacity] = useState("2");
  const [difficulty, setDifficulty] = useState("2");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ at: "match" | "create" | "join"; e: ApiFailure } | null>(null);
  const rooms = useGet<RoomState[]>("/rooms", undefined, { refetchInterval: 5000 });
  const game = games.find((x) => x.id === gameId);
  const caps = game ? Array.from({ length: game.maxPlayers - 1 }, (_, i) => String(i + 2)) : ["2"];
  const plus = me?.entitlements.includes("private_rooms") ?? false;
  const elite = me?.entitlements.includes("custom_rooms") ?? false;
  const searching = seconds !== null;
  useEffect(() => { if (!caps.includes(capacity)) setCapacity("2"); }, [gameId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!searching) return;
    const s = getSocket();
    const matched = (m: { code: string }) => router.push(`/room/${m.code}`);
    s.on("queue:matched", matched);
    const id = setInterval(() => setSeconds((n) => (n === null ? n : n + 1)), 1000);
    return () => { s.off("queue:matched", matched); clearInterval(id); void emit("queue:leave").catch(() => null); };
  }, [searching, router]);
  const gate = () => { if (me) return true; router.push(`/login?next=${encodeURIComponent(`${path}?game=${gameId}`)}`); return false; };
  const fail = (at: "match" | "create" | "join") => (e: unknown) => { const f = e as ApiFailure; if (f.code === "alreadyInRoom" && typeof f.extra.room === "string") { router.push(`/room/${f.extra.room}`); return; } setError({ at, e: f }); };
  const find = async () => {
    if (!gate()) return;
    setError(null);
    setSeconds(0);
    try { const r = await emit<{ matched: boolean; code?: string }>("queue:join", { gameId }); if (r.matched && r.code) router.push(`/room/${r.code}`); } catch (e) { setSeconds(null); fail("match")(e); }
  };
  const create = async () => { if (!gate()) return; setError(null); setBusy(true); try { const r = await emit<{ code: string }>("room:create", { gameId, visibility, capacity: Number(capacity), difficulty: Number(difficulty) }); router.push(`/room/${r.code}`); } catch (e) { fail("create")(e); } finally { setBusy(false); } };
  const problem = (at: string, bright?: boolean) => error?.at === at && <p role="alert" className={cn("mt-3 text-sm", bright ? "rounded-md bg-black/70 px-3 py-2 text-white" : "text-bad")}>{text(error.e)} {error.e.code === "verifyEmail" && <Link href="/verify" className="font-medium underline underline-offset-4">{t("verifyNow")}</Link>}{(error.e.code === "needsPlus" || error.e.code === "needsElite") && <Link href="/membership" className="font-medium underline underline-offset-4">{t("seePlans")}</Link>}</p>;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 md:gap-6.5">
      <fieldset className="min-w-0"><legend className="mb-3 font-display text-[19px] font-semibold">{t("choose")}</legend>
        <div className="grid grid-cols-3 gap-x-2 gap-y-3 md:gap-x-2.5 lg:grid-cols-6">{games.map((x) => (
          <label key={x.id} className={cn("group relative block cursor-pointer rounded-lg", searching && "cursor-not-allowed opacity-70")}><input type="radio" name="game" className="peer sr-only" checked={gameId === x.id} disabled={searching} onChange={() => setGame(x.id)} />
            <CoverFace game={x} eager className="peer-checked:shadow-[0_0_0_2px_var(--bg),0_0_0_5px_var(--accent)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-8 peer-focus-visible:outline-accent" />
            <span aria-hidden className="gold-fill absolute bottom-8 end-2 hidden size-6 place-items-center rounded-full peer-checked:grid"><Check className="size-4" strokeWidth={3} /></span>
            <span className="mt-2 block truncate text-xs leading-4 text-muted max-md:text-[11px]">{mode(x)}</span></label>))}</div>
      </fieldset>
      <div className="grid items-start gap-2 md:gap-3 lg:grid-cols-[minmax(0,1fr)_348px]">
        <div className="grid min-w-0 gap-2 md:gap-3">
          <section aria-labelledby="quick" className="relative isolate flex min-h-[230px] items-center overflow-hidden rounded-xl text-white" style={{ background: worldOf(game?.artwork ?? "") }}>
            {game && !searching && <div key={game.id} className="absolute inset-y-0 end-0 -z-10 w-[min(52%,380px)] animate-fade [mask-image:linear-gradient(to_right,transparent,#0000001a_12%,#00000066_28%,#000_60%)] rtl:[mask-image:linear-gradient(to_left,transparent,#0000001a_12%,#00000066_28%,#000_60%)]"><CoverArt artwork={game.artwork} eager className="object-[50%_85%]" /></div>}
            {searching && <Bot pose="search" eager className="absolute bottom-0 end-4 -z-10 w-32 md:end-12 md:w-44" />}
            <div className="max-w-[66%] p-5 md:max-w-[58%] md:p-8">
              {searching
                ? <div role="status"><h2 id="quick" className="flex items-center gap-2.5 text-xl md:text-2xl"><Loader2 className="size-5 shrink-0 animate-spin" aria-hidden />{t("searching", { game: game?.name ?? "" })}</h2><p className="mt-2 text-sm"><span className="font-display text-lg font-semibold tabular">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</span></p><p className="mt-1 text-sm">{seconds > 20 ? t("quiet") : t("searchingHint")}</p></div>
                : <><h2 id="quick" className="text-xl md:text-2xl">{t("quickFor", { game: game?.name ?? "" })}</h2><p className="mt-2 max-w-[40ch] text-sm font-medium">{t("quickHint")}</p></>}
              <div className="mt-5">{searching ? <Button variant="secondary" className="bg-black/40 text-white hover:bg-black/65" onClick={() => setSeconds(null)}><X />{t("stop")}</Button> : <Button size="lg" onClick={find} disabled={!game}><Swords />{t("find")}</Button>}</div>
              {problem("match", true)}
            </div>
          </section>
          <Panel aria-labelledby="open-rooms"><PanelHead id="open-rooms" title={t("open")} />
            {rooms.isPending ? <Skeleton className="h-20" /> : !rooms.data?.length ? <BotState bare small pose="sleep" title={t("noRooms")}>{t("noRoomsHint")}</BotState>
              : <ul className="-mx-2 grid gap-1">{rooms.data.map((r) => { const x = games.find((q) => q.id === r.gameId); const host = r.players.find((p) => p.id === r.hostId); return <li key={r.code} className="flex items-center gap-3 rounded-lg p-2 hover:bg-elevated"><CoverThumb artwork={x?.artwork ?? ""} /><div className="min-w-0 flex-1"><p className="truncate font-medium">{x?.name}</p><p className="flex items-center gap-1.5 truncate text-[13px] text-muted">{host && <Avatar crest={host.avatar} name="" className="size-4.5" />}{host?.displayName} · {t("seats", { n: r.players.length, max: r.capacity })}</p></div><Button asChild variant="ghost" size="icon-md"><Link href={`/room/${r.code}?watch=1`} aria-label={t("watch", { code: r.code })}><Eye /></Link></Button><Button variant="secondary" className="h-10" onClick={() => gate() && router.push(`/room/${r.code}`)}>{t("join")}</Button></li>; })}</ul>}
          </Panel>
        </div>
        <div className="grid min-w-0 gap-2 md:gap-3">
          <Panel><h2 className="mb-4 text-lg">{t("joinCode")}</h2><form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); const c = code.trim().toUpperCase(); if (!/^[A-Z2-9]{6}$/.test(c)) { setError({ at: "join", e: new ApiFailure(400, "roomCode", "") }); return; } if (gate()) router.push(`/room/${c}`); }}><Field label={t("code")} className="min-w-0 flex-1"><Input value={code} onChange={(e) => { setCode(e.target.value.toUpperCase()); setError(null); }} maxLength={6} autoComplete="off" autoCapitalize="characters" spellCheck={false} dir="ltr" className="font-display text-lg tracking-[0.2em] placeholder:tracking-[0.2em]" placeholder="K7M2QX" /></Field><Button type="submit" variant="secondary">{t("join")}</Button></form>{problem("join")}</Panel>
          <Panel className="space-y-5"><h2 className="text-lg">{t("create")}</h2>
            <div><p className="mb-1.5 text-sm font-medium">{t("whoCanJoin")}</p><Segmented label={t("whoCanJoin")} value={visibility} onChange={setVisibility} items={[{ value: "public", label: t("public") }, { value: "private", label: <span className="flex items-center gap-1.5"><Lock className="size-3.5" aria-hidden />{t("private")}{!plus && <Badge tone="accent">Plus</Badge>}</span> }]} /><p className="mt-1.5 text-[13px] text-muted">{t(visibility === "public" ? "publicHint" : "privateHint")}</p></div>
            <div><p className="mb-1.5 text-sm font-medium">{t("players")}</p><Segmented label={t("players")} value={capacity} onChange={setCapacity} items={caps.map((c) => ({ value: c, label: c }))} /></div>
            {gameId !== "xo-clash" && <div><p className="mb-1.5 flex items-center gap-2 text-sm font-medium">{t("difficulty")}{!elite && <Badge tone="accent">Elite</Badge>}</p><Segmented label={t("difficulty")} value={difficulty} onChange={setDifficulty} items={[{ value: "1", label: g("easy"), disabled: !elite }, { value: "2", label: g("medium") }, { value: "3", label: g("hard"), disabled: !elite }]} />{!elite && <p className="mt-1.5 text-[13px] text-muted">{t("difficultyHint")}</p>}</div>}
            <Button variant="secondary" className="w-full" loading={busy} disabled={searching || !game} onClick={create}>{t("createCta")}</Button>{problem("create")}
          </Panel>
        </div>
      </div>
    </div>
  );
}
