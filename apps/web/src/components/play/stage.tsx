"use client";
import { Button, cn } from "@lush/ui";
import type { InputEvent, Runner } from "@lush/game-sdk";
import { sound, type GameClient, type Translate } from "@lush/game-sdk/client";
import { Maximize2, Volume2, VolumeX } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useFmt } from "@/lib/format";

/** The lacquer table every game is played on: score line, playfield, countdown and overlay. */
export function Table({ hud, children, overlay, className }: { hud?: ReactNode; children?: ReactNode; overlay?: ReactNode; className?: string }) {
  const t = useTranslations("play");
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(true);
  useEffect(() => setOn(sound.on), []);
  return (
    <div ref={ref} data-table className={cn("dark flex scroll-mt-20 flex-col overflow-hidden rounded-xl border border-[#d4af3740] bg-lacquer text-[#faf9f6] [&:fullscreen]:rounded-none", className)}>
      <div className="flex min-h-14 items-center gap-4 border-b border-[#d4af3726] px-3 sm:px-5">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-5 gap-y-1 py-2">{hud}</div>
        <div className="flex shrink-0"><Button variant="ghost" size="icon-sm" className="text-[#d8d3c6] hover:bg-white/10 hover:text-white" aria-pressed={on} aria-label={t("sound")} onClick={() => { sound.on = !on; setOn(!on); }}>{on ? <Volume2 /> : <VolumeX />}</Button>
          <Button variant="ghost" size="icon-sm" className="text-[#d8d3c6] hover:bg-white/10 hover:text-white max-sm:hidden" aria-label={t("fullscreen")} onClick={() => void (document.fullscreenElement ? document.exitFullscreen() : ref.current?.requestFullscreen?.())}><Maximize2 /></Button></div>
      </div>
      <div className="relative grid min-h-[min(62dvh,560px)] flex-1 grid-cols-[minmax(0,1fr)] place-items-center">{children}{overlay && <div className="absolute inset-0 z-10 grid animate-fade place-items-center overflow-y-auto bg-[#080808d9] p-5 backdrop-blur-sm">{overlay}</div>}</div>
    </div>
  );
}
export const Stat = ({ label, value, big, warn }: { label: string; value: ReactNode; big?: boolean; warn?: boolean }) => <div className="leading-tight"><p className="text-[11px] text-[#b9b2a0]">{label}</p><p className={cn("font-display font-semibold tabular", big ? "text-xl text-champagne" : "text-base", warn && "text-[#ff8a80]")}>{value}</p></div>;

/**
 * Runs one match. The simulation follows the wall clock, never the frame rate, so a slow device or a
 * hidden tab changes nothing about the result. `onFinish` receives the input log for the server to replay.
 */
export function Stage({ client, runner, startAt, storageKey, onFinish, onProgress, overlay }: {
  client: GameClient; runner: Runner; startAt: number; storageKey?: string; onFinish: (log: readonly InputEvent[]) => void; onProgress?: (score: number) => void; overlay?: ReactNode;
}) {
  const t = useTranslations("play");
  const f = useFmt();
  const reduced = useReducedMotion() ?? false;
  const [, setFrame] = useState(0);
  const [count, setCount] = useState<number | null>(null);
  const field = useRef<HTMLDivElement>(null);
  const cb = useRef({ onFinish, onProgress });
  useEffect(() => { cb.current = { onFinish, onProgress }; });
  useEffect(() => {
    let raf = 0, started = runner.running, over = false, sig = "", lastCount = -1, lastSaved = 0, lastSent = 0;
    const step = () => {
      const now = performance.now();
      if (!started) {
        const left = Math.ceil((startAt - now) / 1000);
        if (left > 0) { if (left !== lastCount) { lastCount = left; setCount(left); if (left <= 3) sound.play("count"); } return; }
        started = true;
        runner.start(startAt);
        setCount(null);
        sound.play("go");
        // Keyboard players land on the board; the field also scrolls into view on small screens.
        field.current?.querySelector<HTMLElement>("[data-cell]")?.focus({ preventScroll: true });
        field.current?.closest("[data-table]")?.scrollIntoView({ block: "nearest" });
      }
      runner.advanceTo(now);
      const next = client.canvas ? `${runner.score}|${client.secondsLeft(runner.state)}|${client.hud(runner.state).map((h) => h.value).join()}|${runner.finished}` : `${runner.tick}|${runner.log.length}`;
      if (next !== sig) { sig = next; setFrame((n) => n + 1); }
      if (storageKey && runner.log.length !== lastSaved) { lastSaved = runner.log.length; try { sessionStorage.setItem(storageKey, JSON.stringify(runner.log)); } catch { /* storage full or blocked: a reload loses progress, nothing else */ } }
      if (now - lastSent > 900) { lastSent = now; cb.current.onProgress?.(runner.score); }
      if (runner.finished && !over) { over = true; cb.current.onProgress?.(runner.score); cb.current.onFinish(runner.log); }
    };
    const loop = () => { step(); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    const hidden = setInterval(() => { if (document.hidden) step(); }, 1000); // animation frames stop in a hidden tab
    return () => { cancelAnimationFrame(raf); clearInterval(hidden); };
  }, [client, runner, startAt, storageKey]);
  const left = client.secondsLeft(runner.state);
  const live = runner.running;
  return (
    <Table overlay={overlay} hud={<><Stat big label={t("hud.score")} value={f.num(runner.score)} />{client.hud(runner.state).map((h) => <Stat key={h.key} label={t(`hud.${h.key}` as never)} value={typeof h.value === "number" ? f.num(h.value) : <bdi>{h.value}</bdi>} />)}{left !== null && <Stat label={t("hud.time")} value={`${Math.max(0, left)}`} warn={left <= 10 && live} />}</>}>
      <div ref={field} className="w-full"><client.View runner={runner} t={t as unknown as Translate} reducedMotion={reduced} live={live} frame={runner.tick} /></div>
      {count !== null && <div role="timer" aria-live="assertive" className="pointer-events-none absolute inset-0 grid place-items-center bg-[#08080899]"><span key={count} className="gold-text animate-in font-display text-8xl font-bold tabular">{count}</span></div>}
    </Table>
  );
}
export const gameStats = (stats: Record<string, number>) => Object.entries(stats).filter(([k]) => !["outcome", "toppled", "toppedOut"].includes(k));
