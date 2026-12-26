"use client";
import { Button, cn } from "@lush/ui";
import { Check, ChevronRight, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Link } from "@/i18n/routing";
import { STEPS_COOKIE, type Step } from "@/lib/steps";
import { Bot } from "./bot";

/** LUSH Bot greets a new player with four small things to do. It goes away when they are done, or when the player closes it. */
export function FirstSteps({ steps }: { steps: Step[] }) {
  const t = useTranslations("steps");
  const [open, setOpen] = useState(true);
  if (!open) return null;
  const done = steps.filter((s) => s.done).length, next = steps.find((s) => !s.done)?.id;
  // A cookie and not the browser's storage, so the server knows it too and the page doesn't jump.
  const close = () => { document.cookie = `${STEPS_COOKIE}=off; path=/; max-age=31536000; samesite=lax`; setOpen(false); };
  return (
    <section aria-labelledby="steps" className="relative flex items-end gap-4 rounded-xl bg-card p-4 pb-0 shadow-[inset_0_0_0_1px_var(--tile-line)] md:gap-6 md:px-6 md:pt-5">
      <Bot pose="point" className="w-32 shrink-0 max-md:hidden lg:w-36 rtl:-scale-x-100" />
      <div className="min-w-0 flex-1 pb-4 md:pb-5">
        <h2 id="steps" className="pe-10 text-lg">{t("title")}</h2><p className="mb-3 pe-10 text-sm text-muted">{t("lead", { done, total: steps.length })}</p>
        <ol className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">{steps.map((s) => {
          const body = <><span className={cn("grid size-7 shrink-0 place-items-center rounded-full", s.done ? "bg-ok-soft text-ok" : s.id === next ? "gold-fill" : "bg-card text-muted")}>{s.done ? <Check className="size-4" strokeWidth={3} aria-hidden /> : <ChevronRight className="size-4 rtl:rotate-180" aria-hidden />}</span><span className="min-w-0"><span className={cn("block text-sm font-medium", s.done && "text-muted")}>{t(s.id)}</span><span className="block text-[13px] text-muted">{s.done ? t("done") : t(`${s.id}Hint`)}</span></span></>;
          const box = "flex h-full items-center gap-3 rounded-lg bg-elevated p-3";
          return <li key={s.id}>{s.done ? <span className={box}>{body}</span> : <Link href={s.href} className={cn(box, "transition-colors hover:bg-line")}>{body}</Link>}</li>;
        })}</ol>
      </div>
      <Button variant="ghost" size="icon-sm" className="absolute end-2 top-2" aria-label={t("close")} onClick={close}><X /></Button>
    </section>
  );
}
