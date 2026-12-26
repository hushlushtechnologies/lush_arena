"use client";
import { cn } from "@lush/ui";
import { ADMIN_MODULES } from "@lush/types";
import { ArrowDown, ArrowRight, ArrowUp, Minus } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { useCan, useGet } from "@/lib/api";
import { aed, num, shortDay, stamp, words } from "@/lib/format";
import { ChartCard, daysIn, DemoTag, Loadable, RangeBar, useRange, type Row } from "./charts";
import { Facts, Figures, Head, Panel, PANEL, PanelHead, PlainTable, Status } from "./parts";

type Meta = { from: string; to: string; includesDemo: boolean };
type N = Record<string, number>;
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "–");
const day = { x: "day", fx: shortDay, full: num } as const;

/** Each kind of work that waits for staff, with the list that shows exactly those records. */
const WORK: Record<string, [label: string, href: string]> = {
  support: ["Support tickets", "/support?f_status=open"], complaints: ["Complaints", "/complaints?f_status=open"], verifications: ["Age checks", "/verifications?f_status=pending"],
  reports: ["Player reports", "/reports?f_status=open"], anti_cheat: ["Anti-cheat flags", "/anti_cheat?f_status=open"], results: ["Result reviews", "/results?f_review=open"],
};
function Waiting({ counts }: { counts: N }) {
  const list = Object.entries(WORK).filter(([k]) => counts[k] !== undefined);
  if (!list.length) return null;
  const sum = list.reduce((n, [k]) => n + counts[k]!, 0);
  return <section aria-labelledby="waiting" className="mb-5"><h2 id="waiting" className="mb-2 text-[15px]">{sum ? "Waiting for staff" : "Nothing is waiting for staff"}</h2>
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))]">{list.map(([k, [label, href]]) => { const n = counts[k]!; return <li key={k}><Link href={href} className={cn(PANEL, "group flex h-full items-center gap-3 px-4 py-3 hover:bg-elevated")}><span className={cn("tabular font-display text-[22px] font-semibold leading-none", !n && "text-muted")}>{num(n)}</span>{n ? <Status tone="warn" className="min-w-0 whitespace-normal text-[13px] leading-tight">{label}</Status> : <span className="text-[13px] leading-tight text-muted">{label}</span>}<ArrowRight className="ms-auto size-4 shrink-0 text-muted opacity-0 max-lg:hidden group-hover:opacity-100 group-focus-visible:opacity-100" aria-hidden /></Link></li>; })}</ul></section>;
}
/** The change against the period just before, in words. */
function Change({ now, before, days }: { now: number; before: number; days: number }): ReactNode {
  if (!before) return `No figures for the ${days} days before`;
  const p = Math.round(((now - before) / before) * 100), I = p > 0 ? ArrowUp : p < 0 ? ArrowDown : Minus;
  return <><I className="me-1 inline size-3.5 align-[-2px] text-ink" aria-hidden />{p === 0 ? "Same as" : `${Math.abs(p)}% ${p > 0 ? "more" : "less"} than`} the {days} days before</>;
}
interface Entry { _id: string; created_at: string; actor: string | null; action: string; entity: string; reason: string | null }
const Recent = () => {
  const q = useGet<{ rows: Entry[] }>("/resources/audit/rows", { size: 6 });
  return <Panel><PanelHead title="Latest changes by staff"><Link href="/audit" className="text-[13px] font-medium underline-offset-4 hover:underline">Audit logs</Link></PanelHead>{q.data?.rows.length === 0 ? <p className="text-sm text-muted">Nobody has changed anything in the portal yet.</p> : <ol className="divide-y text-sm">{q.data?.rows.map((e) => <li key={e._id} className="flex items-baseline justify-between gap-4 py-2"><span className="min-w-0 truncate"><span className="font-medium">{words(e.action)}</span> <span className="text-muted">in {ADMIN_MODULES.find((m) => m.key === e.entity)?.label ?? words(e.entity)} by {e.actor ?? "a deleted account"}</span></span><time dateTime={e.created_at} className="shrink-0 text-[13px] text-muted">{stamp(e.created_at)}</time></li>)}</ol>}</Panel>;
};
export function Dashboard() {
  const range = useRange();
  const can = useCan();
  const q = useGet<{ meta: Meta; totals: N; period: N; waiting: N; series: Row[]; games: Row[]; tickets: { open: number; total: number; hours: number | null } }>("/analytics/overview", range, { placeholderData: (p) => p, refetchInterval: 60_000 });
  return <><Head title="Executive dashboard" lead="What needs a decision, then how people play.">{q.data && <DemoTag on={q.data.meta.includesDemo} />}</Head>
    <Loadable q={q}>{({ meta, totals: t, period: p, waiting, series, games, tickets }) => { const days = daysIn(meta); return <>
      <Waiting counts={waiting} />
      <RangeBar />
      <Figures items={[
        { label: "Active players", value: num(p.nowActive), note: <Change now={p.nowActive!} before={p.beforeActive!} days={days} /> }, { label: "New accounts", value: num(p.nowRegistrations), note: <Change now={p.nowRegistrations!} before={p.beforeRegistrations!} days={days} /> },
        { label: "Matches finished", value: num(p.nowMatches), note: <Change now={p.nowMatches!} before={p.beforeMatches!} days={days} /> }, { label: "Online now", value: num(t.online), note: `${num(t.dau)} played today` }, { label: "Accounts", value: num(t.users), note: `${num(t.newUsers)} new in 7 days` }]} />
      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard title="Active players" hint="People who finished at least one match that day" kind="area" data={series} {...day} series={[{ key: "active", label: "Active players", color: 1 }]} />
        <ChartCard title="Matches finished" hint="Solo and multiplayer, by the day they started" kind="area" data={series} {...day} series={[{ key: "matches", label: "Matches", color: 4 }]} />
        <ChartCard title="New accounts" kind="bar" data={series} {...day} series={[{ key: "registrations", label: "New accounts", color: 2 }]} />
        <ChartCard title="Matches by game" hint="Finished in the chosen period" kind="rank" data={games} x="name" xLabel="Game" fy={num} series={[{ key: "matches", label: "Matches", color: 4 }]} />
        <Panel><PanelHead title="At a glance" /><Facts items={[["Games open to play", `${num(t.published)} of ${num(t.games)}`], ["Active memberships", num(t.members)], ["Sandbox subscriptions, a month", `${aed(t.mrr)}, not real revenue`], ["First reply to a ticket", tickets.hours === null ? "No replies yet" : `${tickets.hours} hours on average`]]} /></Panel>
        {can("audit.view") && <Recent />}
      </div></>; }}</Loadable></>;
}

