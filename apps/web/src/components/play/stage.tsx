"use client";
import type { InputEvent, Runner } from "@lush/game-sdk";
import { sound, useMusic, type GameClient, type HudItem, type Translate } from "@lush/game-sdk/client";
import { useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type ReactNode } from "react";

export interface Live { score: number; items: HudItem[]; left: number | null; live: boolean; count: number | null; field: ReactNode }
/**
 * Runs one match. The simulation follows the wall clock, never the frame rate, so a slow device or a
 * hidden tab changes nothing about the result. `onFinish` receives the input log for the server to replay.
 * What stands around the field is up to `children`: practice and rooms show different score lines.
 */
export function Stage({ client, runner, startAt, storageKey, onFinish, onProgress, children }: {
  client: GameClient; runner: Runner; startAt: number; storageKey?: string; onFinish: (log: readonly InputEvent[]) => void; onProgress?: (score: number) => void; children: (l: Live) => ReactNode;
}) {
  const t = useTranslations("play");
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
  const live = runner.running;
  useMusic(live && !runner.finished);
  return children({
    score: runner.score, items: client.hud(runner.state), left: client.secondsLeft(runner.state), live, count,
    field: <div ref={field} className="w-full"><client.View runner={runner} t={t as unknown as Translate} reducedMotion={reduced} live={live} frame={runner.tick} /></div>,
  });
}
export const gameStats = (stats: Record<string, number>) => Object.entries(stats).filter(([k]) => !["outcome", "toppled", "toppedOut"].includes(k));
