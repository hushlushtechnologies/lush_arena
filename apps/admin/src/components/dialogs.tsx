"use client";
import type { AdminAction, AdminField } from "@lush/types";
import { Button, cn, Dialog, DialogContent, Field, Input, Select, Skeleton, Switch, Textarea } from "@lush/ui";
import { useRef, useState, type FormEvent, type RefObject } from "react";
import type { ApiFailure } from "@/lib/api";

type Values = Record<string, unknown>;
const local = (v: unknown) => { const d = new Date(String(v)); return Number.isNaN(d.getTime()) ? "" : new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16); };
export const toInput = (f: AdminField, v: unknown): string | boolean => (f.type === "boolean" ? Boolean(v) : v === null || v === undefined ? "" : f.type === "tags" ? (Array.isArray(v) ? v.join("\n") : String(v)) : f.type === "datetime" ? local(v) : f.type === "date" ? String(v).slice(0, 10) : String(v));
const toBody = (f: AdminField, v: string | boolean) => (f.type === "datetime" && v ? new Date(String(v)).toISOString() : f.type === "tags" ? String(v).split("\n") : v);
const EMPTY = "Fill this in.";
const missing = (fields: AdminField[], values: Record<string, string | boolean>) => Object.fromEntries(fields.filter((x) => x.required && x.type !== "boolean" && !String(values[x.key] ?? "").trim()).map((x) => [x.key, EMPTY]));
/** After a failed attempt the cursor goes to the first field that needs attention. */
const toFirstError = (form: RefObject<HTMLFormElement | null>) => requestAnimationFrame(() => form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());

/** Two languages of one text, or the start and end of one period, stand side by side when there is room. */
const isHalf = (f: AdminField, all: AdminField[]) => ["number", "date", "datetime", "select"].includes(f.type) || f.key.endsWith("_ar") || all.some((x) => x.key === `${f.key}_ar`);
export function Fields({ fields, values, set, errors }: { fields: AdminField[]; values: Record<string, string | boolean>; set: (k: string, v: string | boolean) => void; errors: Record<string, string> }) {
  return <>{fields.map((f) => { const v = values[f.key] ?? (f.type === "boolean" ? false : ""); const p = { value: String(v), dir: f.dir, lang: f.dir === "rtl" ? "ar" : undefined, required: f.required, onChange: (e: { target: { value: string } }) => set(f.key, e.target.value) };
    if (f.type === "boolean") return <label key={f.key} className="flex items-center justify-between gap-4 rounded-md bg-elevated px-3.5 py-2.5 text-sm @lg:col-span-2"><span><span className="block font-medium">{f.label}</span>{f.help && <span className="text-[13px] text-muted">{f.help}</span>}</span><Switch checked={v === true} onCheckedChange={(x) => set(f.key, x)} /></label>;
    return <Field key={f.key} className={cn(!isHalf(f, fields) && "@lg:col-span-2")} label={<>{f.label}{!f.required && <span className="font-normal text-muted"> (optional)</span>}</>} hint={f.help ?? (f.type === "tags" ? "One per line" : undefined)} error={errors[f.key]}>
      {f.type === "textarea" || f.type === "tags" ? <Textarea rows={f.type === "tags" ? 4 : 5} {...p} className="sm:text-sm" /> : f.type === "select" ? <Select {...p} className="[&>select]:h-10 sm:[&>select]:text-sm"><option value="">Choose</option>{f.options!.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</Select> : <Input {...p} className="h-10 sm:text-sm" type={f.type === "datetime" ? "datetime-local" : f.type === "text" ? "text" : f.type} min={f.min} max={f.max} step={f.type === "number" ? "any" : undefined} />}</Field>; })}</>;
}
const GRID = "@container";
const COLS = "grid grid-cols-1 gap-x-4 gap-y-4 @lg:grid-cols-2";
function useValues(fields: AdminField[], start?: Values) {
  const [first] = useState<Record<string, string | boolean>>(() => Object.fromEntries(fields.map((f) => [f.key, toInput(f, start?.[f.key])])));
  const [values, setValues] = useState(first);
  const [errors, setErrors] = useState<Record<string, string>>({});
  return { values, errors, setErrors, changed: fields.some((f) => values[f.key] !== first[f.key]), set: (k: string, v: string | boolean) => { setValues((x) => ({ ...x, [k]: v })); setErrors(({ [k]: _, ...x }) => x); }, body: () => Object.fromEntries(fields.map((f) => [f.key, toBody(f, values[f.key]!)])) };
}
export function RecordDialog(p: { title: string; fields: AdminField[]; start?: Values; loading?: boolean; onClose: () => void; onSave: (b: Values) => Promise<unknown> }) {
  if (p.loading) return <Dialog open onOpenChange={(o) => !o && p.onClose()}><DialogContent side="end" className="sm:w-[min(94vw,46rem)]" title={p.title}><div className="space-y-4">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-16" />)}</div></DialogContent></Dialog>;
  return <RecordForm {...p} />;
}
function RecordForm({ title, fields, start, onClose, onSave }: { title: string; fields: AdminField[]; start?: Values; onClose: () => void; onSave: (b: Values) => Promise<unknown> }) {
  const f = useValues(fields, start);
  const form = useRef<HTMLFormElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const close = () => { if (f.changed && !busy) setLeaving(true); else onClose(); };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const m = missing(fields, f.values), n = Object.keys(m).length;
    if (n) { f.setErrors(m); setError(n === 1 ? "One field is still empty." : `${n} fields are still empty.`); toFirstError(form); return; }
    setBusy(true); setError(null);
    try { await onSave(f.body()); } catch (x) { const a = x as ApiFailure; if (a.fields) { f.setErrors(a.fields); toFirstError(form); } setError(a.message); } finally { setBusy(false); }
  };
  return <><Dialog open onOpenChange={(o) => !o && close()}><DialogContent side="end" className="sm:w-[min(94vw,46rem)]" title={title} footer={<div className="flex flex-wrap items-center justify-end gap-2">{error && <p role="alert" className="me-auto text-sm text-bad">{error}</p>}<Button variant="ghost" size="sm" onClick={close}>Cancel</Button><Button type="submit" form="record" size="sm" loading={busy}>Save</Button></div>}>
    <form id="record" data-autofocus ref={form} noValidate aria-label={title} className={GRID} onSubmit={submit}><div className={COLS}><Fields fields={fields} values={f.values} set={f.set} errors={f.errors} /></div></form></DialogContent></Dialog>
    {leaving && <Discard onStay={() => setLeaving(false)} onLeave={onClose} />}</>;
}
/** Asks before typed text or ticked boxes are lost. */
export const Discard = ({ onStay, onLeave }: { onStay: () => void; onLeave: () => void }) => <Dialog open onOpenChange={(o) => !o && onStay()}><DialogContent title="Discard your changes?" description="What you changed here has not been saved."><div className="flex justify-end gap-2"><Button variant="secondary" size="sm" data-autofocus onClick={onStay}>Keep editing</Button><Button variant="danger" size="sm" onClick={onLeave}>Discard</Button></div></DialogContent></Dialog>;

