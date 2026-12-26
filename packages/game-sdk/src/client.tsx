"use client";
import { useEffect, useRef, useSyncExternalStore, type ComponentType, type KeyboardEvent as ReactKeyboardEvent } from "react";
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
const audio = () => {
  if (typeof AudioContext === "undefined") return null;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
};
/** Three switches: all sound, effects and music. Music stays off until the player turns it on. */
type Switch = "on" | "effects" | "music";
const STORE: Record<Switch, [key: string, first: boolean]> = { on: ["lush-sound", true], effects: ["lush-sound-effects", true], music: ["lush-sound-music", false] };
const kept: Partial<Record<Switch, boolean>> = {}; // used when the browser blocks storage: the choice lasts for this page
const listeners = new Set<() => void>();
const read = (k: Switch) => { try { const v = localStorage.getItem(STORE[k][0]); return v === null ? kept[k] ?? STORE[k][1] : v === "on"; } catch { return kept[k] ?? STORE[k][1]; } };
/** Tiny synthesised effects and one quiet tune: nothing to download and nothing to license. */
export const sound = {
  get on() { return read("on"); },
  get effects() { return read("effects"); },
  get music() { return read("music"); },
  set(k: Switch, v: boolean) { kept[k] = v; try { localStorage.setItem(STORE[k][0], v ? "on" : "off"); } catch { /* storage blocked */ } listeners.forEach((f) => f()); },
  play(name: Sound) {
    if (!this.on || !this.effects) return;
    const c = audio();
    if (!c) return;
    for (const [f, at, len, type] of NOTES[name]) tone(c, c.destination, f, c.currentTime + at, len, name === "bad" ? 0.03 : 0.06, type);
  },
};
function tone(c: AudioContext, to: AudioNode, freq: number, at: number, len: number, level: number, type: OscillatorType = "sine", rise = 0) {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  if (rise) g.gain.setValueAtTime(0.0001, at).linearRampToValueAtTime(level, at + rise); else g.gain.setValueAtTime(level, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  o.connect(g).connect(to);
  o.start(at);
  o.stop(at + len);
}
const listen = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
const now = () => `${+sound.on}${+sound.effects}${+sound.music}`;
export function useSound() {
  const v = useSyncExternalStore(listen, now, () => "110");
  return { on: v[0] === "1", effects: v[1] === "1", music: v[2] === "1" };
}
/** Four soft chords with a slow run of notes above them, one bar at a time. */
const BARS = [[220, 261.63, 329.63], [174.61, 220, 261.63], [196, 246.94, 293.66], [164.81, 246.94, 329.63]] as const;
const RUN = [2, 3, 4, 3] as const;
/** The tune plays only during a match, and only when both switches are on. It fades out when the match ends. */
export function useMusic(active: boolean) {
  const s = useSound();
  const play = active && s.on && s.music;
  useEffect(() => {
    const c = play ? audio() : null;
    if (!c) return;
    const out = c.createGain();
    out.gain.setValueAtTime(0.0001, c.currentTime).linearRampToValueAtTime(1, c.currentTime + 1.2);
    out.connect(c.destination);
    let bar = 0, next = c.currentTime + 0.1;
    const fill = () => {
      if (document.hidden) { next = c.currentTime + 0.1; return; } // silent while the tab is in the background
      if (next > c.currentTime + 1.5) return;
      const chord = BARS[bar % BARS.length]!;
      for (const f of chord) tone(c, out, f / 2, next, 4.6, 0.013, "triangle", 1.4);
      RUN.forEach((up, i) => tone(c, out, chord[(i + bar) % 3]! * (up === 4 ? 2 : 1), next + i + (up === 3 ? 0.5 : 0), 1.1, 0.011, "sine", 0.02));
      next += 4; bar += 1;
    };
    fill();
    const id = setInterval(fill, 500);
    return () => { clearInterval(id); out.gain.cancelScheduledValues(c.currentTime); out.gain.setTargetAtTime(0, c.currentTime, 0.25); setTimeout(() => out.disconnect(), 1500); };
  }, [play]);
}
