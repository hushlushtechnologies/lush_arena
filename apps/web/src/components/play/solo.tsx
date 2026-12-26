"use client";
import { Badge, Button, buttonVariants, cn, Segmented } from "@lush/ui";
import { Runner, type Difficulty, type InputEvent } from "@lush/game-sdk";
import { sound } from "@lush/game-sdk/client";
import { useQueryClient } from "@tanstack/react-query";
import { Gem, Loader2, Play, RotateCcw, ShieldCheck, Swords } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { Game, VerifiedResult } from "@lush/types";
import { Link, usePathname, useRouter } from "@/i18n/routing";
import { api, useErrorText, useMe, type ApiFailure } from "@/lib/api";
import { useFmt } from "@/lib/format";
import { iconOf } from "@/lib/icons";
import { BotFailure } from "../bot";
import { CoverArt } from "../cover";
import { useGameClient } from "./clients";
import { Clock, Countdown, Marks, MatchScreen, Offline, ResultCard, Steps, useFullScreen, useGo, type Side } from "./match";
import { gameStats, Stage, type Live } from "./stage";

interface Round { runner: Runner; startAt: number; matchId: string | null }
type Phase = { k: "idle"; error?: string } | ({ k: "playing" } & Round) | ({ k: "checking" } & Round) | ({ k: "done"; result: VerifiedResult | null; error?: string; /** The score never reached the server, so it can be sent again. */ retry?: boolean } & Round);
export function Solo({ game, level }: { game: Game; level: Difficulty }) {
  const t = useTranslations("play");
  const g = useTranslations("games");
  const f = useFmt();
  const me = useMe();
  const qc = useQueryClient();
  const text = useErrorText();
  const path = usePathname();
  const router = useRouter();
  const go = useGo();
  const screen = useFullScreen();
  const { client, failed, retry } = useGameClient(game.id);
  const [difficulty, setDifficulty] = useState<Difficulty>(level);
  const [phase, set] = useState<Phase>({ k: "idle" });
  const [busy, setBusy] = useState(false);
  const xo = game.id === "xo-clash";
  const start = async () => {
    if (!client) return;
    setBusy(true);
    try {
      const m = me ? await api<{ matchId: string; seed: number }>(`/play/${game.id}/start`, { body: { difficulty } }) : { matchId: null, seed: crypto.getRandomValues(new Uint32Array(1))[0]! };
      set({ k: "playing", runner: new Runner(client.logic, m.seed, difficulty), startAt: performance.now() + 3000, matchId: m.matchId });
    } catch (e) { set({ k: "idle", error: text(e) }); } finally { setBusy(false); }
  };
  const submit = async (round: Round, log: readonly InputEvent[], wait: number) => {
    set({ k: "checking", ...round });
    // Let the last block fall or the last ball land before covering the table.
    const settle = new Promise((r) => setTimeout(r, wait));
    try {
      const result = round.matchId ? await api<VerifiedResult>(`/play/matches/${round.matchId}/finish`, { body: { log } }) : null;
      await settle;
      sound.play(!xo || (round.runner.logic.stats(round.runner.state).outcome ?? 0) > 0 ? "win" : "good");
      set({ k: "done", ...round, result });
      for (const k of ["/auth/me", "/recent", "/achievements", "/account/wallet", "/account/matches", "/leaderboards"]) void qc.invalidateQueries({ queryKey: [k] });
    } catch (e) { await settle; set({ k: "done", ...round, result: null, error: text(e), retry: (e as ApiFailure).code === "offline" }); }
  };
  const levelName = g((["easy", "medium", "hard"] as const)[difficulty - 1]!);
  const frame = { game, screen, sub: xo || phase.k !== "idle" ? levelName : undefined, status: me ? <Offline /> : undefined, leave: { ask: phase.k === "playing" ? { title: t("askSolo.title"), body: t("askSolo.body"), action: t("askSolo.action") } : null, onLeave: (to?: string) => (to ? go(to) : router.push(`/games/${game.slug}`)) } };
  if (failed) return <MatchScreen {...frame} plain><BotFailure bare heading="h2" className="text-white [&_p]:text-white/85" title={t("loadFailed")} message={t("loadFailedHint")} retry={retry} retryLabel={t("retry")} /></MatchScreen>;
  const levels = <Segmented label={t("level")} value={String(difficulty)} onChange={(v) => setDifficulty(Number(v) as Difficulty)} items={[{ value: "1", label: g("easy") }, { value: "2", label: g("medium") }, { value: "3", label: g("hard") }]} />;
  if (phase.k === "idle") return (
    <MatchScreen {...frame} plain>
      <div className="relative isolate grid size-full content-center overflow-hidden md:content-center">
        <div className="absolute inset-x-0 top-0 -z-10 h-56 [mask-image:linear-gradient(#000_55%,transparent)] md:inset-y-0 md:start-auto md:end-0 md:h-full md:w-[min(56%,520px)] md:[mask-image:linear-gradient(to_right,transparent,#0000001a_12%,#00000066_28%,#000_55%)] md:rtl:[mask-image:linear-gradient(to_left,transparent,#0000001a_12%,#00000066_28%,#000_55%)]"><CoverArt artwork={game.artwork} eager className="object-[50%_88%]" /></div>
        <div className="p-4 pb-6 pt-52 md:max-w-[58%] md:p-9">
          <h2 className="text-2xl md:text-[28px]">{t("ready")}</h2><p className="mt-1.5 max-w-[44ch] text-[15px] font-medium">{game.short}</p>
          <Steps text={game.instructions} className="mt-5 max-w-[52ch] [&_span:first-child]:bg-black/45 [&_span:first-child]:text-champagne" />
          <div className="mt-6">{levels}</div>
          {phase.error && <p role="alert" className="mt-4 max-w-[46ch] rounded-md bg-black/70 px-3 py-2 text-sm">{phase.error}</p>}
          <Button size="lg" className="mt-4 w-full max-w-60" loading={busy || !client} onClick={start}><Play className="fill-current" />{t("start")}</Button>
          {!me && <p className="mt-3 text-sm">{t("guest")} <Link href={`/login?next=${encodeURIComponent(path)}`} className="font-medium underline underline-offset-4">{t("guestCta")}</Link></p>}
        </div>
      </div>
    </MatchScreen>);
  const round: Round = { runner: phase.runner, startAt: phase.startAt, matchId: phase.matchId };
  const done = phase.k === "done" ? phase : null, r = done?.result ?? null;
  const stats = r?.stats ?? phase.runner.logic.stats(phase.runner.state);
  const outcome = xo ? (stats.outcome === 1 ? "win" : stats.outcome === 0 ? "draw" : "loss") : null;
  const unit = (l: Live) => <Clock value={l.left === null ? f.num(l.score) : Math.max(0, l.left)} label={l.left === null ? t("hud.score") : t("seconds")} warn={l.left !== null && l.left <= 10 && l.live} />;
  return (
    <Stage key={phase.startAt} client={client!} runner={phase.runner} startAt={phase.startAt} onFinish={(log) => { if (phase.k === "playing") void submit(round, log, 1100); }}>{(l) => {
      const you: Side = { id: "me", name: me?.displayName ?? t("guestName"), avatar: me?.avatar ?? "crest-01", me: true, score: xo || l.left === null ? undefined : l.score };
      return (
        <MatchScreen {...frame} running={phase.k === "playing"} players={[you]} clock={unit(l)} marks={<Marks items={l.items.map((h) => ({ key: h.key, label: t(`hud.${h.key}` as never), value: typeof h.value === "number" ? f.num(h.value) : <bdi>{h.value}</bdi> }))} />}
          overlay={phase.k === "checking" && phase.matchId ? undefined : done && (
            <ResultCard label={t("result")} pose={outcome === "loss" ? "oops" : outcome === "draw" ? "think" : outcome === "win" || r?.personalBest ? "win" : "present"}
              title={outcome ? t(outcome === "win" ? "youWon" : outcome === "draw" ? "draw" : "youLost") : r?.personalBest ? t("personalBest") : t("finished")}
              value={f.num(r?.score ?? phase.runner.score)} valueLabel={r ? t("result") : done.error ? t(done.retry ? "result" : "notSaved") : t("practiceScore")}
              actions={<>{done.retry ? <Button autoFocus onClick={() => void submit(round, phase.runner.log, 0)}><RotateCcw />{t("sendAgain")}</Button> : <Button autoFocus loading={busy} onClick={start}><RotateCcw />{t("again")}</Button>}{done.retry ? <Button variant="secondary" loading={busy} onClick={start}>{t("again")}</Button> : game.modes.includes("multiplayer") && <Link href={`/multiplayer?game=${game.id}`} className={cn(buttonVariants({ variant: "secondary" }))}><Swords />{t("withOthers")}</Link>}</>}>
              {r && <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-muted max-md:justify-center"><span className="inline-flex items-center gap-1.5"><ShieldCheck className="size-4 text-ok" aria-hidden />{t("verified")}</span>{r.pointsEarned > 0 && <Badge tone="gold"><Gem />{t("pointsEarned", { n: r.pointsEarned })}</Badge>}{outcome && r.personalBest && <Badge tone="gold">{t("personalBest")}</Badge>}{!r.personalBest && r.previousBest > 0 && <span>{t("bestSoFar", { n: f.num(r.previousBest) })}</span>}</p>}
              {done.error && <p role="alert" className="mt-3 text-sm text-bad">{done.retry ? <>{t("notSent")} {t("notSentHint")}</> : done.error}</p>}
              {!xo && <dl className="mt-4 grid grid-cols-3 gap-x-3 gap-y-2.5 rounded-lg bg-elevated px-4 py-3 text-start">{gameStats(stats).slice(0, 6).map(([k, v]) => <div key={k} className="flex flex-col-reverse justify-end"><dt className="text-xs text-muted">{t(`stats.${k}` as never)}</dt><dd className="font-display text-lg font-semibold tabular">{f.num(v)}</dd></div>)}</dl>}
              {r && r.achievements.length > 0 && <ul className="mt-3 space-y-2">{r.achievements.map((a) => { const I = iconOf(a.icon); return <li key={a.id} className="flex items-center gap-3 rounded-lg bg-elevated px-3 py-2 text-start"><span className="gold-fill grid size-9 shrink-0 place-items-center rounded-md"><I className="size-5" strokeWidth={1.75} aria-hidden /></span><span><span className="block text-xs text-muted">{t("unlocked")}</span><span className="font-medium">{a.name}</span></span></li>; })}</ul>}
              <div className="mt-4">{levels}</div>
              {!me && <p className="mt-3 text-sm text-muted">{t("guestDone")} <Link href="/register" className="font-medium text-accent underline underline-offset-4">{t("guestJoin")}</Link></p>}
            </ResultCard>)}>
          {l.field}
          {l.count !== null && <div className="absolute inset-0 grid"><Countdown n={l.count} /></div>}
          {phase.k === "checking" && phase.matchId && <p role="status" className="absolute inset-x-0 bottom-5 z-10 mx-auto flex w-fit items-center gap-2 rounded-lg bg-black/75 px-4 py-2.5 text-sm font-medium"><Loader2 className="size-4 animate-spin" aria-hidden />{t("checking")}</p>}
        </MatchScreen>);
    }}</Stage>
  );
}
