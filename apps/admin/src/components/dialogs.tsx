"use client";
import type { AdminAction, AdminField } from "@lush/types";
import { Button, Dialog, DialogContent, Field, Input, Select, Skeleton, Switch, Textarea } from "@lush/ui";
import { useState, type FormEvent } from "react";
import type { ApiFailure } from "@/lib/api";

type Values = Record<string, unknown>;
const local = (v: unknown) => { const d = new Date(String(v)); return Number.isNaN(d.getTime()) ? "" : new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16); };
export const toInput = (f: AdminField, v: unknown): string | boolean => (f.type === "boolean" ? Boolean(v) : v === null || v === undefined ? "" : f.type === "tags" ? (Array.isArray(v) ? v.join("\n") : String(v)) : f.type === "datetime" ? local(v) : f.type === "date" ? String(v).slice(0, 10) : String(v));
const toBody = (f: AdminField, v: string | boolean) => (f.type === "datetime" && v ? new Date(String(v)).toISOString() : f.type === "tags" ? String(v).split("\n") : v);

export function Fields({ fields, values, set, errors }: { fields: AdminField[]; values: Record<string, string | boolean>; set: (k: string, v: string | boolean) => void; errors: Record<string, string> }) {
  return <>{fields.map((f) => { const v = values[f.key] ?? (f.type === "boolean" ? false : ""); const p = { value: String(v), dir: f.dir, onChange: (e: { target: { value: string } }) => set(f.key, e.target.value) };
    if (f.type === "boolean") return <label key={f.key} className="flex items-center justify-between gap-4 rounded-md border px-3.5 py-3 text-sm"><span><span className="block font-medium">{f.label}</span>{f.help && <span className="text-[13px] text-muted">{f.help}</span>}</span><Switch checked={v === true} onCheckedChange={(x) => set(f.key, x)} /></label>;
    return <Field key={f.key} label={<>{f.label}{!f.required && <span className="font-normal text-muted"> (optional)</span>}</>} hint={f.help ?? (f.type === "tags" ? "One per line" : undefined)} error={errors[f.key]}>
      {f.type === "textarea" || f.type === "tags" ? <Textarea rows={f.type === "tags" ? 4 : 5} {...p} /> : f.type === "select" ? <Select {...p}><option value="">Choose</option>{f.options!.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</Select> : <Input {...p} type={f.type === "datetime" ? "datetime-local" : f.type === "text" ? "text" : f.type} min={f.min} max={f.max} step={f.type === "number" ? "any" : undefined} />}</Field>; })}</>;
}
function useValues(fields: AdminField[], start?: Values) {
  const [values, setValues] = useState<Record<string, string | boolean>>(() => Object.fromEntries(fields.map((f) => [f.key, toInput(f, start?.[f.key])])));
  const [errors, setErrors] = useState<Record<string, string>>({});
  return { values, errors, setErrors, set: (k: string, v: string | boolean) => { setValues((x) => ({ ...x, [k]: v })); setErrors(({ [k]: _, ...x }) => x); }, body: () => Object.fromEntries(fields.map((f) => [f.key, toBody(f, values[f.key]!)])) };
}
export function RecordDialog({ title, fields, start, loading, onClose, onSave }: { title: string; fields: AdminField[]; start?: Values; loading?: boolean; onClose: () => void; onSave: (b: Values) => Promise<unknown> }) {
  return <Dialog open onOpenChange={(o) => !o && onClose()}><DialogContent side="end" title={title}>{loading ? <div className="space-y-4">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-16" />)}</div> : <RecordForm fields={fields} start={start} onClose={onClose} onSave={onSave} />}</DialogContent></Dialog>;
}
function RecordForm({ fields, start, onClose, onSave }: { fields: AdminField[]; start?: Values; onClose: () => void; onSave: (b: Values) => Promise<unknown> }) {
  const f = useValues(fields, start);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (e: FormEvent) => { e.preventDefault(); const missing = Object.fromEntries(fields.filter((x) => x.required && x.type !== "boolean" && !String(f.values[x.key]).trim()).map((x) => [x.key, "Fill this in."])); if (Object.keys(missing).length) { f.setErrors(missing); return; } setBusy(true); setError(null); try { await onSave(f.body()); } catch (x) { const a = x as ApiFailure; if (a.fields) f.setErrors(a.fields); setError(a.message); } finally { setBusy(false); } };
  return <form noValidate className="space-y-4" onSubmit={submit}><Fields fields={fields} values={f.values} set={f.set} errors={f.errors} />{error && <p role="alert" className="rounded-md border border-bad/40 bg-bad-soft p-3 text-sm">{error}</p>}<div className="sticky bottom-0 -mx-1 flex justify-end gap-2 border-t bg-card px-1 py-4"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit" loading={busy}>Save</Button></div></form>;
}
export type Doing = { action: Pick<AdminAction, "key" | "label" | "tone" | "confirm" | "needsReason" | "fields">; count: number; run: (reason: string, input: Values) => Promise<unknown> };
export function ActionDialog({ doing, onClose }: { doing: Doing; onClose: () => void }) {
  const a = doing.action;
  const f = useValues(a.fields ?? []);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (e: FormEvent) => { e.preventDefault(); if (a.needsReason && reason.trim().length < 5) { setError("Give a short reason (at least 5 characters)."); return; } setBusy(true); setError(null); try { await doing.run(reason, f.body()); onClose(); } catch (x) { setError((x as Error).message); } finally { setBusy(false); } };
  return <Dialog open onOpenChange={(o) => !o && onClose()}><DialogContent title={a.label} description={a.confirm}><form noValidate className="space-y-4" onSubmit={submit}>{doing.count > 1 && <p className="rounded-md bg-warn-soft p-3 text-sm">This applies to {doing.count} selected rows.</p>}<Fields fields={a.fields ?? []} values={f.values} set={f.set} errors={f.errors} />{a.needsReason && <Field label="Reason" hint="Saved in the audit log"><Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} autoFocus /></Field>}{error && <p role="alert" className="text-sm text-bad">{error}</p>}<div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit" variant={a.tone === "danger" ? "danger" : "primary"} loading={busy}>{a.label}</Button></div></form></DialogContent></Dialog>;
}
