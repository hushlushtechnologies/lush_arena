import { Button, cn } from "@lush/ui";
import { Play, Swords } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import type { Game } from "@lush/types";
import { Link } from "@/i18n/routing";
import { worldOf } from "@/lib/art";
import { CAMPAIGNS } from "@/lib/campaigns";
import { CampaignArt } from "./campaign-art";
import { CoverArt } from "./cover";
import { FavouriteButton, GameMeta } from "./games";

/**
 * The game's own colour and picture. The picture stands at the end side and fades into the colour, so the words never lie on it.
 * On phones it stands above the words. A game that has a wide campaign drawing shows that one.
 */
export async function GameHeader({ game: g }: { game: Game }) {
  const [t, c, locale] = await Promise.all([getTranslations("game"), getTranslations("cover"), getLocale()]);
  const wide = CAMPAIGNS[g.artwork], multi = g.modes.includes("multiplayer");
  const quiet = "bg-black/40 text-white hover:bg-black/65";
  return (
    <section aria-labelledby="game" className="relative isolate flex min-h-[420px] flex-col justify-end overflow-hidden rounded-xl text-white md:min-h-[380px]" style={{ background: worldOf(g.artwork) }}>
      {wide ? <div className="absolute inset-x-0 top-0 -z-10 h-56 max-md:[mask-image:linear-gradient(#000_70%,transparent)] md:h-full"><CampaignArt art={wide} shape="hero" locale={locale} /></div>
        : <div className="absolute inset-x-0 top-0 -z-10 h-64 [mask-image:linear-gradient(#000_62%,transparent)] md:start-auto md:end-0 md:h-full md:w-[min(56%,480px)] md:[mask-image:linear-gradient(to_right,transparent,#0000001a_12%,#00000066_28%,#000_55%)] md:rtl:[mask-image:linear-gradient(to_left,transparent,#0000001a_12%,#00000066_28%,#000_55%)]"><CoverArt artwork={g.artwork} eager className="object-[50%_88%]" /></div>}
      <div className={cn("p-5 md:max-w-[60%] md:p-8", wide ? "pt-52" : "pt-60", "md:pt-8")}>
        <p className="mb-2 flex flex-wrap items-center gap-2 text-sm font-medium"><Link href={`/games?category=${g.category}`} className="underline-offset-4 hover:underline">{g.categoryName}</Link>{!g.playable && <span className="rounded-sm bg-black/75 px-2 py-0.5 text-[11px] font-semibold leading-4">{g.status === "maintenance" ? c("maintenance") : c("soon")}</span>}</p>
        <h1 id="game" className="text-[32px] font-bold leading-none tracking-[-.035em] md:text-[40px] rtl:leading-[1.2] rtl:tracking-normal">{g.name}</h1>
        <p className="mt-2.5 max-w-[46ch] text-[15px] font-medium leading-normal">{g.short}</p>
        <GameMeta game={g} className="mt-3.5 text-white" />
        {!g.playable && <p className="mt-3 max-w-[46ch] text-sm">{g.status === "maintenance" ? t("maintenance") : t("comingSoon")}</p>}
        <div className="mt-5 flex flex-wrap gap-2">
          {g.playable && <><Button asChild size="lg"><Link href={`/play/${g.slug}`}><Play className="fill-current" />{t("practise")}</Link></Button>{multi && <Button asChild size="lg" variant="secondary" className={quiet}><Link href={`/multiplayer?game=${g.id}`}><Swords />{t("playOthers")}</Link></Button>}</>}
          <FavouriteButton game={{ id: g.id, name: g.name }} labelled={!g.playable} className={cn(g.playable ? "size-12" : "h-12", quiet)} />
        </div>
      </div>
    </section>
  );
}
