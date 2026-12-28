/** Movement that never ends by itself (live 3D, floating toys) can be stopped by hand. The choice is kept on the device. */
const KEY = "lush-motion", all = new Set<(held: boolean) => void>();
let held = false, read = false;
const load = () => { if (read) return; read = true; try { held = localStorage.getItem(KEY) === "off"; } catch { /* storage is blocked: start moving */ } document.documentElement.classList.toggle("held", held); };
export const isHeld = () => { if (typeof document !== "undefined") load(); return held; };
export const setHeld = (v: boolean) => { load(); held = v; try { localStorage.setItem(KEY, v ? "off" : "on"); } catch { /* the choice holds for this visit */ } document.documentElement.classList.toggle("held", v); for (const f of all) f(v); };
/** Tells the caller now, and again at every change. */
export const onHold = (f: (held: boolean) => void) => { all.add(f); f(isHeld()); return () => { all.delete(f); }; };
export const watchHold = (f: () => void) => { all.add(f); return () => { all.delete(f); }; };
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Live 3D only where it is wanted: not with reduced motion and not while data is being saved. */
export const able = () => !calm() && !(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
