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
    <div className="mx-auto w-[min(100%,calc(var(--play,66dvh)-72px),480px)] p-4">
      <p aria-live="polite" className={`mb-4 h-8 text-center font-display text-2xl font-extrabold [font-stretch:86%] ${showLast ? (s.last!.kind === "hit" || s.last!.kind === "held" ? "text-sun" : "text-[#ff8a80]") : lit ? (lit.decoy ? "text-[#ff8a80]" : "text-sun") : "text-white"}`}>{status}</p>
      <div dir="ltr" role="group" aria-label={t("reflex.board")} onKeyDown={gridKeys(3)} className="grid grid-cols-3 gap-3">
        {Array.from({ length: 9 }, (_, i) => {
          const on = lit?.cell === i;
          return (
            <button key={i} type="button" data-cell aria-label={t(on ? (lit!.decoy ? "reflex.padDecoy" : "reflex.padLit") : "reflex.pad", { n: i + 1 })}
              onPointerDown={(e) => { if (live) { e.preventDefault(); send(runner, i); } }} onClick={(e) => { if (live && e.detail === 0) send(runner, i); }}
              className={`grid aspect-square touch-none place-items-center rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-white active:translate-y-0.5 ${on ? (lit!.decoy ? "bg-[#e02d3c] shadow-[inset_0_-8px_0_#8c1020,inset_0_0_0_2px_#ffb4ab]" : "bg-[#ffd21f] shadow-[inset_0_-8px_0_#c98a00,inset_0_0_0_2px_#fff3a8,0_0_38px_#ffd21f8c]") : "bg-[#7a45ee] shadow-[inset_0_-8px_0_#43209f,inset_0_0_0_1px_#b095ff]"}`}>
              <svg viewBox="0 0 40 40" className="w-1/2" aria-hidden fill="none" strokeWidth="4" strokeLinecap="round">{on ? (lit!.decoy ? <path d="M9 9 31 31M31 9 9 31" stroke="#fff" /> : <circle cx="20" cy="20" r="11" fill="#150f26" />) : <circle cx="20" cy="20" r="4" fill="#cdb6ff" />}</svg>
            </button>
          );
        })}
      </div>
      <div className="mt-4 flex justify-center gap-1.5" aria-hidden>{Array.from({ length: ROUNDS }, (_, i) => <span key={i} className={`h-1 w-5 rounded-full ${i < s.index ? "bg-sun" : i === s.index ? "bg-white" : "bg-white/25"}`} />)}</div>
    </div>
  );
}
const client: GameClient<ReflexState> = { logic: reflexBattle, View, hud: (s) => [{ key: "round", value: `${Math.min(s.index + 1, ROUNDS)}/${ROUNDS}` }, { key: "lastTime", value: s.reactions.length ? `${s.reactions[s.reactions.length - 1]} ms` : "–" }], secondsLeft: () => null };
export default client;
