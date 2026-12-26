"use client";
import { Button, cn, Segmented, Select } from "@lush/ui";
import { LayoutGrid, Rows3, Search, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import type { Category } from "@lush/types";
import { usePathname, useRouter } from "@/i18n/routing";

/** Filters live in the address bar, so a filtered library can be shared and the back button works. */
export function GameFilters({ categories, providers, total }: { categories: Category[]; providers: { id: string; name: string }[]; total: number }) {
  const t = useTranslations("games");
  const q = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const [pending, start] = useTransition();
  const [term, setTerm] = useState(q.get("q") ?? "");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => { setTerm(q.get("q") ?? ""); }, [q]);
  const set = (k: Record<string, string | null>) => { const p = new URLSearchParams(q); for (const [a, b] of Object.entries(k)) if (b) p.set(a, b); else p.delete(a); p.delete("page"); start(() => router.replace(`${path}${p.size ? `?${p}` : ""}`, { scroll: false })); };
  const cat = q.get("category") ?? "";
  const active = ["q", "category", "provider", "mode", "available"].some((k) => q.get(k));
  return (
    <search className={cn("mb-6 block transition-opacity", pending && "opacity-70")} aria-busy={pending}>
      <div className="flex flex-wrap gap-2">
        <label className="relative min-w-56 flex-1"><span className="sr-only">{t("search")}</span><Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <input type="search" value={term} placeholder={t("search")} autoComplete="off" onChange={(e) => { const v = e.target.value; setTerm(v); clearTimeout(timer.current); timer.current = setTimeout(() => set({ q: v.trim() || null }), 250); }} className="h-11 w-full rounded-md border border-field bg-card ps-9 pe-3 text-base" /></label>
        {providers.length > 1 && <Select aria-label={t("provider")} className="w-44" value={q.get("provider") ?? ""} onChange={(e) => set({ provider: e.target.value })}><option value="">{t("anyProvider")}</option>{providers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>}
        <Select aria-label={t("mode")} className="w-40 max-sm:flex-1" value={q.get("mode") ?? ""} onChange={(e) => set({ mode: e.target.value })}><option value="">{t("anyMode")}</option><option value="solo">{t("solo")}</option><option value="multiplayer">{t("multiplayer")}</option></Select>
        <Select aria-label={t("sort")} className="w-44 max-sm:flex-1" value={q.get("sort") ?? ""} onChange={(e) => set({ sort: e.target.value })}><option value="">{t("sortDefault")}</option><option value="popular">{t("sortPopular")}</option><option value="newest">{t("sortNewest")}</option><option value="name">{t("sortName")}</option></Select>
        <Segmented label={t("view")} value={q.get("view") === "rows" ? "rows" : "grid"} onChange={(v) => set({ view: v === "rows" ? "rows" : null })} items={[{ value: "grid", label: <><LayoutGrid className="size-4.5" aria-hidden /><span className="sr-only">{t("grid")}</span></> }, { value: "rows", label: <><Rows3 className="size-4.5" aria-hidden /><span className="sr-only">{t("rows")}</span></> }]} />
      </div>
      <div className="scroll-none -mx-3 mt-3 flex items-center gap-1.5 overflow-x-auto px-3 py-1 sm:mx-0 sm:flex-wrap sm:px-1">
        {[{ id: "", name: t("all") }, ...categories].map((c) => <button key={c.id} type="button" aria-pressed={cat === c.id} onClick={() => set({ category: c.id || null })} className="h-9 shrink-0 rounded-md border px-3 text-sm font-medium text-muted hover:border-accent-line hover:text-ink aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent">{c.name}</button>)}
        <label className="ms-1 flex h-9 shrink-0 cursor-pointer items-center gap-2 px-2 text-sm"><input type="checkbox" className="size-4.5 accent-[var(--accent)]" checked={q.get("available") === "1"} onChange={(e) => set({ available: e.target.checked ? "1" : null })} />{t("availableOnly")}</label>
        {active && <Button variant="ghost" size="sm" onClick={() => { setTerm(""); start(() => router.replace(path, { scroll: false })); }}><X />{t("clear")}</Button>}
        <span role="status" className="ms-auto shrink-0 ps-3 text-sm text-muted tabular">{t("count", { n: total })}</span>
      </div>
    </search>
  );
}
