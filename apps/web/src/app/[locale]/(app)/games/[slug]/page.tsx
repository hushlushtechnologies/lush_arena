import { Badge, Button, GameArt } from "@lush/ui";
import { Flag, Play, Swords, Wrench } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { Game } from "@lush/types";
import { FavouriteButton, GameMeta, GameRail } from "@/components/games";
import { Leaderboard } from "@/components/leaderboard";
import { Sponsor } from "@/components/sponsor";
import { Day, Num } from "@/components/text";
import { Link } from "@/i18n/routing";
import { get } from "@/lib/server";

interface Detail { game: Game; related: Game[]; mine: { played: number; wins: number; losses: number; draws: number; best: number; rating: number; average: number } | null; versions: { version: string; notes: string; releasedAt: string }[] }
type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const { game } = await get<Detail>(`/games/${(await params).slug}`); return { title: game.name, description: game.short }; }
export default async function GamePage({ params }: P) {
  const { slug } = await params;
  const [t, p, d] = await Promise.all([getTranslations("game"), getTranslations("games"), get<Detail>(`/games/${slug}`)]);
  const { game: g, mine } = d;
  const multi = g.modes.includes("multiplayer");
  const facts: [string, React.ReactNode][] = [
    [t("difficulty"), p(g.difficulty)], [t("developer"), g.developer], [t("provider"), g.providerName], [t("modes"), g.modes.map((m) => p(m as "solo")).join(t("comma"))], [t("devices"), g.devices.map((x) => t(`device.${x}` as never)).join(t("comma"))],
    [t("release"), g.releaseDate ? <Day key="r" at={g.releaseDate} /> : t("notSet")], [t("version"), <bdi key="v">{g.version}</bdi>],
  ];
  return (
    <div className="space-y-10">
      <section className="grid overflow-hidden rounded-xl border border-[#d4af3740] bg-lacquer text-[#faf9f6] lg:grid-cols-[1fr_1.1fr]">
        <div className="relative aspect-[4/3] lg:order-2 lg:aspect-auto lg:min-h-[400px]"><GameArt id={g.artwork} dim={!g.playable} className="absolute inset-0" /></div>
        <div className="flex flex-col justify-center p-6 sm:p-10">
          <div className="mb-3 flex flex-wrap gap-2"><Link href={`/games?category=${g.category}`} className="text-sm font-medium text-champagne underline-offset-4 hover:underline">{g.categoryName}</Link>{!g.playable && <Badge tone="lacquer" className="border border-[#d4af3766]">{g.status === "maintenance" ? p("maintenance") : p("soon")}</Badge>}</div>
          <h1 className="text-[clamp(2rem,1.4rem+2.4vw,3.4rem)] font-bold">{g.name}</h1><p className="mt-3 max-w-[48ch] text-lg text-[#d8d3c6]">{g.short}</p>
          <GameMeta game={g} className="mt-5 text-[#b9b2a0]" />
          <div className="mt-7 flex flex-wrap gap-2.5">
            {g.playable ? <><Button asChild size="lg"><Link href={`/play/${g.slug}`}><Play className="fill-current" />{t("practise")}</Link></Button>{multi && <Button asChild size="lg" variant="secondary" className="border-[#d4af3766] bg-transparent text-[#faf9f6] hover:border-champagne hover:text-champagne"><Link href={`/multiplayer?game=${g.id}`}><Swords />{t("playOthers")}</Link></Button>}</>
              : <p className="w-full max-w-[48ch] text-[#d8d3c6]">{g.status === "maintenance" ? t("maintenance") : t("comingSoon")}</p>}
            <FavouriteButton game={g} labelled className="h-12 border-[#d4af3766] bg-transparent text-[#faf9f6] hover:border-champagne hover:text-champagne" />
          </div>
        </div>
      </section>
      <div className="grid gap-10 lg:grid-cols-[1.5fr_1fr]">
        <div className="min-w-0 space-y-9">
          <section><h2 className="mb-3 text-xl">{t("about")}</h2><p className="max-w-[66ch] text-ink/85">{g.description}</p></section>
          {g.instructions && <section><h2 className="mb-3 text-xl">{t("how")}</h2><ol className="max-w-[66ch] space-y-2.5">{g.instructions.split("\n").filter(Boolean).map((l, i) => <li key={l} className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-sm bg-accent-soft font-display text-[13px] font-semibold text-accent tabular">{i + 1}</span>{l}</li>)}</ol></section>}
          {g.playable && <section><div className="mb-2 flex items-center justify-between"><h2 className="text-xl">{t("board")}</h2><Button asChild variant="ghost" size="sm"><Link href={`/leaderboards?game=${g.id}`}>{t("fullBoard")}</Link></Button></div><Leaderboard params={{ game: g.id }} limit={5} compact /></section>}
        </div>
        <aside className="space-y-6">
          {mine && mine.played > 0 && <section className="rounded-lg border bg-card p-5"><h2 className="mb-3 text-lg">{t("mine")}</h2><dl className="grid grid-cols-3 gap-y-4">{([["best", mine.best], ["average", mine.average], ["played", mine.played], ...(multi ? [["wins", mine.wins], ["losses", mine.losses], ["rating", mine.rating]] as const : [])] as [string, number][]).map(([k, v]) => <div key={k}><dt className="text-[13px] text-muted">{t(k as "best")}</dt><dd className="font-display text-xl font-semibold tabular"><Num v={v} /></dd></div>)}</dl></section>}
          <section className="rounded-lg border bg-card p-5"><h2 className="mb-2 text-lg">{t("facts")}</h2><dl className="divide-y text-sm">{facts.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2.5"><dt className="text-muted">{k}</dt><dd className="text-end font-medium">{v}</dd></div>)}</dl></section>
          <section className="rounded-lg border bg-card p-5 text-sm"><h2 className="mb-2 flex items-center gap-2 text-lg"><Wrench className="size-4 text-accent" aria-hidden />{t("requirements")}</h2><p className="text-muted">{t(["tower-clash", "basket-clash", "block-battle"].includes(g.id) ? "requirementsCanvas" : "requirementsBody")}</p>{g.accessibility && <><h3 className="mb-1 mt-4 text-base">{t("accessibility")}</h3><p className="text-muted">{g.accessibility}</p></>}
            <Button asChild variant="link" size="sm" className="mt-4"><Link href={`/help?category=technical&subject=${encodeURIComponent(t("issueSubject", { name: g.name }))}#new`}><Flag />{t("report")}</Link></Button></section>
        </aside>
      </div>
      <Sponsor placement="game" />
      <GameRail title={t("related")} games={d.related} />
    </div>
  );
}
