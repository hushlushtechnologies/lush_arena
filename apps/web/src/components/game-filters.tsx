"use client";
import { Button, cn, Segmented, Select } from "@lush/ui";
import { LayoutGrid, Rows3, Search, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import type { Category } from "@lush/types";
import { usePathname, useRouter } from "@/i18n/routing";
import { CategoryBar, useBarItem } from "./category-bar";

/** Filters live in the address bar, so a filtered library can be shared and the back button works. */
export function GameFilters({ categories, providers, total }: { categories: Category[]; providers: { id: string; name: string }[]; total: number }) {
  const t = useTranslations("games");
  const h = useTranslations("home");
  const own = useBarItem();
  const q = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const [pending, start] = useTransition();
  const [term, setTerm] = useState(q.get("q") ?? "");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => { setTerm(q.get("q") ?? ""); }, [q]);
  const set = (k: Record<string, string | null>) => { const p = new URLSearchParams(q); for (const [a, b] of Object.entries(k)) if (b) p.set(a, b); else p.delete(a); p.delete("page"); start(() => router.replace(`${path}${p.size ? `?${p}` : ""}`, { scroll: false })); };
  const active = ["q", "category", "provider", "mode", "available"].some((k) => q.get(k));
  // Categories without a game yet stand at the end, as on the home page.
  const bar = [{ id: "all", label: h("cats.all"), icon: "" }, ...[...categories].sort((a, b) => Number(b.count > 0) - Number(a.count > 0)).map(own)];
  return (
    <search className="mb-5 grid grid-cols-[minmax(0,1fr)] gap-5 md:gap-6" aria-busy={pending}>
      <CategoryBar label={h("categories")} items={bar} value={q.get("category") ?? "all"} onPick={(id) => set({ category: id === "all" ? null : id })} />
      <div className="grid grid-cols-2 gap-2 md:flex md:flex-wrap">
        <label className="relative col-span-2 min-w-0 md:min-w-56 md:flex-1"><span className="sr-only">{t("search")}</span><Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <input type="search" value={term} placeholder={t("search")} autoComplete="off" onChange={(e) => { const v = e.target.value; setTerm(v); clearTimeout(timer.current); timer.current = setTimeout(() => set({ q: v.trim() || null }), 250); }} className="h-11 w-full rounded-md border border-field bg-card ps-9 pe-3 text-base" /></label>
        {providers.length > 1 && <Select aria-label={t("provider")} className="max-md:col-span-2 md:w-44" value={q.get("provider") ?? ""} onChange={(e) => set({ provider: e.target.value })}><option value="">{t("anyProvider")}</option>{providers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>}
        <Select aria-label={t("mode")} className="md:w-40" value={q.get("mode") ?? ""} onChange={(e) => set({ mode: e.target.value })}><option value="">{t("anyMode")}</option><option value="solo">{t("solo")}</option><option value="multiplayer">{t("multiplayer")}</option></Select>
        <Select aria-label={t("sort")} className="md:w-44" value={q.get("sort") ?? ""} onChange={(e) => set({ sort: e.target.value })}><option value="">{t("sortDefault")}</option><option value="popular">{t("sortPopular")}</option><option value="newest">{t("sortNewest")}</option><option value="name">{t("sortName")}</option></Select>
        <div className="col-span-2 flex min-h-11 flex-wrap items-center gap-x-4 gap-y-2 md:w-full">
          <label className="flex min-h-9 cursor-pointer items-center gap-2 text-sm"><input type="checkbox" className="size-4.5 accent-[var(--accent)]" checked={q.get("available") === "1"} onChange={(e) => set({ available: e.target.checked ? "1" : null })} />{t("availableOnly")}</label>
          <span role="status" className={cn("text-sm text-muted tabular transition-opacity", pending && "opacity-50")}>{t("count", { n: total })}</span>
          {active && <Button variant="ghost" size="sm" className="-ms-2" onClick={() => { setTerm(""); start(() => router.replace(path, { scroll: false })); }}><X />{t("clear")}</Button>}
          <span className="ms-auto"><Segmented label={t("view")} size="sm" value={q.get("view") === "rows" ? "rows" : "grid"} onChange={(v) => set({ view: v === "rows" ? "rows" : null })} items={[{ value: "grid", label: <><LayoutGrid className="size-4.5" aria-hidden /><span className="sr-only">{t("grid")}</span></> }, { value: "rows", label: <><Rows3 className="size-4.5" aria-hidden /><span className="sr-only">{t("rows")}</span></> }]} /></span>
        </div>
      </div>
    </search>
  );
}
