import { Button } from "@lush/ui";
import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import type { Category, Game } from "@lush/types";
import { BotState } from "@/components/bot";
import { CoverGrid, CoverRail } from "@/components/cover";
import { GameFilters } from "@/components/game-filters";
import { PageHead } from "@/components/shell";
import { Link } from "@/i18n/routing";
import { toCover } from "@/lib/cover-game";
import { get } from "@/lib/server";

type Search = Promise<Record<string, string | undefined>>;
export async function generateMetadata(): Promise<Metadata> { const t = await getTranslations("games"); return { title: t("title"), description: t("lead") }; }
export default async function GamesPage({ searchParams }: { searchParams: Search }) {
  const q = await searchParams;
  const t = await getTranslations("games");
  const rails = q.view === "rows";
  const [list, categories, providers] = await Promise.all([
    get<{ items: Game[]; total: number; page: number; size: number }>("/games", { q: q.q, category: q.category, provider: q.provider, mode: q.mode, available: q.available, sort: q.sort, page: rails ? "1" : q.page, size: rails ? "48" : "24" }),
    get<Category[]>("/categories"), get<{ id: string; name: string }[]>("/providers"),
  ]);
  const cat = categories.find((c) => c.id === q.category);
  const pages = Math.ceil(list.total / list.size);
  const link = (page: number) => { const p = new URLSearchParams(Object.entries(q).filter((e): e is [string, string] => Boolean(e[1]))); if (page > 1) p.set("page", String(page)); else p.delete("page"); return `/lobby/games${p.size ? `?${p}` : ""}`; };
  return <>
    <PageHead title={cat?.name ?? (q.mode === "solo" ? t("soloTitle") : t("title"))} lead={q.mode === "solo" ? t("soloLead") : t("lead")} />
    <GameFilters categories={categories} providers={providers} total={list.total} />
    {list.items.length === 0 ? <BotState pose="search" title={q.q ? t("noneFor", { q: q.q }) : t("none")} action={<Button asChild size="sm" variant="secondary"><Link href="/lobby/games">{t("clear")}</Link></Button>}>{t("noneHint")}</BotState>
      : rails ? <div className="space-y-6.5">{categories.map((c) => <CoverRail key={c.id} title={c.name} href={`/lobby/games?category=${c.id}`} games={list.items.filter((g) => g.category === c.id || (g.alsoIn.includes(c.id) && !q.category)).map(toCover)} />)}</div>
        : <CoverGrid games={list.items.map(toCover)} />}
    {!rails && pages > 1 && <nav aria-label={t("pages")} className="mt-8 flex items-center justify-center gap-2">
      <Button asChild={list.page > 1} variant="secondary" size="sm" disabled={list.page <= 1}>{list.page > 1 ? <Link href={link(list.page - 1)}>{t("prev")}</Link> : t("prev")}</Button><span className="px-2 text-sm tabular text-muted">{t("pageOf", { page: list.page, pages })}</span><Button asChild={list.page < pages} variant="secondary" size="sm" disabled={list.page >= pages}>{list.page < pages ? <Link href={link(list.page + 1)}>{t("next")}</Link> : t("next")}</Button></nav>}
  </>;
}
