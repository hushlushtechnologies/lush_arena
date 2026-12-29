"use client";
import type { AdminAction, AdminPage, AdminResource, ModuleKey } from "@lush/types";
import { Badge, Button, cn, Dialog, DialogContent, Empty, Failure, Input, Menu, MenuCheck, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger, Select, Skeleton, toast } from "@lush/ui";
import { DataTable, type DataColumn, type DataRow, type Selection } from "@lush/ui/data-table";
import { ChevronDown, ChevronLeft, ChevronRight, Columns3, Download, MoreHorizontal, Plus, Search, UserPlus, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { readAddress, writeAddress } from "@/lib/address";
import { api, query, useAct, useCan, useGet } from "@/lib/api";
import { dateTime, num } from "@/lib/format";
import { DateRange, rangeText } from "./date-range";
import { ActionDialog, RecordDialog, type Doing } from "./dialogs";
import { Head, Note, PANEL } from "./parts";
import { Cell, Changes, hasChanges, History, Steps } from "./record";
import { Ticket } from "./ticket";

const END = new Set(["number", "points", "money"]);
export function Resource({ id }: { id: ModuleKey }) {
  const schema = useGet<AdminResource>(`/resources/${id}`, undefined, { staleTime: 60_000 });
  if (schema.isError) return <Failure title="This module did not load" message={schema.error.message} retry={() => schema.refetch()} retryLabel="Try again" />;
  if (!schema.data) return <div aria-busy className="space-y-4"><Skeleton className="h-9 w-64" /><Skeleton className="h-11" /><Skeleton className="h-96" /></div>;
  return <Loaded r={schema.data} />;
}
function Loaded({ r }: { r: AdminResource }) {
  const q = useSearchParams();
  const can = useCan();
  const isTicket = r.key === "support" || r.key === "complaints";
  const set = useCallback((v: Record<string, string>, keepPage = false) => { const p = readAddress(); for (const [k, x] of Object.entries(v)) if (x) p.set(k, x); else p.delete(k); if (!keepPage) p.delete("page"); writeAddress(p); }, []);
  const pick = (k: string, value: string, on: boolean) => { const now = (readAddress().get(`f_${k}`) ?? "").split(",").filter((x) => x && x !== value); set({ [`f_${k}`]: [...now, ...(on ? [value] : [])].join(",") }); };
  const params = useMemo(() => Object.fromEntries(q), [q]);
  const rows = useGet<AdminPage>(`/resources/${r.key}/rows`, params, { placeholderData: (p) => p });
  const [text, setText] = useState(q.get("q") ?? "");
  useEffect(() => { const h = setTimeout(() => { if (text.trim() !== (q.get("q") ?? "")) set({ q: text.trim() }); }, 300); return () => clearTimeout(h); }, [text]); // eslint-disable-line react-hooks/exhaustive-deps
  const key = `lush-admin-cols-${r.key}`;
  const [hidden, setHidden] = useState<Record<string, boolean>>(() => { const base = Object.fromEntries(r.columns.filter((c) => c.hidden).map((c) => [c.key, true])); try { return { ...base, ...(JSON.parse(localStorage.getItem(key) ?? "{}") as Record<string, boolean>) }; } catch { return base; } });
  const toggle = (k: string) => setHidden((h) => { const n = { ...h, [k]: !h[k] }; try { localStorage.setItem(key, JSON.stringify(n)); } catch { /* the choice just won't be remembered */ } return n; });
  const [selected, select] = useState<Selection>({});
  const [view, setView] = useState<DataRow | null>(null);
  const [edit, setEdit] = useState<{ id: string | null; name?: string } | null>(null);
  const [doing, setDoing] = useState<Doing | null>(null);
  const [exporting, setExporting] = useState(false);
  const record = useGet<Record<string, unknown>>(edit?.id ? `/resources/${r.key}/rows/${edit.id}` : null, undefined, { staleTime: 0, gcTime: 0 });
  const save = useAct((b: Record<string, unknown>) => (edit!.id ? api(`/resources/${r.key}/rows/${edit!.id}`, { method: "PATCH", body: b }) : api(`/resources/${r.key}/rows`, { body: b })), { done: "Saved", onDone: () => setEdit(null), onFail: () => true });
  const act = useAct((v: { a: AdminAction; ids: string[]; reason: string; input: Record<string, unknown> }) => api(`/resources/${r.key}/actions/${v.a.key}`, { body: { ids: v.ids, reason: v.reason, input: v.input } }), { done: "Done", onDone: () => { select({}); setView(null); }, onFail: () => true });
  const del = useAct((x: string) => api(`/resources/${r.key}/rows/${x}`, { method: "DELETE" }), { done: "Deleted", onDone: () => setView(null), onFail: () => true });
  const grant = useAct((b: Record<string, unknown>) => api("/employees", { body: b }), { done: "Role granted", onFail: () => true });

  const list = (rows.data?.rows ?? []) as DataRow[];
  /** What people call a record: the first column, or its time when that is all there is. */
  const nameOf = (row: DataRow | undefined) => { const c = r.columns[0]!, v = row?.[c.key]; return v === null || v === undefined || v === "" ? "one record" : c.type === "datetime" ? dateTime(v) : isTicket ? `#${String(v)}` : String(v); };
  const applies = (a: AdminAction, row: DataRow) => !a.when || a.when.in.includes(String(row[a.when.column]));
  const start = (a: AdminAction, ids: string[]) => setDoing({ action: a, names: ids.map((id) => nameOf(list.find((x) => x._id === id) ?? (view?._id === id ? view : undefined))), run: (reason, input) => act.mutateAsync({ a, ids, reason, input }) });
  const remove = (row: DataRow) => setDoing({ action: { key: "delete", label: "Delete", tone: "danger", confirm: "This record is removed for good. This can’t be undone." }, names: [nameOf(row)], run: () => del.mutateAsync(row._id) });
  const columns: DataColumn[] = useMemo(() => r.columns.map((c) => ({ key: c.key, label: c.label, sortable: c.sortable, align: END.has(c.type) ? "end" : undefined, render: (row) => <Cell type={c.type} value={row[c.key]} />, title: (row) => { const v = row[c.key]; return v === null || v === undefined || v === "" ? undefined : c.type === "datetime" ? dateTime(v) : c.type === "text" && String(v).length > 24 ? String(v) : undefined; } })), [r]);
  const bulk = r.actions.filter((a) => a.bulk);
  const ids = Object.keys(selected);

  const filters = r.columns.filter((c) => c.filter?.length);
  const chosen = (k: string) => (q.get(`f_${k}`) ?? "").split(",").filter(Boolean);
  const range = { from: q.get("from") ?? "", to: q.get("to") ?? "" };
  const chips: { key: string; label: string; off: () => void }[] = [
    ...filters.flatMap((c) => chosen(c.key).map((v) => ({ key: `${c.key}:${v}`, label: `${c.label}: ${c.filter!.find((o) => o.value === v)?.label ?? v}`, off: () => pick(c.key, v, false) }))),
    ...(rangeText(range) ? [{ key: "range", label: `${r.dateFilter}: ${rangeText(range)}`, off: () => set({ from: "", to: "" }) }] : []),
  ];
  const narrowed = chips.length > 0 || Boolean(q.get("q"));
  const clear = () => { setText(""); const s = q.get("sort"); writeAddress(new URLSearchParams(s ? { sort: s } : {})); };
  const page = rows.data?.page ?? 1, size = rows.data?.size ?? 20, total = rows.data?.total ?? 0;
  const download = async () => {
    setExporting(true);
    try { const { page: _p, size: _s, ...rest } = params; const x = await fetch(`/api/admin/resources/${r.key}/export${query(rest)}`); if (!x.ok) throw new Error((JSON.parse(await x.text()) as { message: string }).message); const a = document.createElement("a"); a.href = URL.createObjectURL(await x.blob()); a.download = `nexora-gaming-${r.key}-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast.success("Export downloaded"); } catch (e) { toast.error((e as Error).message); } finally { setExporting(false); }
  };
  const menu = (row: DataRow) => { const mine = r.actions.filter((a) => applies(a, row)); return <Menu><MenuTrigger asChild><Button variant="ghost" size="icon-sm" className="size-7 pointer-coarse:size-11" aria-label="Row actions"><MoreHorizontal /></Button></MenuTrigger><MenuContent><MenuItem onSelect={() => setView(row)}>{isTicket ? "Open conversation" : "View details"}</MenuItem>{r.can.edit && <MenuItem onSelect={() => setEdit({ id: row._id, name: nameOf(row) })}>Edit</MenuItem>}{mine.length > 0 && <MenuSeparator />}{mine.map((a) => <MenuItem key={a.key} className={a.tone === "danger" ? "text-bad data-highlighted:text-bad" : ""} onSelect={() => start(a, [row._id])}>{a.label}</MenuItem>)}{r.can.delete && <><MenuSeparator /><MenuItem className="text-bad data-highlighted:text-bad" onSelect={() => remove(row)}>Delete</MenuItem></>}</MenuContent></Menu>; };
  const at = view ? list.findIndex((x) => x._id === view._id) : -1;
  const steps = <Steps at={at} of={list.length} go={(i) => setView(list[i] ?? null)} />;
  const buttons = (row: DataRow): ReactNode => { const mine = r.actions.filter((a) => applies(a, row)); return r.can.edit || r.can.delete || mine.length ? <div className="flex flex-wrap gap-2">{r.can.edit && <Button size="sm" onClick={() => { setEdit({ id: row._id, name: nameOf(row) }); setView(null); }}>Edit</Button>}{mine.map((a) => <Button key={a.key} size="sm" variant={a.tone === "danger" ? "danger" : "secondary"} onClick={() => start(a, [row._id])}>{a.label}</Button>)}{r.can.delete && <Button size="sm" variant="danger" className="ms-auto" onClick={() => remove(row)}>Delete</Button>}</div> : null; };

  // On a computer the page fits the window: the headings and the page buttons stay in view and only the rows scroll.
  return <div className="lg:[@media(min-height:40rem)]:flex lg:[@media(min-height:40rem)]:max-h-[calc(100dvh-7.75rem)] lg:flex-col">
    <Head title={r.title} lead={r.description}>
      {r.can.export && <Button variant="secondary" size="sm" loading={exporting} onClick={download}><Download />Export CSV</Button>}
      {r.key === "employees" && can("employees.manage") && <Button size="sm" onClick={() => setDoing({ action: { key: "grant", label: "Grant role", tone: "default", confirm: "The person needs a player account first. The role works the next time they sign in here.", fields: [{ key: "username", label: "Username", type: "text", required: true }, { key: "role", label: "Role", type: "select", required: true, options: ROLE_OPTIONS }] }, names: [], run: (_, input) => grant.mutateAsync(input) })}><UserPlus />Grant role</Button>}
      {r.can.create && <Button size="sm" onClick={() => setEdit({ id: null })}><Plus />Add</Button>}
    </Head>
    {r.note && <Note>{r.note}</Note>}
    <div className={cn(PANEL, "flex min-h-0 min-w-0 flex-col overflow-hidden")}>
      <search className="flex flex-wrap items-center gap-2 px-3 py-2.5">
        {r.searchable && <label className="relative w-full sm:w-60"><span className="sr-only">Search {r.title}</span><Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden /><Input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search" autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} className="h-9 ps-9 sm:text-sm" /></label>}
        {filters.map((c) => { const cur = chosen(c.key); return <Menu key={c.key}><MenuTrigger asChild><Button variant="secondary" size="sm" className={cn(cur.length > 0 && "bg-accent-soft")}>{c.label}{cur.length > 0 && <Badge className="bg-ink text-bg">{cur.length}</Badge>}<ChevronDown className="text-muted" /></Button></MenuTrigger><MenuContent align="start"><MenuLabel>{c.label}</MenuLabel>{c.filter!.map((o) => <MenuCheck key={o.value} checked={cur.includes(o.value)} onCheckedChange={(on) => pick(c.key, o.value, on)}>{o.label}</MenuCheck>)}</MenuContent></Menu>; })}
        {r.dateFilter && <DateRange label={r.dateFilter} value={range} onChange={set} />}
        <Menu><MenuTrigger asChild><Button variant="ghost" size="sm" className="ms-auto"><Columns3 /><span className="max-xl:sr-only">Columns</span></Button></MenuTrigger><MenuContent><MenuLabel>Show columns</MenuLabel>{r.columns.map((c, i) => <MenuCheck key={c.key} checked={!hidden[c.key]} disabled={i === 0} onCheckedChange={() => toggle(c.key)}>{c.label}</MenuCheck>)}</MenuContent></Menu>
      </search>
      {chips.length > 0 && <div className="flex flex-wrap items-center gap-1.5 px-3 pb-2.5">{chips.map((c) => <button key={c.key} type="button" onClick={c.off} className="inline-flex min-h-7 items-center gap-1.5 rounded-sm bg-elevated ps-2 pe-1.5 text-[13px] hover:bg-line"><span className="sr-only">Remove filter </span>{c.label}<X className="size-3.5 text-muted" aria-hidden /></button>)}<Button variant="link" size="sm" className="ms-1 text-[13px]" onClick={clear}>Clear all</Button></div>}
      {ids.length > 0 && <div role="status" className="flex flex-wrap items-center gap-2 border-t px-3 py-2 text-sm"><span className="me-1 font-medium">{ids.length} selected</span>{bulk.map((a) => <Button key={a.key} size="sm" variant={a.tone === "danger" ? "danger" : "secondary"} onClick={() => start(a, ids)}>{a.label}</Button>)}<Button size="sm" variant="ghost" onClick={() => select({})}>Clear selection</Button></div>}
      {rows.isError ? <div className="border-t p-4"><Failure title="Rows did not load" message={rows.error.message} retry={() => rows.refetch()} retryLabel="Try again" /></div>
        : rows.data && total === 0 ? <div className="border-t"><Empty className="border-0 py-12" title={narrowed ? "Nothing matches these filters" : "Nothing here yet"} action={narrowed ? <Button size="sm" variant="secondary" onClick={clear}>Clear filters</Button> : r.can.create ? <Button size="sm" onClick={() => setEdit({ id: null })}><Plus />Add the first one</Button> : undefined}>{narrowed ? undefined : r.can.create ? "Records that staff add appear here." : "Records appear here as people use the platform."}</Empty></div>
          : <DataTable className="max-h-[max(16rem,calc(100dvh-9rem))] min-h-0 border-t lg:[@media(min-height:40rem)]:max-h-none" caption={r.title} columns={columns} rows={list} hidden={hidden} sort={q.get("sort") ?? r.defaultSort} onSort={(sort) => set({ sort })} selected={bulk.length ? selected : undefined} onSelect={bulk.length ? select : undefined} onOpen={setView} rowMenu={menu} loading={rows.isFetching} />}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t px-3 py-2 text-[13px] text-muted"><span className="tabular">{rows.isPending ? "Loading" : total === 0 ? "0 rows" : `${num((page - 1) * size + 1)}–${num(Math.min(total, page * size))} of ${num(total)}`}</span><div className="flex items-center gap-1.5"><Select aria-label="Rows per page" className="w-28 [&>select]:h-8 [&>select]:text-[13px]" value={String(size)} onChange={(e) => set({ size: e.target.value })}>{[10, 20, 50, 100].map((n) => <option key={n} value={n}>{n} rows</option>)}</Select><Button variant="secondary" size="icon-sm" className="size-8" aria-label="Previous page" disabled={page <= 1} onClick={() => set({ page: String(page - 1) }, true)}><ChevronLeft /></Button><Button variant="secondary" size="icon-sm" className="size-8" aria-label="Next page" disabled={page * size >= total} onClick={() => set({ page: String(page + 1) }, true)}><ChevronRight /></Button></div></div>
    </div>
    {view && (isTicket ? <Ticket key={view._id} id={view._id} onClose={() => setView(null)} steps={steps} actions={buttons(view)} />
      : <Dialog open onOpenChange={(o) => !o && setView(null)}><DialogContent side="end" title={r.columns[0]!.type === "datetime" ? dateTime(view[r.columns[0]!.key]) : nameOf(view)} description={r.title} tools={steps} footer={buttons(view)}>
        <dl className="-mt-2.5 divide-y text-sm">{r.columns.slice(1).filter((c) => c.key !== "before" && c.key !== "after").map((c) => <div key={c.key} className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-4 py-2.5"><dt className="text-muted">{c.label}</dt><dd className="min-w-0 break-words"><Cell type={c.type} value={view[c.key]} full /></dd></div>)}</dl>
        {r.key === "audit" && hasChanges(view.before, view.after) && <section className="mt-6"><h3 className="text-[15px]">What changed</h3><Changes before={view.before} after={view.after} /></section>}
        <History key={view._id} module={r.key} id={view._id} />
      </DialogContent></Dialog>)}
    {edit && <RecordDialog title={edit.id ? `Edit: ${edit.name ?? "record"}` : `Add to ${r.title.toLowerCase()}`} fields={r.fields.filter((f) => !edit.id || !f.createOnly)} start={record.data} loading={Boolean(edit.id) && !record.data} onClose={() => setEdit(null)} onSave={(b) => save.mutateAsync(b)} />}
    {doing && <ActionDialog doing={doing} onClose={() => setDoing(null)} />}
  </div>;
}
const ROLE_OPTIONS = [["super_admin", "Super Admin"], ["finance_manager", "Finance Manager"], ["ceo", "CEO / Management"], ["game_manager", "Game Manager"], ["operations_manager", "Operations Manager"], ["marketing_manager", "Marketing Manager"], ["support_manager", "Customer Support Manager"], ["support_executive", "Support Executive"], ["compliance_officer", "Compliance Officer"], ["security_admin", "Security Administrator"], ["technical_admin", "Technical Administrator"], ["content_manager", "Content Manager"], ["auditor", "Auditor"]].map(([value, label]) => ({ value: value!, label: label! }));
