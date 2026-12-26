"use client";
import { Avatar, Badge, Button, buttonVariants, cn, Select, Skeleton } from "@lush/ui";
import { Ban, ChartLine, Flag, Pencil, UserMinus, UserPlus } from "lucide-react";
import { useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import { useState } from "react";
import type { PlayerCard } from "@lush/types";
import { Link, useRouter } from "@/i18n/routing";
import { api, useAct, useGet, useMe } from "@/lib/api";
import { worldOf } from "@/lib/art";
import { useFmt } from "@/lib/format";
import { iconOf } from "@/lib/icons";
import { Bot, BotState } from "./bot";
import { CoverArt, CoverThumb } from "./cover";
import { Pager } from "./pager";
import { Figure, Panel, PanelHead } from "./panel";
import { ReportDialog } from "./report";
import { Ago, Day } from "./text";
const Trend = dynamic(() => import("./trend"), { ssr: false, loading: () => <Skeleton className="h-72 rounded-xl" /> });

export interface PlayerData extends PlayerCard {
  createdAt: string | null; self: boolean; friend: boolean; plan: string; hidden?: boolean;
  stats?: { gameId: string; gameName: string; slug: string; artwork: string; played: number; wins: number; losses: number; draws: number; best: number; rating: number; average: number }[];
  achievements?: { id: string; name: string; icon: string; earnedAt: string }[]; totals?: { played: number; wins: number; losses: number; draws: number }; trend?: { gameId: string; score: number; createdAt: string }[] | null;
}
/** A player's page wears the colour and the picture of the game they play most. */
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
  const most = p.stats?.length ? [...p.stats].sort((a, b) => b.played - a.played)[0]! : null;
  const quiet = "bg-black/45 text-white hover:bg-black/70", tag = "inline-flex items-center gap-1.5 rounded-sm bg-black/55 px-2 py-0.5 text-xs font-medium leading-5", gold = "gold-fill rounded-sm px-2 py-0.5 text-xs font-semibold leading-5";
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3 md:gap-4">
      <section aria-labelledby="player" className="relative isolate flex min-h-52 items-end overflow-hidden rounded-xl text-white md:min-h-60" style={{ background: most ? worldOf(most.artwork) : "#2a2010" }}>
        <div aria-hidden className="absolute inset-y-0 end-0 -z-10 w-[62%] [mask-image:linear-gradient(to_right,transparent,#000_70%)] md:w-[min(48%,460px)] rtl:[mask-image:linear-gradient(to_left,transparent,#000_70%)]">{most ? <CoverArt artwork={most.artwork} eager className="object-[50%_82%]" /> : <Bot pose="wave" eager className="absolute bottom-0 end-[12%] w-44 md:w-52" />}</div>
        <span aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-black/65 via-black/25 to-transparent max-md:from-black/80 max-md:via-black/70" />
        <div className="flex w-full flex-wrap items-end gap-x-4 gap-y-3.5 p-4 md:gap-x-5 md:p-7">
          <Avatar crest={p.avatar} name="" className="size-20 shrink-0 rounded-full ring-3 ring-[#d4af37] md:size-24 [&>svg]:rounded-full" />
          <div className="min-w-0 flex-1 basis-52"><h1 id="player" className="truncate text-[28px] font-bold leading-tight tracking-[-.02em] md:text-[36px] rtl:tracking-normal">{p.displayName}</h1><p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm font-medium"><bdi>@{p.username}</bdi>{p.country && <span>{f.country(p.country)}</span>}{p.createdAt && <span>{t("since")} <Day at={p.createdAt} /></span>}</p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">{p.badge === "elite" ? <span className={gold}>Elite</span> : p.plan === "plus" && <span className={gold}>Plus</span>}<span className={tag}><span className={cn("size-1.5 rounded-full", p.online ? "bg-[#4ade80]" : "bg-[#b9b2a0]")} />{p.online ? t("online") : t("offline")}</span>{p.isDemo && <span className={tag}>{t("demo")}</span>}</div></div>
          <div className="flex flex-wrap gap-2">{p.self ? <Link href="/settings" className={cn(buttonVariants({ variant: "secondary" }), quiet)}><Pencil />{t("edit")}</Link> : me && <>
            {p.friend ? <Button variant="secondary" className={quiet} loading={remove.isPending} onClick={() => remove.mutate()}><UserMinus />{t("remove")}</Button> : <Button loading={add.isPending} onClick={() => add.mutate()}><UserPlus />{t("add")}</Button>}
            <Button variant="secondary" size="icon" className={quiet} aria-label={t("block")} onClick={() => block.mutate()}><Ban /></Button><ReportDialog username={p.username} trigger={<Button variant="secondary" size="icon" className={quiet} aria-label={t("report")}><Flag /></Button>} /></>}</div>
        </div>
      </section>
      {p.hidden ? <BotState pose="stand" title={t("private")} heading="h2">{t("privateHint")}</BotState> : <>
        {tot && <Panel><dl className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-4">{([["played", f.num(tot.played)], ["wins", f.num(tot.wins)], ["winRate", decided ? `${Math.round((tot.wins / decided) * 100)}%` : "–"], ["badges", f.num(p.achievements?.length ?? 0)]] as const).map(([k, v]) => <Figure key={k} label={t(k)}>{v}</Figure>)}</dl></Panel>}
        <div className="grid items-start gap-3 md:gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 md:gap-4">
            {!p.stats?.length ? <BotState small pose="play" title={t("noStats")} heading="h2" action={p.self && <Button asChild size="sm"><Link href="/games?available=1">{t("playOwn")}</Link></Button>}>{p.self ? t("noStatsSelf") : undefined}</BotState>
              : <Panel aria-labelledby="records" className="px-1 md:px-2"><PanelHead id="records" title={t("records")} className="px-3" /><table className="w-full text-sm"><thead><tr className="border-b text-[13px] text-muted"><th scope="col" className="px-3 py-2 text-start font-medium">{t("game")}</th>{(["best", "average", "times", "rating"] as const).map((k) => <th key={k} scope="col" className={cn("px-2 py-2 text-end font-medium md:px-3", (k === "average" || k === "rating") && "max-sm:hidden")}>{t(k)}</th>)}</tr></thead><tbody>{p.stats.map((s) => <tr key={s.gameId} className="border-b last:border-0"><td className="px-3 py-2"><Link href={`/games/${s.slug}`} className="flex items-center gap-3 font-medium hover:text-accent"><CoverThumb artwork={s.artwork} className="w-11" />{s.gameName}</Link></td><td className="px-2 text-end font-display text-base font-semibold tabular md:px-3">{f.num(s.best)}</td><td className="px-3 text-end tabular text-muted max-sm:hidden">{f.num(s.average)}</td><td className="px-2 text-end tabular text-muted md:px-3">{f.num(s.played)}</td><td className="px-3 text-end tabular text-muted max-sm:hidden">{f.num(s.rating)}</td></tr>)}</tbody></table></Panel>}
            {p.self && (p.trend ? <Trend rows={p.trend} games={p.stats ?? []} /> : <Panel className="flex flex-wrap items-center gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-lg bg-elevated text-accent"><ChartLine className="size-5" aria-hidden /></span><div className="min-w-0 flex-1 basis-52"><h2 className="text-base">{t("trend")}</h2><p className="text-sm text-muted">{t("trendLocked")}</p></div><Button asChild size="sm" variant="secondary"><Link href="/membership">{t("seePlus")}</Link></Button></Panel>)}
            {p.self && <History games={p.stats ?? []} />}
          </div>
          <Panel aria-labelledby="badges"><PanelHead id="badges" title={t("badges")}>{p.self && <Link href="/achievements" className="inline-flex min-h-6 items-center text-[13px] font-medium text-muted hover:text-accent">{t("seeAll")}</Link>}</PanelHead>{!p.achievements?.length ? <p className="text-sm text-muted">{p.self ? t("noBadgesSelf") : t("noBadges")}</p> : <ul className="grid grid-cols-2 gap-x-2 gap-y-3 lg:grid-cols-1 xl:grid-cols-2">{p.achievements.map((a) => { const I = iconOf(a.icon); return <li key={a.id} className="flex items-center gap-2.5"><span className="gold-fill grid size-10 shrink-0 place-items-center rounded-lg"><I className="size-5" strokeWidth={1.6} aria-hidden /></span><span className="min-w-0 text-sm font-medium leading-tight">{a.name}</span></li>; })}</ul>}</Panel>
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
  return <Panel><div className="mb-3 flex flex-wrap items-center gap-2"><h2 className="me-auto text-lg">{t("history")}</h2><Select aria-label={t("game")} className="w-40" value={game} onChange={(e) => { setGame(e.target.value); setPage(1); }}><option value="">{t("allGames")}</option>{games.map((g) => <option key={g.gameId} value={g.gameId}>{g.gameName}</option>)}</Select><Select aria-label={t("mode")} className="w-36" value={mode} onChange={(e) => { setMode(e.target.value); setPage(1); }}><option value="">{t("allModes")}</option><option value="solo">{t("solo")}</option><option value="multiplayer">{t("multiplayer")}</option></Select></div>
    {!r.data ? <Skeleton className="h-48" /> : r.data.items.length === 0 ? <p className="py-6 text-center text-sm text-muted">{t("noHistory")}</p> : <ul className="divide-y">{r.data.items.map((m) => <li key={m.id} className="flex items-center gap-3 py-2.5 text-sm"><div className="min-w-0 flex-1"><Link href={`/games/${m.slug}`} className="font-medium hover:text-accent">{m.gameName}</Link><p className="truncate text-[13px] text-muted">{m.mode === "solo" ? t("solo") : m.opponents.length ? t("against", { names: m.opponents.join(", ") }) : t("multiplayer")} · <Ago at={m.createdAt} /></p></div>{m.outcome && m.mode === "multiplayer" && <Badge tone={m.outcome === "win" ? "ok" : m.outcome === "draw" ? "neutral" : "bad"}>{t(`outcome.${m.outcome as "win"}`)}</Badge>}<span className="w-16 text-end font-display text-base font-semibold tabular">{f.num(m.score)}</span></li>)}</ul>}
    {r.data && <Pager page={page} size={r.data.size} total={r.data.total} onPage={setPage} />}</Panel>;
}
