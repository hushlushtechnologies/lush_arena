import { Button, cn } from "@lush/ui";
import { Play, Swords } from "lucide-react";
import { getTranslations } from "next-intl/server";
import type { Game } from "@lush/types";
import { Link } from "@/i18n/routing";
import { onGame } from "@/lib/art";
import { Scene } from "./art";
import { FavouriteButton, GameMeta } from "./games";

/** The game's own colour and picture. The picture stands at the end side, so the words never lie on it. On phones it stands above them. */
export async function GameHeader({ game: g }: { game: Game }) {
  const [t, c] = await Promise.all([getTranslations("game"), getTranslations("cover")]);
  const multi = g.modes.includes("multiplayer"), on = onGame(g.artwork);
  return (
    <section aria-labelledby="game" className={cn("relative isolate flex min-h-[420px] flex-col justify-end overflow-hidden rounded-xl md:min-h-[380px]", on.text)}>
      <Scene artwork={g.artwork} />
      <div className="p-5 pt-64 md:max-w-[58%] md:p-8">
        <p className="mb-2 flex flex-wrap items-center gap-2 text-sm font-medium"><Link href={`/lobby/games?category=${g.category}`} className="underline-offset-4 hover:underline">{g.categoryName}</Link>{!g.playable && <span className="rounded-full bg-night px-2.5 py-1 text-[11px] font-semibold leading-3.5 text-white">{g.status === "maintenance" ? c("maintenance") : c("soon")}</span>}</p>
        <h1 id="game" className="text-[44px] uppercase leading-[.92] md:text-[clamp(48px,5vw,76px)] rtl:text-[34px] rtl:leading-[1.25] md:rtl:text-[clamp(38px,4.4vw,60px)]">{g.name}</h1>
        <p className="mt-2.5 max-w-[46ch] text-[15px] font-medium leading-normal">{g.short}</p>
        <GameMeta game={g} className="mt-3.5 text-current" />
        {!g.playable && <p className="mt-3 max-w-[46ch] text-sm">{g.status === "maintenance" ? t("maintenance") : t("comingSoon")}</p>}
        <div className="mt-5 flex flex-wrap gap-2">
          {g.playable && <><Button asChild size="lg" {...on.play}><Link href={`/play/${g.slug}`}><Play className="fill-current" />{t("practise")}</Link></Button>{multi && <Button asChild size="lg" variant="secondary" className={on.quiet}><Link href={`/multiplayer?game=${g.id}`}><Swords />{t("playOthers")}</Link></Button>}</>}
          <FavouriteButton game={{ id: g.id, name: g.name }} labelled={!g.playable} className={cn(g.playable ? "size-12" : "h-12", on.quiet)} />
        </div>
      </div>
    </section>
  );
}
