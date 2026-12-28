"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/routing";
import { ART, headProps, lookOf, TONE, two, type Who } from "@/lib/art";
import type { SiteGame } from "@/lib/site/data";
import { moves, whenNear } from "@/lib/site/move";
import { able, calm, onHold } from "@/lib/site/still";
import { colourOf, I3, paint } from "./parts";

export interface SitePerson { id: Who; name: string; role: string; line: string; bio: string; skills: string[]; games: SiteGame[] }
interface Cast { show(f: HTMLElement, id: Who, hello?: boolean): Promise<boolean>; hold(v: boolean): void; stop(): void }
const frame = (id: Who, n: number) => `${ART}turn/${id}-${String(n).padStart(2, "0")}.webp`, OUT = [0.16, 0.9, 0.24, 1] as const;
const frames: Partial<Record<Who, Promise<unknown>>> = {}; // the 16 pictures of a character are fetched once, at the first touch
const load = (id: Who) => (frames[id] ??= Promise.all(Array.from({ length: 16 }, (_, n) => { const im = new Image(); im.src = frame(id, n); return im.decode().catch(() => undefined); })));

/** A character you can turn: 16 pictures by pointer, finger or arrow keys. The live 3D figure takes this place when it can. */
export function wireTurn(f: HTMLElement, id: Who) {
  const im = f.querySelector("img")!, r = f.querySelector("input")!; let from: [number, number] | null = null;
  const show = (v: number) => { const n = ((Math.round(v) % 16) + 16) % 16; r.value = String(n); im.src = frame(id, n); };
  r.oninput = () => { void load(id); show(+r.value); };
  f.onpointerdown = (e) => { void load(id); if (e.target === r) return; from = [e.clientX, +r.value]; f.setPointerCapture(e.pointerId); };
  f.onpointermove = (e) => { if (from) show(from[1] + (e.clientX - from[0]) / 20); }; f.onpointerup = f.onpointercancel = () => { from = null; };
  return show;
}
/* eslint-disable @next/next/no-img-element */
export function Turner({ id, label, alt, wire }: { id: Who; label: string; alt: string; wire?: boolean }) {
  const f = useRef<HTMLElement>(null);
  useEffect(() => { if (wire && f.current) wireTurn(f.current, id); }, [wire, id]);
  return <figure ref={f} className="turner" data-who={id}><img src={frame(id, 0)} width={1000} height={1200} alt={alt} loading="lazy" draggable={false} /><input type="range" min={0} max={15} defaultValue={0} aria-label={label} /></figure>;
}
export function Characters({ people, words: w, start = "raiden", latin }: { people: SitePerson[]; start?: Who; latin: boolean; words: { characters: string; abilities: string; hosts: string; turn: string; wave: string; walk: string; cheer: string } }) {
  const [id, setId] = useState<Who>(start), stage = useRef<HTMLDivElement>(null), crew = useRef<Cast | null>(null), near = useRef(false), byHand = useRef(false), turn = useRef(0);
  const p = people.find((x) => x.id === id)!, side = latin ? 1 : -1;
  const choose = useCallback(async (next: Who, hand = true) => {
    const me = ++turn.current; byHand.current = hand && !calm(); const im = stage.current?.querySelector(".turner img");
    if (byHand.current && im) await (await moves()).animate(im, { opacity: 0, x: 90 * side, scale: 0.94 }, { duration: 0.16 }); if (me === turn.current) setId(next);
  }, [side]);
  // The live figures: prepared when this part of the page comes near
  useEffect(() => {
    const box = stage.current; if (!box) return; let gone = false, off = () => {};
    const stop = able() ? whenNear(box, () => { near.current = true; void import("./live/cast.js").then(({ cast }) => { if (gone) return; const c = cast({ acts: [["wave", w.wave], ["walk", w.walk], ["cheer", w.cheer]], names: Object.fromEntries(people.map((x) => [x.id, x.name])) }) as Cast; crew.current = c; off = onHold((v) => c.hold(v)); const f = box.querySelector<HTMLElement>(".turner"); if (f) void c.show(f, f.dataset.who as Who); }).catch(() => undefined); }, "600px 0px") : () => {};
    return () => { gone = true; near.current = false; stop(); off(); crew.current?.stop(); crew.current = null; };
  }, [people, w]);
  // A link elsewhere on the page (the team in the first screen) can choose somebody
  useEffect(() => { const f = (e: Event) => { void choose((e as CustomEvent<Who>).detail, false); }; addEventListener("lush:who", f); return () => removeEventListener("lush:who", f); }, [choose]);
  useEffect(() => {
    const box = stage.current, f = box?.querySelector<HTMLElement>(".turner"); if (!box || !f) return; let here = true; const spin = wireTurn(f, id), live = crew.current?.show(f, id) ?? Promise.resolve(false);
    if (!byHand.current) return () => { here = false; };
    byHand.current = false; const $$ = (s: string) => [...box.querySelectorAll(s)];
    if (able()) { f.classList.add("soon"); const soon = () => f.classList.remove("soon"); setTimeout(soon, 500); void live.then(soon); } // a quick start needs no picture in between
    void moves().then(({ animate, stagger }) => {
      if (!here) return;
      animate($$(".shade span"), { y: ["60%", "0%"], opacity: [0, 1] }, { type: "spring", stiffness: 190, damping: 16, delay: stagger(0.045) });
      animate(f.querySelector("img")!, { opacity: [0, 1], x: [-130 * side, 0], scale: [0.9, 1] }, { type: "spring", stiffness: 210, damping: 19 });
      animate($$(".who-a > *, .who-b > *"), { opacity: [0, 1], y: [26, 0] }, { duration: 0.5, ease: OUT, delay: stagger(0.045, { startDelay: 0.08 }) });
      animate($$(".orbit"), { scale: [0.7, 1], opacity: [0, 1] }, { type: "spring", stiffness: 120, damping: 14 });
      void (async () => { if ((await live) || !here) return; await Promise.race([load(id), new Promise((r) => setTimeout(r, 1200))]); if (here) animate(0, 16, { duration: 1.25, ease: [0.3, 0, 0.2, 1], onUpdate: (n) => { if (here) spin(n); } }); })(); // no 3D: one full turn in pictures, then the character faces you
    });
    return () => { here = false; };
  }, [id, side]);
  const ring = "0 0 1000 420", letters = latin ? [...p.name] : [p.name];
  return (
    <>
      <div ref={stage} className="who-stage" aria-live="polite" data-who={id} style={paint({ "--c": TONE[id][0], "--p": TONE[id][1] })}>
        <p className="shade" aria-hidden key={`s${id}`}>{letters.map((c, n) => <span key={n}>{c}</span>)}</p>
        <svg className="orbit back" viewBox={ring} aria-hidden><ellipse cx="500" cy="210" rx="470" ry="150" /><ellipse cx="500" cy="210" rx="380" ry="112" /></svg>
        <Turner key={`t${id}`} id={id} label={`${w.turn}: ${p.name}`} alt={`${p.name}, ${p.role}`} />
        <svg className="orbit front" viewBox={ring} aria-hidden><path d="M30 210a470 150 0 0 0 940 0" /><path d="M120 210a380 112 0 0 0 760 0" /></svg>
        <div className="who-a" key={`a${id}`}><h3>{p.name}</h3><p className="role">{p.role}</p><blockquote>{p.line}</blockquote><p>{p.bio}</p></div>
        <div className="who-b" key={`b${id}`}><h4>{w.abilities}</h4><ul>{p.skills.map((s) => <li key={s}>{s}</li>)}</ul>{p.games.length > 0 && <><h4>{w.hosts}</h4><ul className="hosts">{p.games.map((g) => { const { pic, who } = lookOf(g.art); return <li key={g.slug}><Link href={`/games/${g.slug}`} prefetch={false} style={colourOf(g)}>{who ? <img {...two(`pt-${pic}`, 640, 1080, "56px")} width={1080} height={1440} alt="" loading="lazy" /> : <I3 name={pic} sizes="56px" className="" />}<span>{g.name}</span></Link></li>; })}</ul></>}</div>
      </div>
      <div className="wrap heads" role="group" aria-label={w.characters}>{people.map((x) => <button key={x.id} type="button" aria-pressed={x.id === id} style={paint({ "--c": TONE[x.id][0], "--p": TONE[x.id][1] })} onClick={() => { if (x.id !== id) void choose(x.id); }} onPointerEnter={() => { if (near.current) void import("./live/cast.js").then((m) => m.fetchAhead(x.id)).catch(() => undefined); }}><img {...headProps(x.id, "120px")} loading="lazy" />{x.name}</button>)}</div>
    </>
  );
}
