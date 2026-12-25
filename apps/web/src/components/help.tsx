"use client";
import { Badge, Button, Card, Empty, Field, Input, Select, Skeleton, Textarea, type Tone } from "@lush/ui";
import { replySchema, ticketSchema } from "@lush/validation";
import { ArrowLeft, ChevronDown, LifeBuoy, Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Link, useRouter } from "@/i18n/routing";
import { api, useAct, useErrorText, useGet, useMe } from "@/lib/api";
import { useZodForm } from "@/lib/form";
import { useFmt } from "@/lib/format";
import { Problem } from "./auth-forms";
import { NeedsAccount } from "./shell";
import { Ago } from "./text";
const CATS = ["technical", "game_result", "account", "subscription", "feedback", "other"] as const;
interface Ticket { id: string; number: number; category: (typeof CATS)[number]; priority: string; subject: string; status: "open" | "waiting_player" | "resolved" | "closed"; createdAt: string; updatedAt: string }
const TONE: Record<Ticket["status"], Tone> = { open: "info", waiting_player: "warn", resolved: "ok", closed: "neutral" };
export function Help({ faqs }: { faqs: { id: string; topic: string; question: string; answer: string }[] }) {
  const t = useTranslations("help");
  const me = useMe();
  const [q, setQ] = useState("");
  const list = faqs.filter((f) => !q.trim() || `${f.question} ${f.answer}`.toLowerCase().includes(q.trim().toLowerCase()));
  return <div className="grid items-start gap-10 lg:grid-cols-[1.3fr_1fr]">
    <section><h2 className="mb-3 text-xl">{t("faqs")}</h2><search><label className="relative mb-4 block"><span className="sr-only">{t("searchFaqs")}</span><Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden /><Input type="search" className="ps-9" placeholder={t("searchFaqs")} value={q} onChange={(e) => setQ(e.target.value)} /></label></search>
      {list.length === 0 ? <Empty title={t("noFaq")}>{t("noFaqHint")}</Empty> : <div className="divide-y rounded-lg border bg-card">{list.map((f) => <details key={f.id} className="group px-4"><summary className="flex min-h-13 list-none items-center justify-between gap-4 py-3 font-medium marker:hidden [&::-webkit-details-marker]:hidden">{f.question}<ChevronDown className="size-4 shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden /></summary><p className="max-w-[65ch] pb-4 text-ink/80">{f.answer}</p></details>)}</div>}</section>
    <div className="space-y-8" id="new"><NeedsAccount title={t("signInTitle")}><NewTicket /></NeedsAccount>{me && <Tickets />}</div>
  </div>;
}
function NewTicket() {
  const t = useTranslations("help");
  const q = useSearchParams();
  const router = useRouter();
  const wanted = q.get("category");
  const f = useZodForm(ticketSchema, { category: CATS.find((c) => c === wanted) ?? "technical", priority: "normal", subject: q.get("subject") ?? "", body: "" });
  return <Card className="p-5"><h2 className="mb-1 text-xl">{t("new")}</h2><p className="mb-4 text-sm text-muted">{t("newHint")}</p><form noValidate className="space-y-4" onSubmit={f.submit(async (d) => { const r = await api<{ id: string }>("/support/tickets", { body: d }); router.push(`/help/tickets/${r.id}`); })}><div className="grid gap-4 sm:grid-cols-2"><Field label={t("category")}><Select {...f.register("category")}>{CATS.map((c) => <option key={c} value={c}>{t(`cat.${c}`)}</option>)}</Select></Field><Field label={t("priority")}><Select {...f.register("priority")}>{(["low", "normal", "high"] as const).map((c) => <option key={c} value={c}>{t(`prio.${c}`)}</option>)}</Select></Field></div><Field label={t("subject")} error={f.err("subject")}><Input {...f.register("subject")} maxLength={120} /></Field><Field label={t("message")} error={f.err("body")} hint={t("messageHint")}><Textarea {...f.register("body")} rows={5} maxLength={4000} /></Field><Problem>{f.failureText}</Problem><Button type="submit" loading={f.busy}>{t("send")}</Button></form></Card>;
}
function Tickets() {
  const t = useTranslations("help");
  const r = useGet<Ticket[]>("/support/tickets");
  return <section><h2 className="mb-3 text-xl">{t("yours")}</h2>{!r.data ? <Skeleton className="h-24" /> : r.data.length === 0 ? <p className="text-sm text-muted">{t("noTickets")}</p> : <Card className="px-4"><ul className="divide-y">{r.data.map((x) => <li key={x.id}><Link href={`/help/tickets/${x.id}`} className="flex items-center gap-3 py-3 hover:text-accent"><span className="min-w-0 flex-1"><span className="block truncate font-medium">{x.subject}</span><span className="text-[13px] text-muted">#{x.number} · {t(`cat.${x.category}`)} · <Ago at={x.updatedAt} /></span></span><Badge tone={TONE[x.status]}>{t(`status.${x.status}`)}</Badge></Link></li>)}</ul></Card>}</section>;
}
export const TicketView = ({ id }: { id: string }) => <NeedsAccount><TicketIn id={id} /></NeedsAccount>;
function TicketIn({ id }: { id: string }) {
  const t = useTranslations("help");
  const text = useErrorText();
  const fmt = useFmt();
  const me = useMe()!;
  const r = useGet<Ticket & { messages: { id: string; isStaff: boolean; body: string; createdAt: string }[] }>(`/support/tickets/${id}`);
  const f = useZodForm(replySchema, { body: "" });
  const close = useAct(() => api(`/support/tickets/${id}/close`, { body: {} }), { done: t("closedToast"), refresh: [`/support/tickets/${id}`, "/support/tickets"] });
  if (r.isError) return <Empty icon={LifeBuoy} title={text(r.error)} action={<Button asChild size="sm" variant="secondary"><Link href="/help">{t("back")}</Link></Button>} />;
  if (!r.data) return <Skeleton className="h-80" />;
  const d = r.data;
  return <div className="mx-auto max-w-3xl"><Button asChild variant="ghost" size="sm" className="-ms-3 mb-3"><Link href="/help"><ArrowLeft className="rtl:rotate-180" />{t("back")}</Link></Button><div className="mb-5 flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h1 className="text-2xl">{d.subject}</h1><p className="mt-1 text-sm text-muted">#{d.number} · {t(`cat.${d.category}`)} · {fmt.dateTime(d.createdAt)}</p></div><Badge tone={TONE[d.status]}>{t(`status.${d.status}`)}</Badge></div>
    <ol className="space-y-3">{d.messages.map((m) => <li key={m.id} className={`max-w-[85%] rounded-lg border p-4 ${m.isStaff ? "border-accent-line bg-accent-soft" : "ms-auto bg-card"}`}><p className="mb-1 text-[13px] text-muted">{m.isStaff ? t("team") : me.displayName} · {fmt.dateTime(m.createdAt)}</p><p className="whitespace-pre-wrap break-words"><bdi>{m.body}</bdi></p></li>)}</ol>
    {d.status === "closed" ? <p className="mt-6 text-center text-sm text-muted">{t("closedNote")}</p> : <form noValidate className="mt-6 space-y-3" onSubmit={f.submit(async (x) => { await api(`/support/tickets/${id}/reply`, { body: x }); f.reset(); await r.refetch(); })}><Field label={t("reply")} error={f.err("body")}><Textarea {...f.register("body")} maxLength={4000} /></Field><Problem>{f.failureText}</Problem><div className="flex gap-2"><Button type="submit" loading={f.busy}>{t("sendReply")}</Button><Button variant="ghost" loading={close.isPending} onClick={() => close.mutate()}>{t("close")}</Button></div></form>}
  </div>;
}
