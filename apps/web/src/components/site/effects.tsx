"use client";
import { useEffect } from "react";

/** The movement (effects-run.ts) and its library are fetched when the page already stands, so the first screen does not wait for them. */
export function Effects() {
  useEffect(() => {
    let stop: (() => void) | null = null, gone = false;
    void import("./effects-run").then(({ run }) => { if (!gone) stop = run(); }).catch(() => undefined); // without it the page simply stands still
    const team = (e: Event) => { const a = (e.target as Element).closest<HTMLElement>(".team a[data-who]"); if (a) dispatchEvent(new CustomEvent("lush:who", { detail: a.dataset.who })); };
    document.addEventListener("click", team);
    return () => { gone = true; stop?.(); document.removeEventListener("click", team); };
  }, []);
  return null;
}
