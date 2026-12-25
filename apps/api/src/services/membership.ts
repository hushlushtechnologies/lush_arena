import { Inject, Injectable } from "@nestjs/common";
import type { Locale, PlanId } from "@lush/types";
import { badRequest, notFound } from "../common/http";
import { Db } from "../db/database";
import { Mailer, Notifier } from "./core";

/** Sandbox billing: real subscription state, no payment provider, no money. */
@Injectable()
export class Membership {
  constructor(@Inject(Db) private readonly db: Db, @Inject(Notifier) private readonly notify: Notifier, @Inject(Mailer) private readonly mail: Mailer) {}

  /** Rolls subscriptions forward when their period ends. Called on read, so no scheduler is needed yet. */
  private async roll(userId: string) {
    for (let i = 0; i < 36; i++) {
      const s = await this.db.one("select * from subscriptions where user_id = $1 and status = 'active' and renews_at <= now()", [userId]);
      if (!s) return;
      await this.db.tx(async () => {
        const next: string = s.next_plan_id ?? s.plan_id;
        const ends = s.cancel_at_period_end || next === "free";
        await this.db.run("update subscriptions set status = $2, ended_at = renews_at where id = $1", [s.id, "expired"]);
        if (ends) await this.notify.send(userId, { category: "membership", title: "Your membership has ended", titleAr: "انتهت عضويتك", body: "You are on the Free plan. Every game is still open to you.", bodyAr: "أنت الآن على الخطة المجانية وجميع الألعاب ما زالت متاحة.", link: "/membership" });
        else { await this.create(userId, next as PlanId, s.period, new Date(s.renews_at)); await this.notify.send(userId, { category: "membership", title: "Membership renewed", titleAr: "تم تجديد العضوية", body: "Sandbox renewal. No payment was taken.", bodyAr: "تجديد تجريبي دون أي دفع.", link: "/membership" }); }
      });
    }
  }
  private async create(userId: string, planId: PlanId, period: "monthly" | "annual", from = new Date()) {
    const p = await this.db.one("select * from membership_plans where id = $1 and is_active", [planId]);
    if (!p) throw notFound("Plan");
    const price = period === "annual" ? p.annual_aed : p.monthly_aed;
    const s = await this.db.one(`insert into subscriptions (user_id, plan_id, period, status, price_aed, started_at, renews_at) values ($1,$2,$3,'active',$4,$5::timestamptz,$5::timestamptz + $6::interval) returning id, renews_at`, [userId, planId, period, price, from, period === "annual" ? "1 year" : "1 month"]);
    await this.db.run("insert into subscription_invoices (number, subscription_id, user_id, description, amount_aed, issued_at) values ('SBX-' || to_char($5::timestamptz, 'YYYYMM') || '-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,8)), $1,$2,$3,$4,$5::timestamptz)", [s!.id, userId, `${p.name} (${period})`, price, from]);
    return { ...s!, plan: p } as { id: string; renews_at: Date; plan: { name: string; name_ar: string } };
  }
  async current(userId: string) {
    await this.roll(userId);
    const s = await this.db.one(`select s.id, s.plan_id as plan, s.period, s.price_aed as "priceAed", s.started_at as "startedAt", s.renews_at as "renewsAt", s.cancel_at_period_end as "cancelAtPeriodEnd", s.next_plan_id as "nextPlan", s.renewal_notice_at, p.name, p.name_ar, p.entitlements
      from subscriptions s join membership_plans p on p.id = s.plan_id where s.user_id = $1 and s.status = 'active'`, [userId]);
    if (s && !s.renewal_notice_at && new Date(s.renewsAt).getTime() - Date.now() < 3 * 86_400_000) {
      await this.db.run("update subscriptions set renewal_notice_at = now() where id = $1", [s.id]);
      await this.notify.send(userId, s.cancelAtPeriodEnd
        ? { category: "membership", title: "Your membership ends soon", titleAr: "تنتهي عضويتك قريبًا", link: "/membership" }
        : { category: "membership", title: "Your membership renews soon", titleAr: "تتجدد عضويتك قريبًا", link: "/membership" });
    }
    return s;
  }
  async plan(userId: string) {
    const s = await this.db.one("select s.plan_id, p.name, p.name_ar, p.entitlements from subscriptions s join membership_plans p on p.id = s.plan_id where s.user_id = $1 and s.status = 'active' and s.renews_at > now()", [userId]);
    return { id: (s?.plan_id ?? "free") as PlanId, name: s?.name ?? "Free", nameAr: s?.name_ar ?? "المجاني", entitlements: (s?.entitlements ?? []) as string[] };
  }
  async can(userId: string, entitlement: string) { return (await this.plan(userId)).entitlements.includes(entitlement); }

  async subscribe(userId: string, planId: "plus" | "elite", period: "monthly" | "annual", locale: Locale) {
    const cur = await this.current(userId);
    const rank = { free: 0, plus: 1, elite: 2 } as Record<string, number>;
    if (cur?.plan === planId && cur.period === period && !cur.cancelAtPeriodEnd && !cur.nextPlan) throw badRequest("samePlan", "You already have this plan.");
    if (cur?.plan === planId && cur.period === period) { await this.db.run("update subscriptions set cancel_at_period_end = false, next_plan_id = null where id = $1", [cur.id]); return { effect: "resumed" }; }
    if (cur && rank[planId]! < rank[cur.plan]!) { await this.db.run("update subscriptions set next_plan_id = $2, cancel_at_period_end = false where id = $1", [cur.id, planId]); return { effect: "scheduled", at: cur.renewsAt }; }
    const made = await this.db.tx(async () => {
      if (cur) await this.db.run("update subscriptions set status = 'cancelled', ended_at = now() where id = $1", [cur.id]);
      const c = await this.create(userId, planId, period);
      await this.notify.send(userId, { category: "membership", title: `${c.plan.name} is active`, titleAr: `عضوية ${c.plan.name_ar} مفعّلة`, body: "Sandbox subscription. No payment was taken.", bodyAr: "اشتراك تجريبي دون أي دفع.", link: "/membership" });
      return c;
    });
    const u = await this.db.one("select u.email, p.display_name from auth.users u join profiles p on p.id = u.id where u.id = $1", [userId]);
    await this.mail.send(u!.email, "membership_started", locale, { name: u!.display_name, plan: locale === "ar" ? made.plan.name_ar : made.plan.name, date: new Date(made.renews_at).toISOString().slice(0, 10) });
    return { effect: "started" };
  }
  async cancel(userId: string) {
    const cur = await this.current(userId);
    if (!cur) throw badRequest("noSubscription", "You do not have an active membership.");
    await this.db.run("update subscriptions set cancel_at_period_end = true, next_plan_id = null where id = $1", [cur.id]);
    return { effect: "ends", at: cur.renewsAt };
  }
}
