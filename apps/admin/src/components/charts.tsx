"use client";
import { Badge, Button, Empty, Failure, Segmented, Skeleton } from "@lush/ui";
import { Download, Table2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, LabelList, Legend, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { writeAddress } from "@/lib/address";
import type { ApiFailure } from "@/lib/api";
import { compact } from "@/lib/format";
import { DateRange, daysAgo } from "./date-range";
import { Panel, PanelHead, PlainTable } from "./parts";

export type Row = Record<string, string | number | null>;
/** Colour follows the measure, never its position, so a filter can't repaint what stays. */
export interface Series { key: string; label: string; color: 1 | 2 | 3 | 4 }
type Fmt = (v: unknown) => string;
const ink = (c: number) => `var(--chart-${c})`;
const axis = { stroke: "var(--chart-grid)", tick: { fill: "var(--muted)", fontSize: 12 }, tickLine: false } as const;

function Hover({ active, payload, label, x, y }: { active?: boolean; payload?: { name?: string; value?: unknown; color?: string }[]; label?: unknown; x: Fmt; y: Fmt }) {
  if (!active || !payload?.length) return null;
  return <div className="rounded-md border border-line-strong bg-card px-3 py-2 text-[13px] shadow-pop"><p className="mb-1 font-medium">{x(label)}</p>{payload.map((p) => <p key={p.name} className="flex items-center gap-2"><span className="size-2 rounded-full" style={{ background: p.color }} /><span className="text-muted">{p.name}</span><span className="tabular ms-auto ps-4 font-medium">{y(p.value)}</span></p>)}</div>;
}
/** One frame for every chart: title, what it counts, a table of the same numbers and a CSV of them. */
export function ChartCard({ title, hint, data, series, x, xLabel = "Day", fx = String, fy = compact, full = fy, kind, className, height = 216, none = "Choose a wider date range." }: { /** What to do when there is nothing to draw */ none?: string; title: string; hint?: string; data: Row[]; series: Series[]; x: string; xLabel?: string; fx?: Fmt; fy?: Fmt; full?: Fmt; kind: "area" | "bar" | "stack" | "rank"; className?: string; height?: number }) {
  const [table, setTable] = useState(false);
  const empty = data.length === 0 || data.every((d) => series.every((s) => !Number(d[s.key])));
  const csv = () => { const q = (v: unknown) => `"${String(v ?? "").replaceAll('"', '""')}"`; const text = "\ufeff" + [[xLabel, ...series.map((s) => s.label)], ...data.map((d) => [d[x], ...series.map((s) => d[s.key])])].map((r) => r.map(q).join(",")).join("\r\n"); const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" })); a.download = `nexora-gaming-${title.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-")}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  const legend = series.length > 1 && <Legend verticalAlign="top" align="left" iconType="circle" iconSize={8} height={30} itemSorter={null} formatter={(v) => <span className="text-[13px] text-muted">{v}</span>} />;
  const tip = <Tooltip cursor={{ fill: "var(--chart-grid)", fillOpacity: 0.35, stroke: "var(--chart-grid)" }} content={<Hover x={fx} y={full} />} isAnimationActive={false} />;
  const common = { data, margin: { top: 4, right: 8, bottom: 0, left: 0 }, accessibilityLayer: true };
  const axes = <><CartesianGrid vertical={false} stroke="var(--chart-grid)" /><XAxis dataKey={x} {...axis} tickFormatter={fx} minTickGap={data.length > 12 ? 28 : 4} /><YAxis {...axis} axisLine={false} width={44} tickFormatter={fy} allowDecimals={false} /></>;
  return <Panel className={className}><PanelHead title={title} hint={hint}><Button variant="ghost" size="icon-sm" className="size-8" aria-label={`${table ? "Show chart" : "Show table"}: ${title}`} aria-pressed={table} onClick={() => setTable(!table)}><Table2 /></Button><Button variant="ghost" size="icon-sm" className="size-8" aria-label={`Download CSV: ${title}`} onClick={csv}><Download /></Button></PanelHead>
    {table ? <div style={{ height }}><PlainTable className="max-h-full" caption={`${title}, table`} head={[xLabel, ...series.map((s) => ({ label: s.label, end: true }))]} rows={data.map((d, i) => ({ key: String(i), cells: [fx(d[x]), ...series.map((s) => full(d[s.key]))] }))} /></div>
      : empty ? <Empty className="border-0" title="No activity in this period">{none}</Empty>
        : <div style={{ height }} role="group" aria-label={title}><ResponsiveContainer width="100%" height="100%">
          {kind === "rank" ? <BarChart {...common} layout="vertical" margin={{ top: 0, right: 48, bottom: 0, left: 0 }}><XAxis type="number" hide /><YAxis type="category" dataKey={x} {...axis} axisLine={false} width={132} interval={0} />{tip}{series.map((s) => <Bar key={s.key} dataKey={s.key} name={s.label} fill={ink(s.color)} barSize={14} radius={[0, 4, 4, 0]} isAnimationActive={false}><LabelList dataKey={s.key} position="right" formatter={(v: unknown) => fy(v)} style={{ fill: "var(--muted)", fontSize: 12 }} /></Bar>)}</BarChart>
            : kind === "area" ? <AreaChart {...common}>{axes}{tip}{legend}{series.map((s) => <Area key={s.key} dataKey={s.key} name={s.label} stroke={ink(s.color)} strokeWidth={2} fill={ink(s.color)} fillOpacity={0.1} activeDot={{ r: 4, stroke: "var(--card)", strokeWidth: 2 }} isAnimationActive={false} />)}</AreaChart>
              : <BarChart {...common} barGap={2}>{axes}<ReferenceLine y={0} stroke="var(--line-strong)" />{tip}{legend}{series.map((s, i) => <Bar key={s.key} dataKey={s.key} name={s.label} fill={ink(s.color)} stackId={kind === "stack" ? "a" : undefined} maxBarSize={22} stroke="var(--card)" strokeWidth={kind === "stack" ? 1 : 0} radius={kind === "bar" || i === series.length - 1 ? [4, 4, 0, 0] : 0} isAnimationActive={false} />)}</BarChart>}
        </ResponsiveContainer></div>}</Panel>;
}
export const DemoTag = ({ on }: { on: boolean }) => <Badge>{on ? "Includes demo data" : "Real accounts only"}</Badge>;
export function useRange() { const q = useSearchParams(); return { from: q.get("from") ?? undefined, to: q.get("to") ?? undefined }; }
export const daysIn = (r: { from: string; to: string }) => Math.round((Date.parse(r.to) - Date.parse(r.from)) / 86_400_000) + 1;
/** The period for every figure and chart under it. */
export function RangeBar({ children }: { children?: ReactNode }) {
  const q = useSearchParams();
  const r = { from: q.get("from") ?? daysAgo(29), to: q.get("to") ?? daysAgo(0) };
  const go = (n: { from: string; to: string }) => writeAddress(new URLSearchParams(n));
  return <div className="mb-3 flex flex-wrap items-center gap-2" data-screen-only><Segmented size="sm" label="Period" value={r.to === daysAgo(0) ? String(daysIn(r)) : "custom"} onChange={(n) => go({ from: daysAgo(Number(n) - 1), to: daysAgo(0) })} items={[{ value: "7", label: "7 days" }, { value: "30", label: "30 days" }, { value: "90", label: "90 days" }]} /><DateRange always label="Dates" value={r} onChange={go} />{children}</div>;
}
export function Loadable<T>({ q, children }: { q: { data?: T; isError: boolean; error: ApiFailure | null; refetch: () => unknown }; children: (d: T) => ReactNode }) {
  if (q.isError && !q.data) return <Failure title="These figures did not load" message={q.error?.message} retry={() => void q.refetch()} retryLabel="Try again" />;
  if (!q.data) return <div aria-busy className="space-y-4"><Skeleton className="h-20" /><div className="grid gap-4 lg:grid-cols-2"><Skeleton className="h-72" /><Skeleton className="h-72" /></div></div>;
  return children(q.data);
}
