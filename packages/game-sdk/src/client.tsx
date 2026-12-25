"use client";
import { useEffect, useRef, type ComponentType, type KeyboardEvent as ReactKeyboardEvent } from "react";
import type { GameLogic, Runner } from "./index";

export type Translate = (key: string, values?: Record<string, string | number>) => string;
export interface HudItem { key: string; value: string | number }
// Each game defines its own state shape; the stage treats it as opaque.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface ViewProps<S = any> { runner: Runner<S>; t: Translate; reducedMotion: boolean; live: boolean; frame: number }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface GameClient<S = any> {
  logic: GameLogic<S>;
  View: ComponentType<ViewProps<S>>;
  hud(state: S): HudItem[];
  secondsLeft(state: S): number | null;
  /** Canvas games draw themselves, so React only re-renders when the score line changes. */
  canvas?: boolean;
}

/** Inputs always carry the current time, so the simulation catches up before the input lands. */
export const send = (runner: Runner, ...args: number[]) => runner.input(performance.now(), ...args);

/** Game keys. Ignores typing in chat and browser shortcuts. Return true when the key was used. */
export function useKeys(live: boolean, onKey: (key: string, repeat: boolean) => boolean) {
  const ref = useRef(onKey);
  useEffect(() => { ref.current = onKey; });
  useEffect(() => {
    if (!live) return;
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target instanceof Element && e.target.closest("input,textarea,select,[contenteditable],[role=dialog],[role=menu]"))) return;
      if (ref.current(e.key, e.repeat)) e.preventDefault();
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [live]);
}

/** Arrow-key movement between the cells of a board. */
export const gridKeys = (cols: number) => (e: ReactKeyboardEvent<HTMLElement>) => {
  const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.key];
  if (!step) return;
  const cells = [...e.currentTarget.querySelectorAll<HTMLElement>("[data-cell]")];
  const next = cells[cells.indexOf(document.activeElement as HTMLElement) + step];
  if (next) { e.preventDefault(); next.focus(); }
};

type Sound = "tap" | "good" | "bad" | "win" | "count" | "go";
const NOTES: Record<Sound, [freq: number, at: number, len: number, type?: OscillatorType][]> = {
  tap: [[420, 0, 0.05, "triangle"]], good: [[660, 0, 0.08], [990, 0.07, 0.12]], bad: [[170, 0, 0.16, "sawtooth"]],
  win: [[523, 0, 0.12], [659, 0.11, 0.12], [784, 0.22, 0.12], [1047, 0.33, 0.3]], count: [[440, 0, 0.09]], go: [[880, 0, 0.22]],
};
let ctx: AudioContext | null = null;
/** Tiny synthesised effects: nothing to download and nothing to license. */
export const sound = {
  get on() { try { return localStorage.getItem("lush-sound") !== "off"; } catch { return true; } },
  set on(v: boolean) { try { localStorage.setItem("lush-sound", v ? "on" : "off"); } catch { /* storage blocked: the choice lasts for this page */ } },
  play(name: Sound) {
    if (!this.on || typeof AudioContext === "undefined") return;
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    for (const [f, at, len, type] of NOTES[name]) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const t = ctx.currentTime + at;
      o.type = type ?? "sine";
      o.frequency.value = f;
      g.gain.setValueAtTime(name === "bad" ? 0.03 : 0.06, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + len);
    }
  },
};
