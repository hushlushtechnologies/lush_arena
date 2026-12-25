"use client";
import { Badge, Card, Empty, Failure, Input, Select, Skeleton } from "@lush/ui";
import { Gem, Info, Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useErrorText, useGet } from "@/lib/api";
import { useFmt } from "@/lib/format";
import { Pager } from "./pager";
import { NeedsAccount } from "./shell";
const CATS = ["match", "win", "achievement", "event", "welcome", "cosmetic", "adjustment"] as const;
interface Data { balance: number; earned: number; spent: number; week: number; items: { reference: string; amount: number; balanceAfter: number; category: string; description: string; createdAt: string }[]; total: number; page: number; size: number }
export const Wallet = () => <NeedsAccount><WalletIn /></NeedsAccount>;
function WalletIn() {
  const t = useTranslations("wallet");
  const text = useErrorText();
  const f = useFmt();
  const [page, setPage] = useState(1);
  const [category, setCategory] = useState("");
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  useEffect(() => { const h = setTimeout(() => { setTerm(q.trim()); setPage(1); }, 250); return () => clearTimeout(h); }, [q]);
  const r = useGet<Data>("/account/wallet", { page, category, q: term }, { placeholderData: (p) => p });
  if (r.isError) return <Failure title={t("failed")} message={text(r.error)} retry={() => r.refetch()} retryLabel={t("retry")} />;
  if (!r.data) return <div className="space-y-4"><Skeleton className="h-40" /><Skeleton className="h-64" /></div>;
  const d = r.data;
  return <div className="space-y-8">
    <section className="grid gap-px overflow-hidden rounded-xl border border-[#d4af3740] bg-[#d4af3726] text-[#faf9f6] md:grid-cols-[1.6fr_1fr_1fr_1fr]"><div className="bg-lacquer p-6 sm:p-7"><p className="flex items-center gap-2 text-sm text-[#d8d3c6]"><Gem className="size-4 text-champagne" aria-hidden />{t("balance")}</p><p className="mt-1 font-display text-5xl font-bold tabular text-champagne">{f.num(d.balance)}</p><p className="text-sm text-[#b9b2a0]">{t("unit")}</p></div>{([["week", d.week], ["earned", d.earned], ["spent", d.spent]] as const).map(([k, v]) => <div key={k} className="bg-lacquer p-5 sm:p-7"><p className="text-sm text-[#b9b2a0]">{t(k)}</p><p className="mt-1 font-display text-2xl font-semibold tabular">{f.num(v)}</p></div>)}</section>
    <p className="flex max-w-[75ch] items-start gap-2.5 text-sm text-muted"><Info className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />{t("noValue")}</p>
    <section><div className="mb-3 flex flex-wrap items-center gap-2"><h2 className="me-auto text-xl">{t("history")}</h2><label className="relative w-full sm:w-60"><span className="sr-only">{t("search")}</span><Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden /><Input type="search" className="ps-9" placeholder={t("search")} value={q} onChange={(e) => setQ(e.target.value)} /></label><Select aria-label={t("category")} className="w-full sm:w-48" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}><option value="">{t("all")}</option>{CATS.map((c) => <option key={c} value={c}>{t(`cat.${c}`)}</option>)}</Select></div>
      {d.items.length === 0 ? <Empty icon={Gem} title={term || category ? t("noMatch") : t("empty")}>{term || category ? undefined : t("emptyHint")}</Empty> : <Card className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b text-[13px] text-muted"><th scope="col" className="px-4 py-2.5 text-start font-medium">{t("activity")}</th><th scope="col" className="hidden px-4 py-2.5 text-start font-medium md:table-cell">{t("reference")}</th><th scope="col" className="px-4 py-2.5 text-end font-medium">{t("points")}</th><th scope="col" className="hidden px-4 py-2.5 text-end font-medium sm:table-cell">{t("after")}</th></tr></thead><tbody>{d.items.map((x) => <tr key={x.reference} className="border-b last:border-0"><td className="px-4 py-3"><span className="flex flex-wrap items-center gap-2 font-medium">{t.has(`cat.${x.category}` as never) ? t(`cat.${x.category as "match"}`) : x.category}{["achievement", "event", "cosmetic", "adjustment"].includes(x.category) && <Badge>{x.description}</Badge>}</span><span className="text-[13px] text-muted">{f.dateTime(x.createdAt)}</span></td><td className="hidden px-4 text-[13px] text-muted md:table-cell"><bdi>{x.reference}</bdi></td><td className={`px-4 text-end font-display text-base font-semibold tabular ${x.amount > 0 ? "text-ok" : ""}`}><bdi>{f.signed(x.amount)}</bdi></td><td className="hidden px-4 text-end tabular text-muted sm:table-cell">{f.num(x.balanceAfter)}</td></tr>)}</tbody></table></Card>}
      <Pager page={page} size={d.size} total={d.total} onPage={setPage} /></section>
  </div>;
}
