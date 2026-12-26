"use client";
import { Badge, Button, cn, Dialog, DialogContent, Failure, Segmented, Skeleton, Textarea } from "@lush/ui";
import { useState, type FormEvent, type ReactNode } from "react";
import { api, useAct, useCan, useGet } from "@/lib/api";
import { dateTime, num, words } from "@/lib/format";
import { Discard } from "./dialogs";
import { stateOf, Status } from "./parts";
import { History } from "./record";
interface T { id: string; number: number; subject: string; category: string; priority: string; status: string; username: string; display_name: string; country: string; is_demo: boolean; created_at: string; match_id: string | null; messages: { id: string; body: string; is_staff: boolean; is_internal: boolean; created_at: string; username: string | null }[]; result: { username: string; score: number; verification: string }[] | null }
export function Ticket({ id, onClose, steps, actions }: { id: string; onClose: () => void; steps: ReactNode; actions: ReactNode }) {
  const can = useCan();
  const q = useGet<T>(`/tickets/${id}`, undefined, { staleTime: 0 });
  const [body, setBody] = useState("");
  const [mode, setMode] = useState<"reply" | "note">("reply");
  const [leaving, setLeaving] = useState(false);
  const send = useAct((b: { body: string; internal: boolean }) => api(`/tickets/${id}/reply`, { body: b }), { done: mode === "note" ? "Note saved" : "Reply sent", onDone: () => setBody("") });
  const t = q.data;
  const note = mode === "note";
  const form = t && (can("support.edit") || can("complaints.edit")) && <form className="space-y-2.5" aria-label={note ? "Internal note" : "Reply to player"} onSubmit={(e: FormEvent) => { e.preventDefault(); if (body.trim()) send.mutate({ body, internal: note }); }}>
    <Segmented size="sm" label="Message type" value={mode} onChange={setMode} items={[{ value: "reply", label: "Reply to player" }, { value: "note", label: "Internal note" }]} />
    <Textarea dir="auto" aria-label={note ? "Internal note" : "Reply"} rows={3} maxLength={4000} value={body} onChange={(e) => setBody(e.target.value)} className="sm:text-sm" placeholder={note ? "Only staff can see this" : "The player sees this in the app"} />
    <div className="flex justify-end"><Button type="submit" size="sm" loading={send.isPending} disabled={!body.trim()}>{note ? "Save note" : "Send reply"}</Button></div></form>;
  return <><Dialog open onOpenChange={(o) => { if (o) return; if (body.trim()) setLeaving(true); else onClose(); }}><DialogContent side="end" className="sm:w-[min(94vw,42rem)]" title={t ? `#${t.number} · ${t.subject}` : "Ticket"} description={t ? `${t.display_name} (${t.username}), opened ${dateTime(t.created_at)}` : undefined} tools={body.trim() ? undefined : steps} footer={form || undefined}>
    {q.isError ? <Failure title="The conversation did not load" message={q.error.message} retry={() => q.refetch()} retryLabel="Try again" /> : !t ? <div className="space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-20" />)}</div> : <>
      <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm"><Status tone={stateOf(t.status) ?? "neutral"}>{words(t.status)}</Status><Status tone={stateOf(t.priority) ?? "neutral"}>{words(t.priority)} priority</Status><span className="text-muted">{words(t.category)}</span>{t.is_demo && <Badge>Demo</Badge>}</div>
      {actions && <div className="mb-5">{actions}</div>}
      {t.result && <div className="mb-4 rounded-md bg-elevated px-3.5 py-3 text-sm"><p className="mb-1 font-medium">Match in question</p>{t.result.length ? t.result.map((r) => <p key={r.username} className="flex justify-between gap-3"><span>{r.username} <span className="text-muted">({words(r.verification).toLowerCase()})</span></span><span className="tabular">{num(r.score)}</span></p>) : <p className="text-muted">No result was recorded.</p>}</div>}
      <ol className="space-y-3">{t.messages.map((m) => <li key={m.id} className={cn("rounded-lg px-3.5 py-3 text-sm", m.is_internal ? "border border-dashed border-line-strong" : m.is_staff ? "ms-8 bg-elevated" : "me-8 border")}><p className="mb-1 flex flex-wrap justify-between gap-2 text-xs text-muted"><span>{m.is_internal ? "Internal note · " : m.is_staff ? "Support · " : ""}{m.username ?? "Deleted account"}</span><time dateTime={m.created_at}>{dateTime(m.created_at)}</time></p><p dir="auto" className="whitespace-pre-wrap break-words">{m.body}</p></li>)}</ol>
      <History module={can("support.view") ? "support" : "complaints"} id={id} />
    </>}
  </DialogContent></Dialog>{leaving && <Discard onStay={() => setLeaving(false)} onLeave={onClose} />}</>;
}
