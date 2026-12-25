"use client";
import { Avatar, Badge, Button, Card, cn, Empty, Field, GameArt, Input, Segmented, Skeleton } from "@lush/ui";
import { Eye, Loader2, Lock, Swords, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import type { Game, RoomState } from "@lush/types";
import { Link, usePathname, useRouter } from "@/i18n/routing";
import { ApiFailure, useErrorText, useGet, useMe } from "@/lib/api";
import { emit, getSocket } from "@/lib/socket";
import { GameThumb } from "../games";

export function Lobby({ games, initial }: { games: Game[]; initial?: string }) {
  const t = useTranslations("rooms");
  const g = useTranslations("games");
  const me = useMe();
  const router = useRouter();
  const path = usePathname();
  const text = useErrorText();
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
  const problem = (at: string) => error?.at === at && <p role="alert" className="mt-3 text-sm text-bad">{text(error.e)} {error.e.code === "verifyEmail" && <Link href="/verify" className="font-medium underline underline-offset-4">{t("verifyNow")}</Link>}{(error.e.code === "needsPlus" || error.e.code === "needsElite") && <Link href="/membership" className="font-medium underline underline-offset-4">{t("seePlans")}</Link>}</p>;
  return (
    <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
      <div className="min-w-0 space-y-8">
        <fieldset><legend className="mb-3 font-display text-lg font-semibold">{t("choose")}</legend>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{games.map((x) => <label key={x.id} className="group relative cursor-pointer overflow-hidden rounded-lg border-2 border-line bg-card has-checked:border-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"><input type="radio" name="game" className="sr-only" checked={gameId === x.id} disabled={searching} onChange={() => setGame(x.id)} /><span className="block aspect-[16/9] overflow-hidden"><GameArt id={x.artwork} /></span><span className="flex items-center justify-between gap-2 px-3 py-2.5"><span className="truncate text-sm font-medium">{x.name}</span><span className="shrink-0 text-xs text-muted tabular">{x.minPlayers === x.maxPlayers || x.maxPlayers === 2 ? "2" : `2–${x.maxPlayers}`}</span></span></label>)}</div>
        </fieldset>
        <Card className="overflow-hidden border-[#d4af3740] bg-lacquer p-6 text-[#faf9f6]">
          {searching
            ? <div className="flex flex-wrap items-center justify-between gap-4" role="status"><div className="flex items-center gap-4"><Loader2 className="size-7 animate-spin text-champagne" aria-hidden /><div><p className="font-display text-xl font-semibold">{t("searching", { game: game?.name ?? "" })}</p><p className="text-sm text-[#b9b2a0]"><span className="tabular">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</span>{seconds > 20 && ` · ${t("quiet")}`}</p></div></div><Button variant="secondary" className="border-[#d4af3766] bg-transparent text-[#faf9f6] hover:text-champagne" onClick={() => setSeconds(null)}><X />{t("stop")}</Button></div>
            : <div className="flex flex-wrap items-center justify-between gap-4"><div><p className="font-display text-xl font-semibold">{t("quick")}</p><p className="mt-1 max-w-[44ch] text-sm text-[#d8d3c6]">{t("quickHint")}</p></div><Button size="lg" onClick={find} disabled={!game}><Swords />{t("find")}</Button></div>}
          {problem("match")}
        </Card>
        <section aria-labelledby="open-rooms"><h2 id="open-rooms" className="mb-3 text-lg">{t("open")}</h2>
          {rooms.isPending ? <Skeleton className="h-20" /> : !rooms.data?.length ? <Empty icon={Swords} title={t("noRooms")}>{t("noRoomsHint")}</Empty>
            : <ul className="space-y-2">{rooms.data.map((r) => { const x = games.find((q) => q.id === r.gameId); const host = r.players.find((p) => p.id === r.hostId); return <li key={r.code} className="flex items-center gap-3 rounded-lg border bg-card p-2.5"><GameThumb id={x?.artwork ?? ""} /><div className="min-w-0 flex-1"><p className="truncate font-medium">{x?.name}</p><p className="flex items-center gap-1.5 truncate text-[13px] text-muted">{host && <Avatar crest={host.avatar} name="" className="size-4.5" />}{host?.displayName} · {t("seats", { n: r.players.length, max: r.capacity })}</p></div><Button asChild variant="ghost" size="icon-sm"><Link href={`/room/${r.code}?watch=1`} aria-label={t("watch", { code: r.code })}><Eye /></Link></Button><Button size="sm" onClick={() => gate() && router.push(`/room/${r.code}`)}>{t("join")}</Button></li>; })}</ul>}
        </section>
      </div>
      <div className="space-y-6">
        <Card className="p-5"><h2 className="mb-4 text-lg">{t("joinCode")}</h2><form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); const c = code.trim().toUpperCase(); if (!/^[A-Z2-9]{6}$/.test(c)) { setError({ at: "join", e: new ApiFailure(400, "roomCode", "") }); return; } if (gate()) router.push(`/room/${c}`); }}><Field label={t("code")} className="flex-1"><Input value={code} onChange={(e) => { setCode(e.target.value.toUpperCase()); setError(null); }} maxLength={6} autoComplete="off" autoCapitalize="characters" spellCheck={false} dir="ltr" className="font-display text-lg tracking-[0.2em] placeholder:tracking-[0.2em]" placeholder="K7M2QX" /></Field><Button type="submit" variant="secondary">{t("join")}</Button></form>{problem("join")}</Card>
        <Card className="space-y-5 p-5"><h2 className="text-lg">{t("create")}</h2>
          <div><p className="mb-1.5 text-sm font-medium">{t("whoCanJoin")}</p><Segmented label={t("whoCanJoin")} value={visibility} onChange={setVisibility} items={[{ value: "public", label: t("public") }, { value: "private", label: <span className="flex items-center gap-1.5"><Lock className="size-3.5" aria-hidden />{t("private")}{!plus && <Badge tone="accent">Plus</Badge>}</span> }]} /><p className="mt-1.5 text-[13px] text-muted">{t(visibility === "public" ? "publicHint" : "privateHint")}</p></div>
          <div><p className="mb-1.5 text-sm font-medium">{t("players")}</p><Segmented label={t("players")} value={capacity} onChange={setCapacity} items={caps.map((c) => ({ value: c, label: c }))} /></div>
          {gameId !== "xo-clash" && <div><p className="mb-1.5 flex items-center gap-2 text-sm font-medium">{t("difficulty")}{!elite && <Badge tone="accent">Elite</Badge>}</p><Segmented label={t("difficulty")} value={difficulty} onChange={setDifficulty} items={[{ value: "1", label: g("easy"), disabled: !elite }, { value: "2", label: g("medium") }, { value: "3", label: g("hard"), disabled: !elite }]} />{!elite && <p className="mt-1.5 text-[13px] text-muted">{t("difficultyHint")}</p>}</div>}
          <Button className={cn("w-full")} loading={busy} disabled={searching || !game} onClick={create}>{t("createCta")}</Button>{problem("create")}
        </Card>
      </div>
    </div>
  );
}
