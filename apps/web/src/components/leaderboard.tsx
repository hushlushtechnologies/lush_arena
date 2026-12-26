"use client";
import { Avatar, Badge, cn, Skeleton } from "@lush/ui";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";
import { useErrorText, useGet } from "@/lib/api";
import { useFmt } from "@/lib/format";
import { BotFailure, BotState } from "./bot";

export interface LeaderRow { rank: number; score: number; games: number; isDemo: boolean; id: string; username: string; displayName: string; avatar: string; country: string; me: boolean; rating: number | null }
/** The first three on their steps. The table below repeats them, so this is a picture for the eye and hidden from screen readers. */
function Podium({ rows }: { rows: LeaderRow[] }) {
  const f = useFmt();
  const step = [{ i: 1, h: "h-16 md:h-20", tone: "bg-elevated text-ink" }, { i: 0, h: "h-24 md:h-28", tone: "gold-fill" }, { i: 2, h: "h-11 md:h-14", tone: "bg-elevated text-ink" }];
  return (
    <div aria-hidden className="mx-auto mb-5 grid max-w-xl grid-cols-3 items-end gap-2 pt-3">{step.map(({ i, h, tone }) => { const x = rows[i]!; return (
      <div key={x.id} className="grid min-w-0 justify-items-center gap-1.5 text-center"><Avatar crest={x.avatar} name="" className={cn(i === 0 ? "size-16 md:size-20" : "size-12 md:size-14", "rounded-full")} /><span className="w-full truncate text-sm font-semibold">{x.displayName}</span><span className="-mt-1 text-[13px] text-muted tabular">{f.num(x.score)}</span><span className={cn("grid w-full place-items-center rounded-t-lg font-display text-2xl font-bold tabular", h, tone)}>{x.rank}</span></div>); })}</div>
  );
}
export function Leaderboard({ params, limit, compact }: { params: Record<string, string | undefined>; limit?: number; compact?: boolean }) {
  const t = useTranslations("leaderboards");
  const f = useFmt();
  const text = useErrorText();
  const r = useGet<{ rows: LeaderRow[]; includesDemo: boolean }>("/leaderboards", params);
  if (r.isPending) return <div className="space-y-2" aria-busy>{Array.from({ length: limit ?? 8 }, (_, i) => <Skeleton key={i} className="h-12" />)}</div>;
  if (r.isError) return <BotFailure bare small={compact} title={t("failed")} message={text(r.error)} retry={() => r.refetch()} retryLabel={t("retry")} />;
  const rows = limit ? r.data.rows.filter((x) => x.rank <= limit || x.me).slice(0, limit + 1) : r.data.rows;
  if (!rows.length) return <BotState bare small={compact} pose="point" title={t("empty")}>{t("emptyHint")}</BotState>;
  const rated = rows.some((x) => x.rating !== null);
  return <>
    {!compact && rows.length >= 3 && rows[2]!.rank === 3 && <Podium rows={rows} />}
    <table className="w-full text-sm">
      <caption className="sr-only">{t("title")}</caption>
      <thead className={compact ? "sr-only" : ""}><tr className="border-b text-[13px] text-muted"><th scope="col" className="w-14 py-2 text-center font-medium">{t("rank")}</th><th scope="col" className="py-2 ps-3 text-start font-medium">{t("player")}</th>{!compact && <><th scope="col" className="hidden px-4 py-2 text-start font-medium md:table-cell">{t("country")}</th><th scope="col" className="hidden px-4 py-2 text-end font-medium sm:table-cell">{t("gamesPlayed")}</th>{rated && <th scope="col" className="hidden px-4 py-2 text-end font-medium sm:table-cell">{t("rating")}</th>}</>}<th scope="col" className="py-2 pe-3 text-end font-medium">{t("score")}</th></tr></thead>
      <tbody>{rows.map((x) => (
        <tr key={x.id} className={cn(!compact && "border-b last:border-0", x.me && "bg-accent-soft")}>
          <td className={cn("px-1 text-center", compact ? "py-1" : "py-2")}><span className={cn("inline-grid size-8 place-items-center rounded-md font-display font-semibold tabular", x.rank === 1 ? "gold-fill" : x.rank <= 3 ? "bg-elevated text-accent" : "text-muted")}>{x.rank}</span></td>
          <td className={cn("w-full max-w-0 pe-2 ps-3", compact ? "py-1" : "py-2")}><Link href={`/player/${x.username}`} className="flex min-h-10 items-center gap-3 hover:text-accent"><Avatar crest={x.avatar} name="" className="size-8" /><span className="truncate font-medium">{x.displayName}</span>{x.me && <Badge tone="accent">{t("you")}</Badge>}{x.isDemo && !compact && <Badge>{t("demo")}</Badge>}</Link></td>
          {!compact && <><td className="hidden whitespace-nowrap px-4 py-2 text-muted md:table-cell">{f.country(x.country)}</td><td className="hidden px-4 py-2 text-end tabular text-muted sm:table-cell">{f.num(x.games)}</td>{rated && <td className="hidden px-4 py-2 text-end tabular text-muted sm:table-cell">{x.rating === null ? "–" : f.num(x.rating)}</td>}</>}
          <td className="py-2 pe-3 text-end font-display text-base font-semibold tabular">{f.num(x.score)}</td>
        </tr>))}</tbody>
    </table>
    {r.data.includesDemo && <p className="mt-3 text-xs text-muted">{t(compact ? "demoIncluded" : "demoNote")}</p>}
  </>;
}
