"use client";
import { Button, cn } from "@lush/ui";
import { Runner } from "@lush/game-sdk";
import { XoBoard, winningLine, xoCellLabel } from "@lush/xo-clash/client";
import xoClash, { type XoState } from "@lush/xo-clash";
import { RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Link } from "@/i18n/routing";

/** Seating plan of an arena, engraved: five tiers cut by aisles, open at the gate. */
function ArenaPlan({ lit }: { lit: number }) {
  const tiers = [150, 182, 214, 246, 278];
  return (
    <svg viewBox="0 0 640 640" className="absolute inset-0 size-full" aria-hidden>
      <defs><linearGradient id="plan" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#996515" /><stop offset=".45" stopColor="#D4AF37" /><stop offset=".62" stopColor="#F5D98B" /><stop offset="1" stopColor="#996515" /></linearGradient></defs>
      <g fill="none" stroke="url(#plan)">
        {tiers.map((r, i) => (
          <g key={r} style={{ transitionDelay: `${i * 90}ms` }} className={cn("transition-opacity duration-500", lit > i ? "opacity-100" : "opacity-55")}>
            {Array.from({ length: 12 }, (_, s) => {
              const a0 = ((s * 30 - 90 + 3.4 - i * 0.35) * Math.PI) / 180, a1 = (((s + 1) * 30 - 90 - 3.4 + i * 0.35) * Math.PI) / 180;
              const p = (rad: number, a: number) => `${(320 + rad * Math.cos(a)).toFixed(1)} ${(320 + rad * Math.sin(a)).toFixed(1)}`;
              return <path key={s} d={`M${p(r, a0)}A${r} ${r} 0 0 1 ${p(r, a1)}L${p(r + 24, a1)}A${r + 24} ${r + 24} 0 0 0 ${p(r + 24, a0)}Z`} strokeWidth="1" fill={lit > i ? "#d4af3726" : "none"} />;
            })}
            {[7, 13, 19].map((d) => <circle key={d} cx="320" cy="320" r={r + d} strokeWidth=".6" strokeDasharray="1.5 4" opacity=".7" />)}
          </g>
        ))}
        <circle cx="320" cy="320" r="312" strokeWidth="1.5" /><circle cx="320" cy="320" r="316" strokeWidth=".5" />
      </g>
    </svg>
  );
}
function HeroBoard() {
  const t = useTranslations("play");
  const h = useTranslations("hero");
  const [runner, setRunner] = useState<Runner<XoState> | null>(null);
  const [, redraw] = useState(0);
  const start = () => { const r = new Runner(xoClash, crypto.getRandomValues(new Uint32Array(1))[0]!, 2); r.start(performance.now()); setRunner(r); };
  useEffect(start, []);
  useEffect(() => {
    if (!runner) return;
    // The hero has no clock: it advances the house's turn only, so an idle visitor never times out.
    const id = setInterval(() => { const s = runner.state; if (!s.outcome && s.turn !== s.you) { s.ticksLeft = 900; runner.logic.tick(s); redraw((n) => n + 1); } }, 100);
    return () => clearInterval(id);
  }, [runner]);
  const s = runner?.state;
  const line = s ? winningLine(s.board) : null;
  const mine = Boolean(s && !s.outcome && s.turn === s.you);
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[560px]">
      <ArenaPlan lit={s?.outcome === "win" ? 5 : s?.outcome === "draw" ? 2 : 0} />
      <div className="absolute inset-[31%]"><XoBoard board={s?.board ?? Array(9).fill(0)} line={line} canPlay={mine} onPick={(c) => { if (runner) { runner.logic.apply(runner.state, [c]); redraw((n) => n + 1); } }} label={h("board")} cellLabel={xoCellLabel(t as never)} /></div>
      <div className="absolute inset-x-0 bottom-[23.5%] flex justify-center"><p aria-live="polite" className="rounded-full bg-lacquer px-3 py-1 text-xs font-medium text-champagne sm:text-[13px]">
        {s?.outcome ? <button type="button" onClick={start} className="inline-flex min-h-6 items-center gap-1.5 underline-offset-4 hover:underline"><RotateCcw className="size-3.5" aria-hidden />{h(s.outcome === "win" ? "won" : s.outcome === "draw" ? "drew" : "lost")}</button> : s ? h(mine ? "yourMove" : "houseMove", { mark: s.you === 1 ? "X" : "O" }) : " "}
      </p></div>
    </div>
  );
}
export function Hero({ banner }: { banner?: { title: string; subtitle: string; ctaLabel: string; ctaLink: string } }) {
  const h = useTranslations("hero");
  const title = banner?.title ?? h("title");
  const cut = title.search(/(?<=[.،]) /);
  return (
    <section className="relative isolate overflow-hidden rounded-xl border border-[#d4af3740] bg-lacquer text-[#faf9f6]">
      <div className="grid items-center lg:grid-cols-[1.05fr_1fr]">
        <div className="relative z-10 px-5 pt-9 sm:px-10 sm:pt-14 lg:py-16 lg:ps-14 lg:pe-0">
          <h1 className="text-[clamp(2.1rem,1.2rem+3.6vw,4.2rem)] font-bold leading-[1.02]">{cut > 0 ? <>{title.slice(0, cut)} <span className="gold-text">{title.slice(cut + 1)}</span></> : <span className="gold-text">{title}</span>}</h1>
          <p className="mt-5 max-w-[44ch] text-base text-[#d8d3c6] sm:text-lg">{banner?.subtitle ?? h("subtitle")}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button asChild size="lg"><Link href={banner?.ctaLink || "/games"}>{banner?.ctaLabel || h("explore")}</Link></Button>
            <Button asChild size="lg" variant="secondary" className="border-[#d4af3766] bg-transparent text-[#faf9f6] hover:border-champagne hover:text-champagne"><Link href="/multiplayer">{h("match")}</Link></Button>
          </div>
        </div>
        <div className="p-3 max-lg:-mb-10 sm:p-6 lg:p-7"><HeroBoard /></div>
      </div>
    </section>
  );
}
