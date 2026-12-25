"use client";
import { Badge, Button, Card, cn, Segmented, Skeleton } from "@lush/ui";
import { Check, FlaskConical, Minus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { PlanId } from "@lush/types";
import { Link, usePathname, useRouter } from "@/i18n/routing";
import { api, useAct, useGet, useMe } from "@/lib/api";
import { useFmt } from "@/lib/format";
import { Confirm } from "./confirm";
export interface Plan { id: PlanId; name: string; tagline: string; monthly: string; annual: string; features: string[] }
interface Current { plan: PlanId; period: "monthly" | "annual"; priceAed: string; startedAt: string; renewsAt: string; cancelAtPeriodEnd: boolean; nextPlan: PlanId | null }
interface Mine { current: Current | null; history: { id: string; plan: PlanId; period: string; status: string; priceAed: string; startedAt: string; endsAt: string }[]; invoices: { number: string; description: string; amountAed: string; status: string; issuedAt: string }[] }
const RANK = { free: 0, plus: 1, elite: 2 } as const;
const MATRIX: [string, boolean, boolean, boolean][] = [["games", true, true, true], ["rooms", true, true, true], ["results", true, true, true], ["noAds", false, true, true], ["privateRooms", false, true, true], ["stats", false, true, true], ["accents", false, true, true], ["custom", false, false, true], ["badge", false, false, true], ["early", false, false, true]];
export function MembershipView({ plans }: { plans: Plan[] }) {
  const t = useTranslations("membership");
  const f = useFmt();
  const me = useMe();
  const router = useRouter();
  const path = usePathname();
  const mine = useGet<Mine>(me ? "/account/membership" : null);
  const cur = mine.data?.current ?? null;
  const [period, setPeriod] = useState<"monthly" | "annual">("monthly");
  const refresh = ["/account/membership", "/account/cosmetics"];
  const sub = useAct((planId: PlanId) => api<{ effect: string; at?: string }>("/account/membership/subscribe", { body: { planId, period } }), { refresh, done: (r) => t(`effect.${r.effect as "started"}`, { date: r.at ? f.date(r.at) : "" }) });
  const cancel = useAct(() => api<{ at: string }>("/account/membership/cancel", { body: {} }), { refresh, done: (r) => t("effect.ends", { date: f.date(r.at) }) });
  const name = (id: string) => plans.find((p) => p.id === id)?.name ?? id;
  return <div className="space-y-10">
    <p className="flex max-w-[80ch] items-start gap-2.5 rounded-lg border border-accent-line bg-accent-soft p-4 text-sm"><FlaskConical className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />{t("sandbox")}</p>
    {me && (mine.isPending ? <Skeleton className="h-24" /> : <Card className="flex flex-wrap items-center justify-between gap-4 p-5"><div><p className="text-sm text-muted">{t("yourPlan")}</p><p className="font-display text-2xl font-semibold">{name(cur?.plan ?? "free")}</p><p className="mt-0.5 text-sm text-muted">{!cur ? t("freeNote") : cur.cancelAtPeriodEnd ? t("endsOn", { date: f.date(cur.renewsAt) }) : cur.nextPlan ? t("changesOn", { plan: name(cur.nextPlan), date: f.date(cur.renewsAt) }) : t("renewsOn", { date: f.date(cur.renewsAt), price: f.aed(Number(cur.priceAed)) })}</p></div>
      {cur && !cur.cancelAtPeriodEnd && <Confirm title={t("cancelTitle")} body={t("cancelBody", { date: f.date(cur.renewsAt) })} action={t("cancelCta")} danger onConfirm={() => cancel.mutateAsync()} trigger={<Button variant="secondary" size="sm">{t("cancelCta")}</Button>} />}</Card>)}
    <section><div className="mb-5"><Segmented label={t("billing")} value={period} onChange={setPeriod} items={[{ value: "monthly", label: t("monthly") }, { value: "annual", label: t("annual") }]} /></div>
      <div className="grid gap-4 lg:grid-cols-3">{plans.map((p) => {
        const price = Number(period === "annual" ? p.annual : p.monthly);
        const saved = Number(p.monthly) * 12 - Number(p.annual);
        const active = (cur?.plan ?? "free") === p.id && (p.id === "free" || cur?.period === period);
        const resume = active && Boolean(cur?.cancelAtPeriodEnd || cur?.nextPlan);
        const label = !me && p.id === "free" ? t("included") : resume ? t("resume") : active ? t("current") : p.id === "free" ? t("included") : RANK[p.id] > RANK[cur?.plan ?? "free"] ? t("upgrade", { plan: p.name }) : cur?.plan === p.id ? t("switchPeriod") : t("downgrade", { plan: p.name });
        return <article key={p.id} className={cn("flex flex-col rounded-xl border p-6", p.id === "elite" ? "border-[#d4af3759] bg-lacquer text-[#faf9f6]" : "bg-card")}><div className="flex items-center justify-between"><h2 className="text-2xl">{p.name}</h2>{active && me && <Badge tone={p.id === "elite" ? "gold" : "accent"}>{t("yours")}</Badge>}</div><p className={cn("text-sm", p.id === "elite" ? "text-[#d8d3c6]" : "text-muted")}>{p.tagline}</p>
          <p className="mt-5 flex items-baseline gap-2"><span className={cn("font-display text-4xl font-bold tabular", p.id === "elite" && "text-champagne")}><bdi>{f.aed(price)}</bdi></span>{price > 0 && <span className={cn("text-sm", p.id === "elite" ? "text-[#b9b2a0]" : "text-muted")}>{t(period === "annual" ? "perYear" : "perMonth")}</span>}</p><p className={cn("h-5 text-[13px]", p.id === "elite" ? "text-[#b9b2a0]" : "text-muted")}>{period === "annual" && saved > 0 ? t("saves", { amount: f.aed(saved) }) : ""}</p>
          <ul className="mt-5 flex-1 space-y-2 text-[15px]">{p.features.map((x) => <li key={x} className="flex gap-2.5"><Check className={cn("mt-1 size-4 shrink-0", p.id === "elite" ? "text-champagne" : "text-accent")} aria-hidden />{x}</li>)}</ul>
          <div className="mt-6">{p.id === "free" || (active && !resume) ? <Button variant="secondary" disabled className={cn("w-full", p.id === "elite" && "bg-transparent text-[#faf9f6]")}>{label}</Button> : me ? <Confirm title={label} body={<><p>{t("confirmBody", { plan: p.name, price: f.aed(price), period: t(period === "annual" ? "perYear" : "perMonth") })}</p><p className="mt-2 font-medium text-ink">{t("noPayment")}</p></>} action={t("confirmCta")} busy={sub.isPending} onConfirm={() => sub.mutateAsync(p.id).catch(() => undefined)} trigger={<Button className="w-full" variant={p.id === "elite" || RANK[p.id] > RANK[cur?.plan ?? "free"] ? "primary" : "secondary"}>{label}</Button>} /> : <Button className="w-full" onClick={() => router.push(`/login?next=${encodeURIComponent(path)}`)}>{t("signInTo", { plan: p.name })}</Button>}</div></article>; })}</div>
      <p className="mt-4 text-sm text-muted">{t("fair")} <Link href="/legal/subscriptions" className="text-accent underline underline-offset-4">{t("termsLink")}</Link></p></section>
    <section><h2 className="mb-3 text-xl">{t("compare")}</h2><Card className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b"><th scope="col" className="px-4 py-3 text-start font-medium text-muted">{t("feature")}</th>{plans.map((p) => <th key={p.id} scope="col" className="w-20 px-2 py-3 text-center font-display font-semibold sm:w-32">{p.name}</th>)}</tr></thead><tbody>{MATRIX.map(([k, ...v]) => <tr key={k} className="border-b last:border-0"><th scope="row" className="px-4 py-3 text-start font-normal">{t(`matrix.${k}` as never)}</th>{v.map((on, i) => <td key={i} className="py-3 text-center">{on ? <><Check className="mx-auto size-4.5 text-accent" aria-hidden /><span className="sr-only">{t("yes")}</span></> : <><Minus className="mx-auto size-4.5 text-line-strong" aria-hidden /><span className="sr-only">{t("no")}</span></>}</td>)}</tr>)}</tbody></table></Card></section>
    {me && mine.data && mine.data.invoices.length > 0 && <section><h2 className="mb-3 text-xl">{t("invoices")}</h2><Card className="overflow-x-auto"><table className="w-full min-w-[520px] text-sm"><thead><tr className="border-b text-[13px] text-muted">{(["number", "item", "issued", "amount", "status"] as const).map((k) => <th key={k} scope="col" className={cn("px-4 py-2.5 font-medium", k === "amount" ? "text-end" : "text-start")}>{t(k)}</th>)}</tr></thead><tbody>{mine.data.invoices.map((i) => <tr key={i.number} className="border-b last:border-0"><td className="px-4 py-3"><bdi>{i.number}</bdi></td><td className="px-4">{i.description}</td><td className="px-4 text-muted">{f.date(i.issuedAt)}</td><td className="px-4 text-end tabular"><bdi>{f.aed(Number(i.amountAed))}</bdi></td><td className="px-4"><Badge>{t("sandboxStatus")}</Badge></td></tr>)}</tbody></table></Card></section>}
    {me && mine.data && mine.data.history.length > 0 && <section><h2 className="mb-3 text-xl">{t("history")}</h2><Card className="px-4"><ul className="divide-y">{mine.data.history.map((h) => <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"><span className="font-medium">{name(h.plan)} · {t(h.period as "monthly")}</span><span className="text-muted">{f.date(h.startedAt)} – {f.date(h.endsAt)}</span><Badge tone={h.status === "active" ? "ok" : "neutral"}>{t(`state.${h.status as "active"}`)}</Badge></li>)}</ul></Card></section>}
  </div>;
}
