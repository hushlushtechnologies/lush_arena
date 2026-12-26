import { Controller, Get, Inject, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { Require, User, type SessionUser } from "../common/http";
import { Db } from "../db/database";
import { Presence, Settings } from "../services/core";

const DAY = /^\d{4}-\d{2}-\d{2}$/;
/** Work that waits for a decision by staff. Each count is sent only to people who may open the module it links to. */
const WAITING: Record<string, string> = {
  support: "select count(*)::int as n from support_tickets where status = 'open'",
  complaints: "select count(*)::int as n from support_tickets where status = 'open' and category in ('game_result','account','subscription')",
  verifications: "select count(*)::int as n from account_verifications where status = 'pending'",
  reports: "select count(*)::int as n from player_reports where status = 'open'",
  anti_cheat: "select count(*)::int as n from anti_cheat_flags where status = 'open'",
  results: "select count(*)::int as n from result_reviews where status = 'open'",
};
@ApiTags("Administration") @Controller("admin/analytics")
export class AnalyticsController {
  constructor(@Inject(Db) private readonly db: Db, @Inject(Settings) private readonly settings: Settings, @Inject(Presence) private readonly presence: Presence) {}
  private demoRows: { at: number; any: boolean } | null = null;
  /** Whether the labelled sample rows exist at all. A real project has none, also while the setting to show them is on. */
  private async hasDemo() {
    if (!this.demoRows || Date.now() - this.demoRows.at > 60_000) this.demoRows = { at: Date.now(), any: (await this.db.one("select exists (select 1 from profiles where is_demo) or exists (select 1 from matches where is_demo) or exists (select 1 from expenses where is_demo) as any"))!.any };
    return this.demoRows.any;
  }
  private async scope(q: Record<string, string>) {
    const [demo, any] = await Promise.all([this.settings.get("include_demo_data", true), this.hasDemo()]);
    const to = DAY.test(q.to ?? "") ? q.to! : new Date().toISOString().slice(0, 10);
    const from = DAY.test(q.from ?? "") ? q.from! : new Date(Date.parse(to) - 29 * 86_400_000).toISOString().slice(0, 10);
    return { demo, from, to, meta: { from, to, includesDemo: demo && any } };
  }
  private series(from: string, to: string, inner: string) { return this.db.many(`select to_char(d, 'YYYY-MM-DD') as day, ${inner} from generate_series($1::date, $2::date, interval '1 day') d order by d`, [from, to]); }
  private D(demo: boolean, a: string) { return demo ? "true" : `not ${a}.is_demo`; }

  @Require("dashboard.view") @Get("overview") async overview(@Query() q: Record<string, string>, @User() u: SessionUser) {
    const { demo, from, to, meta } = await this.scope(q);
    const p = this.D(demo, "p"); const m = this.D(demo, "m");
    const span = (a: string, b: string, name: string) => `(select count(*)::int from profiles p where ${p} and p.created_at >= ${a} and p.created_at < ${b}) as "${name}Registrations", (select count(distinct r.user_id)::int from match_results r join matches m on m.id = r.match_id where ${m} and r.created_at >= ${a} and r.created_at < ${b}) as "${name}Active", (select count(*)::int from matches m where ${m} and m.status = 'completed' and m.started_at >= ${a} and m.started_at < ${b}) as "${name}Matches"`;
    const mine = Object.keys(WAITING).filter((k) => u.permissions.has(`${k}.view`) && !(k === "complaints" && u.permissions.has("support.view")));
    const [t, series, games, tickets, members, period, waiting] = await Promise.all([
      this.db.one(`select (select count(*)::int from profiles p where ${p}) as users, (select count(distinct r.user_id)::int from match_results r join matches m on m.id = r.match_id where ${m} and r.created_at >= date_trunc('day', now())) as dau,
        (select count(distinct r.user_id)::int from match_results r join matches m on m.id = r.match_id where ${m} and r.created_at > now() - interval '30 days') as mau, (select count(*)::int from matches m where ${m}) as matches, (select count(*)::int from matches m where ${m} and m.status = 'completed') as completed,
        (select count(*)::int from games) as games, (select count(*)::int from games where status = 'published') as published, (select count(*)::int from anti_cheat_flags where status = 'open') as flags,
        (select count(*)::int from profiles p where ${p} and p.created_at > now() - interval '7 days') as "newUsers"`),
      this.series(from, to, `(select count(*)::int from profiles p where ${p} and p.created_at >= d and p.created_at < d + interval '1 day') as registrations, (select count(distinct r.user_id)::int from match_results r join matches m on m.id = r.match_id where ${m} and r.created_at >= d and r.created_at < d + interval '1 day') as active, (select count(*)::int from matches m where ${m} and m.status = 'completed' and m.started_at >= d and m.started_at < d + interval '1 day') as matches`),
      this.db.many(`select g.id, g.name, count(m.id)::int as matches from games g left join matches m on m.game_id = g.id and ${m} and m.status = 'completed' and m.started_at >= $1::date and m.started_at < $2::date + 1 where g.is_playable group by g.id, g.name order by 3 desc`, [from, to]),
      this.db.one("select count(*) filter (where status = 'open')::int as open, count(*)::int as total, round(avg(extract(epoch from first_response_at - created_at) / 3600)::numeric, 1) as hours from support_tickets"),
      this.db.one(`select count(*)::int as n, coalesce(sum(case when s.period = 'annual' then s.price_aed / 12 else s.price_aed end), 0) as mrr from subscriptions s join profiles p on p.id = s.user_id where s.status = 'active' and ${p}`),
      this.db.one(`select ${span("$1::date", "$2::date + 1", "now")}, ${span("$1::date - ($2::date - $1::date + 1)", "$1::date", "before")}`, [from, to]),
      Promise.all(mine.map(async (k) => [k, (await this.db.one(WAITING[k]!))!.n as number] as const)),
    ]);
    return { meta, period, waiting: Object.fromEntries(waiting), totals: { ...t, online: this.presence.total, members: members!.n, mrr: members!.mrr }, series, games, tickets };
  }
  @Require("user_analytics.view") @Get("users") async users(@Query() q: Record<string, string>) {
    const { demo, from, to, meta } = await this.scope(q);
    const p = this.D(demo, "p"); const m = this.D(demo, "m");
    const [series, countries, cohorts, session, funnel] = await Promise.all([
      this.series(from, to, `(select count(*)::int from profiles p where ${p} and p.created_at >= d and p.created_at < d + interval '1 day') as registrations, (select count(distinct r.user_id)::int from match_results r join matches m on m.id = r.match_id where ${m} and r.created_at >= d and r.created_at < d + interval '1 day') as active`),
      this.db.many(`select g.name as country, count(*)::int as players from profiles p join regions g on g.code = p.country where ${p} group by 1 order by 2 desc limit 8`),
      this.db.many(`with c as (select p.id, date_trunc('week', p.created_at) as week, p.created_at from profiles p where ${p} and p.created_at > now() - interval '8 weeks'), a as (select c.week, c.id, now() - c.created_at as member, r.created_at - c.created_at as age from c left join match_results r on r.user_id = c.id)
        select to_char(week, 'YYYY-MM-DD') as week, count(distinct id)::int as size, ${[1, 7, 14].map((n) => `count(distinct id) filter (where member >= interval '${n} days')::int as n${n}`).join(", ")}, count(distinct id) filter (where age >= interval '1 day')::int as d1, count(distinct id) filter (where age >= interval '7 days')::int as d7, count(distinct id) filter (where age >= interval '14 days')::int as d14 from a group by 1 order by 1`),
      this.db.one(`select coalesce(round(avg(ms) / 60000, 1), 0) as minutes from (select sum(r.duration_ms) as ms from match_results r join matches m on m.id = r.match_id where ${m} and r.created_at >= $1::date and r.created_at < $2::date + 1 group by r.user_id, date_trunc('day', r.created_at)) x`, [from, to]),
      this.db.one(`select count(*)::int as registered, count(*) filter (where u.email_confirmed_at is not null)::int as confirmed, count(*) filter (where exists (select 1 from match_results r where r.user_id = p.id))::int as played, count(*) filter (where exists (select 1 from subscriptions s where s.user_id = p.id))::int as subscribed from profiles p join auth.users u on u.id = p.id where ${p}`),
    ]);
    return { meta, series, countries, cohorts, sessionMinutes: session!.minutes, funnel };
  }
  @Require("game_analytics.view") @Get("games") async games(@Query() q: Record<string, string>) {
    const { demo, from, to, meta } = await this.scope(q);
    const m = this.D(demo, "m");
    const rows = await this.db.many(`select g.id, g.name, count(distinct m.id)::int as matches, count(distinct m.id) filter (where m.status = 'completed')::int as completed, count(distinct m.id) filter (where m.mode = 'multiplayer')::int as multiplayer, count(distinct r.user_id)::int as players, coalesce(round(avg(r.score)),0)::int as "avgScore", coalesce(max(r.score),0)::int as "topScore", coalesce(round(avg(r.duration_ms) / 1000),0)::int as "avgSeconds"
      from games g left join matches m on m.game_id = g.id and ${m} and m.started_at >= $1::date and m.started_at < $2::date + 1 left join match_results r on r.match_id = m.id where g.is_playable group by g.id, g.name order by 3 desc`, [from, to]);
    const series = await this.series(from, to, `(select count(*)::int from matches m where ${m} and m.mode = 'solo' and m.status = 'completed' and m.started_at >= d and m.started_at < d + interval '1 day') as solo, (select count(*)::int from matches m where ${m} and m.mode = 'multiplayer' and m.status = 'completed' and m.started_at >= d and m.started_at < d + interval '1 day') as multiplayer`);
    return { meta, rows, series };
  }
  @Require("revenue.view") @Get("revenue") async revenue() {
    const { demo, meta } = await this.scope({});
    const p = this.D(demo, "p");
    const [plans, months, t, ads] = await Promise.all([
      this.db.many(`select m.id, m.name, count(s.id)::int as members, coalesce(sum(case when s.period = 'annual' then s.price_aed / 12 else s.price_aed end), 0) as mrr from membership_plans m left join (select s.* from subscriptions s join profiles p on p.id = s.user_id where s.status = 'active' and ${p}) s on s.plan_id = m.id where m.id <> 'free' group by m.id, m.name, m.position order by m.position`),
      this.db.many(`select to_char(d, 'YYYY-MM') as month, coalesce((select sum(i.amount_aed) from subscription_invoices i join subscriptions s on s.id = i.subscription_id join profiles p on p.id = i.user_id where ${p} and s.plan_id = 'plus' and date_trunc('month', i.issued_at) = d), 0) as plus, coalesce((select sum(i.amount_aed) from subscription_invoices i join subscriptions s on s.id = i.subscription_id join profiles p on p.id = i.user_id where ${p} and s.plan_id = 'elite' and date_trunc('month', i.issued_at) = d), 0) as elite from generate_series(date_trunc('month', now()) - interval '5 months', date_trunc('month', now()), interval '1 month') d order by d`),
      this.db.one(`select (select count(*)::int from profiles p where ${p}) as users, (select count(distinct s.user_id)::int from subscriptions s join profiles p on p.id = s.user_id where s.status = 'active' and ${p}) as active, (select count(*)::int from subscriptions s join profiles p on p.id = s.user_id where ${p} and s.status = 'active' and s.cancel_at_period_end) as ending, (select count(*)::int from subscriptions s join profiles p on p.id = s.user_id where ${p} and s.status in ('expired','cancelled') and s.ended_at > now() - interval '30 days') as ended`),
      this.db.one("select coalesce(sum(impressions),0)::int as views, coalesce(sum(clicks),0)::int as clicks from ads"),
    ]);
    return { meta, plans, months, totals: { ...t, conversion: t!.users ? Math.round((t!.active / t!.users) * 1000) / 10 : 0 }, ads, note: `Sandbox subscriptions${meta.includesDemo ? " and demo rows" : ""} only. No payment provider is connected, so none of this is real revenue.` };
  }
  @Require("pnl.view") @Get("pnl") async pnl() {
    const { demo, meta } = await this.scope({});
    const months = await this.db.many(`select to_char(d, 'YYYY-MM') as month, coalesce((select sum(i.amount_aed) from subscription_invoices i join profiles p on p.id = i.user_id where ${this.D(demo, "p")} and date_trunc('month', i.issued_at) = d), 0) as revenue, coalesce((select sum(e.amount_aed) from expenses e where ${this.D(demo, "e")} and date_trunc('month', e.incurred_on::timestamp) = date_trunc('month', d::timestamp)), 0) as expenses from generate_series(date_trunc('month', now()) - interval '5 months', date_trunc('month', now()), interval '1 month') d order by d`);
    const categories = await this.db.many(`select category, sum(amount_aed) as amount from expenses e where ${this.D(demo, "e")} and incurred_on >= (date_trunc('month', now()) - interval '5 months')::date group by 1 order by 2 desc`);
    const s = { mau: 100_000, plus: 4_000, plusPrice: 19, elite: 1_000, elitePrice: 49, expenses: 80_000 };
    const revenue = s.plus * s.plusPrice + s.elite * s.elitePrice;
    return { meta, months: months.map((r) => ({ ...r, profit: r.revenue - r.expenses })), categories, scenario: { ...s, plusRevenue: s.plus * s.plusPrice, eliteRevenue: s.elite * s.elitePrice, revenue, profit: revenue - s.expenses } };
  }
  @Require("compliance.view") @Get("compliance") async compliance() {
    const [t, regions, terms, exclusions] = await Promise.all([
      this.db.one(`select (select count(*)::int from profiles) as accounts, (select count(*)::int from account_verifications where status = 'pending') as "agePending", (select count(*)::int from account_verifications where status = 'approved') as "ageApproved", (select count(*)::int from account_verifications where status = 'rejected') as "ageRejected",
        (select count(*)::int from profile_private where date_of_birth > current_date - make_interval(years => (select (value #>> '{}')::int from system_settings where key = 'min_age'))) as underage, (select count(*)::int from support_tickets where category in ('game_result','account','subscription') and status in ('open','waiting_player')) as "openComplaints",
        (select count(*)::int from result_reviews where status = 'open') as "openReviews", (select count(*)::int from audit_logs where created_at > now() - interval '30 days') as "auditEntries", (select count(*)::int from security_events where severity = 'critical' and created_at > now() - interval '30 days') as "criticalEvents", (select count(*)::int from game_providers where kind = 'licensed' and is_active) as "licensedProviders"`),
      this.db.many("select r.code, r.name, r.is_available as open, count(p.id)::int as players from regions r left join profiles p on p.country = r.code group by r.code, r.name, r.is_available order by players desc, r.name"),
      this.db.many("select terms_version as version, count(*)::int as players from profile_private group by 1 order by 1"),
      this.db.one("select count(*) filter (where excluded_until > now())::int as excluded, count(*) filter (where break_until > now())::int as breaks, count(*) filter (where daily_minutes is not null)::int as limits from responsible_limits"),
    ]);
    return { generatedAt: new Date().toISOString(), totals: t, regions, terms, exclusions, statements: ["No real-money deposits, withdrawals, wagers, prizes or settlements exist in this build.", "Virtual points cannot be bought, transferred or redeemed. The database has no currency field for them.", "No licensed gambling provider is integrated."] };
  }
}
