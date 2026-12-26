"use client";
import { Button, cn, Segmented, Select, Skeleton } from "@lush/ui";
import { Award, Bell, Crown, LifeBuoy, Megaphone, ShieldCheck, Swords, Trash2, Users, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Link } from "@/i18n/routing";
import { api, useAct, useErrorText, useGet, useMe } from "@/lib/api";
import { BotFailure, BotState } from "./bot";
import { Pager } from "./pager";
import { PANEL } from "./panel";
import { NeedsAccount } from "./shell";
import { Ago } from "./text";
interface Note { id: string; title: string; body: string; link: string | null; readAt: string | null; createdAt: string; category: string }
const CATS = ["social", "matches", "membership", "news", "security", "support"] as const;
const ICON: Record<string, LucideIcon> = { social: Users, matches: Swords, membership: Crown, news: Megaphone, security: ShieldCheck, support: LifeBuoy };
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
  return <div className="max-w-4xl">
    <div className="mb-4 flex flex-wrap items-center gap-2"><Segmented label={t("show")} value={show} onChange={(v) => { setShow(v); setPage(1); }} items={[{ value: "all", label: t("allTab") }, { value: "unread", label: t("unread", { n: me.unread }) }]} /><Select aria-label={t("category")} className="w-44" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}><option value="">{t("everything")}</option>{CATS.map((c) => <option key={c} value={c}>{t(`cat.${c}`)}</option>)}</Select>{me.unread > 0 && <Button variant="secondary" size="sm" className="ms-auto" loading={read.isPending} onClick={() => read.mutate(undefined)}>{t("markAll")}</Button>}</div>
    {r.isError ? <BotFailure title={t("failed")} message={text(r.error)} retry={() => r.refetch()} retryLabel={t("retry")} /> : !r.data ? <Skeleton className="h-64 rounded-xl" /> : r.data.items.length === 0 ? <BotState pose="sleep" title={show === "unread" ? t("emptyUnread") : t("empty")}>{t("emptyHint")}</BotState>
      : <ul className={cn(PANEL, "divide-y overflow-hidden")}>{r.data.items.map((n) => {
        // Achievements travel in the "matches" group, but a medal says it better than swords.
        const I = n.link === "/achievements" ? Award : ICON[n.category] ?? Bell;
        const main = <><span className={cn("block", n.readAt ? "font-medium" : "font-semibold")}>{n.title}</span>{n.body && <span className="block text-sm text-muted">{n.body}</span>}<span className="text-xs text-muted">{t(`cat.${n.category as "news"}`)} · <Ago at={n.createdAt} /></span></>;
        return <li key={n.id} className="flex items-start gap-3 px-3 py-3.5 md:px-4"><span className="relative grid size-10 shrink-0 place-items-center rounded-lg bg-elevated text-muted"><I className="size-5" strokeWidth={1.75} aria-hidden />{!n.readAt && <span className="absolute -end-0.5 -top-0.5 size-2.5 rounded-full bg-accent ring-2 ring-card" />}</span><span className="sr-only">{n.readAt ? t("isRead") : t("isUnread")}</span><div className="min-w-0 flex-1">{n.link ? <Link href={n.link} onClick={() => !n.readAt && read.mutate(n.id)} className="block hover:text-accent">{main}</Link> : main}</div><Button variant="ghost" size="icon-sm" aria-label={t("delete")} onClick={() => del.mutate(n.id)}><Trash2 /></Button></li>; })}</ul>}
    {r.data && <Pager page={page} size={r.data.size} total={r.data.total} onPage={setPage} />}
  </div>;
}
