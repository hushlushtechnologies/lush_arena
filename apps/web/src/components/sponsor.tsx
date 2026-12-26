"use client";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Link } from "@/i18n/routing";
import { api, useGet, useMe } from "@/lib/api";
interface Ad { id: string; sponsor: string; headline: string; link: string }
/** Free plan only. Never shown during play, and always labelled. */
export function Sponsor({ placement }: { placement: "home" | "game" }) {
  const t = useTranslations("notices");
  const c = useTranslations("nav");
  const me = useMe();
  const [hidden, hide] = useState(false);
  const paid = me?.entitlements.includes("ad_free") ?? false;
  const ad = useGet<Ad | null>(paid || hidden ? null : `/ads/${placement}`, undefined, { staleTime: Infinity }).data;
  if (paid || hidden || !ad?.id) return null;
  const out = /^https?:/.test(ad.link);
  const click = () => void api(`/ads/${ad.id}/click`, { body: {} }).catch(() => null);
  const text = <><span className="block text-xs text-muted">{t("sponsored")} · {ad.sponsor}</span><span className="block font-medium">{ad.headline}</span></>;
  return <aside aria-label={t("sponsored")} className="flex items-center gap-4 rounded-xl bg-card px-4 py-3 shadow-[inset_0_0_0_1px_var(--tile-line)] text-sm"><div className="min-w-0 flex-1">{out ? <a href={ad.link} target="_blank" rel="sponsored noopener noreferrer" onClick={click} className="block hover:text-accent">{text}</a> : <Link href={ad.link} onClick={click} className="block hover:text-accent">{text}</Link>}</div><Link href="/membership" className="hidden text-[13px] text-accent underline-offset-4 hover:underline sm:block">{t("removeAds")}</Link><button type="button" aria-label={c("close")} onClick={() => hide(true)} className="grid size-9 place-items-center rounded-md text-muted hover:text-ink"><X className="size-4" /></button></aside>;
}
