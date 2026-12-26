"use client";
import { ADMIN_MODULES, type AdminColumn } from "@lush/types";
import { Badge, Button, Failure, Skeleton } from "@lush/ui";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { useCan, useGet } from "@/lib/api";
import { aed, date, dateTime, num, stamp, words } from "@/lib/format";
import { stateOf, Status } from "./parts";

const NOTHING = <span className="text-muted">–</span>;
const nothing = (v: unknown) => v === null || v === undefined || v === "";
const parse = (v: unknown): unknown => { if (typeof v !== "string") return v; try { return JSON.parse(v); } catch { return v; } };
const plain = (v: unknown): string => (nothing(v) ? "empty" : typeof v === "boolean" ? (v ? "yes" : "no") : Array.isArray(v) ? v.map(plain).join(", ") || "empty" : typeof v === "object" ? JSON.stringify(v) : /^\d{4}-\d{2}-\d{2}T\d{2}:/.test(String(v)) ? dateTime(v) : String(v));

/** One value, the same way in every table and every detail view. */
export function Cell({ type, value, full }: { type: AdminColumn["type"]; value: unknown; /** Room for the long form */ full?: boolean }): ReactNode {
  if (nothing(value)) return NOTHING;
  switch (type) {
    case "number": return num(value);
    case "points": return <>{num(value)} <span className="text-muted">pts</span></>;
    case "money": return aed(value);
    case "date": return date(value);
    case "datetime": return <time dateTime={String(value)} className="whitespace-nowrap">{full ? dateTime(value) : stamp(value)}</time>;
    case "boolean": return value === true || value === "true" ? "Yes" : <span className="text-muted">No</span>;
    case "status": { const s = stateOf(value); return s ? <Status tone={s}>{words(value)}</Status> : words(value); }
    case "label": return words(value);
    case "module": return ADMIN_MODULES.find((m) => m.key === value)?.label ?? words(value);
    case "tags": { const list = (Array.isArray(value) ? value : String(value).split(",")).map((x) => words(x)); return full ? <span className="flex flex-wrap gap-1">{list.map((x) => <Badge key={x} className="whitespace-normal">{x}</Badge>)}</span> : list.join(", "); }
    case "json": { const o = parse(value); return o && typeof o === "object" ? <span className={full ? "whitespace-normal" : undefined}>{Object.entries(o).map(([k, v]) => `${words(k).toLowerCase()} ${plain(v)}`).join(" · ") || "–"}</span> : <bdi>{String(value)}</bdi>; }
    default: return <bdi>{String(value)}</bdi>;
  }
}
const asObject = (v: unknown) => { const o = parse(v); return o && typeof o === "object" ? (o as Record<string, unknown>) : {}; };
export const hasChanges = (before: unknown, after: unknown) => Object.keys(asObject(before)).length + Object.keys(asObject(after)).length > 0;
/** What a change did, field by field. */
export function Changes({ before, after }: { before: unknown; after: unknown }) {
  const B = asObject(before), A = asObject(after);
  const keys = [...new Set([...Object.keys(B), ...Object.keys(A)])];
  if (!keys.length) return null;
  return <dl className="mt-1.5 space-y-1 rounded-md bg-elevated px-3 py-2 text-[13px]">{keys.map((k) => <div key={k} className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-3"><dt className="text-muted">{words(k)}</dt><dd className="min-w-0 break-words">{k in B && k in A ? <><span className="text-muted line-through decoration-line-strong">{plain(B[k])}</span> <ArrowRight className="inline size-3.5 text-muted" aria-label="became" /> <span>{plain(A[k])}</span></> : plain(k in A ? A[k] : B[k])}</dd></div>)}</dl>;
}
interface Entry { id: string; actor: string | null; action: string; reason: string | null; before: unknown; after: unknown; createdAt: string }
/** Who changed this record, when and why. The server answers only people who may read the audit log. */
export function History({ module, id }: { module: string; id: string }) {
  const can = useCan()("audit.view") && module !== "audit";
  const q = useGet<Entry[]>(can ? `/resources/${module}/rows/${encodeURIComponent(id)}/history` : null, undefined, { staleTime: 0 });
  if (!can) return null;
  return <section className="mt-6"><h3 className="text-[15px]">Changes by staff</h3>
    {q.isError ? <div className="mt-2"><Failure title="The changes did not load" message={q.error.message} retry={() => q.refetch()} retryLabel="Try again" /></div> : !q.data ? <Skeleton className="mt-2 h-16" />
      : q.data.length === 0 ? <p className="mt-1 text-[13px] text-muted">Nobody has changed this record in the portal.</p>
        : <ol className="mt-2 space-y-3">{q.data.map((e) => <li key={e.id} className="text-sm"><p className="flex flex-wrap justify-between gap-x-3"><span><span className="font-medium">{words(e.action)}</span> <span className="text-muted">by {e.actor ?? "a deleted account"}</span></span><time dateTime={e.createdAt} className="text-[13px] text-muted">{dateTime(e.createdAt)}</time></p>{e.reason && <p className="mt-0.5 break-words">{e.reason}</p>}<Changes before={e.before} after={e.after} /></li>)}</ol>}
  </section>;
}
/** Moves through the rows of the table without closing the drawer. */
export const Steps = ({ at, of, go }: { at: number; of: number; go: (i: number) => void }) => at < 0 || of < 2 ? null : <><span className="tabular me-1 whitespace-nowrap text-[13px] text-muted max-sm:sr-only">{at + 1} of {of}</span><Button variant="ghost" size="icon-sm" aria-label="Previous record" disabled={at === 0} onClick={() => go(at - 1)}><ChevronLeft /></Button><Button variant="ghost" size="icon-sm" aria-label="Next record" disabled={at === of - 1} onClick={() => go(at + 1)}><ChevronRight /></Button></>;
