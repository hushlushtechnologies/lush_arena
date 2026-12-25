"use client";
import { Avatar, Badge, cn, Empty, Failure, Skeleton } from "@lush/ui";
import { Medal } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";
import { useErrorText, useGet } from "@/lib/api";
import { useFmt } from "@/lib/format";

export interface LeaderRow { rank: number; score: number; games: number; isDemo: boolean; id: string; username: string; displayName: string; avatar: string; country: string; me: boolean; rating: number | null }
export function Leaderboard({ params, limit, compact }: { params: Record<string, string | undefined>; limit?: number; compact?: boolean }) {
  const t = useTranslations("leaderboards");
  const f = useFmt();
  const text = useErrorText();
  const r = useGet<{ rows: LeaderRow[]; includesDemo: boolean }>("/leaderboards", params);
  if (r.isPending) return <div className="space-y-2" aria-busy>{Array.from({ length: limit ?? 8 }, (_, i) => <Skeleton key={i} className="h-12" />)}</div>;
  if (r.isError) return <Failure title={t("failed")} message={text(r.error)} retry={() => r.refetch()} retryLabel={t("retry")} />;
  const rows = limit ? r.data.rows.filter((x) => x.rank <= limit || x.me).slice(0, limit + 1) : r.data.rows;
  if (!rows.length) return <Empty icon={Medal} title={t("empty")}>{t("emptyHint")}</Empty>;
  const rated = rows.some((x) => x.rating !== null);
  return <>
    <table className="w-full text-sm">
      <caption className="sr-only">{t("title")}</caption>
      <thead className={compact ? "sr-only" : ""}><tr className="border-b text-[13px] text-muted"><th scope="col" className="w-14 py-2 text-center font-medium">{t("rank")}</th><th scope="col" className="py-2 ps-3 text-start font-medium">{t("player")}</th>{!compact && <><th scope="col" className="hidden px-4 py-2 text-start font-medium md:table-cell">{t("country")}</th><th scope="col" className="hidden px-4 py-2 text-end font-medium sm:table-cell">{t("gamesPlayed")}</th>{rated && <th scope="col" className="hidden px-4 py-2 text-end font-medium sm:table-cell">{t("rating")}</th>}</>}<th scope="col" className="py-2 pe-3 text-end font-medium">{t("score")}</th></tr></thead>
      <tbody>{rows.map((x) => (
        <tr key={x.id} className={cn("border-b last:border-0", x.me && "bg-accent-soft")}>
          <td className="px-1 py-2 text-center"><span className={cn("inline-grid size-8 place-items-center rounded-md font-display font-semibold tabular", x.rank === 1 ? "gold-fill" : x.rank <= 3 ? "border border-accent-line text-accent" : "text-muted")}>{x.rank}</span></td>
          <td className="w-full max-w-0 py-2 pe-2 ps-3"><Link href={`/player/${x.username}`} className="flex min-h-10 items-center gap-3 hover:text-accent"><Avatar crest={x.avatar} name="" className="size-8" /><span className="truncate font-medium">{x.displayName}</span>{x.me && <Badge tone="accent">{t("you")}</Badge>}{x.isDemo && !compact && <Badge>{t("demo")}</Badge>}</Link></td>
          {!compact && <><td className="hidden whitespace-nowrap px-4 py-2 text-muted md:table-cell">{f.country(x.country)}</td><td className="hidden px-4 py-2 text-end tabular text-muted sm:table-cell">{f.num(x.games)}</td>{rated && <td className="hidden px-4 py-2 text-end tabular text-muted sm:table-cell">{x.rating === null ? "–" : f.num(x.rating)}</td>}</>}
          <td className="py-2 pe-3 text-end font-display text-base font-semibold tabular">{f.num(x.score)}</td>
        </tr>))}</tbody>
    </table>
    {r.data.includesDemo && <p className="mt-3 text-xs text-muted">{t("demoNote")}</p>}
  </>;
}
