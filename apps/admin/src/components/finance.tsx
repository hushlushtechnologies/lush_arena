"use client";
import { Badge, Card } from "@lush/ui";
import { useGet } from "@/lib/api";
import { aed, month, num, words } from "@/lib/format";
import { ChartCard, DemoTag, Loadable, Stats, type Row } from "./charts";
import { Head } from "./shell";
type Meta = { includesDemo: boolean };
const short = (v: unknown) => num(Math.round(Number(v)));

export function Revenue() {
  const q = useGet<{ meta: Meta; plans: { id: string; name: string; members: number; mrr: number }[]; months: Row[]; totals: Record<string, number>; ads: { views: number; clicks: number }; note: string }>("/analytics/revenue");
  return <><Head title="Revenue analytics" lead="Membership income by plan. Points and wallet balances have no cash value and are not counted here.">{q.data && <DemoTag on={q.data.meta.includesDemo} />}<Badge tone="warn">Sandbox</Badge></Head>
    <Loadable q={q}>{({ plans, months, totals: t, ads, note }) => <>
      <p className="mb-4 max-w-[90ch] rounded-md border border-accent-line bg-accent-soft px-3.5 py-2.5 text-sm">{note}</p>
      <Stats items={[{ label: "Monthly recurring (sandbox)", value: aed(plans.reduce((a, p) => a + Number(p.mrr), 0)), note: "Annual plans count as one twelfth" }, { label: "Active members", value: num(t.active), note: `${t.conversion}% of accounts` }, { label: "Set to end", value: num(t.ending), note: "Cancelled, still in their period" }, { label: "Ended in 30 days", value: num(t.ended) }]} />
      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard title="Membership invoices by month" hint="AED, sandbox and demo rows" kind="stack" data={months} x="month" xLabel="Month" fx={month} fy={short} full={aed} series={[{ key: "plus", label: "Plus", color: 1 }, { key: "elite", label: "Elite", color: 2 }]} />
        <Card className="p-5"><h2 className="mb-3 text-base">By plan</h2><table className="w-full text-sm"><thead><tr className="text-[13px] text-muted"><th className="py-2 text-start font-medium">Plan</th><th className="py-2 text-end font-medium">Members</th><th className="py-2 text-end font-medium">Monthly recurring</th></tr></thead><tbody>{plans.map((p) => <tr key={p.id} className="border-t"><td className="py-2.5 font-medium">{p.name}</td><td className="tabular py-2.5 text-end">{num(p.members)}</td><td className="tabular py-2.5 text-end">{aed(p.mrr)}</td></tr>)}</tbody></table><h2 className="mb-1 mt-7 text-base">Advertising</h2><p className="text-sm text-muted">{num(ads.views)} views and {num(ads.clicks)} clicks on house placements. No advertiser is billed, so there is no advertising income to show.</p></Card>
      </div></>}</Loadable></>;
}
interface Scenario { mau: number; plus: number; plusPrice: number; elite: number; elitePrice: number; expenses: number; plusRevenue: number; eliteRevenue: number; revenue: number; profit: number }
export function ProfitAndLoss() {
  const q = useGet<{ meta: Meta; months: Row[]; categories: Row[]; scenario: Scenario }>("/analytics/pnl");
  return <><Head title="Profit and loss" lead="Recorded membership invoices minus recorded expenses, by month.">{q.data && <DemoTag on={q.data.meta.includesDemo} />}<Badge tone="warn">Sandbox</Badge></Head>
    <Loadable q={q}>{({ months, categories, scenario: s }) => { const sum = (k: string) => months.reduce((a, m) => a + Number(m[k]), 0); return <>
      <Stats items={[{ label: "Revenue, 6 months", value: aed(sum("revenue")), note: "Sandbox invoices, not cash received" }, { label: "Expenses, 6 months", value: aed(sum("expenses")), note: "From the Expenses module" }, { label: "Result, 6 months", value: aed(sum("profit")), note: "Revenue minus expenses" }]} />
      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard title="Revenue and expenses" hint="AED" kind="bar" data={months} x="month" xLabel="Month" fx={month} fy={short} full={aed} series={[{ key: "revenue", label: "Revenue", color: 1 }, { key: "expenses", label: "Expenses", color: 2 }]} />
        <ChartCard title="Result by month" hint="Below zero is a loss" kind="bar" data={months} x="month" xLabel="Month" fx={month} fy={short} full={aed} series={[{ key: "profit", label: "Result", color: 4 }]} />
        <ChartCard title="Expenses by category" hint="Last six months, AED" kind="rank" data={categories.map((c) => ({ ...c, category: words(c.category) }))} x="category" xLabel="Category" fy={short} full={aed} series={[{ key: "amount", label: "Amount", color: 2 }]} />
        <Card className="border-dashed border-accent-line p-5"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-base">What if: 100,000 monthly players</h2><Badge tone="warn">Hypothetical</Badge></div><p className="mb-4 mt-1 text-[13px] text-muted">A planning example from the project brief. It is not a forecast, and none of these numbers come from the platform.</p>
          <table className="w-full text-sm"><tbody>{[[`${num(s.plus)} Plus members × ${aed(s.plusPrice)}`, s.plusRevenue], [`${num(s.elite)} Elite members × ${aed(s.elitePrice)}`, s.eliteRevenue]].map(([k, v]) => <tr key={String(k)} className="border-t"><td className="py-2.5">{k}</td><td className="tabular py-2.5 text-end">{aed(v)}</td></tr>)}<tr className="border-t font-medium"><td className="py-2.5">Monthly revenue</td><td className="tabular py-2.5 text-end">{aed(s.revenue)}</td></tr><tr className="border-t"><td className="py-2.5">Monthly expenses</td><td className="tabular py-2.5 text-end">{aed(-s.expenses)}</td></tr><tr className="border-t border-line-strong font-display text-base font-semibold"><td className="py-2.5">Monthly profit</td><td className="tabular py-2.5 text-end">{aed(s.profit)}</td></tr></tbody></table><p className="mt-3 text-[13px] text-muted">{((s.plus + s.elite) / s.mau * 100).toFixed(0)}% of {num(s.mau)} monthly players would be paying. Tax, payment fees and refunds are left out.</p></Card>
      </div></>; }}</Loadable></>;
}
