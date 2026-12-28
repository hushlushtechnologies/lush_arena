import { cn, type Tone } from "@lush/ui";
import { Info, type LucideIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

/** The one box of the portal: a raised surface, with a hairline in the light theme only. */
export const PANEL = "rounded-lg border border-(--tile-line) bg-card";
export const Panel = ({ className, ...p }: ComponentProps<"section">) => <section className={cn(PANEL, "min-w-0 p-4", className)} {...p} />;
export const PanelHead = ({ title, hint, children }: { title: ReactNode; hint?: ReactNode; children?: ReactNode }) => <div className="mb-3 flex items-start justify-between gap-3"><div className="min-w-0"><h2 className="text-[15px]">{title}</h2>{hint && <p className="mt-0.5 text-[13px] text-muted">{hint}</p>}</div>{children && <div className="-mt-1.5 flex min-h-8 shrink-0 items-center gap-1">{children}</div>}</div>;

export const Head = ({ title, lead, children }: { title: string; lead?: ReactNode; children?: ReactNode }) => <div className="mb-4 flex flex-wrap items-start justify-between gap-x-6 gap-y-3"><div className="min-w-0"><h1 className="text-[30px] leading-none">{title}</h1>{lead && <p className="mt-1 max-w-[95ch] text-pretty text-[13px] text-muted">{lead}</p>}</div>{children && <div className="flex flex-wrap items-center gap-2" data-screen-only>{children}</div>}</div>;
/** Something the reader has to know about the whole page. */
export const Note = ({ children, className }: { children: ReactNode; className?: string }) => <p className={cn("mb-3 flex max-w-[110ch] items-start gap-2 text-[13px] text-muted", className)}><Info className="mt-0.5 size-4 shrink-0" aria-hidden />{children}</p>;

/** The whole page is one message: no access, no such module, or it broke. */
export const Message = ({ icon: I, title, children, action }: { icon: LucideIcon; title: string; children?: ReactNode; action?: ReactNode }) => <div className="mx-auto grid max-w-md justify-items-center gap-3 px-4 py-20 text-center"><I className="size-7 text-muted" strokeWidth={1.5} aria-hidden /><h1 className="text-xl">{title}</h1>{children && <p className="text-sm text-muted">{children}</p>}{action && <div className="mt-2">{action}</div>}</div>;

/* ---------- Status ---------- */
type State = Extract<Tone, "ok" | "warn" | "bad" | "info" | "neutral">;
/** Each meaning has its own shape as well as its own colour, and the word is always there. */
const SHAPES: Record<State, ReactNode> = {
  ok: <circle cx="5" cy="5" r="4" fill="currentColor" />,
  warn: <><circle cx="5" cy="5" r="3.4" fill="none" stroke="currentColor" strokeWidth="1.3" /><path d="M5 1.6a3.4 3.4 0 0 1 0 6.8Z" fill="currentColor" /></>,
  bad: <path d="M5 .4 9.6 5 5 9.6.4 5Z" fill="currentColor" />,
  info: <><circle cx="5" cy="5" r="3.9" fill="none" stroke="currentColor" strokeWidth="1.2" /><circle cx="5" cy="5" r="1.7" fill="currentColor" /></>,
  neutral: <circle cx="5" cy="5" r="3.4" fill="none" stroke="currentColor" strokeWidth="1.3" />,
};
const COLOUR: Record<State, string> = { ok: "text-ok", warn: "text-warn", bad: "text-bad", info: "text-info", neutral: "text-muted" };
export const Status = ({ tone, children, className }: { tone: State; children: ReactNode; className?: string }) => <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap", className)}><svg viewBox="0 0 10 10" className={cn("size-2.5 shrink-0", COLOUR[tone])} aria-hidden>{SHAPES[tone]}</svg><span className={tone === "neutral" ? "text-muted" : tone === "bad" ? "font-medium text-bad" : undefined}>{children}</span></span>;
const STATES: [RegExp, State][] = [
  [/^(active|published|approved|verified|completed|resolved|sent|accepted|cleared|upheld|live|actioned|available)$/, "ok"],
  [/^(open|pending|in_review|warning|upcoming|scheduled|maintenance|negotiating|medium)$/, "warn"], // someone has to act, or something is about to happen
  [/^(suspended|rejected|critical|banned|failed|invalidated|invalid|high|urgent|forfeit|blocked|excluded|confirmed)$/, "bad"],
  [/^(waiting_player|in_progress|playing|new|info|prospect|limited|on_break|self_excluded)$/, "info"],
  [/^(draft|closed|ended|archived|retired|cancelled|expired|off|none|dismissed|coming_soon|abandoned|low|normal)$/, "neutral"],
];
/** The meaning of a stored value. Values that only sort things into kinds, such as "technical", have none. */
export const stateOf = (v: unknown): State | null => STATES.find(([r]) => r.test(String(v)))?.[1] ?? null;

/* ---------- Tables and lists of facts ---------- */
/** A small table for figures that are already on the page. Long lists of records use the shared DataTable. */
export function PlainTable({ caption, head, rows, className, wide }: { caption: string; head: (string | { label: string; end?: boolean })[]; rows: { key: string; cells: ReactNode[]; strong?: boolean }[]; className?: string; wide?: boolean }) {
  const h = head.map((x) => (typeof x === "string" ? { label: x, end: false } : { end: false, ...x }));
  return <div className={cn("relative overflow-auto", className)} tabIndex={0} role="region" aria-label={caption}><table className={cn("w-full border-separate border-spacing-0 text-sm", wide && "whitespace-nowrap")}><caption className="sr-only">{caption}</caption>
    <thead className="sticky top-0 z-10 bg-card"><tr className="text-xs text-muted">{h.map((x) => <th key={x.label} scope="col" className={cn("h-8 border-b pe-4 font-medium last:pe-0", x.end ? "text-end" : "text-start")}>{x.label}</th>)}</tr></thead>
    <tbody className="[&>tr:last-child>*]:border-b-0">{rows.map((r) => <tr key={r.key} className={r.strong ? "font-medium" : undefined}>{r.cells.map((x, i) => i === 0 ? <th key={i} scope="row" className="h-9 border-b pe-4 text-start [font-weight:inherit] last:pe-0">{x}</th> : <td key={i} className={cn("h-9 border-b pe-4 last:pe-0", h[i]?.end && "text-end tabular")}>{x}</td>)}</tr>)}</tbody></table></div>;
}
export const Facts = ({ items, className }: { items: [label: ReactNode, value: ReactNode][]; className?: string }) => <dl className={cn("divide-y text-sm", className)}>{items.map(([k, v], i) => <div key={i} className="flex min-h-9 items-center justify-between gap-4 py-1.5"><dt className="text-muted">{k}</dt><dd className="tabular text-end">{v}</dd></div>)}</dl>;
/** Figures side by side in one bar. */
export const Figures = ({ items, className }: { items: { label: string; value: ReactNode; note?: ReactNode }[]; className?: string }) => <dl className={cn(PANEL, "mb-4 flex flex-wrap overflow-hidden", className)}>{items.map((s) => <div key={s.label} className="-mb-px -me-px min-w-0 grow basis-[8.75rem] border-b border-e px-4 py-3"><dt className="text-[13px] text-muted">{s.label}</dt><dd className="tabular mt-0.5 whitespace-nowrap font-display text-[22px] font-extrabold leading-tight [font-stretch:84%] sm:text-[27px]">{s.value}</dd>{s.note && <dd className="mt-0.5 text-xs text-muted">{s.note}</dd>}</div>)}</dl>;
