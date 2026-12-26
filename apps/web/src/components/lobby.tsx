"use client";
import { cn } from "@lush/ui";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import Image from "next/image";
import type { Category } from "@lush/types";
import { CATEGORY_ICONS } from "@/lib/art";
import type { CoverGame } from "@/lib/cover-game";
import { iconOf } from "@/lib/icons";
import { GameCover } from "./cover";
import { Rail } from "./games";

const SHORT = ["originals", "arcade", "puzzle", "brain", "classic", "sports", "racing"] as const;
const isIn = (g: CoverGame, c: string) => c === "all" || (c === "multiplayer" ? g.modes.includes("multiplayer") : c === "practice" ? g.modes.includes("solo") : g.category === c || g.alsoIn.includes(c));
const hrefOf = (c: string, open: boolean) => { const q = new URLSearchParams(c === "all" ? {} : c === "multiplayer" ? { mode: "multiplayer" } : c === "practice" ? { mode: "solo" } : { category: c }); if (open) q.set("available", "1"); return `/games${q.size ? `?${q}` : ""}`; };

/** Category bar and the two rows it filters. The choice lives in the address, so Back returns to the same view. */
export function Lobby({ games, categories }: { games: CoverGame[]; categories: Category[] }) {
  const t = useTranslations("home");
  const full = categories.filter((c) => c.count > 0), empty = categories.filter((c) => c.count === 0);
  const own = ({ id, name, icon }: Category) => { const k = SHORT.find((x) => x === id); return { id, label: k ? t(`cats.${k}`) : name, icon }; };
  const bar = [{ id: "all", label: t("cats.all"), icon: "" }, ...full.map(own), { id: "multiplayer", label: t("cats.multiplayer"), icon: "swords" }, ...empty.map(own), { id: "practice", label: t("cats.practice"), icon: "" }];
  const asked = useSearchParams().get("category");
  const cat = bar.find((c) => c.id === asked)?.id ?? "all";
  const pick = (id: string) => { const u = new URL(window.location.href); if (id === "all") u.searchParams.delete("category"); else u.searchParams.set("category", id); window.history.replaceState(null, "", u); };
  const shown = games.filter((g) => isIn(g, cat)), open = shown.filter((g) => g.playable), soon = shown.filter((g) => !g.playable);
  return (
    <>
      <div role="group" aria-label={t("categories")} className="scroll-none -mx-3 flex touch-manipulation gap-2 overflow-x-auto overscroll-x-contain px-3 py-1 max-md:-my-1 md:-mx-1 md:-my-3.5 md:px-1">
        {bar.map((c) => { const on = c.id === cat, src = CATEGORY_ICONS[c.id], I = iconOf(c.icon); return (
          <button key={c.id} type="button" aria-pressed={on} onClick={() => pick(c.id)} className={cn("group grid w-[82px] shrink-0 justify-items-center gap-1 rounded-xl px-1.5 pb-2 pt-2 text-[12.5px] font-medium transition-colors md:w-auto md:flex-[1_0_96px]", on ? "bg-elevated font-semibold text-ink shadow-[inset_0_0_0_2px_var(--accent)]" : "bg-card text-muted shadow-[inset_0_0_0_1px_var(--tile-line)] hover:text-ink")}>
            {src ? <Image src={src} alt="" unoptimized loading="eager" className="size-9.5 transition-[scale] duration-200 group-hover:scale-112 md:size-11" /> : <I className="m-1.5 size-6.5 text-accent md:size-8" strokeWidth={1.75} aria-hidden />}
            <span className="max-w-full truncate">{c.label}</span>
          </button>); })}
      </div>
      <p role="status" className="sr-only">{cat === "all" ? "" : t("count", { n: shown.length })}</p>
      {open.length > 0 && <Rail key={`now-${cat}`} title={t("now")} href={hrefOf(cat, true)} className="max-md:grid max-md:grid-cols-3 max-md:gap-x-2 max-md:gap-y-3">{open.map((g) => <li key={g.id} className="snap-start md:w-42 md:shrink-0 wide:w-[calc((100%-50px)/6)]"><GameCover game={g} eager /></li>)}</Rail>}
      {soon.length > 0 && <Rail key={`soon-${cat}`} title={t("upcoming")} href={hrefOf(cat, false)}>{soon.map((g) => <li key={g.id} className="w-28 shrink-0 snap-start md:w-32 wide:w-[max(128px,calc((100%-70px)/8))]"><GameCover game={g} /></li>)}</Rail>}
      {shown.length === 0 && <p className="py-7 text-muted">{t("none")}</p>}
    </>
  );
}
