"use client";
import { Badge, Button, Input, Select, Skeleton } from "@lush/ui";
import { Award, Gem, Info, Search, ShieldCheck, Sparkles, Swords, Trophy, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Link } from "@/i18n/routing";
import { useErrorText, useGet } from "@/lib/api";
import { useFmt } from "@/lib/format";
import { BotFailure, BotState } from "./bot";
import { Pager } from "./pager";
import { Figure, Panel, PANEL, PanelHead } from "./panel";
import { NeedsAccount } from "./shell";
const CATS = ["match", "win", "achievement", "event", "welcome", "cosmetic", "adjustment"] as const;
interface Data { balance: number; earned: number; spent: number; week: number; rules: { game: number; win: number; cap: number; welcome: number }; items: { reference: string; amount: number; balanceAfter: number; category: string; description: string; createdAt: string }[]; total: number; page: number; size: number }
const HOW: [key: "game" | "win" | "achievement" | "event" | "welcome", icon: LucideIcon][] = [["game", ShieldCheck], ["win", Swords], ["achievement", Award], ["event", Trophy], ["welcome", Sparkles]];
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
  if (r.isError) return <BotFailure title={t("failed")} message={text(r.error)} retry={() => r.refetch()} retryLabel={t("retry")} />;
  if (!r.data) return <div aria-busy className="grid gap-3"><Skeleton className="h-48 rounded-xl" /><Skeleton className="h-64 rounded-xl" /></div>;
  const d = r.data;
  const th = "px-3 py-2.5 font-medium";
  return <div className="grid grid-cols-[minmax(0,1fr)] gap-5 md:gap-6.5">
    <div className="grid gap-2 md:gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <Panel className="flex flex-col md:p-6">
        <p className="flex items-center gap-2 text-sm text-muted"><Gem className="size-4 text-accent" aria-hidden />{t("balance")}</p>
        <p className="mt-1 flex flex-wrap items-baseline gap-x-2.5"><span className="font-display text-[40px] font-bold leading-tight tabular text-accent">{f.num(d.balance)}</span><span className="text-sm text-muted">{t("unit")}</span></p>
        <dl className="mt-4 grid grid-cols-3 gap-3">{(["week", "earned", "spent"] as const).map((k) => <Figure key={k} label={t(k)}>{f.num(d[k])}</Figure>)}</dl>
        <p className="mt-5 flex items-start gap-2.5 rounded-lg bg-elevated p-3.5 text-sm"><Info className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />{t("noValue")}</p>
        <div className="mt-auto flex flex-wrap gap-2 pt-5"><Button asChild><Link href="/lobby/games?available=1">{t("play")}</Link></Button><Button asChild variant="secondary"><Link href="/settings">{t("useCta")}</Link></Button></div>
      </Panel>
      <Panel aria-labelledby="how" className="md:p-6"><PanelHead id="how" title={t("howTitle")} />
        <ul className="grid gap-1">{HOW.map(([k, I]) => <li key={k} className="flex items-center gap-3 py-1.5"><span className="grid size-10 shrink-0 place-items-center rounded-lg bg-elevated text-accent"><I className="size-5" strokeWidth={1.75} aria-hidden /></span><span className="min-w-0 flex-1 text-sm">{t(`how.${k}`)}</span><span className="shrink-0 text-end font-display font-semibold tabular">{k === "achievement" || k === "event" ? <span className="font-sans text-[13px] font-normal text-muted">{t("how.varies")}</span> : <><bdi>{f.signed(d.rules[k])}</bdi>{k === "welcome" && <span className="ms-1.5 font-sans text-[13px] font-normal text-muted">{t("how.once")}</span>}</>}</span></li>)}</ul>
        <p className="mt-3 text-[13px] text-muted">{t("cap", { n: f.num(d.rules.cap) })}</p></Panel>
    </div>
    <section><div className="mb-3 flex flex-wrap items-center gap-2"><h2 className="me-auto text-[19px]">{t("history")}</h2><label className="relative w-full sm:w-60"><span className="sr-only">{t("search")}</span><Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden /><Input type="search" className="ps-9" placeholder={t("search")} value={q} onChange={(e) => setQ(e.target.value)} /></label><Select aria-label={t("category")} className="w-full sm:w-48" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}><option value="">{t("all")}</option>{CATS.map((c) => <option key={c} value={c}>{t(`cat.${c}`)}</option>)}</Select></div>
      {d.items.length === 0 ? <BotState small pose={term || category ? "search" : "play"} title={term || category ? t("noMatch") : t("empty")}>{term || category ? undefined : t("emptyHint")}</BotState> : <div className={`${PANEL} overflow-x-auto px-1 md:px-2`}><table className="w-full text-sm"><thead><tr className="border-b text-[13px] text-muted"><th scope="col" className={`${th} text-start`}>{t("activity")}</th><th scope="col" className={`${th} hidden text-start md:table-cell`}>{t("reference")}</th><th scope="col" className={`${th} text-end`}>{t("points")}</th><th scope="col" className={`${th} hidden text-end sm:table-cell`}>{t("after")}</th></tr></thead><tbody>{d.items.map((x) => <tr key={x.reference} className="border-b last:border-0"><td className="px-3 py-3"><span className="flex flex-wrap items-center gap-2 font-medium">{t.has(`cat.${x.category}` as never) ? t(`cat.${x.category as "match"}`) : x.category}{["achievement", "event", "cosmetic", "adjustment"].includes(x.category) && <Badge>{x.description}</Badge>}</span><span className="text-[13px] text-muted">{f.dateTime(x.createdAt)}</span></td><td className="hidden px-3 text-[13px] text-muted md:table-cell"><bdi>{x.reference}</bdi></td><td className={`px-3 text-end font-display text-base font-semibold tabular ${x.amount > 0 ? "text-ok" : ""}`}><bdi>{f.signed(x.amount)}</bdi></td><td className="hidden px-3 text-end tabular text-muted sm:table-cell">{f.num(x.balanceAfter)}</td></tr>)}</tbody></table></div>}
      <Pager page={page} size={d.size} total={d.total} onPage={setPage} /></section>
  </div>;
}