export function UserAnalytics() {
  const q = useGet<{ meta: Meta; series: Row[]; countries: Row[]; cohorts: (N & { week: string })[]; sessionMinutes: number; funnel: N }>("/analytics/users", useRange(), { placeholderData: (p) => p });
  return <><Head title="User analytics" lead="Sign-ups, activity, where players are and whether they come back.">{q.data && <DemoTag on={q.data.meta.includesDemo} />}</Head><RangeBar />
    <Loadable q={q}>{({ series, countries, cohorts, sessionMinutes, funnel: f }) => <>
      <Figures items={[{ label: "Registered", value: num(f.registered), note: "All time" }, { label: "Confirmed email", value: num(f.confirmed), note: `${pct(f.confirmed!, f.registered!)} of registered` }, { label: "Played a match", value: num(f.played), note: `${pct(f.played!, f.registered!)} of registered` }, { label: "Ever had a paid plan", value: num(f.subscribed), note: `${pct(f.subscribed!, f.registered!)} of registered, sandbox` }, { label: "Play time per active day", value: `${sessionMinutes} min`, note: "Average, in this period" }]} />
      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard title="Active players" hint="People who finished at least one match that day" kind="area" data={series} {...day} series={[{ key: "active", label: "Active players", color: 1 }]} />
        <ChartCard title="New accounts" kind="bar" data={series} {...day} series={[{ key: "registrations", label: "New accounts", color: 2 }]} />
        <ChartCard title="Players by country" hint="Top eight, as players entered it" kind="rank" data={countries} x="country" xLabel="Country" fy={num} series={[{ key: "players", label: "Players", color: 1 }]} />
        <Panel><PanelHead title="Do new players come back?" hint="Of the players who joined long enough ago, how many played again 1, 7 and 14 days later or after that. A dash means it is too early to say." />
          <PlainTable caption="Return by sign-up week" head={["Joined week of", { label: "Players", end: true }, { label: "1 day", end: true }, { label: "7 days", end: true }, { label: "14 days", end: true }]} rows={cohorts.map((c) => ({ key: c.week, cells: [shortDay(c.week), num(c.size), ...([1, 7, 14] as const).map((n) => { const back = c[`d${n}`]!, of = c[`n${n}`]!; return <span key={n} className="block rounded-sm px-2 py-0.5" style={{ background: `color-mix(in srgb, var(--chart-1) ${Math.round((back / Math.max(1, of)) * 40)}%, transparent)` }}>{pct(back, of)}</span>; })] }))} /></Panel>
      </div></>}</Loadable></>;
}
export function GameAnalytics() {
  const q = useGet<{ meta: Meta; rows: (N & { name: string })[]; series: Row[] }>("/analytics/games", useRange(), { placeholderData: (p) => p });
  return <><Head title="Game analytics" lead="Which games people start, finish and return to.">{q.data && <DemoTag on={q.data.meta.includesDemo} />}</Head><RangeBar />
    <Loadable q={q}>{({ rows, series }) => <div className="grid gap-4 xl:grid-cols-2">
      <ChartCard title="Finished matches by mode" kind="stack" data={series} {...day} series={[{ key: "solo", label: "Solo", color: 1 }, { key: "multiplayer", label: "Multiplayer", color: 2 }]} />
      <ChartCard title="Players by game" hint="Different people in this period" kind="rank" data={rows as unknown as Row[]} x="name" xLabel="Game" fy={num} series={[{ key: "players", label: "Players", color: 1 }]} />
      <Panel className="xl:col-span-2"><PanelHead title="Game by game" /><PlainTable wide caption="Game by game" head={["Game", ...["Matches", "Finished", "Multiplayer", "Players", "Average score", "Top score", "Average length"].map((label) => ({ label, end: true }))]} rows={rows.map((r) => ({ key: r.name, cells: [<span key="n" className="font-medium">{r.name}</span>, num(r.matches), pct(r.completed!, r.matches!), pct(r.multiplayer!, r.matches!), num(r.players), ...(r.players ? [num(r.avgScore), num(r.topScore), `${Math.floor(r.avgSeconds! / 60)}:${String(r.avgSeconds! % 60).padStart(2, "0")}`] : ["–", "–", "–"])] }))} /></Panel></div>}</Loadable></>;
}
