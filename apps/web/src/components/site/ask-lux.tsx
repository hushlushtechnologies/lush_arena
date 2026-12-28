"use client";
import { useEffect, useRef, useState } from "react";
import { ART } from "@/lib/art";
import type { SiteGame } from "@/lib/site/data";
import { moves, whenNear } from "@/lib/site/move";
import { able, calm, isHeld, onHold } from "@/lib/site/still";
import { Fig, Tile } from "./parts";

export interface LuxMood { id: string; label: string; say: string; pick: string[] | null; pose: string; words: string[] }
interface Bot { set(pose: string): void; pause(v: boolean): void; stop(): void }
/** Buttons and free text lead to the same fixed answers. The answer is announced to screen readers. */
export function AskLux({ games, moods, words: w, hello, heading }: { games: SiteGame[]; moods: LuxMood[]; hello: string; heading: React.ReactNode; words: { tag: string; type: string; send: string; rules: string; none: string; found: string; open: string; soon: string; name: string } }) {
  const [answer, setAnswer] = useState<{ text: string; list: SiteGame[]; mood?: string; n: number }>({ text: hello, list: [], n: 0 });
  const fig = useRef<HTMLElement>(null), fan = useRef<HTMLDivElement>(null), field = useRef<HTMLInputElement>(null), bot = useRef<Bot | null>(null), last = useRef<string | null>(null);
  const say = (text: string, list: SiteGame[], pose: string, mood?: string) => { bot.current?.set(pose); setAnswer((a) => ({ text, list, mood, n: a.n + 1 })); };
  const give = (m: LuxMood) => {
    if (m.pick) return say(m.say, m.pick.flatMap((slug) => games.find((g) => g.slug === slug) ?? []), m.pose, m.id);
    const open = games.filter((g) => g.live), rest = open.filter((g) => g.slug !== last.current), one = (rest.length ? rest : open)[Math.floor(Math.random() * (rest.length || open.length))];
    last.current = one?.slug ?? null; say(m.say, one ? [one] : [], m.pose, m.id);
  };
  const hear = (text: string) => {
    const s = text.trim().toLowerCase(); if (!s) return field.current?.focus();
    const g = games.find((x) => s.includes(x.name.toLowerCase()) || s.includes(x.slug.replaceAll("-", " "))); if (g) return say(`${w.found.replace("{g}", g.name)} ${g.short}`, [g], "point");
    const m = moods.find((x) => x.words.some((k) => s.includes(k))); if (m) give(m); else say(w.none, [], "think");
  };
  useEffect(() => { const box = fan.current; if (!answer.n || calm() || !box) return; let end = () => {}, gone = false; void moves().then(({ animate, stagger }) => { if (gone) return; const a = animate([...box.children], { opacity: [0, 1], y: [60, 0], rotate: [document.documentElement.dir === "rtl" ? 8 : -8, 0] }, { type: "spring", stiffness: 240, damping: 18, delay: stagger(0.08) }); end = () => a.complete(); }); return () => { gone = true; end(); }; }, [answer.n]);
  // LUX comes alive when his place comes near. If 3D cannot start, his picture stays.
  useEffect(() => {
    const f = fig.current; if (!f || !able()) return; let gone = false, off = () => {};
    const stop = whenNear(f, () => { void (async () => {
      const box = document.createElement("div"); box.className = "bot"; box.style.opacity = "0";
      try {
        const [{ start }, { animate }] = await Promise.all([import("./live/lux-live.js"), moves()]); if (gone) return; f.append(box); const b = (await start(box, `${ART}models/lux.glb`, { paint: true })) as Bot; if (gone) { b.stop(); box.remove(); return; }
        bot.current = b; animate(box, { opacity: 1 }, { duration: 0.4 }); f.classList.add("live"); const t = setTimeout(() => { off = onHold((v) => b.pause(v)); }, isHeld() ? 700 : 0), end = off; off = () => { clearTimeout(t); end(); };
      } catch (e) { box.remove(); console.info("LUX stays a picture:", (e as Error).message); }
    })(); }, "300px 0px");
    return () => { gone = true; stop(); off(); bot.current?.stop(); bot.current = null; f.classList.remove("live"); f.querySelector(".bot")?.remove(); };
  }, []);
  return (
    <div className="wrap"><figure ref={fig} className="lux"><div className="pad" /><Fig who="lux" sizes="(max-width: 900px) 70vw, 40vw" alt={w.name} /></figure>
      <div className="talk"><p className="tagline-b">{w.tag}</p>{heading}<div className="moods">{moods.map((m) => <button key={m.id} type="button" className="mood" aria-pressed={answer.mood === m.id} onClick={() => give(m)}>{m.label}</button>)}</div>
        <div className="answer" aria-live="polite"><p>{answer.text}</p>{answer.list.length > 0 && <div ref={fan} className="fan">{answer.list.map((g) => <Tile key={g.slug} game={g} open={w.open} soon={w.soon} sizes="200px" />)}</div>}</div>
        <form className="say" onSubmit={(e) => { e.preventDefault(); hear(field.current?.value ?? ""); }}><label htmlFor="say">{w.type}</label><div><input ref={field} id="say" autoComplete="off" maxLength={80} /><button className="btn" type="submit">{w.send}</button></div></form><p className="fine">{w.rules}</p></div></div>
  );
}
