"use client";
import { Button } from "@lush/ui";
import { CircleCheck, Printer } from "lucide-react";
import Link from "next/link";
import { useGet } from "@/lib/api";
import { dateTime, num, plural } from "@/lib/format";
import { Loadable } from "./charts";
import { Facts, Figures, Head, Panel, PanelHead, PlainTable, Status } from "./parts";
export function Compliance() {
  const q = useGet<{ generatedAt: string; totals: Record<string, number>; regions: { code: string; name: string; open: boolean; players: number }[]; terms: { version: string; players: number }[]; exclusions: Record<string, number>; statements: string[] }>("/analytics/compliance");
  return <><Head title="Compliance reporting" lead={q.data ? `Snapshot taken ${dateTime(q.data.generatedAt)}` : "Age checks, regions, terms and player protection."}><Button variant="secondary" size="sm" onClick={() => window.print()}><Printer />Print</Button></Head>
    <Loadable q={q}>{({ totals: t, regions, terms, exclusions: x, statements }) => <>
      <Figures items={[{ label: "Accounts", value: num(t.accounts) }, { label: "Under the minimum age", value: num(t.underage), note: "By declared date of birth" }, { label: "Age checks waiting", value: num(t.agePending), note: `${num(t.ageApproved)} approved, ${num(t.ageRejected)} rejected` }, { label: "Open complaints", value: num(t.openComplaints) }, { label: "Match reviews open", value: num(t.openReviews) }]} />
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <div className="grid gap-4">
          <Panel><PanelHead title="What this build does not do" /><ul className="space-y-2.5 text-sm">{statements.map((s) => <li key={s} className="flex gap-2.5"><CircleCheck className="mt-0.5 size-4 shrink-0 text-ok" aria-hidden />{s}</li>)}</ul></Panel>
          <Panel><PanelHead title="Player protection in use" /><Facts items={[["Self-excluded now", num(x.excluded)], ["Taking a break now", num(x.breaks)], ["Daily time limit set", num(x.limits)]]} /></Panel>
          <Panel><PanelHead title="Records, last 30 days" /><Facts items={[["Audit log entries", num(t.auditEntries)], ["Critical security events", num(t.criticalEvents)], ["Licensed gambling providers connected", num(t.licensedProviders)]]} /></Panel>
          <Panel><PanelHead title="Terms accepted" /><Facts items={terms.map((v) => [`Version ${v.version}`, plural(v.players, "player", "players")])} /></Panel>
        </div>
        <Panel><PanelHead title="Where players are"><Link href="/regions" className="text-[13px] font-medium underline-offset-4 hover:underline">Regional availability</Link></PanelHead><PlainTable caption="Players and access by region" head={["Region", "Registration", { label: "Players", end: true }]} rows={regions.map((r) => ({ key: r.code, cells: [r.name, <Status key="s" tone={r.open ? "ok" : "neutral"}>{r.open ? "Open" : "Closed"}</Status>, num(r.players)] }))} /></Panel>
      </div><p className="mt-4 max-w-[95ch] text-[13px] text-muted">This screen reports what the platform records. It is not legal advice, and it does not show that the service may operate in any country.</p></>}</Loadable></>;
}
