"use client";
import { cn, GameArt } from "@lush/ui";
import { Play } from "lucide-react";
import { useTranslations } from "next-intl";
import Image from "next/image";
import type { Game } from "@lush/types";
import { Link } from "@/i18n/routing";
import { COVERS, worldOf } from "@/lib/art";
import { useFmt } from "@/lib/format";
import type { CoverGame } from "@/lib/cover-game";
import { coverTitle } from "@/lib/title";
import { FavouriteButton } from "./games";

export function CoverArt({ artwork, eager, className }: { artwork: string; eager?: boolean; className?: string }) {
  const src = COVERS[artwork];
  // Games whose scene isn't made yet show their engraving on their own colour.
  return src
    ? <Image src={src} alt="" unoptimized loading={eager ? "eager" : "lazy"} className={cn("absolute inset-0 size-full object-cover", className)} />
    : <GameArt id={artwork} className="absolute inset-x-0 bottom-0 top-auto h-[68%] bg-transparent mix-blend-screen [mask-image:linear-gradient(transparent,#000_30%)]" />;
}
function useModeLine() {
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
  const tag = "absolute bottom-2 start-2 rounded-sm bg-black/75 px-2 py-0.5 text-[11px] font-semibold leading-4 text-white";
  return (
    <article className="group relative">
      <Link href={`/games/${game.slug}`} className="block rounded-lg focus-visible:outline-offset-3">
        <span className="@container relative block aspect-[3/4] overflow-hidden rounded-lg" style={{ background: worldOf(game.artwork) }}>
          <span className="absolute inset-0 transition-[scale] duration-250 group-hover:scale-105"><CoverArt artwork={game.artwork} eager={eager} /></span>
          <span aria-hidden className="absolute inset-x-0 top-0 h-[45%] bg-linear-to-b from-black/40 to-transparent" />
          <h3 className="absolute inset-x-0 top-0 px-[8cqi] pt-[7cqi] font-bold uppercase leading-[.88] tracking-[-.035em] text-white rtl:leading-[1.12] rtl:tracking-normal">{coverTitle(game.name).map((l, i) => <span key={i} className="block whitespace-nowrap" style={{ fontSize: `${l.size}cqi` }}>{l.text}{" "}</span>)}</h3>
          {!game.playable ? <span className={tag}>{game.status === "maintenance" ? t("maintenance") : t("soon")}</span>
            : game.playingNow > 0 && <span className={cn(tag, "inline-flex items-center gap-1.5")}><span className="size-1.5 rounded-full bg-[#4ade80]" />{t("playing", { n: f.num(game.playingNow) })}</span>}
          {game.playable && <span aria-hidden className="gold-fill absolute bottom-2.5 left-1/2 grid size-11 -translate-x-1/2 translate-y-2 place-items-center rounded-full opacity-0 transition-[opacity,translate] duration-200 group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:translate-y-0 group-hover:opacity-100 max-md:hidden"><Play className="size-[18px] fill-current" /></span>}
        </span>
        <span className="mt-1.5 block truncate text-xs leading-4 text-muted max-md:text-[11px]">{mode(game)}</span>
      </Link>
      <FavouriteButton game={game} className="absolute bottom-[30px] end-2 size-9 bg-black/60 text-white opacity-0 transition-opacity hover:bg-black group-focus-within:opacity-100 group-hover:opacity-100 aria-pressed:text-champagne aria-pressed:opacity-100 pointer-coarse:not-aria-pressed:hidden" />
    </article>
  );
}
export const CoverThumb = ({ artwork, className }: { artwork: string; className?: string }) => <span className={cn("relative block aspect-square w-12 shrink-0 overflow-hidden rounded-md", className)} style={{ background: worldOf(artwork) }}>{COVERS[artwork] ? <CoverArt artwork={artwork} className="object-bottom" /> : <GameArt id={artwork} className="absolute inset-0 bg-transparent mix-blend-screen" />}</span>;
