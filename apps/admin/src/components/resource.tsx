"use client";
import type { AdminAction, AdminColumn, AdminPage, AdminResource, ModuleKey } from "@lush/types";
import { Badge, Button, Card, Dialog, DialogContent, Empty, Failure, Input, Menu, MenuCheck, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger, Select, Skeleton, toast, type Tone } from "@lush/ui";
import { DataTable, type DataColumn, type DataRow, type Selection } from "@lush/ui/data-table";
import { ChevronLeft, ChevronRight, Columns3, Download, Filter, MoreHorizontal, Plus, Search, UserPlus, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, query, useAct, useCan, useGet } from "@/lib/api";
import { aed, date, dateTime, num, words } from "@/lib/format";
import { ActionDialog, RecordDialog, type Doing } from "./dialogs";
import { Head } from "./shell";
import { Ticket } from "./ticket";

const TONES: [RegExp, Tone][] = [
  [/^(active|published|approved|verified|completed|resolved|open_for_play|sent|available|accepted|public|win|cleared|upheld)$/, "ok"],
  [/^(pending|draft|in_progress|waiting_player|maintenance|warning|scheduled|review|flagged|coming_soon|medium|low|normal|upcoming|unverified|confirmed|abandoned)$/, "warn"],
  [/^(suspended|rejected|critical|banned|failed|invalidated|invalid|high|urgent|forfeit|blocked|excluded|closed_by_staff)$/, "bad"], [/^(open|new|live|playing|info|sandbox_paid|demo_seed)$/, "info"],
];
export const toneOf = (v: unknown): Tone => TONES.find(([r]) => r.test(String(v)))?.[1] ?? "neutral";
export function Cell({ type, value }: { type: AdminColumn["type"]; value: unknown }): ReactNode {
  if (value === null || value === undefined || value === "") return <span className="text-muted">–</span>;
  switch (type) {
    case "number": return num(value);
    case "points": return <span className="tabular">{num(value)} pts</span>;
    case "money": return aed(value);
    case "date": return date(value);
    case "datetime": return <span className="whitespace-nowrap">{dateTime(value)}</span>;
    case "boolean": return value === true || value === "true" ? "Yes" : <span className="text-muted">No</span>;
    case "status": return <Badge tone={toneOf(value)}>{words(value)}</Badge>;
    case "tags": return <span className="flex flex-wrap gap-1">{(Array.isArray(value) ? value : String(value).split(",")).map((x) => <Badge key={String(x)}>{words(x)}</Badge>)}</span>;
    case "json": return <code className="text-xs">{typeof value === "string" ? value : JSON.stringify(value)}</code>;
    default: return <bdi>{String(value)}</bdi>;
  }
}
const END = new Set(["number", "points", "money"]);
export function Resource({ id }: { id: ModuleKey }) {
  const schema = useGet<AdminResource>(`/resources/${id}`, undefined, { staleTime: 60_000 });
  if (schema.isError) return <Failure title="This module did not load" message={schema.error.message} retry={() => schema.refetch()} retryLabel="Try again" />;
  if (!schema.data) return <div aria-busy className="space-y-4"><Skeleton className="h-9 w-64" /><Skeleton className="h-11" /><Skeleton className="h-96" /></div>;
  return <Loaded r={schema.data} />;
}
function Loaded({ r }: { r: AdminResource }) {
  const router = useRouter();
  const path = usePathname();
  const q = useSearchParams();
  const can = useCan();
  const isTicket = r.key === "support" || r.key === "complaints";
  const set = useCallback((v: Record<string, string>, keepPage = false) => { const p = new URLSearchParams(q); for (const [k, x] of Object.entries(v)) if (x) p.set(k, x); else p.delete(k); if (!keepPage) p.delete("page"); router.replace(`${path}${p.size ? `?${p}` : ""}`, { scroll: false }); }, [q, path, router]);
  const params = useMemo(() => Object.fromEntries([...q].filter(([k]) => k !== "open")), [q]);
  const rows = useGet<AdminPage>(`/resources/${r.key}/rows`, params, { placeholderData: (p) => p });
  const [text, setText] = useState(q.get("q") ?? "");
  useEffect(() => { const h = setTimeout(() => { if (text.trim() !== (q.get("q") ?? "")) set({ q: text.trim() }); }, 300); return () => clearTimeout(h); }, [text]); // eslint-disable-line react-hooks/exhaustive-deps
  const key = `lush-admin-cols-${r.key}`;
  const [hidden, setHidden] = useState<Record<string, boolean>>(() => { const base = Object.fromEntries(r.columns.filter((c) => c.hidden).map((c) => [c.key, true])); try { return { ...base, ...(JSON.parse(localStorage.getItem(key) ?? "{}") as Record<string, boolean>) }; } catch { return base; } });
  const toggle = (k: string) => setHidden((h) => { const n = { ...h, [k]: !h[k] }; try { localStorage.setItem(key, JSON.stringify(n)); } catch { /* the choice just won't be remembered */ } return n; });
  const [selected, select] = useState<Selection>({});
  const [view, setView] = useState<DataRow | null>(null);
  const [edit, setEdit] = useState<{ id: string | null } | null>(null);
  const [doing, setDoing] = useState<Doing | null>(null);
  const [exporting, setExporting] = useState(false);
  const record = useGet<Record<string, unknown>>(edit?.id ? `/resources/${r.key}/rows/${edit.id}` : null, undefined, { staleTime: 0, gcTime: 0 });
  const save = useAct((b: Record<string, unknown>) => (edit!.id ? api(`/resources/${r.key}/rows/${edit!.id}`, { method: "PATCH", body: b }) : api(`/resources/${r.key}/rows`, { body: b })), { done: "Saved", onDone: () => setEdit(null), onFail: () => true });
  const act = useAct((v: { a: AdminAction; ids: string[]; reason: string; input: Record<string, unknown> }) => api(`/resources/${r.key}/actions/${v.a.key}`, { body: { ids: v.ids, reason: v.reason, input: v.input } }), { done: "Done", onDone: () => { select({}); setView(null); }, onFail: () => true });
  const del = useAct((x: string) => api(`/resources/${r.key}/rows/${x}`, { method: "DELETE" }), { done: "Deleted", onDone: () => setView(null), onFail: () => true });
  const grant = useAct((b: Record<string, unknown>) => api("/employees", { body: b }), { done: "Role granted", onFail: () => true });
  const applies = (a: AdminAction, row: DataRow) => !a.when || a.when.in.includes(String(row[a.when.column]));
  const start = (a: AdminAction, ids: string[]) => setDoing({ action: a, count: ids.length, run: (reason, input) => act.mutateAsync({ a, ids, reason, input }) });
  const remove = (row: DataRow) => setDoing({ action: { key: "delete", label: "Delete", tone: "danger", confirm: "This record is removed for good. This can’t be undone." }, count: 1, run: () => del.mutateAsync(row._id) });
  const columns: DataColumn[] = useMemo(() => r.columns.map((c) => ({ key: c.key, label: c.label, sortable: c.sortable, align: END.has(c.type) ? "end" : undefined, render: (row) => <Cell type={c.type} value={row[c.key]} /> })), [r]);
  const bulk = r.actions.filter((a) => a.bulk);
  const ids = Object.keys(selected);
  const filters = r.columns.filter((c) => c.filter?.length);
  const active = [...q.keys()].filter((k) => k.startsWith("f_") || k === "from" || k === "to" || k === "q").length;
  const page = rows.data?.page ?? 1, size = rows.data?.size ?? 20, total = rows.data?.total ?? 0;
  const download = async () => {
    setExporting(true);
    try { const { page: _p, size: _s, ...rest } = params; const x = await fetch(`/api/admin/resources/${r.key}/export${query(rest)}`); if (!x.ok) throw new Error((JSON.parse(await x.text()) as { message: string }).message); const a = document.createElement("a"); a.href = URL.createObjectURL(await x.blob()); a.download = `lush-arena-${r.key}-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast.success("Export downloaded"); } catch (e) { toast.error((e as Error).message); } finally { setExporting(false); }
  };
  const menu = (row: DataRow) => { const mine = r.actions.filter((a) => applies(a, row)); return <Menu><MenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label="Row actions"><MoreHorizontal /></Button></MenuTrigger><MenuContent><MenuItem onSelect={() => setView(row)}>{isTicket ? "Open conversation" : "View details"}</MenuItem>{r.can.edit && <MenuItem onSelect={() => setEdit({ id: row._id })}>Edit</MenuItem>}{mine.length > 0 && <MenuSeparator />}{mine.map((a) => <MenuItem key={a.key} className={a.tone === "danger" ? "text-bad" : ""} onSelect={() => start(a, [row._id])}>{a.label}</MenuItem>)}{r.can.delete && <><MenuSeparator /><MenuItem className="text-bad" onSelect={() => remove(row)}>Delete</MenuItem></>}</MenuContent></Menu>; };
  return <>
    <Head title={r.title} lead={r.description}>
      {r.can.export && <Button variant="secondary" size="sm" loading={exporting} onClick={download}><Download />Export CSV</Button>}
      {r.key === "employees" && can("employees.manage") && <Button size="sm" onClick={() => setDoing({ action: { key: "grant", label: "Grant role", tone: "default", confirm: "The person needs a player account first. The role works the next time they sign in here.", fields: [{ key: "username", label: "Username", type: "text", required: true }, { key: "role", label: "Role", type: "select", required: true, options: ROLE_OPTIONS }] }, count: 1, run: (_, input) => grant.mutateAsync(input) })}><UserPlus />Grant role</Button>}
      {r.can.create && <Button size="sm" onClick={() => setEdit({ id: null })}><Plus />Add</Button>}
    </Head>
    {r.note && <p className="mb-4 max-w-[90ch] rounded-md border border-accent-line bg-accent-soft px-3.5 py-2.5 text-sm">{r.note}</p>}
    <Card>
      <div className="flex flex-wrap items-center gap-2 border-b p-3">
        {r.searchable && <label className="relative w-full sm:w-64"><span className="sr-only">Search {r.title}</span><Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden /><Input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search" className="h-10 ps-9" /></label>}
        {filters.map((c) => { const cur = (q.get(`f_${c.key}`) ?? "").split(",").filter(Boolean); return <Menu key={c.key}><MenuTrigger asChild><Button variant="secondary" size="sm"><Filter />{c.label}{cur.length > 0 && <Badge tone="accent">{cur.length}</Badge>}</Button></MenuTrigger><MenuContent align="start"><MenuLabel>{c.label}</MenuLabel>{c.filter!.map((o) => <MenuCheck key={o.value} checked={cur.includes(o.value)} onCheckedChange={(on) => set({ [`f_${c.key}`]: (on ? [...cur, o.value] : cur.filter((x) => x !== o.value)).join(",") })}>{o.label}</MenuCheck>)}</MenuContent></Menu>; })}
        {r.dateFilter && <fieldset className="flex min-w-0 items-center gap-1.5 text-[13px] text-muted max-sm:w-full"><legend className="sr-only">{r.dateFilter}</legend><span>{r.dateFilter}</span><Input aria-label={`${r.dateFilter} from`} type="date" className="h-10 w-36 text-sm max-sm:w-auto max-sm:min-w-0 max-sm:flex-1 max-sm:px-2" value={q.get("from") ?? ""} max={q.get("to") ?? undefined} onChange={(e) => set({ from: e.target.value })} />to<Input aria-label={`${r.dateFilter} to`} type="date" className="h-10 w-36 text-sm max-sm:w-auto max-sm:min-w-0 max-sm:flex-1 max-sm:px-2" value={q.get("to") ?? ""} min={q.get("from") ?? undefined} onChange={(e) => set({ to: e.target.value })} /></fieldset>}
        {active > 0 && <Button variant="ghost" size="sm" onClick={() => { setText(""); router.replace(path, { scroll: false }); }}><X />Clear</Button>}
        <Menu><MenuTrigger asChild><Button variant="ghost" size="sm" className="ms-auto"><Columns3 />Columns</Button></MenuTrigger><MenuContent><MenuLabel>Show columns</MenuLabel>{r.columns.map((c, i) => <MenuCheck key={c.key} checked={!hidden[c.key]} disabled={i === 0} onCheckedChange={() => toggle(c.key)}>{c.label}</MenuCheck>)}</MenuContent></Menu>
      </div>
      {ids.length > 0 && <div role="status" className="flex flex-wrap items-center gap-2 border-b bg-accent-soft px-3 py-2 text-sm"><span className="font-medium">{ids.length} selected</span>{bulk.map((a) => <Button key={a.key} size="sm" variant={a.tone === "danger" ? "danger" : "secondary"} onClick={() => start(a, ids)}>{a.label}</Button>)}<Button size="sm" variant="ghost" onClick={() => select({})}>Clear selection</Button></div>}
      {rows.isError ? <div className="p-4"><Failure title="Rows did not load" message={rows.error.message} retry={() => rows.refetch()} retryLabel="Try again" /></div>
        : rows.data && total === 0 ? <div className="p-4"><Empty title={active ? "Nothing matches these filters" : "Nothing here yet"} action={active ? <Button size="sm" variant="secondary" onClick={() => { setText(""); router.replace(path, { scroll: false }); }}>Clear filters</Button> : r.can.create ? <Button size="sm" onClick={() => setEdit({ id: null })}><Plus />Add the first one</Button> : undefined}>{active ? undefined : "Records appear as people use the platform."}</Empty></div>
          : <DataTable caption={r.title} columns={columns} rows={(rows.data?.rows ?? []) as DataRow[]} hidden={hidden} sort={q.get("sort") ?? r.defaultSort} onSort={(sort) => set({ sort })} selected={bulk.length ? selected : undefined} onSelect={bulk.length ? select : undefined} onOpen={setView} rowMenu={menu} loading={rows.isFetching} />}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm text-muted"><span className="tabular">{total === 0 ? "0 rows" : `${num((page - 1) * size + 1)}–${num(Math.min(total, page * size))} of ${num(total)}`}</span><div className="flex items-center gap-2"><Select aria-label="Rows per page" className="h-9 w-28 text-sm" value={String(size)} onChange={(e) => set({ size: e.target.value })}>{[10, 20, 50, 100].map((n) => <option key={n} value={n}>{n} rows</option>)}</Select><Button variant="secondary" size="icon-sm" aria-label="Previous page" disabled={page <= 1} onClick={() => set({ page: String(page - 1) }, true)}><ChevronLeft /></Button><Button variant="secondary" size="icon-sm" aria-label="Next page" disabled={page * size >= total} onClick={() => set({ page: String(page + 1) }, true)}><ChevronRight /></Button></div></div>
    </Card>
    {view && (isTicket ? <Ticket id={view._id} onClose={() => setView(null)} /> : <Dialog open onOpenChange={(o) => !o && setView(null)}><DialogContent side="end" title={String(view[r.columns[0]!.key] ?? r.title)} description={r.title}><dl className="divide-y text-sm">{r.columns.map((c) => <div key={c.key} className="grid grid-cols-[140px_1fr] gap-4 py-2.5"><dt className="text-muted">{c.label}</dt><dd className="min-w-0 break-words">{c.type === "json" && view[c.key] ? <pre className="overflow-x-auto rounded-md bg-elevated p-3 text-xs">{JSON.stringify(view[c.key], null, 2)}</pre> : <Cell type={c.type} value={view[c.key]} />}</dd></div>)}</dl><div className="mt-6 flex flex-wrap gap-2">{r.can.edit && <Button size="sm" onClick={() => { setEdit({ id: view._id }); setView(null); }}>Edit</Button>}{r.actions.filter((a) => applies(a, view)).map((a) => <Button key={a.key} size="sm" variant={a.tone === "danger" ? "danger" : "secondary"} onClick={() => start(a, [view._id])}>{a.label}</Button>)}{r.can.delete && <Button size="sm" variant="danger" onClick={() => remove(view)}>Delete</Button>}</div></DialogContent></Dialog>)}
    {edit && <RecordDialog title={edit.id ? `Edit ${r.title.toLowerCase()}` : `Add to ${r.title.toLowerCase()}`} fields={r.fields.filter((f) => !edit.id || !f.createOnly)} start={record.data} loading={Boolean(edit.id) && !record.data} onClose={() => setEdit(null)} onSave={(b) => save.mutateAsync(b)} />}
    {doing && <ActionDialog doing={doing} onClose={() => setDoing(null)} />}
  </>;
}
const ROLE_OPTIONS = [["super_admin", "Super Admin"], ["finance_manager", "Finance Manager"], ["ceo", "CEO / Management"], ["game_manager", "Game Manager"], ["operations_manager", "Operations Manager"], ["marketing_manager", "Marketing Manager"], ["support_manager", "Customer Support Manager"], ["support_executive", "Support Executive"], ["compliance_officer", "Compliance Officer"], ["security_admin", "Security Administrator"], ["technical_admin", "Technical Administrator"], ["content_manager", "Content Manager"], ["auditor", "Auditor"]].map(([value, label]) => ({ value: value!, label: label! }));
