"use client";
import { useEffect, useState } from "react";

export interface WakingWords { title: string; body: string; late: string }
const pause = 3_000, tooLong = 240_000;
/**
 * A small notice while the API is starting. On a free host it rests when nobody plays and needs about a minute to come
 * back. It asks again by itself and then opens the page anew. `asleep` is what the server already found out while it
 * made the page. Without it the notice looks for itself and stays away when all is well.
 */
export function Waking({ title, body, late, asleep = false }: WakingWords & { asleep?: boolean }) {
  const [state, setState] = useState<"fine" | "starting" | "late">(asleep ? "starting" : "fine");
  useEffect(() => {
    let over = false, silent = asleep, timer: ReturnType<typeof setTimeout>;
    const since = Date.now(), ask = new AbortController();
    const next = (ms: number) => { timer = setTimeout(look, ms); };
    async function look() {
      const up = await fetch("/api/content/status", { cache: "no-store", signal: AbortSignal.any([ask.signal, AbortSignal.timeout(silent ? 30_000 : 5_000)]) })
        .then((r) => (r.ok ? r.json() : null)).then(Boolean, () => false); // a host's own "please wait" page is no answer
      if (over) return;
      if (up && !silent) return;
      if (up) {
        const last = Number(sessionStorage.getItem("woke") ?? 0);
        if (Date.now() - last < 20_000) return next(10_000); // never reload in circles
        sessionStorage.setItem("woke", String(Date.now()));
        return location.reload();
      }
      silent = true;
      setState(Date.now() - since > tooLong ? "late" : "starting");
      next(pause);
    }
    void look();
    return () => { over = true; ask.abort(); clearTimeout(timer); };
  }, [asleep]);
  if (state === "fine") return null;
  return <div role="status" className="waking"><span className="waking-dot" aria-hidden /><p><strong>{title}</strong> {state === "late" ? late : body}</p></div>;
}
