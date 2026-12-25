"use client";
import { Avatar, Badge, Button, buttonVariants, Card, cn, Empty, Select, Skeleton } from "@lush/ui";
import { Ban, Flag, Lock, Pencil, UserMinus, UserPlus } from "lucide-react";
import { useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import { useState } from "react";
import type { PlayerCard } from "@lush/types";
import { Link, useRouter } from "@/i18n/routing";
import { api, useAct, useGet, useMe } from "@/lib/api";
import { useFmt } from "@/lib/format";
import { iconOf } from "@/lib/icons";
import { GameThumb } from "./games";
import { Pager } from "./pager";
import { ReportDialog } from "./report";
import { Ago, Day } from "./text";
const Trend = dynamic(() => import("./trend"), { ssr: false, loading: () => <Skeleton className="h-56" /> });

export interface PlayerData extends PlayerCard {
  createdAt: string | null; self: boolean; friend: boolean; plan: string; hidden?: boolean;
  stats?: { gameId: string; gameName: string; slug: string; artwork: string; played: number; wins: number; losses: number; draws: number; best: number; rating: number; average: number }[];
  achievements?: { id: string; name: string; icon: string; earnedAt: string }[]; totals?: { played: number; wins: number; losses: number; draws: number }; trend?: { gameId: string; score: number; createdAt: string }[] | null;
}
export function PlayerView({ data: p }: { data: PlayerData }) {
  const t = useTranslations("player");
  const f = useFmt();
  const me = useMe();
  const router = useRouter();
  const done = () => router.refresh();
  const add = useAct(() => api(`/social/requests/${p.username}`, { body: {} }), { done: t("requested"), onDone: done });
  const remove = useAct(() => api(`/social/friends/${p.id}`, { method: "DELETE" }), { done: t("removed"), onDone: done });
  const block = useAct(() => api(`/social/blocks/${p.id}`, { method: "PUT" }), { done: t("blocked"), onDone: () => router.push("/friends") });
  const tot = p.totals;
  const decided = tot ? tot.wins + tot.losses + tot.draws : 0;
  return (
    <div className="space-y-8">
      <section className="flex flex-wrap items-center gap-5 rounded-xl border border-[#d4af3740] bg-lacquer p-6 text-[#faf9f6] sm:p-8">
        <Avatar crest={p.avatar} name="" className="size-20 sm:size-24 [&_svg]:rounded-lg [&_svg]:ring-1 [&_svg]:ring-[#d4af3766]" />
        <div className="min-w-0 flex-1 basis-52"><h1 className="truncate text-3xl sm:text-4xl">{p.displayName}</h1><p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[#d8d3c6]"><bdi>@{p.username}</bdi>{p.country && <span>{f.country(p.country)}</span>}{p.createdAt && <span>{t("since")} <Day at={p.createdAt} /></span>}</p>
          <div className="mt-3 flex flex-wrap gap-2">{p.badge === "elite" && <Badge tone="gold">Elite</Badge>}{p.plan === "plus" && <Badge tone="lacquer" className="border border-[#d4af3766]">Plus</Badge>}<Badge tone="lacquer" className="border border-[#d4af3733]"><span className={cn("size-1.5 rounded-full", p.online ? "bg-[#4ade80]" : "bg-[#8a8371]")} />{p.online ? t("online") : t("offline")}</Badge>{p.isDemo && <Badge tone="lacquer" className="border border-[#d4af3733]">{t("demo")}</Badge>}</div></div>
        <div className="flex flex-wrap gap-2 max-sm:w-full [&_a]:border-[#d4af3766] [&_button]:border-[#d4af3766]">{p.self ? <Link href="/settings" className={cn(buttonVariants({ variant: "secondary" }), "bg-transparent text-[#faf9f6] hover:text-champagne")}><Pencil />{t("edit")}</Link> : me && <>
          {p.friend ? <Button variant="secondary" className="bg-transparent text-[#faf9f6]" loading={remove.isPending} onClick={() => remove.mutate()}><UserMinus />{t("remove")}</Button> : <Button loading={add.isPending} onClick={() => add.mutate()}><UserPlus />{t("add")}</Button>}
          <Button variant="secondary" size="icon" className="bg-transparent text-[#faf9f6]" aria-label={t("block")} onClick={() => block.mutate()}><Ban /></Button><ReportDialog username={p.username} trigger={<Button variant="secondary" size="icon" className="bg-transparent text-[#faf9f6]" aria-label={t("report")}><Flag /></Button>} /></>}</div>
      </section>
      {p.hidden ? <Empty icon={Lock} title={t("private")}>{t("privateHint")}</Empty> : <>
        {tot && <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-line sm:grid-cols-4">{([["played", f.num(tot.played)], ["wins", f.num(tot.wins)], ["winRate", decided ? `${Math.round((tot.wins / decided) * 100)}%` : "–"], ["badges", f.num(p.achievements?.length ?? 0)]] as const).map(([k, v]) => <div key={k} className="bg-card p-4"><dt className="text-[13px] text-muted">{t(k)}</dt><dd className="font-display text-2xl font-semibold tabular">{v}</dd></div>)}</dl>}
        <div className="grid items-start gap-8 lg:grid-cols-[1.6fr_1fr]">
          <div className="min-w-0 space-y-8">
            <section><h2 className="mb-3 text-xl">{t("records")}</h2>{!p.stats?.length ? <Empty title={t("noStats")}>{p.self ? t("noStatsSelf") : undefined}</Empty> : <Card className="overflow-x-auto"><table className="w-full min-w-[480px] text-sm"><thead><tr className="border-b text-[13px] text-muted"><th scope="col" className="px-4 py-2.5 text-start font-medium">{t("game")}</th>{(["best", "average", "played", "rating"] as const).map((k) => <th key={k} scope="col" className="px-4 py-2.5 text-end font-medium">{t(k)}</th>)}</tr></thead><tbody>{p.stats.map((s) => <tr key={s.gameId} className="border-b last:border-0"><td className="px-4 py-2.5"><Link href={`/games/${s.slug}`} className="flex items-center gap-3 font-medium hover:text-accent"><GameThumb id={s.artwork} className="w-12" />{s.gameName}</Link></td><td className="px-4 text-end font-display text-base font-semibold tabular">{f.num(s.best)}</td><td className="px-4 text-end tabular text-muted">{f.num(s.average)}</td><td className="px-4 text-end tabular text-muted">{f.num(s.played)}</td><td className="px-4 text-end tabular text-muted">{f.num(s.rating)}</td></tr>)}</tbody></table></Card>}</section>
            {p.self && (p.trend ? <Trend rows={p.trend} games={p.stats ?? []} /> : <Card className="flex flex-wrap items-center justify-between gap-3 border-dashed p-5"><div><h2 className="text-lg">{t("trend")}</h2><p className="text-sm text-muted">{t("trendLocked")}</p></div><Button asChild size="sm" variant="secondary"><Link href="/membership">{t("seePlus")}</Link></Button></Card>)}
            {p.self && <History games={p.stats ?? []} />}
          </div>
          <section><h2 className="mb-3 text-xl">{t("badges")}</h2>{!p.achievements?.length ? <p className="text-sm text-muted">{t("noBadges")}</p> : <ul className="grid grid-cols-2 gap-2">{p.achievements.map((a) => { const I = iconOf(a.icon); return <li key={a.id} className="flex items-center gap-2.5 rounded-lg border bg-card p-3"><span className="grid size-9 shrink-0 place-items-center rounded-md bg-lacquer text-champagne"><I className="size-5" strokeWidth={1.5} aria-hidden /></span><span className="min-w-0 text-sm font-medium leading-tight">{a.name}</span></li>; })}</ul>}</section>
        </div></>}
    </div>
  );
}
interface Match { id: string; gameId: string; gameName: string; slug: string; mode: "solo" | "multiplayer"; score: number; outcome: string | null; createdAt: string; opponents: string[] }
function History({ games }: { games: { gameId: string; gameName: string }[] }) {
  const t = useTranslations("player");
  const f = useFmt();
  const [page, setPage] = useState(1);
  const [game, setGame] = useState("");
  const [mode, setMode] = useState("");
  const r = useGet<{ items: Match[]; total: number; size: number }>("/account/matches", { page, game, mode });
  return <section><div className="mb-3 flex flex-wrap items-center gap-2"><h2 className="me-auto text-xl">{t("history")}</h2><Select aria-label={t("game")} className="w-40" value={game} onChange={(e) => { setGame(e.target.value); setPage(1); }}><option value="">{t("allGames")}</option>{games.map((g) => <option key={g.gameId} value={g.gameId}>{g.gameName}</option>)}</Select><Select aria-label={t("mode")} className="w-36" value={mode} onChange={(e) => { setMode(e.target.value); setPage(1); }}><option value="">{t("allModes")}</option><option value="solo">{t("solo")}</option><option value="multiplayer">{t("multiplayer")}</option></Select></div>
    {!r.data ? <Skeleton className="h-48" /> : r.data.items.length === 0 ? <Empty title={t("noHistory")} /> : <Card className="px-4"><ul className="divide-y">{r.data.items.map((m) => <li key={m.id} className="flex items-center gap-3 py-2.5 text-sm"><div className="min-w-0 flex-1"><Link href={`/games/${m.slug}`} className="font-medium hover:text-accent">{m.gameName}</Link><p className="truncate text-[13px] text-muted">{m.mode === "solo" ? t("solo") : m.opponents.length ? t("against", { names: m.opponents.join(", ") }) : t("multiplayer")} · <Ago at={m.createdAt} /></p></div>{m.outcome && m.mode === "multiplayer" && <Badge tone={m.outcome === "win" ? "ok" : m.outcome === "draw" ? "neutral" : "bad"}>{t(`outcome.${m.outcome as "win"}`)}</Badge>}<span className="w-16 text-end font-display text-base font-semibold tabular">{f.num(m.score)}</span></li>)}</ul></Card>}
    {r.data && <Pager page={page} size={r.data.size} total={r.data.total} onPage={setPage} />}</section>;
}
