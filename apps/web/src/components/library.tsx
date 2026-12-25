"use client";
import { Button, Empty, Failure, Skeleton } from "@lush/ui";
import { Clock, Heart } from "lucide-react";
import { useTranslations } from "next-intl";
import type { Game } from "@lush/types";
import { Link } from "@/i18n/routing";
import { useErrorText, useGet, useMe } from "@/lib/api";
import { GameCard } from "./games";
import { NeedsAccount } from "./shell";
import { Ago } from "./text";
const Loading = () => <div aria-busy className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="aspect-[4/3]" />)}</div>;
const GRID = "grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 xl:grid-cols-4 2xl:grid-cols-5";
export const Favourites = () => <NeedsAccount><FavouritesIn /></NeedsAccount>;
function FavouritesIn() {
  const t = useTranslations("favourites");
  const c = useTranslations("common");
  const text = useErrorText();
  const ids = useMe()!.favourites;
  const r = useGet<{ items: Game[] }>(ids.length ? "/games" : null, { ids: [...ids].sort().join(","), size: 48 });
  if (!ids.length) return <Empty icon={Heart} title={t("empty")} action={<Button asChild size="sm"><Link href="/games">{t("cta")}</Link></Button>}>{t("emptyHint")}</Empty>;
  if (r.isError) return <Failure title={c("failed")} message={text(r.error)} retry={() => r.refetch()} retryLabel={c("retry")} />;
  if (!r.data) return <Loading />;
  return <ul className={GRID}>{r.data.items.map((g) => <li key={g.id}><GameCard game={g} /></li>)}</ul>;
}
export const Recent = () => <NeedsAccount><RecentIn /></NeedsAccount>;
function RecentIn() {
  const t = useTranslations("recent");
  const c = useTranslations("common");
  const text = useErrorText();
  const r = useGet<(Game & { playedAt: string })[]>("/recent");
  if (r.isError) return <Failure title={c("failed")} message={text(r.error)} retry={() => r.refetch()} retryLabel={c("retry")} />;
  if (!r.data) return <Loading />;
  if (!r.data.length) return <Empty icon={Clock} title={t("empty")} action={<Button asChild size="sm"><Link href="/games?available=1">{t("cta")}</Link></Button>}>{t("emptyHint")}</Empty>;
  return <ul className={GRID}>{r.data.map((g) => <li key={g.id}><GameCard game={g} /><p className="text-[13px] text-muted">{t("played")} <Ago at={g.playedAt} /></p></li>)}</ul>;
}
