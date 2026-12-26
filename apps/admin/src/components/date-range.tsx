"use client";
import { Badge, Button, cn, Field, Input, Popover, PopoverContent, PopoverTrigger } from "@lush/ui";
import { CalendarDays, ChevronDown } from "lucide-react";
import { useState } from "react";
import { shortDay } from "@/lib/format";

export const iso = (d: Date) => d.toISOString().slice(0, 10);
export const daysAgo = (n: number) => iso(new Date(Date.now() - n * 86_400_000));
export type Range = { from: string; to: string };
/** "1 Dec – 15 Dec", "since 1 Dec", "until 15 Dec" or nothing. */
export const rangeText = ({ from, to }: Range) => (from && to ? (from === to ? shortDay(from) : `${shortDay(from)} – ${shortDay(to)}`) : from ? `since ${shortDay(from)}` : to ? `until ${shortDay(to)}` : "");
const PRESETS: [string, () => Range][] = [
  ["Today", () => ({ from: daysAgo(0), to: daysAgo(0) })], ["Last 7 days", () => ({ from: daysAgo(6), to: daysAgo(0) })], ["Last 30 days", () => ({ from: daysAgo(29), to: daysAgo(0) })],
  ["This month", () => ({ from: `${daysAgo(0).slice(0, 7)}-01`, to: daysAgo(0) })],
];
/** One date filter for tables and charts: four common periods, or two dates of your own. */
export function DateRange({ label, value, onChange, always, className }: { label: string; value: Range; onChange: (r: Range) => void; /** The page can't do without a period. */ always?: boolean; className?: string }) {
  const [open, setOpen] = useState(false);
  const text = rangeText(value);
  const pick = (r: Range) => { onChange(r); setOpen(false); };
  const change = (r: Range) => { if (!always || (r.from && r.to)) onChange(r); };
  return <Popover open={open} onOpenChange={setOpen}><PopoverTrigger asChild><Button variant="secondary" size="sm" className={cn(text && !always && "bg-accent-soft", className)}><CalendarDays />{always ? text : label}{text && !always && <Badge className="bg-ink text-bg">1</Badge>}<ChevronDown className="text-muted" /></Button></PopoverTrigger>
    <PopoverContent className="w-[21.5rem] max-w-[calc(100vw-1.5rem)]" aria-label={label}><div className="grid grid-cols-2 gap-1.5">{PRESETS.map(([name, get]) => { const r = get(), on = r.from === value.from && r.to === value.to; return <Button key={name} size="sm" variant={on ? "primary" : "secondary"} aria-pressed={on} onClick={() => pick(r)}>{name}</Button>; })}</div>
      <div className="mt-3 grid grid-cols-2 gap-2 border-t pt-3"><Field label="From" className="min-w-0"><Input type="date" className="h-9 min-w-0 px-2 sm:text-sm" value={value.from} max={value.to || undefined} onChange={(e) => change({ ...value, from: e.target.value })} /></Field><Field label="To" className="min-w-0"><Input type="date" className="h-9 min-w-0 px-2 sm:text-sm" value={value.to} min={value.from || undefined} onChange={(e) => change({ ...value, to: e.target.value })} /></Field></div>
      {!always && text && <Button size="sm" variant="ghost" className="mt-2 w-full" onClick={() => pick({ from: "", to: "" })}>Any time</Button>}</PopoverContent></Popover>;
}
