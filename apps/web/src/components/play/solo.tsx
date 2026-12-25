"use client";
import { Badge, Button, buttonVariants, cn, Failure, GameArt, Segmented, Skeleton } from "@lush/ui";
import { Runner, type Difficulty, type InputEvent } from "@lush/game-sdk";
import { sound } from "@lush/game-sdk/client";
import { useQueryClient } from "@tanstack/react-query";
import { Gem, Loader2, Play, RotateCcw, Swords } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { Game, VerifiedResult } from "@lush/types";
import { Link, usePathname } from "@/i18n/routing";
import { api, useErrorText, useMe } from "@/lib/api";
import { useFmt } from "@/lib/format";
import { iconOf } from "@/lib/icons";
import { useGameClient } from "./clients";
import { gameStats, Stage, Table } from "./stage";

type Phase = { k: "idle"; error?: string } | { k: "starting" } | { k: "playing"; runner: Runner; startAt: number; matchId: string | null } | { k: "checking"; runner: Runner; startAt: number; matchId: string | null } | { k: "done"; runner: Runner; startAt: number; matchId: string | null; result: VerifiedResult | null; error?: string };
export function Solo({ game, level }: { game: Game; level: Difficulty }) {
  const t = useTranslations("play");
  const g = useTranslations("games");
  const f = useFmt();
  const me = useMe();
  const qc = useQueryClient();
  const text = useErrorText();
  const path = usePathname();
  const { client, failed, retry } = useGameClient(game.id);
  const [difficulty, setDifficulty] = useState<Difficulty>(level);
  const [phase, set] = useState<Phase>({ k: "idle" });
  const start = async () => {
    if (!client) return;
    set({ k: "starting" });
    try {
      const m = me ? await api<{ matchId: string; seed: number }>(`/play/${game.id}/start`, { body: { difficulty } }) : { matchId: null, seed: crypto.getRandomValues(new Uint32Array(1))[0]! };
      set({ k: "playing", runner: new Runner(client.logic, m.seed, difficulty), startAt: performance.now() + 3000, matchId: m.matchId });
    } catch (e) { set({ k: "idle", error: text(e) }); }
  };
  const finish = async (log: readonly InputEvent[]) => {
    if (phase.k !== "playing") return;
    const base = { runner: phase.runner, startAt: phase.startAt, matchId: phase.matchId };
    set({ k: "checking", ...base });
    // Let the last block fall or the last ball land before covering the table.
    const settle = new Promise((r) => setTimeout(r, 1100));
    try {
      const result = base.matchId ? await api<VerifiedResult>(`/play/matches/${base.matchId}/finish`, { body: { log } }) : null;
      await settle;
      sound.play("win");
      set({ k: "done", ...base, result });
      for (const k of ["/auth/me", "/recent", "/achievements", "/account/wallet", "/account/matches", "/leaderboards"]) void qc.invalidateQueries({ queryKey: [k] });
    } catch (e) { await settle; set({ k: "done", ...base, result: null, error: text(e) }); }
  };
  if (failed) return <Failure title={t("loadFailed")} message={t("loadFailedHint")} retry={retry} retryLabel={t("retry")} />;
  const levels = <Segmented label={t("level")} value={String(difficulty)} onChange={(v) => setDifficulty(Number(v) as Difficulty)} items={[{ value: "1", label: g("easy") }, { value: "2", label: g("medium") }, { value: "3", label: g("hard") }]} />;
  if (phase.k === "idle" || phase.k === "starting") return (
    <Table overlay={<div className="w-full max-w-md text-center">
      <h2 className="text-3xl">{game.name}</h2><p className="mt-2 text-[#d8d3c6]">{game.short}</p>
      <ol className="mx-auto mt-5 max-w-sm list-decimal space-y-1 ps-5 text-start text-sm text-[#d8d3c6] marker:text-champagne">{game.instructions.split("\n").filter(Boolean).map((l) => <li key={l}>{l}</li>)}</ol>
      <div className="mt-6">{levels}</div>
      {"error" in phase && phase.error && <p role="alert" className="mt-4 text-sm text-[#ff8a80]">{phase.error}</p>}
      <Button size="lg" className="mt-5 w-full max-w-xs" loading={phase.k === "starting" || !client} onClick={start}><Play className="fill-current" />{t("start")}</Button>
      {!me && <p className="mt-3 text-sm text-[#b9b2a0]">{t("guest")} <Link href={`/login?next=${encodeURIComponent(path)}`} className="text-champagne underline underline-offset-4">{t("guestCta")}</Link></p>}
    </div>}><GameArt id={game.artwork} className="absolute inset-0 opacity-50" /></Table>);
  const r = phase.k === "done" ? phase.result : null;
  const stats = r?.stats ?? phase.runner.logic.stats(phase.runner.state);
  const xo = game.id === "xo-clash";
  const outcome = xo ? (stats.outcome === 1 ? t("youWon") : stats.outcome === 0 ? t("draw") : t("youLost")) : null;
  return (
    <Stage key={phase.startAt} client={client!} runner={phase.runner} startAt={phase.startAt} onFinish={finish} overlay={phase.k === "playing" ? null : phase.k === "checking" ? null : (
      <div role="dialog" aria-label={t("result")} className="w-full max-w-md animate-in text-center">
        {outcome && <p className="mb-1 font-display text-2xl font-semibold">{outcome}</p>}
        <p className="text-sm text-[#b9b2a0]">{r ? t("verified") : phase.error ? t("notSaved") : t("practiceScore")}</p>
        <p className="gold-text mt-1 inline-block font-display text-7xl font-bold leading-none tabular">{f.num(r?.score ?? phase.runner.score)}</p>
        {phase.error && <p role="alert" className="mt-3 text-sm text-[#ff8a80]">{phase.error}</p>}
        {r && <div className="mt-3 flex flex-wrap justify-center gap-2">{r.personalBest && <Badge tone="gold">{t("personalBest")}</Badge>}{r.pointsEarned > 0 && <Badge tone="lacquer"><Gem />{t("pointsEarned", { n: r.pointsEarned })}</Badge>}{!r.personalBest && r.previousBest > 0 && <span className="text-sm text-[#b9b2a0]">{t("bestSoFar", { n: f.num(r.previousBest) })}</span>}</div>}
        {!xo && <dl className="mx-auto mt-5 flex max-w-sm flex-wrap gap-px overflow-hidden rounded-md border border-[#d4af3733] bg-[#d4af3733]">{gameStats(stats).slice(0, 6).map(([k, v]) => <div key={k} className="flex-1 basis-[30%] bg-[#0f0d09] px-2 py-2.5"><dt className="text-xs text-[#b9b2a0]">{t(`stats.${k}` as never)}</dt><dd className="font-display text-lg font-semibold tabular">{f.num(v)}</dd></div>)}</dl>}
        {r && r.achievements.length > 0 && <ul className="mt-4 space-y-2">{r.achievements.map((a) => { const I = iconOf(a.icon); return <li key={a.id} className="flex items-center gap-3 rounded-md border border-[#d4af3766] bg-[#1a1610] px-3 py-2 text-start"><I className="size-6 text-champagne" strokeWidth={1.5} aria-hidden /><span><span className="block text-xs text-[#b9b2a0]">{t("unlocked")}</span><span className="font-medium">{a.name}</span></span></li>; })}</ul>}
        <div className="mt-6">{levels}</div>
        <div className="mt-4 flex flex-wrap justify-center gap-2"><Button autoFocus onClick={start}><RotateCcw />{t("again")}</Button>{game.modes.includes("multiplayer") && <Link href={`/multiplayer?game=${game.id}`} className={cn(buttonVariants({ variant: "secondary" }))}><Swords />{t("withOthers")}</Link>}</div>
        {!me && <p className="mt-4 text-sm text-[#b9b2a0]">{t("guestDone")} <Link href="/register" className="text-champagne underline underline-offset-4">{t("guestJoin")}</Link></p>}
      </div>)} />
  );
}
export const StageSkeleton = () => <div className="grid min-h-[560px] place-items-center rounded-xl border bg-lacquer"><Loader2 className="size-8 animate-spin text-champagne" /><Skeleton className="hidden" /></div>;
