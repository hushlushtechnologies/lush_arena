"use client";
import { Button, Dialog, DialogTrigger } from "@lush/ui";
import { DialogContent } from "@/components/dialog";
import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
/** Names the consequence and repeats the action on the button. */
export function Confirm({ title, body, action, onConfirm, trigger, busy, danger }: { title: string; body: ReactNode; action: string; onConfirm: () => Promise<unknown> | void; trigger: ReactNode; busy?: boolean; danger?: boolean }) {
  const t = useTranslations("common");
  const [open, setOpen] = useState(false);
  return <Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild>{trigger}</DialogTrigger><DialogContent title={title}><div className="text-sm text-muted">{body}</div><div className="mt-6 flex justify-end gap-2"><Button variant="ghost" onClick={() => setOpen(false)}>{t("cancel")}</Button><Button variant={danger ? "danger" : "primary"} loading={busy} onClick={async () => { await onConfirm(); setOpen(false); }}>{action}</Button></div></DialogContent></Dialog>;
}
