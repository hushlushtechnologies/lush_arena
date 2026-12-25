"use client";
import { cn, Progress, Segmented, Select, Skeleton } from "@lush/ui";
import { Lock } from "lucide-react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import type { Game } from "@lush/types";
import { usePathname, useRouter } from "@/i18n/routing";
import { useGet, useMe } from "@/lib/api";
import { useFmt } from "@/lib/format";
import { iconOf } from "@/lib/icons";
import { Leaderboard } from "./leaderboard";
import { Day } from "./text";
export function Leaderboards() {
  const t = useTranslations("leaderboards");
  const me = useMe();
  const f = useFmt();
  const q = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const games = useGet<{ items: Game[] }>("/games", { available: 1, size: 48 });
  const regions = useGet<{ regions: { code: string; name: string }[] }>("/auth/options");
  const set = (k: string, v: string) => { const p = new URLSearchParams(q); if (v) p.set(k, v); else p.delete(k); router.replace(`${path}${p.size ? `?${p}` : ""}`, { scroll: false }); };
  const period = q.get("period") ?? "all";
  return <>
    <div className="mb-5 flex flex-wrap gap-2">
      <Select aria-label={t("game")} className="w-full sm:w-56" value={q.get("game") ?? ""} onChange={(e) => set("game", e.target.value)}><option value="">{t("allGames")}</option>{games.data?.items.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</Select>
      <Select aria-label={t("country")} className="w-full sm:w-52" value={q.get("country") ?? ""} onChange={(e) => set("country", e.target.value)}><option value="">{t("everywhere")}</option>{regions.data?.regions.map((r) => <option key={r.code} value={r.code}>{f.country(r.code)}</option>)}</Select>
      <Segmented label={t("period")} value={period} onChange={(v) => set("period", v === "all" ? "" : v)} items={[{ value: "week", label: t("week") }, { value: "month", label: t("month") }, { value: "all", label: t("allTime") }]} />
      {me && <Segmented label={t("scope")} value={q.get("scope") ?? "everyone"} onChange={(v) => set("scope", v === "everyone" ? "" : v)} items={[{ value: "everyone", label: t("everyone") }, { value: "friends", label: t("friends") }]} />}
    </div>
    <p className="mb-4 text-sm text-muted">{q.get("game") ? t("byGame") : t("byTotal")}</p>
    <div className="rounded-lg border bg-card px-2 py-2 sm:px-4"><Leaderboard params={{ game: q.get("game") ?? undefined, country: q.get("country") ?? undefined, period: period === "all" ? undefined : period, scope: q.get("scope") ?? undefined }} /></div>
  </>;
}
interface Ach { id: string; name: string; description: string; icon: string; points: number; earnedAt: string | null }
export function Achievements() {
  const t = useTranslations("achievements");
  const r = useGet<Ach[]>("/achievements");
  const me = useMe();
  if (!r.data) return <div aria-busy className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 9 }, (_, i) => <Skeleton key={i} className="h-28" />)}</div>;
  const have = r.data.filter((a) => a.earnedAt).length;
  return <>
    {me && <div className="mb-6 max-w-md"><p className="mb-2 text-sm">{t("progress", { have, total: r.data.length })}</p><Progress label={t("title")} value={(have / r.data.length) * 100} /></div>}
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{r.data.map((a) => { const I = iconOf(a.icon); return <li key={a.id} className={cn("flex gap-4 rounded-lg border bg-card p-4", a.earnedAt ? "border-accent-line" : "")}><span className={cn("grid size-14 shrink-0 place-items-center rounded-md", a.earnedAt ? "bg-lacquer text-champagne" : "bg-elevated text-muted")}><I className="size-7" strokeWidth={1.4} aria-hidden /></span><div className="min-w-0"><h2 className="text-base">{a.name}</h2><p className="text-sm text-muted">{a.description}</p><p className={cn("mt-1.5 flex items-center gap-1.5 text-[13px]", a.earnedAt ? "font-medium text-accent" : "text-muted")}>{a.earnedAt ? <>{t("earned")} <Day at={a.earnedAt} /></> : <><Lock className="size-3.5" aria-hidden />{t("worth", { n: a.points })}</>}</p></div></li>; })}</ul>
  </>;
}
