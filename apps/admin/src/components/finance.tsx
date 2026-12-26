"use client";
import { Badge } from "@lush/ui";
import { useGet } from "@/lib/api";
import { aed, month, num, words } from "@/lib/format";
import { ChartCard, DemoTag, Loadable, type Row } from "./charts";
import { Figures, Head, Note, Panel, PanelHead, PlainTable } from "./parts";
type Meta = { includesDemo: boolean };
const short = (v: unknown) => num(Math.round(Number(v)));

export function Revenue() {
  const q = useGet<{ meta: Meta; plans: { id: string; name: string; members: number; mrr: number }[]; months: Row[]; totals: Record<string, number>; ads: { views: number; clicks: number }; note: string }>("/analytics/revenue");
  return <><Head title="Revenue analytics" lead="Membership income by plan. Points and wallet balances have no cash value and are not counted here.">{q.data && <DemoTag on={q.data.meta.includesDemo} />}<Badge>Sandbox</Badge></Head>
    <Loadable q={q}>{({ meta, plans, months, totals: t, ads, note }) => <>
      <Note>{note}</Note>
      <Figures items={[{ label: "Monthly recurring (sandbox)", value: aed(plans.reduce((a, p) => a + Number(p.mrr), 0)), note: "Annual plans count as one twelfth" }, { label: "Active members", value: num(t.active), note: `${t.conversion}% of accounts` }, { label: "Set to end", value: num(t.ending), note: "Cancelled, still in their period" }, { label: "Ended in 30 days", value: num(t.ended) }]} />
      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard title="Membership invoices by month" hint={meta.includesDemo ? "AED, sandbox and demo rows" : "AED, sandbox"} none="An invoice appears here when a player starts Plus or Elite." kind="stack" data={months} x="month" xLabel="Month" fx={month} full={aed} series={[{ key: "plus", label: "Plus", color: 1 }, { key: "elite", label: "Elite", color: 2 }]} />
        <Panel><PanelHead title="By plan" /><PlainTable caption="Members and recurring amount by plan" head={["Plan", { label: "Members", end: true }, { label: "Monthly recurring", end: true }]} rows={plans.map((p) => ({ key: p.id, cells: [p.name, num(p.members), aed(p.mrr)] }))} /><h2 className="mb-1 mt-6 text-[15px]">Advertising</h2><p className="text-[13px] text-muted">{num(ads.views)} views and {num(ads.clicks)} clicks on house placements. No advertiser is billed, so there is no advertising income to show.</p></Panel>
      </div></>}</Loadable></>;
}
interface Scenario { mau: number; plus: number; plusPrice: number; elite: number; elitePrice: number; expenses: number; plusRevenue: number; eliteRevenue: number; revenue: number; profit: number }
export function ProfitAndLoss() {
  const q = useGet<{ meta: Meta; months: Row[]; categories: Row[]; scenario: Scenario }>("/analytics/pnl");
  return <><Head title="Profit and loss" lead="Recorded membership invoices minus recorded expenses, by month.">{q.data && <DemoTag on={q.data.meta.includesDemo} />}<Badge>Sandbox</Badge></Head>
    <Loadable q={q}>{({ months, categories, scenario: s }) => { const sum = (k: string) => months.reduce((a, m) => a + Number(m[k]), 0); return <>
      <Figures items={[{ label: "Revenue, 6 months", value: aed(sum("revenue")), note: "Sandbox invoices, not cash received" }, { label: "Expenses, 6 months", value: aed(sum("expenses")), note: "From the Expenses module" }, { label: "Result, 6 months", value: aed(sum("profit")), note: "Revenue minus expenses" }]} />
      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard title="Revenue and expenses" none="Nothing was recorded in the last six months." hint="AED" kind="bar" data={months} x="month" xLabel="Month" fx={month} full={aed} series={[{ key: "revenue", label: "Revenue", color: 1 }, { key: "expenses", label: "Expenses", color: 2 }]} />
        <ChartCard title="Result by month" none="Nothing was recorded in the last six months." hint="Below zero is a loss" kind="bar" data={months} x="month" xLabel="Month" fx={month} full={aed} series={[{ key: "profit", label: "Result", color: 4 }]} />
        <ChartCard title="Expenses by category" none="Add them in the Expenses module." hint="Last six months, AED" kind="rank" data={categories.map((c) => ({ ...c, category: words(c.category) }))} x="category" xLabel="Category" fy={short} full={aed} series={[{ key: "amount", label: "Amount", color: 2 }]} />
        <Panel><PanelHead title="What if: 100,000 monthly players" hint="A planning example from the project brief. It is not a forecast, and none of these numbers come from the platform."><Badge>Hypothetical</Badge></PanelHead>
          <PlainTable caption="Planning example" head={["Item", { label: "Amount", end: true }]} rows={[
            { key: "plus", cells: [`${num(s.plus)} Plus members × ${aed(s.plusPrice)}`, aed(s.plusRevenue)] }, { key: "elite", cells: [`${num(s.elite)} Elite members × ${aed(s.elitePrice)}`, aed(s.eliteRevenue)] },
            { key: "revenue", strong: true, cells: ["Monthly revenue", aed(s.revenue)] }, { key: "expenses", cells: ["Monthly expenses", aed(-s.expenses)] }, { key: "profit", strong: true, cells: ["Monthly profit", aed(s.profit)] }]} />
          <p className="mt-3 text-[13px] text-muted">{((s.plus + s.elite) / s.mau * 100).toFixed(0)}% of {num(s.mau)} monthly players would be paying. Tax, payment fees and refunds are left out.</p></Panel>
      </div></>; }}</Loadable></>;
}
