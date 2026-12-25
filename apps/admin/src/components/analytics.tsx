"use client";
import { Button, Card } from "@lush/ui";
import Link from "next/link";
import { useCan, useGet } from "@/lib/api";
import { aed, num, shortDay } from "@/lib/format";
import { ChartCard, DemoTag, Loadable, RangeBar, Stats, useRange, type Row } from "./charts";
import { Head } from "./shell";

type Meta = { from: string; to: string; includesDemo: boolean };
type N = Record<string, number>;
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "–");
const day = { x: "day", fx: shortDay, full: num } as const;

export function Dashboard() {
  const range = useRange();
  const can = useCan();
  const q = useGet<{ meta: Meta; totals: N; series: Row[]; games: Row[]; tickets: { open: number; total: number; hours: number | null } }>("/analytics/overview", range, { placeholderData: (p) => p, refetchInterval: 60_000 });
  return <><Head title="Executive dashboard" lead="People, play and support at a glance. Money figures come from sandbox memberships and are never mixed with points.">{q.data && <DemoTag on={q.data.meta.includesDemo} />}</Head><RangeBar />
    <Loadable q={q}>{({ totals: t, series, games, tickets }) => <>
      <Stats items={[{ label: "Accounts", value: num(t.users), note: `${num(t.newUsers)} new in 7 days` }, { label: "Online now", value: num(t.online), note: "Connected to realtime" }, { label: "Played today", value: num(t.dau), note: "Finished a match" }, { label: "Played in 30 days", value: num(t.mau), note: `${pct(t.dau!, t.mau!)} of them today` }, { label: "Matches finished", value: num(t.completed), note: `${num(t.matches)} started, all time` }]} />
      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard title="Active players" hint="People who finished at least one match that day" kind="area" data={series} {...day} series={[{ key: "active", label: "Active players", color: 1 }]} />
        <ChartCard title="New accounts" kind="bar" data={series} {...day} series={[{ key: "registrations", label: "New accounts", color: 2 }]} />
        <ChartCard title="Matches finished" kind="area" data={series} {...day} series={[{ key: "matches", label: "Matches", color: 4 }]} />
        <ChartCard title="Matches by game" hint="In the chosen period" kind="rank" data={games} x="name" xLabel="Game" fy={num} series={[{ key: "matches", label: "Matches", color: 1 }]} />
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Todo title="Open support tickets" value={num(tickets.open)} note={tickets.hours === null ? "No replies yet" : `First reply takes ${tickets.hours} hours on average`} href="/support?f_status=open" show={can("support.view")} />
        <Todo title="Results to review" value={num(t.flags)} note="Raised by the anti-cheat checks" href="/anti_cheat" show={can("anti_cheat.view")} />
        <Todo title="Games live" value={`${num(t.published)} of ${num(t.games)}`} note="The rest show as coming soon" href="/games" show={can("games.view")} />
        <Todo title="Active memberships" value={num(t.members)} note={`${aed(t.mrr)} a month in sandbox subscriptions, not real revenue`} href="/subscriptions" show={can("subscriptions.view")} />
      </div></>}</Loadable></>;
}
const Todo = ({ title, value, note, href, show }: { title: string; value: string; note: string; href: string; show: boolean }) => <Card className="flex flex-col p-5"><h2 className="text-sm font-medium text-muted">{title}</h2><p className="tabular mt-1 font-display text-2xl font-semibold">{value}</p><p className="mt-1 flex-1 text-[13px] text-muted">{note}</p>{show && <Button asChild variant="secondary" size="sm" className="mt-4 self-start"><Link href={href}>Open</Link></Button>}</Card>;

