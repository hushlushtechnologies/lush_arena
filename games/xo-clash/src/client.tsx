"use client";
import { gridKeys, send, sound, type GameClient, type Translate, type ViewProps } from "@lush/game-sdk/client";
import { useEffect, useId } from "react";
import { winningLine, xoClash, type Cell, type XoState } from "./logic";

export { winningLine } from "./logic";
/** X is a pair of engraved bars and O a ring, so the marks differ by shape and not only by tone. */
function Mark({ kind, grad }: { kind: 1 | 2; grad: string }) {
  return (
    <svg viewBox="0 0 100 100" className="size-full p-[18%]" aria-hidden>
      {kind === 1
        ? <g stroke={`url(#${grad})`} strokeWidth="15" strokeLinecap="round" className="[&>*]:animate-[xo-draw_.28s_ease-out_both] [&>*:last-child]:[animation-delay:.12s]"><path pathLength={1} strokeDasharray={1} d="M14 14 86 86" /><path pathLength={1} strokeDasharray={1} d="M86 14 14 86" /></g>
        : <circle pathLength={1} strokeDasharray={1} cx="50" cy="50" r="37" fill="none" stroke="#FAF3DE" strokeWidth="14" transform="rotate(-90 50 50)" className="animate-[xo-draw_.36s_ease-out_both]" />}
    </svg>
  );
}
const LINE_ENDS = (l: readonly number[]) => { const p = (i: number) => [((i % 3) + 0.5) * 100, (Math.floor(i / 3) + 0.5) * 100] as const; const [x1, y1] = p(l[0]!); const [x2, y2] = p(l[2]!); return { x1, y1, x2, y2 }; };

export function XoBoard({ board, line, canPlay, onPick, label, cellLabel, className = "" }: {
  board: readonly number[]; line: readonly number[] | null; canPlay: boolean; onPick: (cell: number) => void; label: string; cellLabel: (cell: number, mark: Cell) => string; className?: string;
}) {
  const g = useId();
  return (
    <div dir="ltr" role="group" aria-label={label} onKeyDown={gridKeys(3)} className={`relative mx-auto aspect-square w-full select-none ${className}`}>
      <svg viewBox="0 0 300 300" className="pointer-events-none absolute inset-0 size-full" aria-hidden>
        <defs><linearGradient id={g} gradientUnits="objectBoundingBox" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#B8860B" /><stop offset=".45" stopColor="#D4AF37" /><stop offset="1" stopColor="#F5D98B" /></linearGradient></defs>
        <g stroke="#D4AF37" strokeOpacity=".55" strokeWidth="1.5"><path d="M100 14V286M200 14V286M14 100H286M14 200H286" /><path d="M104 14V286M204 14V286M14 104H286M14 204H286" strokeOpacity=".18" /></g>
      </svg>
      <div className="grid size-full grid-cols-3 grid-rows-3">
        {board.map((m, i) => (
          <button key={i} type="button" data-cell disabled={false} aria-disabled={!canPlay || m !== 0} aria-label={cellLabel(i, m as Cell)} onClick={() => canPlay && m === 0 && onPick(i)}
            className={`group relative outline-none transition-colors focus-visible:bg-[#d4af3733] ${canPlay && m === 0 ? "cursor-pointer hover:bg-[#d4af371f]" : "cursor-default"} ${line && !line.includes(i) ? "opacity-35" : ""}`}>
            {m !== 0 && <Mark kind={m as 1 | 2} grad={g} />}
          </button>
        ))}
      </div>
      {line && <svg viewBox="0 0 300 300" className="pointer-events-none absolute inset-0 size-full" aria-hidden><line {...LINE_ENDS(line)} stroke="#F5D98B" strokeWidth="5" strokeLinecap="round" pathLength={1} strokeDasharray={1} className="animate-[xo-draw_.4s_.15s_ease-out_both]" /></svg>}
    </div>
  );
}
export const xoCellLabel = (t: Translate) => (i: number, m: Cell) => t("xo.cell", { row: Math.floor(i / 3) + 1, col: (i % 3) + 1, mark: m === 0 ? t("xo.empty") : m === 1 ? "X" : "O" });

function View({ runner, t, live }: ViewProps<XoState>) {
  const s = runner.state;
  const mine = live && !s.outcome && s.turn === s.you;
  const filled = s.board.filter(Boolean).length;
  useEffect(() => { if (filled) sound.play("tap"); }, [filled]);
  return (
    <div className="mx-auto w-[min(100%,58dvh,460px)] p-4">
      <p aria-live="polite" className="mb-3 text-center text-sm text-champagne">{t("xo.youAre", { mark: s.you === 1 ? "X" : "O" })} · {mine ? t("xo.yourTurn") : t("xo.houseTurn")}</p>
      <XoBoard board={s.board} line={winningLine(s.board)} canPlay={mine} onPick={(c) => send(runner, c)} label={t("xo.board")} cellLabel={xoCellLabel(t)} />
    </div>
  );
}
const client: GameClient<XoState> = { logic: xoClash, View, hud: (s) => [{ key: "moves", value: s.moves }], secondsLeft: (s) => Math.ceil(s.ticksLeft / 10) };
export default client;