export type Doing = { action: Pick<AdminAction, "key" | "label" | "tone" | "confirm" | "needsReason" | "fields">; /** The records it applies to, as people know them. */ names: string[]; run: (reason: string, input: Values) => Promise<unknown> };
export function ActionDialog({ doing, onClose }: { doing: Doing; onClose: () => void }) {
  const a = doing.action, n = doing.names.length;
  const f = useValues(a.fields ?? []);
  const form = useRef<HTMLFormElement>(null);
  const [reason, setReason] = useState("");
  const [short, setShort] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const m = missing(a.fields ?? [], f.values), noReason = Boolean(a.needsReason) && reason.trim().length < 5;
    if (Object.keys(m).length || noReason) { f.setErrors(m); setShort(noReason); toFirstError(form); return; }
    setBusy(true); setError(null);
    try { await doing.run(reason, f.body()); onClose(); } catch (x) { const y = x as ApiFailure; if (y.fields) f.setErrors(y.fields); setError(y.message); } finally { setBusy(false); }
  };
  return <Dialog open onOpenChange={(o) => !o && onClose()}><DialogContent title={n === 1 ? `${a.label}: ${doing.names[0]}` : a.label} description={a.confirm}><form data-autofocus ref={form} noValidate aria-label={a.label} className="space-y-4" onSubmit={submit}>
    {n > 1 && <div className="rounded-md bg-elevated px-3.5 py-2.5 text-sm"><p className="font-medium">This applies to {n} records</p><p className="mt-0.5 max-h-24 overflow-y-auto break-words text-[13px] text-muted">{doing.names.join(", ")}</p></div>}
    <Fields fields={a.fields ?? []} values={f.values} set={f.set} errors={f.errors} />
    {a.needsReason && <Field label="Reason" hint="Saved in the audit log" error={short ? "Give a short reason (at least 5 characters)." : undefined}><Textarea rows={3} className="sm:text-sm" value={reason} onChange={(e) => { setReason(e.target.value); setShort(false); }} maxLength={500} required /></Field>}
    {error && <p role="alert" className="text-sm text-bad">{error}</p>}<div className="flex justify-end gap-2"><Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button><Button type="submit" size="sm" variant={a.tone === "danger" ? "danger" : "primary"} loading={busy}>{a.label}</Button></div></form></DialogContent></Dialog>;
}
