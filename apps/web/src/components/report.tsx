"use client";
import { Button, Dialog, DialogTrigger, Field, Select, Textarea } from "@lush/ui";
import { DialogContent } from "@/components/dialog";
import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { api, useAct } from "@/lib/api";
const REASONS = ["cheating", "abusive_chat", "inappropriate_name", "unsporting", "other"] as const;
export function ReportDialog({ username, matchId, trigger }: { username: string; matchId?: string; trigger: ReactNode }) {
  const t = useTranslations("report");
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>("cheating");
  const [detail, setDetail] = useState("");
  const send = useAct(() => api("/social/reports", { body: { username, reason, detail, ...(matchId ? { matchId } : {}) } }), { done: t("sent"), onDone: () => { setOpen(false); setDetail(""); } });
  return <Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild>{trigger}</DialogTrigger><DialogContent title={t("title", { name: username })} description={t("lead")}><form className="space-y-4" onSubmit={(e) => { e.preventDefault(); send.mutate(); }}><Field label={t("reason")}><Select value={reason} onChange={(e) => setReason(e.target.value)}>{REASONS.map((r) => <option key={r} value={r}>{t(`reasons.${r}`)}</option>)}</Select></Field><Field label={t("detail")} hint={t("detailHint")}><Textarea maxLength={1000} value={detail} onChange={(e) => setDetail(e.target.value)} /></Field><Button type="submit" loading={send.isPending}>{t("send")}</Button></form></DialogContent></Dialog>;
}
