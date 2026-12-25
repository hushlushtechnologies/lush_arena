"use client";
import { useLocale, useTranslations } from "next-intl";
import { useMemo } from "react";
/** One place for numbers and dates. Western digits in both languages, so scores line up and compare. */
export function useFmt() {
  const locale = useLocale();
  const t = useTranslations("common");
  return useMemo(() => {
    const tag = locale === "ar" ? "ar-AE-u-nu-latn-ca-gregory" : "en-GB";
    const tz = { timeZone: "Asia/Dubai" } as const;
    const n = new Intl.NumberFormat(tag);
    const d = new Intl.DateTimeFormat(tag, { ...tz, day: "numeric", month: "short", year: "numeric" });
    const dt = new Intl.DateTimeFormat(tag, { ...tz, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
    const rel = new Intl.RelativeTimeFormat(tag, { numeric: "auto", style: "short" });
    const countries = new Intl.DisplayNames([tag], { type: "region" });
    return {
      num: (v: number) => n.format(v),
      signed: (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${n.format(Math.abs(v))}`,
      aed: (v: number) => t("aed", { amount: n.format(Number(v)) }),
      date: (v: string | Date) => d.format(new Date(v)),
      dateTime: (v: string | Date) => dt.format(new Date(v)),
      ago: (v: string | Date) => {
        const s = (new Date(v).getTime() - Date.now()) / 1000;
        for (const [unit, size] of [["day", 86400], ["hour", 3600], ["minute", 60]] as const) if (Math.abs(s) >= size) return rel.format(Math.round(s / size), unit);
        return rel.format(0, "second");
      },
      country: (c: string | null) => (c ? (countries.of(c) ?? c) : ""),
      minutes: (s: number) => t("minutes", { n: Math.max(1, Math.round(s / 60)) }),
    };
  }, [locale, t]);
}
