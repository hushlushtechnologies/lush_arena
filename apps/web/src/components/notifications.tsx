"use client";
import { Button, Card, cn, Empty, Failure, Segmented, Select, Skeleton } from "@lush/ui";
import { Bell, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Link } from "@/i18n/routing";
import { api, useAct, useErrorText, useGet, useMe } from "@/lib/api";
import { Pager } from "./pager";
import { NeedsAccount } from "./shell";
import { Ago } from "./text";
interface Note { id: string; title: string; body: string; link: string | null; readAt: string | null; createdAt: string; category: string }
const CATS = ["social", "matches", "membership", "news", "security", "support"] as const;
export const Notifications = () => <NeedsAccount><In /></NeedsAccount>;
function In() {
  const t = useTranslations("notifications");
  const text = useErrorText();
  const me = useMe()!;
  const [page, setPage] = useState(1);
  const [category, setCategory] = useState("");
  const [show, setShow] = useState<"all" | "unread">("all");
  const r = useGet<{ items: Note[]; total: number; size: number }>("/account/notifications", { page, category, unread: show === "unread" ? 1 : "" });
  const read = useAct((id?: string) => api("/account/notifications/read", { body: id ? { id } : {} }), { refresh: ["/account/notifications"] });
  const del = useAct((id: string) => api(`/account/notifications/${id}`, { method: "DELETE" }), { refresh: ["/account/notifications"] });
  return <>
    <div className="mb-4 flex flex-wrap items-center gap-2"><Segmented label={t("show")} value={show} onChange={(v) => { setShow(v); setPage(1); }} items={[{ value: "all", label: t("allTab") }, { value: "unread", label: t("unread", { n: me.unread }) }]} /><Select aria-label={t("category")} className="w-44" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}><option value="">{t("everything")}</option>{CATS.map((c) => <option key={c} value={c}>{t(`cat.${c}`)}</option>)}</Select>{me.unread > 0 && <Button variant="ghost" size="sm" className="ms-auto" loading={read.isPending} onClick={() => read.mutate(undefined)}>{t("markAll")}</Button>}</div>
    {r.isError ? <Failure title={t("failed")} message={text(r.error)} retry={() => r.refetch()} retryLabel={t("retry")} /> : !r.data ? <Skeleton className="h-64" /> : r.data.items.length === 0 ? <Empty icon={Bell} title={t("empty")}>{t("emptyHint")}</Empty>
      : <Card><ul className="divide-y">{r.data.items.map((n) => { const main = <><span className="block font-medium">{n.title}</span>{n.body && <span className="block text-sm text-muted">{n.body}</span>}<span className="text-xs text-muted">{t(`cat.${n.category as "news"}`)} · <Ago at={n.createdAt} /></span></>; return <li key={n.id} className="flex items-start gap-3 px-4 py-3.5"><span className={cn("mt-2 size-2 shrink-0 rounded-full", n.readAt ? "bg-line-strong" : "bg-accent")} /><span className="sr-only">{n.readAt ? t("isRead") : t("isUnread")}</span><div className="min-w-0 flex-1">{n.link ? <Link href={n.link} onClick={() => !n.readAt && read.mutate(n.id)} className="block hover:text-accent">{main}</Link> : main}</div><Button variant="ghost" size="icon-sm" aria-label={t("delete")} onClick={() => del.mutate(n.id)}><Trash2 /></Button></li>; })}</ul></Card>}
    {r.data && <Pager page={page} size={r.data.size} total={r.data.total} onPage={setPage} />}
  </>;
}
