"use client";
import { gridKeys, send, sound, type GameClient, type ViewProps } from "@lush/game-sdk/client";
import { useEffect, useId, type ReactNode } from "react";
import { memoryClash, type MemoryState } from "./logic";

/** Twelve original glyphs drawn from the Gulf: sea, desert, sky and majlis. */
const GLYPHS: { id: string; art: ReactNode }[] = [
  { id: "crescent", art: <path d="M30 8a17 17 0 1 0 10 25A14 14 0 1 1 30 8Z" fill="currentColor" stroke="none" /> },
  { id: "star", art: <path d="m24 5 5.4 9.6L40 12l-2.6 10.600L43 24l-5.600 5.400L40 36l-10.600-2.6L24 43l-5.400-9.600L8 36l2.600-10.600L5 24l5.600-1.400L8 12l10.600 2.6Z" /> },
  { id: "lantern", art: <><path d="M24 5v6M17 11h14l5 9-5 18H17l-5-18Z M16 43h16M12 20h24" /><path d="M24 24c4 4 4 7 0 10-4-3-4-6 0-10Z" fill="currentColor" stroke="none" /></> },
  { id: "palm", art: <path d="M24 44c1-10 1-16 0-23M24 21c-3-8-10-9-17-5 7-1 11 1 17 5Zm0 0c3-8 10-9 17-5-7-1-11 1-17 5Zm0 0c-7-1-12 3-14 11 4-6 8-9 14-11Zm0 0c7-1 12 3 14 11-4-6-8-9-14-11Zm0 0c-1-7 1-11 6-14M16 44h16" /> },
  { id: "falcon", art: <path d="M4 17c8-2 13 1 17 8l3-7 3 7c4-7 9-10 17-8-4 3-6 5-7 9-5-1-8 1-10 4l-3 10-3-10c-2-3-5-5-10-4-1-4-3-6-7-9Z" fill="currentColor" stroke="none" /> },
  { id: "dhow", art: <path d="M6 33h36c-2 6-6 9-11 9H17c-5 0-9-3-11-9ZM22 33V6c10 6 15 14 17 23H22M18 29H9c2-6 5-11 9-15Z" /> },
  { id: "coffeePot", art: <path d="M19 18h11l4 22H15Zm1 0 2-7h5l2 7M24 11V6M19 23C13 21 9 17 6 11M31 20c7-1 10 3 8 8-1 3-3 5-6 6M17 44h15" /> },
  { id: "dunes", art: <path d="M4 38c9-14 16-14 23-5s11 8 17 1M4 28c7-9 13-10 19-4M36 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z" /> },
  { id: "pearl", art: <><path d="M6 26C7 14 15 8 24 8s17 6 18 18c-5 4-11 5-18 5S11 30 6 26ZM8 31c2 7 8 11 16 11s14-4 16-11" /><circle cx="24" cy="25" r="5" fill="currentColor" stroke="none" /></> },
  { id: "key", art: <path d="M15 24a9 9 0 1 1 0-.1M24 24h19M36 24v8M42 24v6M15 24h.1" /> },
  { id: "compass", art: <><circle cx="24" cy="24" r="18" /><path d="m31 17-4 10-10 4 4-10Z" fill="currentColor" stroke="none" /></> },
  { id: "crown", art: <path d="M7 16l9 8 8-14 8 14 9-8-4 20H11ZM12 42h24" /> },
];

function View({ runner, t, live }: ViewProps<MemoryState>) {
  const s = runner.state;
  const pattern = useId();
  const key = `${s.pairs}|${s.misses}`;
  useEffect(() => { if (s.pairs || s.misses) sound.play(s.streak ? "good" : "bad"); /* one sound per resolved pair */ }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="mx-auto p-4" style={{ width: `min(100%, calc((var(--play, 66dvh) - 24px) * ${(s.cols / s.rows).toFixed(3)}), ${s.cols * 128}px)` }}>
      <svg width="0" height="0" className="absolute" aria-hidden><defs><pattern id={pattern} width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0h14v14H0Z" fill="#7a2bf2" /><circle cx="7" cy="7" r="2.1" fill="#fff" fillOpacity=".28" /></pattern></defs></svg>
      <div dir="ltr" role="group" aria-label={t("memory.board")} onKeyDown={gridKeys(s.cols)} className="grid gap-2 [perspective:900px]" style={{ gridTemplateColumns: `repeat(${s.cols}, 1fr)` }}>
        {s.deck.map((d, i) => {
          const up = s.matched[i] || s.open.includes(i);
          const glyph = GLYPHS[d]!;
          return (
            <button key={i} type="button" data-cell aria-label={up ? t("memory.up", { n: i + 1, face: t(`memory.faces.${glyph.id}`) }) : t("memory.down", { n: i + 1 })} aria-disabled={!live || up}
              onClick={() => { if (live && !up) { sound.play("tap"); send(runner, i); } }}
              className={`relative aspect-square rounded-lg outline-none transition-transform duration-300 [transform-style:preserve-3d] focus-visible:ring-3 focus-visible:ring-sun ${up ? "[transform:rotateY(180deg)]" : "cursor-pointer hover:-translate-y-0.5"}`}>
              <span className="absolute inset-0 overflow-hidden rounded-lg border-[3px] border-white shadow-[0_4px_0_#0d0820] [backface-visibility:hidden] md:border-4"><svg className="size-full" aria-hidden><rect width="100%" height="100%" fill={`url(#${pattern})`} /></svg><svg viewBox="0 0 48 48" className="absolute inset-0 m-auto w-[46%]" fill="none" stroke="#ffdf3a" strokeWidth="4" strokeLinecap="round" aria-hidden><path d="M17.500 42.200A20 20 0 1 1 30.500 42.200" /><path d="M24 16.500 30 24l-6 13-6-13Z" fill="#ffdf3a" stroke="none" /></svg></span>
              <span className={`absolute inset-0 grid place-items-center rounded-lg border-[3px] shadow-[0_4px_0_#0d0820] [backface-visibility:hidden] md:border-4 [transform:rotateY(180deg)] ${s.matched[i] ? "border-[#fff3a8] bg-[#ffdf3a] text-[#150f26]" : "border-[#b79bff] bg-white text-[#6a1bf0]"}`}>
                {up && <svg viewBox="0 0 48 48" className="w-[62%]" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" aria-hidden>{glyph.art}</svg>}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
const client: GameClient<MemoryState> = { logic: memoryClash, View, hud: (s) => [{ key: "pairs", value: `${s.pairs}/${s.deck.length / 2}` }, { key: "streak", value: s.streak }], secondsLeft: (s) => Math.ceil(s.ticksLeft / 20) };
export default client;
