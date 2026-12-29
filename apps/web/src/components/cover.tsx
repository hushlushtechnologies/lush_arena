"use client";
import { cn } from "@lush/ui";
import { Play } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import type { Game } from "@lush/types";
import { Link } from "@/i18n/routing";
import { lookOf } from "@/lib/art";
import { useFmt } from "@/lib/format";
import type { CoverGame } from "@/lib/cover-game";
import { CoverArt, groundOf, Head, Toy } from "./art";
import { COVER_GRID } from "./cover-grid";
import { FavouriteButton, Rail } from "./games";

/** The tile of a game with its name below. The name is a heading on a page, and plain words inside a choice. */
export function CoverFace({ game, eager, heading: H = "span", className, children }: { game: Pick<Game, "artwork" | "name">; eager?: boolean; heading?: "h3" | "span"; className?: string; children?: ReactNode }) {
  return (
    <span className="block">
      <span className={cn("cut-tile relative block aspect-square overflow-hidden", className)}><span className="absolute inset-0 transition-[scale] duration-250 group-hover:scale-106"><CoverArt artwork={game.artwork} eager={eager} /></span>{children}</span>
      <H className="mt-2 block truncate font-display text-[15px] font-extrabold uppercase leading-5 [font-stretch:76%] md:text-[18px] md:leading-6 rtl:text-[13px] rtl:font-bold md:rtl:text-[15px]">{game.name}</H>
    </span>
  );
}
export function useModeLine() {
  const t = useTranslations("cover");
  return (g: Pick<Game, "modes" | "minPlayers" | "maxPlayers">) => {
    const solo = g.modes.includes("solo"), multi = g.modes.includes("multiplayer");
    if (!multi) return t("solo");
    if (g.maxPlayers === 2) return solo ? t("soloOrDuel") : t("duel");
    if (solo) return t("soloOrGroup", { n: g.maxPlayers });
    return g.minPlayers === g.maxPlayers ? t("exactly", { n: g.maxPlayers }) : t("between", { min: g.minPlayers, max: g.maxPlayers });
  };
}
export function GameCover({ game, eager }: { game: CoverGame; eager?: boolean }) {
  const t = useTranslations("cover");
  const f = useFmt();
  const mode = useModeLine();
  const tag = "absolute bottom-2 start-2 rounded-full bg-night/90 px-2.5 py-1 text-[11px] font-semibold leading-3.5 text-white";
  return (
    <article className="group relative">
      <Link href={`/lobby/games/${game.slug}`} className="block rounded-xl focus-visible:outline-offset-4">
        <CoverFace game={game} eager={eager} heading="h3">
          {!game.playable ? <span className={tag}>{game.status === "maintenance" ? t("maintenance") : t("soon")}</span>
            : game.playingNow > 0 && <span className={cn(tag, "inline-flex items-center gap-1.5")}><span className="size-1.5 rounded-full bg-[#4ade80]" />{t("playing", { n: f.num(game.playingNow) })}</span>}
          {game.playable && <span aria-hidden className="absolute bottom-2 end-2 grid size-11 translate-y-2 place-items-center rounded-full bg-night text-sun opacity-0 transition-[opacity,translate] duration-200 group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:translate-y-0 group-hover:opacity-100 max-md:hidden"><Play className="size-[18px] fill-current" /></span>}
        </CoverFace>
        <span className="block truncate text-xs leading-4 text-muted max-md:text-[11px]">{mode(game)}</span>
      </Link>
      <FavouriteButton game={game} className="absolute start-2 top-2 size-9 rounded-full bg-night/80 text-white opacity-0 transition-opacity hover:bg-night group-focus-within:opacity-100 group-hover:opacity-100 aria-pressed:text-sun aria-pressed:opacity-100 pointer-coarse:not-aria-pressed:hidden" />
    </article>
  );
}
/** The first two rows are on the screen when the page opens, so they don't wait. */
export const CoverGrid = ({ games }: { games: CoverGame[] }) => <ul className={COVER_GRID}>{games.map((g, i) => <li key={g.id}><GameCover game={g} eager={i < 12} /></li>)}</ul>;
export const CoverRail = ({ title, href, games }: { title: string; href?: string; games: CoverGame[] }) => games.length === 0 ? null : <Rail title={title} href={href}>{games.map((g) => <li key={g.id} className="w-28 shrink-0 snap-start md:w-32 wide:w-[max(128px,calc((100%-70px)/8))]"><GameCover game={g} /></li>)}</Rail>;
/** The small square in lists. A Nexora Original shows the head of its hero there. */
export function CoverThumb({ artwork, className }: { artwork: string; className?: string }) {
  const l = lookOf(artwork);
  return <span aria-hidden className={cn("tile-ground relative grid aspect-square w-12 shrink-0 place-items-center overflow-hidden rounded-md", className)} style={groundOf(artwork)}>{l.who ? <Head who={l.who} className="self-end" /> : <Toy name={l.pic} sizes="48px" className="w-[82%] drop-shadow-none" />}</span>;
}
