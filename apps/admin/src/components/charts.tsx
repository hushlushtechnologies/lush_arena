"use client";
import { Badge, Button, Card, cn, Empty, Failure, Input, Segmented, Skeleton } from "@lush/ui";
import { Download, Table2 } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, LabelList, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ApiFailure } from "@/lib/api";
import { compact } from "@/lib/format";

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
export function ChartCard({ title, hint, data, series, x, xLabel = "Day", fx = String, fy = compact, full = fy, kind, className, height = 260 }: { title: string; hint?: string; data: Row[]; series: Series[]; x: string; xLabel?: string; fx?: Fmt; fy?: Fmt; full?: Fmt; kind: "line" | "area" | "bar" | "stack" | "rank"; className?: string; height?: number }) {
  const [table, setTable] = useState(false);
  const empty = data.length === 0 || data.every((d) => series.every((s) => !Number(d[s.key])));
  const csv = () => { const q = (v: unknown) => `"${String(v ?? "").replaceAll('"', '""')}"`; const text = "\ufeff" + [[xLabel, ...series.map((s) => s.label)], ...data.map((d) => [d[x], ...series.map((s) => d[s.key])])].map((r) => r.map(q).join(",")).join("\r\n"); const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" })); a.download = `lush-arena-${title.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-")}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  const legend = series.length > 1 && <Legend verticalAlign="top" align="left" iconType="circle" iconSize={8} height={30} itemSorter={null} formatter={(v) => <span className="text-[13px] text-muted">{v}</span>} />;
  const tip = <Tooltip cursor={{ fill: "var(--chart-grid)", fillOpacity: 0.35, stroke: "var(--chart-grid)" }} content={<Hover x={fx} y={full} />} isAnimationActive={false} />;
  const common = { data, margin: { top: 4, right: 8, bottom: 0, left: 0 }, accessibilityLayer: true };
  const axes = <><CartesianGrid vertical={false} stroke="var(--chart-grid)" /><XAxis dataKey={x} {...axis} tickFormatter={fx} minTickGap={28} /><YAxis {...axis} axisLine={false} width={52} tickFormatter={fy} allowDecimals={false} /></>;
  return <Card className={cn("min-w-0 p-5", className)}><div className="mb-3 flex items-start justify-between gap-3"><div className="min-w-0"><h2 className="text-base">{title}</h2>{hint && <p className="mt-0.5 text-[13px] text-muted">{hint}</p>}</div><div className="flex shrink-0 gap-1"><Button variant="ghost" size="icon-sm" aria-label={`${table ? "Show chart" : "Show table"}: ${title}`} aria-pressed={table} onClick={() => setTable(!table)}><Table2 /></Button><Button variant="ghost" size="icon-sm" aria-label={`Download CSV: ${title}`} onClick={csv}><Download /></Button></div></div>
    {table ? <div className="overflow-auto" style={{ maxHeight: height }} tabIndex={0} role="region" aria-label={`${title}, table`}><table className="w-full text-sm"><thead><tr className="text-start text-[13px] text-muted"><th className="py-1.5 text-start font-medium">{xLabel}</th>{series.map((s) => <th key={s.key} className="py-1.5 text-end font-medium">{s.label}</th>)}</tr></thead><tbody>{data.map((d, i) => <tr key={i} className="border-t"><td className="py-1.5">{fx(d[x])}</td>{series.map((s) => <td key={s.key} className="tabular py-1.5 text-end">{full(d[s.key])}</td>)}</tr>)}</tbody></table></div>
      : empty ? <Empty title="No activity in this period">Choose a wider date range.</Empty>
        : <div style={{ height }} role="group" aria-label={title}><ResponsiveContainer width="100%" height="100%">
          {kind === "rank" ? <BarChart {...common} layout="vertical" margin={{ top: 0, right: 48, bottom: 0, left: 0 }}><XAxis type="number" hide /><YAxis type="category" dataKey={x} {...axis} axisLine={false} width={118} interval={0} />{tip}{series.map((s) => <Bar key={s.key} dataKey={s.key} name={s.label} fill={ink(s.color)} barSize={14} radius={[0, 4, 4, 0]} isAnimationActive={false}><LabelList dataKey={s.key} position="right" formatter={(v: unknown) => fy(v)} style={{ fill: "var(--muted)", fontSize: 12 }} /></Bar>)}</BarChart>
            : kind === "line" ? <LineChart {...common}>{axes}{tip}{legend}{series.map((s) => <Line key={s.key} dataKey={s.key} name={s.label} stroke={ink(s.color)} strokeWidth={2} dot={false} activeDot={{ r: 4, stroke: "var(--card)", strokeWidth: 2 }} isAnimationActive={false} />)}</LineChart>
              : kind === "area" ? <AreaChart {...common}>{axes}{tip}{legend}{series.map((s) => <Area key={s.key} dataKey={s.key} name={s.label} stroke={ink(s.color)} strokeWidth={2} fill={ink(s.color)} fillOpacity={0.1} activeDot={{ r: 4, stroke: "var(--card)", strokeWidth: 2 }} isAnimationActive={false} />)}</AreaChart>
                : <BarChart {...common} barGap={2}>{axes}<ReferenceLine y={0} stroke="var(--line-strong)" />{tip}{legend}{series.map((s, i) => <Bar key={s.key} dataKey={s.key} name={s.label} fill={ink(s.color)} stackId={kind === "stack" ? "a" : undefined} maxBarSize={22} stroke="var(--card)" strokeWidth={kind === "stack" ? 1 : 0} radius={kind === "bar" || i === series.length - 1 ? [4, 4, 0, 0] : 0} isAnimationActive={false} />)}</BarChart>}
        </ResponsiveContainer></div>}</Card>;
}
export const Stats = ({ items }: { items: { label: string; value: ReactNode; note?: ReactNode }[] }) => <dl className="mb-5 flex flex-wrap overflow-hidden rounded-lg border bg-line gap-px shadow-card">{items.map((s) => <div key={s.label} className="min-w-[150px] flex-1 bg-card px-4 py-3.5"><dt className="text-[13px] text-muted">{s.label}</dt><dd className="tabular mt-1 font-display text-2xl font-semibold">{s.value}</dd>{s.note && <dd className="mt-0.5 text-xs text-muted">{s.note}</dd>}</div>)}</dl>;
export const DemoTag = ({ on }: { on: boolean }) => <Badge tone={on ? "warn" : "ok"}>{on ? "Includes demo data" : "Real accounts only"}</Badge>;
const iso = (d: Date) => d.toISOString().slice(0, 10);
export function useRange() { const q = useSearchParams(); return { from: q.get("from") ?? undefined, to: q.get("to") ?? undefined }; }
export function RangeBar() {
  const q = useSearchParams(); const router = useRouter(); const path = usePathname();
  const from = q.get("from"), to = q.get("to");
  const days = !from ? "30" : to === iso(new Date()) ? String(Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1) : "custom";
  const go = (f: string, t: string) => router.replace(`${path}?${new URLSearchParams({ from: f, to: t })}`, { scroll: false });
  const preset = (n: string) => go(iso(new Date(Date.now() - (Number(n) - 1) * 86_400_000)), iso(new Date()));
  const f = from ?? iso(new Date(Date.now() - 29 * 86_400_000)), t = to ?? iso(new Date());
  return <div className="mb-5 flex flex-wrap items-center gap-3"><Segmented size="sm" label="Period" value={days} onChange={preset} items={[{ value: "7", label: "7 days" }, { value: "30", label: "30 days" }, { value: "90", label: "90 days" }]} /><fieldset className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted"><legend className="sr-only">Custom dates</legend><Input type="date" aria-label="From" className="h-10 w-36 text-sm" value={f} max={t} onChange={(e) => e.target.value && go(e.target.value, t)} />to<Input type="date" aria-label="To" className="h-10 w-36 text-sm" value={t} min={f} max={iso(new Date())} onChange={(e) => e.target.value && go(f, e.target.value)} /></fieldset></div>;
}
export function Loadable<T>({ q, children }: { q: { data?: T; isError: boolean; error: ApiFailure | null; refetch: () => unknown }; children: (d: T) => ReactNode }) {
  if (q.isError && !q.data) return <Failure title="These figures did not load" message={q.error?.message} retry={() => void q.refetch()} retryLabel="Try again" />;
  if (!q.data) return <div aria-busy className="space-y-4"><Skeleton className="h-24" /><div className="grid gap-4 lg:grid-cols-2"><Skeleton className="h-80" /><Skeleton className="h-80" /></div></div>;
  return children(q.data);
}
