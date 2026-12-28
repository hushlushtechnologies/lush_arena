"use client";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import type { Category } from "@lush/types";
import type { CoverGame } from "@/lib/cover-game";
import { CategoryBar, useBarItem } from "./category-bar";
import { CoverRail, GameCover } from "./cover";
import { Rail } from "./games";

const isIn = (g: CoverGame, c: string) => c === "all" || (c === "multiplayer" ? g.modes.includes("multiplayer") : c === "practice" ? g.modes.includes("solo") : g.category === c || g.alsoIn.includes(c));
const hrefOf = (c: string, open: boolean) => { const q = new URLSearchParams(c === "all" ? {} : c === "multiplayer" ? { mode: "multiplayer" } : c === "practice" ? { mode: "solo" } : { category: c }); if (open) q.set("available", "1"); return `/lobby/games${q.size ? `?${q}` : ""}`; };

/** Category bar and the two rows it filters. The choice lives in the address, so Back returns to the same view. */
export function Lobby({ games, categories }: { games: CoverGame[]; categories: Category[] }) {
  const t = useTranslations("home");
  const own = useBarItem();
  const full = categories.filter((c) => c.count > 0), empty = categories.filter((c) => c.count === 0);
  const bar = [{ id: "all", label: t("cats.all"), icon: "" }, ...full.map(own), { id: "multiplayer", label: t("cats.multiplayer"), icon: "swords" }, ...empty.map(own), { id: "practice", label: t("cats.practice"), icon: "" }];
  const asked = useSearchParams().get("category");
  const cat = bar.find((c) => c.id === asked)?.id ?? "all";
  const pick = (id: string) => { const u = new URL(window.location.href); if (id === "all") u.searchParams.delete("category"); else u.searchParams.set("category", id); window.history.replaceState(null, "", u); };
  const shown = games.filter((g) => isIn(g, cat)), open = shown.filter((g) => g.playable), soon = shown.filter((g) => !g.playable);
  return (
    <>
      <CategoryBar label={t("categories")} items={bar} value={cat} onPick={pick} />
      <p role="status" className="sr-only">{cat === "all" ? "" : t("count", { n: shown.length })}</p>
      {open.length > 0 && <Rail key={`now-${cat}`} title={t("now")} href={hrefOf(cat, true)} className="max-md:grid max-md:grid-cols-3 max-md:gap-x-2 max-md:gap-y-3">{open.map((g) => <li key={g.id} className="snap-start md:w-42 md:shrink-0 wide:w-[calc((100%-50px)/6)]"><GameCover game={g} eager /></li>)}</Rail>}
      <CoverRail key={`soon-${cat}`} title={t("upcoming")} href={hrefOf(cat, false)} games={soon} />
      {shown.length === 0 && <p className="py-7 text-muted">{t("none")}</p>}
    </>
  );
}
