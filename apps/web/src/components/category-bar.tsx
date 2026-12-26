"use client";
import { cn } from "@lush/ui";
import { useTranslations } from "next-intl";
import Image from "next/image";
import type { Category } from "@lush/types";
import { CATEGORY_ICONS } from "@/lib/art";
import { iconOf } from "@/lib/icons";

const SHORT = ["originals", "arcade", "puzzle", "brain", "classic", "sports", "racing"] as const;
export interface BarItem { id: string; label: string; icon: string }
/** Tiles need short words. A category that someone adds later keeps its own name. */
export function useBarItem() {
  const t = useTranslations("home.cats");
  return ({ id, name, icon }: Category): BarItem => { const k = SHORT.find((x) => x === id); return { id, label: k ? t(k) : name, icon }; };
}
export function CategoryBar({ label, items, value, onPick }: { label: string; items: BarItem[]; value: string; onPick: (id: string) => void }) {
  return (
    <div role="group" aria-label={label} className="scroll-none -mx-3 flex touch-manipulation gap-2 overflow-x-auto overscroll-x-contain px-3 py-1 max-md:-my-1 md:-mx-1 md:-my-3.5 md:px-1">
      {items.map((c) => { const on = c.id === value, src = CATEGORY_ICONS[c.id], I = iconOf(c.icon); return (
        <button key={c.id} type="button" aria-pressed={on} onClick={() => onPick(c.id)} className={cn("group grid w-[82px] shrink-0 justify-items-center gap-1 rounded-xl px-1.5 pb-2 pt-2 text-[12.5px] font-medium transition-colors md:w-auto md:flex-[1_0_96px]", on ? "bg-elevated font-semibold text-ink shadow-[inset_0_0_0_2px_var(--accent)]" : "bg-card text-muted shadow-[inset_0_0_0_1px_var(--tile-line)] hover:text-ink")}>
          {src ? <Image src={src} alt="" unoptimized loading="eager" className="size-9.5 transition-[scale] duration-200 group-hover:scale-112 md:size-11" /> : <I className="m-1.5 size-6.5 text-accent md:size-8" strokeWidth={1.75} aria-hidden />}
          <span className="max-w-full truncate">{c.label}</span>
        </button>); })}
    </div>
  );
}
