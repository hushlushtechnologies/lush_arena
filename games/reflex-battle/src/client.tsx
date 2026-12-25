"use client";
import { gridKeys, send, sound, useKeys, type GameClient, type ViewProps } from "@lush/game-sdk/client";
import { useEffect } from "react";
import { reflexBattle, ROUNDS, type ReflexState } from "./logic";

function View({ runner, t, live }: ViewProps<ReflexState>) {
  const s = runner.state;
  const round = s.rounds[s.index];
  const lit = live && s.phase === "live" ? round : undefined;
  useKeys(live, (k) => { const n = Number(k); if (!(n >= 1 && n <= 9)) return false; send(runner, n - 1); return true; });
  const outcome = `${s.hits}|${s.wrong}|${s.missed}|${s.falseStarts}`;
  useEffect(() => { if (s.last) sound.play(s.last.kind === "hit" || s.last.kind === "held" ? "good" : "bad"); }, [outcome]); // eslint-disable-line react-hooks/exhaustive-deps
  const showLast = s.last && (s.phase === "rest" || (s.phase === "wait" && s.last.kind === "falseStart" && s.t < 150));
  const status = showLast ? t(`reflex.${s.last!.kind}`, { ms: s.last!.ms }) : lit ? (lit.decoy ? t("reflex.hold") : t("reflex.tap")) : t("reflex.wait");
  return (
    <div className="mx-auto w-[min(100%,54dvh,440px)] p-4">
      <p aria-live="polite" className={`mb-4 h-8 text-center font-display text-xl font-semibold ${showLast ? (s.last!.kind === "hit" || s.last!.kind === "held" ? "text-champagne" : "text-[#ff8a80]") : lit ? (lit.decoy ? "text-[#ff8a80]" : "text-champagne") : "text-white/70"}`}>{status}</p>
      <div dir="ltr" role="group" aria-label={t("reflex.board")} onKeyDown={gridKeys(3)} className="grid grid-cols-3 gap-3">
        {Array.from({ length: 9 }, (_, i) => {
          const on = lit?.cell === i;
          return (
            <button key={i} type="button" data-cell aria-label={t(on ? (lit!.decoy ? "reflex.padDecoy" : "reflex.padLit") : "reflex.pad", { n: i + 1 })}
              onPointerDown={(e) => { if (live) { e.preventDefault(); send(runner, i); } }} onClick={(e) => { if (live && e.detail === 0) send(runner, i); }}
              className={`grid aspect-square touch-none place-items-center rounded-lg border-2 outline-none focus-visible:ring-2 focus-visible:ring-champagne ${on ? (lit!.decoy ? "border-[#ff8a80] bg-[#3a1512]" : "border-champagne bg-[linear-gradient(135deg,#996515,#D4AF37_35%,#F5D98B_65%,#B8860B)]") : "border-[#d4af3740] bg-[#17130c] active:bg-[#241d10]"}`}>
              <svg viewBox="0 0 40 40" className="w-1/2" aria-hidden fill="none" strokeWidth="4" strokeLinecap="round">{on ? (lit!.decoy ? <path d="M9 9 31 31M31 9 9 31" stroke="#ff8a80" /> : <circle cx="20" cy="20" r="11" fill="#080808" />) : <circle cx="20" cy="20" r="4" fill="#d4af3755" />}</svg>
            </button>
          );
        })}
      </div>
      <div className="mt-4 flex justify-center gap-1.5" aria-hidden>{Array.from({ length: ROUNDS }, (_, i) => <span key={i} className={`h-1 w-5 rounded-full ${i < s.index ? "bg-gold" : i === s.index ? "bg-champagne" : "bg-white/15"}`} />)}</div>
    </div>
  );
}
const client: GameClient<ReflexState> = { logic: reflexBattle, View, hud: (s) => [{ key: "round", value: `${Math.min(s.index + 1, ROUNDS)}/${ROUNDS}` }, { key: "lastTime", value: s.reactions.length ? `${s.reactions[s.reactions.length - 1]} ms` : "–" }], secondsLeft: () => null };
export default client;
