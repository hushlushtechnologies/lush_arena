// The characters, live, in the place of their pictures. Pictures stay when 3D cannot start, when data is being saved or when motion is not wanted.
import { able } from "@/lib/site/still";
const TAU = Math.PI * 2, STEP = TAU / 16, OVER = 0.18 /* room above the head for jumps, as in .fig3d */, file = (id) => `/art/v1/models/${id}.glb`;
const LIB = { people: () => import("./people-live.js"), lux: () => import("./lux-live.js") };
export const fetchAhead = (id) => able() && id !== "lux" && LIB.people().then((m) => m.get(file(id))).catch(() => {});
/** `acts`: [[name of the movement, word on its button]], `names`: { id: name } */
export function cast({ acts, names }) {
  const kind = {}; let now = null, held = false, gone = false, turn = 0, bar = null, clean = null;
  const buttons = () => [...(bar?.querySelectorAll("button") ?? [])], mark = (k) => { for (const b of buttons()) b.setAttribute("aria-pressed", String(b.dataset.act === k)); };
  async function open(id) { // one stage for our five people, one for LUX, each made at the first need
    const k = id === "lux" ? "lux" : "people", box = kind[k]?.box ?? Object.assign(document.createElement("div"), { className: "fig3d" });
    if (kind[k]?.api) { if (k === "people") await kind[k].api.wear(file(id), id); return kind[k]; }
    const { start } = await LIB[k](); if (gone) throw new Error("closed");
    const place = document.createElement("div"); place.className = "fig3d wait"; (document.querySelector(".site") ?? document.body).append(place); // it needs a size before it can draw
    try {
      const api = await start(place, file(id), k === "lux" ? { paint: true, lens: 14.9, middle: 1.5, over: OVER } : { id, over: OVER, onclip: (c) => now === "people" && mark(c) });
      place.remove(); place.classList.remove("wait"); api.pause(true); if (gone) { api.stop(); throw new Error("closed"); } return (kind[k] = { box: place, api });
    } catch (e) { place.remove(); throw e; }
  }
  const free = () => { for (const k in kind) if (k !== now) { kind[k].api.pause(true); kind[k].box.remove(); } };
  /** `f` is the figure with the picture and the slider. Answers true when the live character stands there. */
  async function show(f, id, hello = true) {
    const me = ++turn; if (!able()) return false; let k;
    try { k = await open(id); } catch (e) { if (!gone) console.info(`${id} stays a picture:`, e.message); return false; }
    if (gone || me !== turn || !f.isConnected) return false;
    clean?.(); now = id === "lux" ? "lux" : "people"; free(); const { box, api } = k, r = f.querySelector("input"); f.append(box); f.classList.add("alive"); api.pause(held); let a = 0, from = null;
    const put = (v, jump) => { a = v; api.turn(v, jump); const n = (((-v / STEP) % 16) + 16) % 16; r.value = n; r.setAttribute("aria-valuetext", `${Math.round(n * 22.5) % 360}°`); };
    r.step = 0.5; r.max = 15.5; r.oninput = () => { const w = -r.value * STEP; put(w + Math.round((a - w) / TAU) * TAU); }; // the short way round
    f.onpointerdown = (e) => { if (e.target.closest("input, button")) return; from = [e.clientX, a]; f.setPointerCapture(e.pointerId); }; f.onpointermove = (e) => from && put(from[1] + (e.clientX - from[0]) * 0.011); f.onpointerup = f.onpointercancel = f.onlostpointercapture = () => (from = null);
    bar = document.createElement("div"); bar.className = "acts"; bar.setAttribute("role", "group"); bar.setAttribute("aria-label", names[id]); bar.hidden = held; f.append(bar);
    for (const [n, word] of acts) { const b = document.createElement("button"); b.type = "button"; b.dataset.act = n; b.textContent = word; b.setAttribute("aria-pressed", "false"); bar.append(b); }
    const later = (ms) => setTimeout((x) => bar === x && mark("idle"), ms, bar);
    for (const b of buttons()) b.onclick = () => { const again = b.dataset.act === "walk" && b.getAttribute("aria-pressed") === "true", c = again ? "idle" : b.dataset.act; api.play(c); if (now === "lux") { mark(c); if (c === "wave" || c === "cheer") later(c === "wave" ? 3400 : 2400); } };
    const mine = bar; clean = () => { mine.remove(); };
    if (held) put(0, true); else { api.turn(hello ? TAU * 0.75 : 0, true); put(0); if (hello) api.play("wave"); if (hello && now === "lux") { mark("wave"); later(3400); } }
    return true;
  }
  return { show, hold: (v) => { held = v; if (bar) bar.hidden = v; if (now) kind[now].api.pause(v); }, stop: () => { gone = true; clean?.(); for (const k in kind) { kind[k].api.pause(true); kind[k].api.stop?.(); kind[k].box.remove(); } } };
}
