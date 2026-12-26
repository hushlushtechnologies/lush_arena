"use client";
import { Badge, Button, cn, Segmented, Skeleton } from "@lush/ui";
import { Check, FlaskConical, Minus } from "lucide-react";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { useState } from "react";
import type { PlanId } from "@lush/types";
import elite from "@/art/card-plan-elite-v1.webp";
import free from "@/art/card-plan-free-v1.webp";
import plus from "@/art/card-plan-plus-v1.webp";
import { Link, usePathname, useRouter } from "@/i18n/routing";
import { api, useAct, useGet, useMe } from "@/lib/api";
import { useFmt } from "@/lib/format";
import { Confirm } from "./confirm";
import { Panel, PANEL } from "./panel";
export interface Plan { id: PlanId; name: string; tagline: string; monthly: string; annual: string; features: string[] }
interface Current { plan: PlanId; period: "monthly" | "annual"; priceAed: string; startedAt: string; renewsAt: string; cancelAtPeriodEnd: boolean; nextPlan: PlanId | null }
interface Mine { current: Current | null; history: { id: string; plan: PlanId; period: string; status: string; priceAed: string; startedAt: string; endsAt: string }[]; invoices: { number: string; description: string; amountAed: string; status: string; issuedAt: string }[] }
const RANK = { free: 0, plus: 1, elite: 2 } as const;
const CARD = { free, plus, elite };
const MATRIX: [string, boolean, boolean, boolean][] = [["games", true, true, true], ["rooms", true, true, true], ["results", true, true, true], ["noAds", false, true, true], ["privateRooms", false, true, true], ["stats", false, true, true], ["accents", false, true, true], ["custom", false, false, true], ["badge", false, false, true], ["early", false, false, true]];
export function MembershipView({ plans }: { plans: Plan[] }) {
  const t = useTranslations("membership");
  const f = useFmt();
  const me = useMe();
  const router = useRouter();
  const path = usePathname();
  const mine = useGet<Mine>(me ? "/account/membership" : null);
  const cur = mine.data?.current ?? null, own = cur?.plan ?? "free";
  const [period, setPeriod] = useState<"monthly" | "annual">("monthly");
  const refresh = ["/account/membership", "/account/cosmetics"];
  const sub = useAct((planId: PlanId) => api<{ effect: string; at?: string }>("/account/membership/subscribe", { body: { planId, period } }), { refresh, done: (r) => t(`effect.${r.effect as "started"}`, { date: r.at ? f.date(r.at) : "" }) });
  const cancel = useAct(() => api<{ at: string }>("/account/membership/cancel", { body: {} }), { refresh, done: (r) => t("effect.ends", { date: f.date(r.at) }) });
  const name = (id: string) => plans.find((p) => p.id === id)?.name ?? id;
  // One gold button on the page: the next plan above the one the player has.
  const next = plans.find((p) => RANK[p.id] === RANK[own] + 1)?.id;
  const h2 = "mb-3 text-[19px]", table = cn(PANEL, "overflow-x-auto px-1 md:px-2");
  return <div className="grid grid-cols-[minmax(0,1fr)] gap-6 md:gap-8">
    <p className="flex items-start gap-2.5 rounded-lg bg-accent-soft p-3.5 text-sm"><FlaskConical className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden /><span className="max-w-[90ch]">{t("sandbox")}</span></p>
    {me && (mine.isPending ? <Skeleton className="h-28 rounded-xl" /> : <Panel className="flex flex-wrap items-center gap-x-4 gap-y-3"><Image src={CARD[own]} alt="" unoptimized loading="eager" className="h-auto w-28 md:w-32" /><div className="min-w-0 flex-1 basis-44"><h2 className="font-sans text-sm font-normal text-muted">{t("yourPlan")}</h2><p className="font-display text-2xl font-semibold">{name(own)}</p><p className="mt-0.5 text-sm text-muted">{!cur ? t("freeNote") : cur.cancelAtPeriodEnd ? t("endsOn", { date: f.date(cur.renewsAt) }) : cur.nextPlan ? t("changesOn", { plan: name(cur.nextPlan), date: f.date(cur.renewsAt) }) : t("renewsOn", { date: f.date(cur.renewsAt), price: f.aed(Number(cur.priceAed)) })}</p></div>
      {cur && !cur.cancelAtPeriodEnd && <Confirm title={t("cancelTitle")} body={t("cancelBody", { date: f.date(cur.renewsAt) })} action={t("cancelCta")} danger onConfirm={() => cancel.mutateAsync()} trigger={<Button variant="secondary" size="sm">{t("cancelCta")}</Button>} />}</Panel>)}
    <section aria-labelledby="plans"><div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2 id="plans" className="text-[19px]">{t("plans")}</h2><Segmented label={t("billing")} value={period} onChange={setPeriod} items={[{ value: "monthly", label: t("monthly") }, { value: "annual", label: t("annual") }]} /></div>
      <div className="grid gap-2 md:gap-3 lg:grid-cols-3">{plans.map((p) => {
        const price = Number(period === "annual" ? p.annual : p.monthly);
        const saved = Number(p.monthly) * 12 - Number(p.annual);
        const active = own === p.id && (p.id === "free" || cur?.period === period);
        const resume = active && Boolean(cur?.cancelAtPeriodEnd || cur?.nextPlan);
        const label = !me && p.id === "free" ? t("included") : resume ? t("resume") : active ? t("current") : p.id === "free" ? t("included") : RANK[p.id] > RANK[own] ? t("upgrade", { plan: p.name }) : cur?.plan === p.id ? t("switchPeriod") : t("downgrade", { plan: p.name });
        const variant = p.id === next ? "primary" : "secondary";
        return <article key={p.id} className={cn(PANEL, "flex flex-col overflow-hidden", active && me && "outline-2 -outline-offset-2 outline-accent")}>
          <div className="grid justify-items-center bg-elevated px-4 py-3"><Image src={CARD[p.id]} alt="" unoptimized loading="eager" className="h-auto w-full max-w-52 drop-shadow-[0_14px_18px_#0006] lg:max-w-60" /></div>
          <div className="flex flex-1 flex-col p-4 md:p-5"><div className="flex items-center justify-between gap-2"><h3 className="text-xl">{p.name}</h3>{active && me && <Badge tone="accent">{t("yours")}</Badge>}</div><p className="text-sm text-muted">{p.tagline}</p>
            <p className="mt-3 flex items-baseline gap-2"><span className="font-display text-[32px] font-bold leading-none tabular"><bdi>{f.aed(price)}</bdi></span>{price > 0 && <span className="text-sm text-muted">{t(period === "annual" ? "perYear" : "perMonth")}</span>}</p><p className="mt-1 h-5 text-[13px] text-muted">{period === "annual" && saved > 0 ? t("saves", { amount: f.aed(saved) }) : ""}</p>
            <ul className="mt-3 flex-1 space-y-2 text-sm">{p.features.map((x) => <li key={x} className="flex gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />{x}</li>)}</ul>
            <div className="mt-5">{p.id === "free" || (active && !resume) ? <Button variant="secondary" disabled className="w-full">{label}</Button> : me ? <Confirm title={label} body={<><p>{t("confirmBody", { plan: p.name, price: f.aed(price), period: t(period === "annual" ? "perYear" : "perMonth") })}</p><p className="mt-2 font-medium text-ink">{t("noPayment")}</p></>} action={t("confirmCta")} busy={sub.isPending} onConfirm={() => sub.mutateAsync(p.id).catch(() => undefined)} trigger={<Button className="w-full" variant={variant}>{label}</Button>} /> : <Button className="w-full" variant={variant} onClick={() => router.push(`/login?next=${encodeURIComponent(path)}`)}>{t("signInTo", { plan: p.name })}</Button>}</div></div></article>; })}</div>
      <p className="mt-4 text-sm text-muted">{t("fair")} <Link href="/legal/subscriptions" className="text-accent underline underline-offset-4">{t("termsLink")}</Link></p></section>
    <section><h2 className={h2}>{t("compare")}</h2><div className={table}><table className="w-full text-sm"><thead><tr className="border-b"><th scope="col" className="px-3 py-3 text-start font-medium text-muted">{t("feature")}</th>{plans.map((p) => <th key={p.id} scope="col" className="w-18 px-1 py-3 text-center font-display font-semibold sm:w-32">{p.name}</th>)}</tr></thead><tbody>{MATRIX.map(([k, ...v]) => <tr key={k} className="border-b last:border-0"><th scope="row" className="px-3 py-3 text-start font-normal">{t(`matrix.${k}` as never)}</th>{v.map((on, i) => <td key={i} className="py-3 text-center">{on ? <><Check className="mx-auto size-4.5 text-accent" aria-hidden /><span className="sr-only">{t("yes")}</span></> : <><Minus className="mx-auto size-4.5 text-line-strong" aria-hidden /><span className="sr-only">{t("no")}</span></>}</td>)}</tr>)}</tbody></table></div></section>
    {me && mine.data && mine.data.invoices.length > 0 && <section><h2 className={h2}>{t("invoices")}</h2><div className={table} tabIndex={0} role="region" aria-label={t("invoices")}><table className="w-full min-w-[520px] text-sm"><thead><tr className="border-b text-[13px] text-muted">{(["number", "item", "issued", "amount", "status"] as const).map((k) => <th key={k} scope="col" className={cn("px-3 py-2.5 font-medium", k === "amount" ? "text-end" : "text-start")}>{t(k)}</th>)}</tr></thead><tbody>{mine.data.invoices.map((i) => <tr key={i.number} className="border-b last:border-0"><td className="px-3 py-3"><bdi>{i.number}</bdi></td><td className="px-3">{i.description}</td><td className="px-3 text-muted">{f.date(i.issuedAt)}</td><td className="px-3 text-end tabular"><bdi>{f.aed(Number(i.amountAed))}</bdi></td><td className="px-3"><Badge>{t("sandboxStatus")}</Badge></td></tr>)}</tbody></table></div></section>}
    {me && mine.data && mine.data.history.length > 0 && <section><h2 className={h2}>{t("history")}</h2><ul className={cn(PANEL, "divide-y px-4")}>{mine.data.history.map((h) => <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"><span className="font-medium">{name(h.plan)} · {t(h.period as "monthly")}</span><span className="text-muted">{f.date(h.startedAt)} – {f.date(h.endsAt)}</span><Badge tone={h.status === "active" ? "ok" : "neutral"}>{t(`state.${h.status as "active"}`)}</Badge></li>)}</ul></section>}
  </div>;
}
