"use client";
import { Button } from "@lush/ui";
import { useTranslations } from "next-intl";
export function Pager({ page, size, total, onPage }: { page: number; size: number; total: number; onPage: (n: number) => void }) {
  const t = useTranslations("games");
  const pages = Math.ceil(total / size);
  if (pages <= 1) return null;
  return <nav aria-label={t("pages")} className="mt-5 flex items-center justify-center gap-2"><Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>{t("prev")}</Button><span className="px-2 text-sm tabular text-muted">{t("pageOf", { page, pages })}</span><Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>{t("next")}</Button></nav>;
}