export function UserAnalytics() {
  const q = useGet<{ meta: Meta; series: Row[]; countries: Row[]; cohorts: (N & { week: string })[]; sessionMinutes: number; funnel: N }>("/analytics/users", useRange(), { placeholderData: (p) => p });
  return <><Head title="User analytics" lead="Sign-ups, activity, where players are and whether they come back.">{q.data && <DemoTag on={q.data.meta.includesDemo} />}</Head><RangeBar />
    <Loadable q={q}>{({ series, countries, cohorts, sessionMinutes, funnel: f }) => <>
      <Stats items={[{ label: "Registered", value: num(f.registered), note: "All time" }, { label: "Confirmed email", value: num(f.confirmed), note: `${pct(f.confirmed!, f.registered!)} of registered` }, { label: "Played a match", value: num(f.played), note: `${pct(f.played!, f.registered!)} of registered` }, { label: "Ever had a paid plan", value: num(f.subscribed), note: `${pct(f.subscribed!, f.registered!)} of registered, sandbox` }, { label: "Play time per active day", value: `${sessionMinutes} min`, note: "Average, in this period" }]} />
      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard title="Active players" hint="People who finished at least one match that day" kind="area" data={series} {...day} series={[{ key: "active", label: "Active players", color: 1 }]} />
        <ChartCard title="New accounts" kind="bar" data={series} {...day} series={[{ key: "registrations", label: "New accounts", color: 2 }]} />
        <ChartCard title="Players by country" hint="Top eight, as players entered it" kind="rank" data={countries} x="country" xLabel="Country" fy={num} series={[{ key: "players", label: "Players", color: 2 }]} />
        <Card className="min-w-0 p-5"><h2 className="text-base">Do new players come back?</h2><p className="mb-3 mt-0.5 text-[13px] text-muted">Share of each sign-up week that played again at least 1, 7 and 14 days after joining. Recent weeks are still filling in.</p>
          <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label="Retention by sign-up week"><table className="w-full text-sm"><thead><tr className="text-[13px] text-muted">{["Joined week of", "Players", "1 day", "7 days", "14 days"].map((h, i) => <th key={h} className={`py-2 font-medium ${i ? "text-end" : "text-start"}`}>{h}</th>)}</tr></thead><tbody>{cohorts.map((c) => <tr key={c.week} className="border-t"><td className="py-2">{shortDay(c.week)}</td><td className="tabular py-2 text-end">{num(c.size)}</td>{(["d1", "d7", "d14"] as const).map((k) => <td key={k} className="tabular p-1 text-end"><span className="block rounded px-2 py-1" style={{ background: `color-mix(in srgb, var(--chart-1) ${Math.round((c[k]! / Math.max(1, c.size!)) * 45)}%, transparent)` }}>{pct(c[k]!, c.size!)}</span></td>)}</tr>)}</tbody></table></div></Card>
      </div></>}</Loadable></>;
}
export function GameAnalytics() {
  const q = useGet<{ meta: Meta; rows: (N & { name: string })[]; series: Row[] }>("/analytics/games", useRange(), { placeholderData: (p) => p });
  return <><Head title="Game analytics" lead="Which games people start, finish and return to.">{q.data && <DemoTag on={q.data.meta.includesDemo} />}</Head><RangeBar />
    <Loadable q={q}>{({ rows, series }) => <>
      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard title="Finished matches by mode" kind="stack" data={series} {...day} series={[{ key: "solo", label: "Solo", color: 1 }, { key: "multiplayer", label: "Multiplayer", color: 2 }]} />
        <ChartCard title="Players by game" hint="Different people in this period" kind="rank" data={rows as unknown as Row[]} x="name" xLabel="Game" fy={num} series={[{ key: "players", label: "Players", color: 1 }]} />
      </div>
      <Card className="mt-4 min-w-0 p-5"><h2 className="mb-3 text-base">Game by game</h2><div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label="Game by game"><table className="w-full whitespace-nowrap text-sm"><thead><tr className="text-[13px] text-muted">{["Game", "Matches", "Finished", "Multiplayer", "Players", "Average score", "Top score", "Average length"].map((h, i) => <th key={h} className={`px-2 py-2 font-medium first:ps-0 ${i ? "text-end" : "text-start"}`}>{h}</th>)}</tr></thead><tbody>{rows.map((r) => <tr key={r.name} className="border-t"><td className="py-2.5 font-medium">{r.name}</td>{[num(r.matches), pct(r.completed!, r.matches!), pct(r.multiplayer!, r.matches!), num(r.players), num(r.avgScore), num(r.topScore), `${Math.floor(r.avgSeconds! / 60)}:${String(r.avgSeconds! % 60).padStart(2, "0")}`].map((v, i) => <td key={i} className="tabular px-2 py-2.5 text-end">{v}</td>)}</tr>)}</tbody></table></div></Card></>}</Loadable></>;
}
