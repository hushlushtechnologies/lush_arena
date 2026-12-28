import { animate, hover, inView, motionValue, press, scroll, springValue, stagger } from "motion";
import { calm, isHeld, onHold } from "@/lib/site/still";

/*
 * The movement of the website. The pages are complete without it: everything here only moves what the server has already drawn,
 * and nothing runs for visitors who asked for less motion.
 */
type Off = () => void;
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s), $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];
const c01 = (v: number) => Math.max(0, Math.min(1, v)), seg = (p: number, a: number, b: number) => c01((p - a) / (b - a)), soft = (x: number) => x * x * (3 - 2 * x);
const OUT = [0.16, 0.9, 0.24, 1] as const, SPRING = { type: "spring", stiffness: 260, damping: 18 } as const;
const ltr = () => document.documentElement.dir !== "rtl";

/** The walk: one smoothed number from 0 to 1 moves the frame, the haze, the hero, the team and the light together. */
function walkIn(keep: (f: Off) => void) {
  const gate = $(".gate"), stage = $(".stage"), cast = $(".cast"), hero = $<HTMLImageElement>(".hero"); if (!gate || !stage || !cast || !hero) return;
  const root = document.documentElement; if (calm()) { root.classList.add("calm"); keep(() => root.classList.remove("calm")); return; }
  const world = $(".world", stage)!, haze = $(".haze", stage)!, light = $(".light", stage)!, arrive = $(".arrive", stage)!, open = $(".open", stage)!, tab = $(".tab", stage), hint = $(".hint", stage)!, lines = $$("h1 > span", stage), copy = [$(".open > p", stage)!, $(".go", stage)!], team = $$(".team li", stage), s = ltr() ? -1 : 1;
  let live: { walk(v: number): void; hold(v: boolean): void; stop(): void } | null = null, gone = false;
  const step = (p: number) => {
    const f = soft(seg(p, 0.01, 0.22)), go = seg(p, 0, 0.34), e = go * go; for (const k of [stage, cast]) k.style.setProperty("--f", f.toFixed(4));
    haze.style.opacity = String(1 - soft(seg(p, 0.05, 0.3))); world.style.transform = `scale(${1 + 0.1 * soft(seg(p, 0, 0.6)) + 3.1 * seg(p, 0.7, 1) ** 2.3})`;
    lines.forEach((l, n) => { l.style.transform = `translateX(${-s * soft(seg(p, 0, 0.24)) * (30 + n * 16)}vw)`; });
    const away = seg(p, 0.05, 0.17); open.style.opacity = String(1 - away); copy.forEach((k, n) => { k.style.transform = `translateY(${away * (60 + n * 30)}px)`; }); hint.style.opacity = String(1 - seg(p, 0, 0.04)); open.inert = away > 0.8;
    if (tab) { tab.style.transform = `translate(${s * -1 * -soft(seg(p, 0, 0.12)) * 110}%, 0)`; tab.inert = p > 0.12; tab.style.visibility = p > 0.13 ? "hidden" : ""; }
    team.forEach((t, n) => { const k = soft(seg(p, 0.24 + n * 0.02, 0.37 + n * 0.02)); t.style.opacity = String(k); t.style.transform = `translate(-50%, -100%) translateY(${(1 - k) * 22}%)`; $("a", t)!.style.opacity = String(seg(p, 0.44, 0.5) * (1 - seg(p, 0.72, 0.78))); t.inert = p < 0.44 || p > 0.77; });
    const a = soft(seg(p, 0.38, 0.48)) * (1 - soft(seg(p, 0.7, 0.78))); arrive.style.opacity = String(a); arrive.style.transform = `translateY(${(1 - a) * 40}px)`; light.style.opacity = String(soft(seg(p, 0.85, 0.98)));
    live?.walk(go); cast.style.visibility = go < 1 ? "" : "hidden"; if (!live) { hero.style.transform = `translate(${s * -1 * -e * 62}vw, ${e * 34}vh) scale(${1 + e * 3})`; hero.style.opacity = String(1 - seg(go, 0.72, 0.95)); }
  };
  const raw = motionValue(0), p = springValue(raw, { stiffness: 170, damping: 32, mass: 0.7 });
  keep(scroll((v: number) => raw.set(v), { target: gate, offset: ["start start", "end end"] })); keep(p.on("change", step)); const at = c01(scrollY / Math.max(1, gate.offsetHeight - innerHeight)); raw.jump(at); p.jump(at); step(at);
  // The live layer comes after the page itself. If it cannot start, the picture of the hero stays and moves in its place.
  const begin = async () => {
    try {
      const { start } = await import("./live/stage.js"); await Promise.allSettled(hero.getAnimations().map((x) => x.finished)); if (gone) return;
      const l = await start(cast, hero); if (gone) return l.stop(); live = l; keep(onHold((v) => l.hold(v))); l.walk(seg(p.get(), 0, 0.34)); cast.classList.add("live"); hero.style.transform = hero.style.opacity = "";
    } catch (e) { console.info("3D layer not available:", (e as Error).message); }
  };
  const saves = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData; if (!saves) { if (document.readyState === "complete") void begin(); else { addEventListener("load", begin, { once: true }); keep(() => removeEventListener("load", begin)); } }
  keep(() => { gone = true; live?.stop(); cast.classList.remove("live"); });
}
/** Parts arrive as you scroll to them. */
function reveals(keep: (f: Off) => void) {
  if (calm()) return; const l = ltr() ? 1 : -1, hide = (k: HTMLElement[]) => { for (const e of k) e.style.opacity = "0"; keep(() => { for (const e of k) e.style.opacity = ""; }); };
  for (const h of $$("main section:not(.gate, .top) h2")) { hide([h]); keep(inView(h, () => { animate(h, { opacity: [0, 1], y: [54, 0], rotate: [-1.6 * l, 0] }, { duration: 0.9, ease: OUT }); }, { amount: 0.3 })); }
  for (const box of $$("[data-row]")) { const k = [...box.children] as HTMLElement[]; hide(k); keep(inView(box, () => { animate(k, { opacity: [0, 1], y: [120, 0], scale: [0.92, 1] }, { type: "spring", stiffness: 120, damping: 17, delay: stagger(0.07) }); }, { amount: 0.12 })); }
  for (const im of $$(".how li img, .play > img, .plan > img")) keep(inView(im, () => { if (isHeld()) return; const a = animate(im, { y: [0, -12, 0], rotate: [0, 3, 0] }, { duration: 4.5 + (im.offsetLeft % 7) / 5, repeat: 2, ease: "easeInOut" }); return () => a.stop(); }));
  // Worlds, stacked like cards: the one underneath steps back as the next one covers it
  const panels = $$(".panel"); panels.forEach((p, n) => {
    const next = panels[n + 1]; if (next) keep(scroll(animate($(".in", p)!, { scale: [1, 0.86], y: [0, 104] }, { ease: "linear" }), { target: next, offset: ["start end", "start start"] }));
    keep(scroll(animate($(".bg img", p)!, { scale: [1.16, 1] }, { ease: "linear" }), { target: p, offset: ["start end", "start start"] })); const star = $(".star", p); if (star) keep(scroll(animate(star, { y: ["22%", "0%"], rotate: [n % 2 ? -5 : 5, 0] }, { ease: "easeOut" }), { target: p, offset: ["start end", "start 0.1"] }));
  });
  const v = $(".versus"); if (v) for (const [q, x] of [[".l", -1], [".r", 1]] as const) keep(scroll(animate($(q, v)!, { x: [`${x * 46}%`, "0%"], rotate: [x * 7, 0] }, { ease: "easeOut" }), { target: v, offset: ["start end", "center center"] }));
  const crew = $$(".crew img"); if (crew.length) { hide(crew); keep(inView(".crew", () => { animate(crew, { opacity: [0, 1], y: ["46%", "0%"] }, { type: "spring", stiffness: 110, damping: 14, delay: stagger(0.08, { from: "center" }) }); }, { amount: 0.25 })); }
  const word = $(".wordmark"); if (word) keep(scroll(animate(word, { x: [`${-6 * l}%`, "0%"] }, { ease: "linear" }), { target: word, offset: ["start end", "end end"] }));
  const toy = $(".toy"), top = $(".top"); if (toy && top) keep(scroll(animate(toy, { y: [0, 110], rotate: [0, 10 * l] }, { ease: "linear" }), { target: top, offset: ["start start", "end start"] }));
}
/** Springs under the pointer: the toy on a card jumps up and tilts towards the hand, buttons give way when pressed. */
function gestures(keep: (f: Off) => void) {
  if (calm()) return; const l = ltr() ? 1 : -1;
  const pop = (sel: string, inner: string, to: { y: number; scale: number; rotate: number }) => { if ($(sel)) keep(hover(sel, (el) => { const t = $(inner, el); if (!t) return; animate(t, to, SPRING); return () => { animate(t, { y: 0, scale: 1, rotate: 0 }, SPRING); }; })); };
  pop(".play", "img", { y: -26, scale: 1.14, rotate: 9 * l }); pop(".tile", ".pic img:last-child", { y: -14, scale: 1.12, rotate: 7 * l }); pop(".how li", "img", { y: -16, scale: 1.1, rotate: 8 }); pop(".plan", "img", { y: -14, scale: 1.12, rotate: -8 }); pop(".heads button", "img", { y: -8, scale: 1.08, rotate: 0 });
  keep(press(".site .btn, .mood, .cats button, .heads button", (el) => { animate(el, { scale: 0.94 }, { type: "spring", stiffness: 900, damping: 30 }); return () => { animate(el, { scale: 1 }, { type: "spring", stiffness: 500, damping: 12 }); }; }));
}
/** Starts all of it and returns the way to stop. */
export function run(): Off {
  const off: Off[] = [], keep = (f: Off) => { off.push(f); }; walkIn(keep); reveals(keep); gestures(keep);
  return () => { for (const f of off) f(); };
}
