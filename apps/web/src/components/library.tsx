"use client";
import { Button, Skeleton } from "@lush/ui";
import { useTranslations } from "next-intl";
import type { Game } from "@lush/types";
import { Link } from "@/i18n/routing";
import { useErrorText, useGet, useMe } from "@/lib/api";
import { toCover } from "@/lib/cover-game";
import { BotFailure, BotState } from "./bot";
import { CoverGrid, GameCover } from "./cover";
import { COVER_GRID } from "./cover-grid";
import { NeedsAccount } from "./shell";
import { Ago } from "./text";
const Loading = () => <div aria-busy className={COVER_GRID}>{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="aspect-square rounded-xl" />)}</div>;
export const Favourites = () => <NeedsAccount><FavouritesIn /></NeedsAccount>;
function FavouritesIn() {
  const t = useTranslations("favourites");
  const c = useTranslations("common");
  const text = useErrorText();
  const ids = useMe()!.favourites;
  const r = useGet<{ items: Game[] }>(ids.length ? "/games" : null, { ids: [...ids].sort().join(","), size: 48 }, { placeholderData: (p) => p });
  if (!ids.length) return <BotState pose="search" title={t("empty")} action={<Button asChild size="sm"><Link href="/lobby/games">{t("cta")}</Link></Button>}>{t("emptyHint")}</BotState>;
  if (r.isError) return <BotFailure title={c("failed")} message={text(r.error)} retry={() => r.refetch()} retryLabel={c("retry")} />;
  if (!r.data) return <Loading />;
  // A game whose heart was just taken away leaves at once, before the new list arrives.
  return <CoverGrid games={r.data.items.filter((g) => ids.includes(g.id)).map(toCover)} />;
}
export const Recent = () => <NeedsAccount><RecentIn /></NeedsAccount>;
function RecentIn() {
  const t = useTranslations("recent");
  const c = useTranslations("common");
  const text = useErrorText();
  const r = useGet<(Game & { playedAt: string })[]>("/recent");
  if (r.isError) return <BotFailure title={c("failed")} message={text(r.error)} retry={() => r.refetch()} retryLabel={c("retry")} />;
  if (!r.data) return <Loading />;
  if (!r.data.length) return <BotState pose="play" title={t("empty")} action={<Button asChild size="sm"><Link href="/lobby/games?available=1">{t("cta")}</Link></Button>}>{t("emptyHint")}</BotState>;
  return <ul className={COVER_GRID}>{r.data.map((g) => <li key={g.id}><GameCover game={toCover(g)} eager /><p className="text-xs text-muted max-md:text-[11px]">{t("played")} <Ago at={g.playedAt} /></p></li>)}</ul>;
}
