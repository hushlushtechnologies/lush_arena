import { Button, cn } from "@lush/ui";
import { Flag } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { Game } from "@lush/types";
import { CoverRail } from "@/components/cover";
import { GameHeader } from "@/components/game-header";
import { Leaderboard } from "@/components/leaderboard";
import { Figure, Panel, PanelHead } from "@/components/panel";
import { Sponsor } from "@/components/sponsor";
import { Day, Num } from "@/components/text";
import { Link } from "@/i18n/routing";
import { toCover } from "@/lib/cover-game";
import { get } from "@/lib/server";

interface Detail { game: Game; related: Game[]; mine: { played: number; wins: number; losses: number; draws: number; best: number; rating: number; average: number } | null; versions: { version: string; notes: string; releasedAt: string }[] }
type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const { game } = await get<Detail>(`/games/${(await params).slug}`); return { title: game.name, description: game.short }; }
export default async function GamePage({ params }: P) {
  const { slug } = await params;
  const [t, p, d] = await Promise.all([getTranslations("game"), getTranslations("games"), get<Detail>(`/games/${slug}`)]);
  const { game: g, mine } = d;
  const facts: [string, React.ReactNode][] = [
    [t("difficulty"), p(g.difficulty)], [t("developer"), g.developer], [t("provider"), g.providerName], [t("modes"), g.modes.map((m) => p(m as "solo")).join(t("comma"))], [t("devices"), g.devices.map((x) => t(`device.${x}` as never)).join(t("comma"))],
    [t("release"), g.releaseDate ? <Day key="r" at={g.releaseDate} /> : t("notSet")], [t("version"), <bdi key="v">{g.version}</bdi>],
  ];
  const figures = mine && mine.played > 0 ? [["best", mine.best], ["average", mine.average], ["played", mine.played], ...(g.modes.includes("multiplayer") ? [["wins", mine.wins], ["losses", mine.losses], ["rating", mine.rating]] : [])] as [string, number][] : null;
  const steps = g.instructions.split("\n").filter(Boolean);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 md:gap-6.5">
      <div className={cn("grid grid-cols-[minmax(0,1fr)] gap-2 md:gap-3", g.playable && "wide:grid-cols-[minmax(0,1fr)_348px]")}>
        <GameHeader game={g} />
        {g.playable && <Panel aria-labelledby="board"><PanelHead id="board" title={t("board")}><Button asChild variant="ghost" size="sm" className="-me-3"><Link href={`/leaderboards?game=${g.id}`}>{t("fullBoard")}</Link></Button></PanelHead><Leaderboard params={{ game: g.id }} limit={5} compact /></Panel>}
      </div>
      <div className="grid items-start gap-2 md:gap-3 lg:grid-cols-[minmax(0,1fr)_348px]">
        <Panel className="space-y-7 md:p-7">
          <div><h2 className="mb-2 text-lg">{t("about")}</h2><p className="max-w-[66ch] text-ink/85">{g.description}</p></div>
          {steps.length > 0 && <div><h2 className="mb-3 text-lg">{t("how")}</h2><ol className="max-w-[66ch] space-y-2.5">{steps.map((l, i) => <li key={l} className="flex gap-3"><span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-sm bg-elevated font-display text-[13px] font-semibold text-accent tabular">{i + 1}</span>{l}</li>)}</ol></div>}
          {g.accessibility && <div><h2 className="mb-2 text-lg">{t("accessibility")}</h2><p className="max-w-[66ch] text-ink/85">{g.accessibility}</p></div>}
        </Panel>
        <div className="grid gap-2 md:gap-3">
          {figures && <Panel><h2 className="mb-3 text-lg">{t("mine")}</h2><dl className="grid grid-cols-3 gap-x-3 gap-y-4">{figures.map(([k, v]) => <Figure key={k} label={t(k as "best")}><Num v={v} /></Figure>)}</dl></Panel>}
          <Panel><h2 className="mb-1 text-lg">{t("facts")}</h2><dl className="text-sm">{facts.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-1.5"><dt className="text-muted">{k}</dt><dd className="text-end font-medium">{v}</dd></div>)}</dl>
            <p className="mt-3 text-[13px] text-muted">{t(["tower-clash", "basket-clash", "block-battle"].includes(g.id) ? "requirementsCanvas" : "requirementsBody")}</p>
            <Button asChild variant="link" size="sm" className="mt-2"><Link href={`/help?category=technical&subject=${encodeURIComponent(t("issueSubject", { name: g.name }))}#new`}><Flag />{t("report")}</Link></Button></Panel>
        </div>
      </div>
      <Sponsor placement="game" />
      <CoverRail title={t("related")} games={d.related.map(toCover)} />
    </div>
  );
}
