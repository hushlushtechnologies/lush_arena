import { Rng } from "@lush/game-sdk";
import * as ref from "../../../../supabase/seed/reference";
import * as demo from "../../../../supabase/seed/demo";
import { hashPassword } from "../auth/crypto";
import { config } from "../config";
import type { Db } from "./database";

/** Bulk insert through one JSON parameter; column types come from the table itself. */
async function load(db: Db, table: string, rows: Record<string, unknown>[], conflict = "on conflict do nothing", overriding = "") {
  if (!rows.length) return;
  const cols = Object.keys(rows[0]!);
  for (let i = 0; i < rows.length; i += 400)
    await db.run(`insert into ${table} (${cols.join(", ")}) ${overriding} select ${cols.join(", ")} from jsonb_populate_recordset(null::${table}, $1::jsonb) ${conflict}`, [JSON.stringify(rows.slice(i, i + 400))]);
}
const pos = <T>(rows: T[]) => rows.map((r, i) => ({ ...r, position: i + 1 }));

export async function seedReference(db: Db) {
  await db.tx(async () => {
    await load(db, "permissions", ref.permissions);
    const fresh = !(await db.one("select 1 as x from roles limit 1"));
    await load(db, "roles", pos(ref.roles.map(({ grants: _g, ...r }) => r)));
    if (fresh) await load(db, "role_permissions", ref.roles.flatMap((r) => [...new Set(r.grants)].map((p) => ({ role_id: r.id, permission_id: p }))));
    await load(db, "regions", ref.regions.map(([code, name, name_ar, is_available, note]) => ({ code, name, name_ar, is_available, note: note ?? null })));
    await load(db, "game_categories", pos(ref.categories.map(([id, name, name_ar, icon]) => ({ id, name, name_ar, icon, is_active: true }))));
    await load(db, "game_providers", [{ id: "lush-originals", name: "Nexora Originals", kind: "internal", is_active: true, created_at: new Date() }]);
    await load(db, "games", ref.games.map((g, i) => ({
      id: g.id, slug: g.slug ?? g.id, name: g.name, name_ar: g.ar, short_description: g.s, short_description_ar: g.sAr, description: g.d, description_ar: g.dAr, instructions: g.how ?? "", instructions_ar: g.howAr ?? "", category_id: g.cat, provider_id: "lush-originals", developer: "Hush Lush Technologies", artwork: g.id,
      devices: ["desktop", "tablet", "mobile"], min_players: g.min, max_players: g.max, duration_seconds: g.sec, difficulty: g.diff, modes: g.modes, release_date: g.live ? new Date().toISOString().slice(0, 10) : null, version: g.live ? "1.0.0" : "0.1.0", status: g.live ? "published" : "coming_soon", is_playable: Boolean(g.live),
      also_in: g.also ?? [], is_featured: Boolean(g.featured), is_original: Boolean(g.original), popularity: 0, position: i + 1, accessibility: g.a11y ?? "", created_at: new Date(), updated_at: new Date(),
    })));
    await load(db, "game_versions", ref.games.filter((g) => g.live).map((g) => ({ game_id: g.id, version: "1.0.0", notes: "First release: solo practice and multiplayer.", released_at: new Date() })));
    await load(db, "achievements", pos(ref.achievements.map(([id, name, name_ar, description, description_ar, icon, points, rule]) => ({ id, name, name_ar, description, description_ar, icon, points, rule, is_active: true }))));
    await load(db, "membership_plans", pos(ref.plans.map((p) => ({ id: p.id, name: p.name, name_ar: p.ar, tagline: p.tag, tagline_ar: p.tagAr, monthly_aed: p.m, annual_aed: p.y, features: p.f, features_ar: p.fAr, entitlements: p.e, is_active: true }))));
    await load(db, "cosmetic_products", pos(ref.cosmetics.map(([id, name, name_ar, kind, value, required_plan, points_price]) => ({ id, name, name_ar, kind, value, required_plan, points_price, is_active: true }))));
    await load(db, "system_settings", ref.settings.map(([key, value, label, description, kind, is_public]) => ({ key, value, label, description, kind, is_public, updated_at: new Date() })));
    await load(db, "email_templates", ref.emailTemplates.map(([id, name, subject, subject_ar, body, body_ar]) => ({ id, name, subject, subject_ar, body, body_ar, updated_at: new Date() })));
    await load(db, "content_pages", ref.pages.map(([slug, title, title_ar, body, body_ar]) => ({ slug, title, title_ar, body, body_ar, is_published: true, updated_at: new Date() })));
    const add = async (table: string, cols: string[], rows: unknown[][]) => { if (await db.one(`select 1 as x from ${table} limit 1`)) return; for (const r of rows) await db.run(`insert into ${table} (${cols.join(", ")}) values (${r.map((_, i) => `$${i + 1}`).join(", ")})`, r); };
    await add("faqs", ["topic", "question", "question_ar", "answer", "answer_ar", "position"], ref.faqs.map((f, i) => [...f, i + 1]));
    await add("legal_documents", ["slug", "title", "title_ar", "body", "body_ar", "version", "status"], ref.legal.map((l) => [...l, "0.1-draft", "published"]));
    await add("banners", ["title", "title_ar", "subtitle", "subtitle_ar", "cta_label", "cta_label_ar", "cta_link", "artwork", "placement", "position", "is_published"], ref.banners.map((b, i) => [...b, i + 1, true]));
    await add("announcements", ["title", "title_ar", "body", "body_ar", "is_published"], [["Six games are open", "ست ألعاب متاحة الآن", "XO Clash, Memory Clash, Reflex Battle, Tower Clash, Basket Clash and Block Battle are ready to play, solo or with friends.", "تحدي XO وتحدي الذاكرة ومعركة ردّ الفعل وتحدي البرج وتحدي السلة ومعركة المكعبات جاهزة للعب منفردًا أو مع الأصدقاء.", true]]);
    await add("events", ["name", "name_ar", "description", "description_ar", "game_id", "difficulty", "starts_at", "ends_at", "points_reward", "is_published"], [
      ["Opening tower", "برج الافتتاح", "Stack the best tower on medium difficulty. Free to enter: everyone who posts a verified score earns the reward.", "ابنِ أفضل برج على المستوى المتوسط. المشاركة مجانية وكل من يسجل نتيجة موثقة يحصل على المكافأة.", "tower-clash", 2, new Date(Date.now() - 86_400_000), new Date(Date.now() + 13 * 86_400_000), 100, true],
      ["Reflex weekend", "عطلة ردّ الفعل", "Twelve signals, one weekend. Free to enter.", "اثنتا عشرة إشارة وعطلة واحدة. المشاركة مجانية.", "reflex-battle", 2, new Date(Date.now() + 14 * 86_400_000), new Date(Date.now() + 16 * 86_400_000), 100, true]]);
    await add("ads", ["sponsor", "headline", "headline_ar", "link", "placement", "is_active"], [["Nexora Gaming (house message)", "Play without sponsored messages. See what Plus includes.", "العب بلا رسائل دعائية. تعرّف على مزايا بلس.", "/membership", "home", true]]);
  });
}

export async function seedDemo(db: Db) {
  if (config.production || (await db.one("select 1 as x from profiles limit 1"))) return false;
  const rng = new Rng(20260);
  const uuid = () => { const h = Array.from({ length: 32 }, () => rng.int(0, 15).toString(16)); h[12] = "4"; h[16] = "8"; const s = h.join(""); return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`; };
  const now = Date.now();
  const ago = (days: number) => new Date(now - days * 86_400_000).toISOString();
  const hash = new Map<string, string>();
  for (const pw of new Set(demo.demoAccounts.map((a) => a.password))) hash.set(pw, await hashPassword(pw));
  type P = { id: string; email: string; username: string; name: string; country: string; avatar: string; joined: number; pw: string; role?: string; plan?: string; skill: number; staff: boolean };
  const people: P[] = [
    ...demo.demoAccounts.map((a) => ({ id: uuid(), email: a.email, username: a.username, name: a.name, country: a.country, avatar: a.avatar, joined: 44, pw: hash.get(a.password)!, role: a.role, plan: a.plan, skill: 0.62, staff: a.staff })),
    ...demo.demoNames.map((n, i) => ({ id: uuid(), email: `demo${i + 1}@players.test`, username: `${n.toLowerCase()}_${rng.int(10, 99)}`, name: n, country: demo.demoCountries[rng.int(0, demo.demoCountries.length - 1)]!, avatar: `crest-0${rng.int(1, 8)}`, joined: rng.int(1, 44), pw: "!", plan: i % 5 === 0 ? "plus" : i % 11 === 3 ? "elite" : undefined, skill: 0.15 + rng.next() * 0.8, staff: false })),
  ];
  const games = Object.keys(demo.demoScores);
  const players = people.filter((p) => !p.staff);
  const matches: Record<string, unknown>[] = []; const parts: Record<string, unknown>[] = []; const results: Record<string, unknown>[] = [];
  const scoreOf = (g: string, p: P) => { const [lo, hi] = demo.demoScores[g]!; return Math.round(lo + (hi - lo) * Math.min(1, Math.max(0, p.skill * 0.7 + rng.next() * 0.45 - 0.1))); };
  const durations: Record<string, number> = { "xo-clash": 32_000, "memory-clash": 64_000, "reflex-battle": 40_000, "tower-clash": 48_000, "basket-clash": 60_000, "block-battle": 104_000 };
  for (let day = 44; day >= 0; day--) for (const p of players) {
    if (p.joined < day || rng.next() > 0.18 + p.skill * 0.3) continue;
    for (let n = rng.int(1, 3); n > 0; n--) {
      const g = games[Math.min(games.length - 1, Math.floor(rng.next() * rng.next() * 8))]!;
      const at = Math.min(now - 60_000 * rng.int(5, 90), now - day * 86_400_000 - rng.int(0, 60) * 600_000 * 0.9);
      const others = rng.next() < 0.35 ? rng.shuffle(players.filter((x) => x !== p && x.joined >= day)).slice(0, 1) : [];
      const seats = [p, ...others];
      const id = uuid();
      const scores = seats.map((s) => scoreOf(g, s));
      const top = Math.max(...scores);
      const multi = seats.length > 1;
      const draw = multi && scores.every((s) => s === top);
      const dropped = rng.next() < 0.06;
      matches.push({ id, game_id: g, mode: multi ? "multiplayer" : "solo", difficulty: 2, seed: rng.int(1, 4_000_000_000), engine_version: 1, status: dropped ? "abandoned" : "completed", winner_id: !dropped && multi && !draw ? seats[scores.indexOf(top)]!.id : null, is_draw: !dropped && draw, is_demo: true, started_at: new Date(at).toISOString(), ended_at: new Date(at + durations[g]!).toISOString() });
      seats.forEach((s, i) => {
        parts.push({ match_id: id, user_id: s.id, seat: i, outcome: dropped ? null : multi ? (draw ? "draw" : scores[i] === top ? "win" : "loss") : "finished" });
        if (!dropped) results.push({ id: uuid(), match_id: id, user_id: s.id, game_id: g, score: scores[i], stats: {}, duration_ms: durations[g]!, verification: "demo_seed", difficulty: 2, created_at: new Date(at + durations[g]!).toISOString() });
      });
    }
  }
  await db.tx(async () => {
    await load(db, "auth.users", people.map((p) => ({ id: p.id, email: p.email, encrypted_password: p.pw, email_confirmed_at: ago(p.joined), created_at: ago(p.joined) })));
    await load(db, "profiles", people.map((p) => ({ id: p.id, username: p.username, display_name: p.name, avatar: p.avatar, country: p.country, status: "active", is_demo: true, created_at: ago(p.joined + rng.next() * 0.6), last_seen_at: ago(rng.next() * Math.min(p.joined, 9)) })));
    await load(db, "profile_private", people.map((p) => ({ user_id: p.id, date_of_birth: `${rng.int(1980, 2005)}-0${rng.int(1, 9)}-1${rng.int(0, 9)}`, terms_version: "0.1-draft", terms_accepted_at: ago(p.joined), privacy_accepted_at: ago(p.joined), marketing_consent: false })));
    await db.run("insert into user_preferences (user_id) select id from profiles");
    await db.run("insert into account_verifications (user_id, status, created_at) select id, case when extract(epoch from now() - created_at) > 86400 * 4 then 'approved' else 'pending' end, created_at from profiles");
    await load(db, "user_roles", people.filter((p) => p.role).map((p) => ({ user_id: p.id, role_id: p.role, granted_at: ago(p.joined) })));
    await load(db, "matches", matches); await load(db, "match_participants", parts); await load(db, "match_results", results);
    await db.run(`insert into player_stats (user_id, game_id, played, wins, losses, draws, best_score, total_score, rating) select r.user_id, r.game_id, count(*), count(*) filter (where p.outcome = 'win'), count(*) filter (where p.outcome = 'loss'), count(*) filter (where p.outcome = 'draw'), max(r.score), sum(r.score), 1000 + 14 * (count(*) filter (where p.outcome = 'win') - count(*) filter (where p.outcome = 'loss')) from match_results r join match_participants p on p.match_id = r.match_id and p.user_id = r.user_id group by 1, 2`);
    await db.run("insert into recently_played (user_id, game_id, played_at) select user_id, game_id, max(created_at) from match_results group by 1, 2");
    await db.run(`insert into points_ledger (user_id, amount, balance_after, category, description, match_id, created_at) select user_id, amount, sum(amount) over (partition by user_id order by at, amount rows unbounded preceding), category, description, match_id, at from (
      select id as user_id, 100 as amount, 'welcome' as category, 'Welcome points' as description, null::uuid as match_id, created_at - interval '1 day' as at from profiles union all select user_id, 10, 'match', 'Verified result', match_id, created_at from match_results) x order by at`);
    await db.run("insert into points_accounts (user_id, balance) select user_id, sum(amount) from points_ledger group by 1");
    await db.run(`insert into user_achievements (user_id, achievement_id, earned_at) select user_id, 'first-steps', min(created_at) from match_results group by 1 union all select user_id, 'regular', max(created_at) from match_results group by 1 having count(*) >= 25 union all select p.user_id, 'first-win', min(m.started_at) from match_participants p join matches m on m.id = p.match_id where p.outcome = 'win' group by 1`);
    for (const p of people.filter((x) => x.plan)) {
      const annual = rng.next() < 0.2;
      const price = (p.plan === "plus" ? [19, 190] : [49, 490])[annual ? 1 : 0]!;
      const start = new Date(now - rng.int(1, Math.max(2, Math.min(p.joined, 27))) * 86_400_000);
      const s = await db.one(`insert into subscriptions (user_id, plan_id, period, status, provider, price_aed, started_at, renews_at) values ($1,$2,$3,'active','demo_seed',$4,$5::timestamptz,$5::timestamptz + $6::interval) returning id`, [p.id, p.plan, annual ? "annual" : "monthly", price, start, annual ? "1 year" : "1 month"]);
      await db.run("insert into subscription_invoices (number, subscription_id, user_id, description, amount_aed, status, issued_at) values ('DEMO-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,8)),$1,$2,$3,$4,'demo_seed',$5)", [s!.id, p.id, `${p.plan} (${annual ? "annual" : "monthly"})`, price, start]);
    }
    for (let m = 0; m < 4; m++) for (const [cat, text, amount] of demo.demoExpenses) await db.run("insert into expenses (category, description, amount_aed, incurred_on, is_demo) values ($1,$2,$3,(date_trunc('month', now()) - make_interval(months => $4::int))::date,true)", [cat, `${text} (demo)`, Math.round(amount * (0.85 + rng.next() * 0.3)), m]);
    const [admin, , , , noor, zayd, mira] = people as [P, P, P, P, P, P, P];
    const pairs = [[noor, zayd], [noor, mira], [zayd, mira], ...players.slice(3, 9).map((p) => [noor, p]), ...players.slice(9, 14).map((p) => [mira, p])] as [P, P][];
    for (const [a, b] of pairs) await db.run("insert into friendships (user_a, user_b) values (least($1::uuid,$2::uuid), greatest($1::uuid,$2::uuid)) on conflict do nothing", [a.id, b.id]);
    await db.run("insert into friend_requests (from_user, to_user) values ($1,$2)", [players[20]!.id, noor.id]);
    for (const [name, desc, owner, from] of [["Tower architects", "We only stack. Weekly best-of-five.", mira, 4], ["Majlis mornings", "Coffee, XO and Carrom when it opens.", noor, 12]] as [string, string, P, number][]) {
      const g = await db.one("insert into groups (name, description, owner_id) values ($1,$2,$3) returning id", [name, desc, owner.id]);
      for (const p of [owner, ...players.slice(from, from + 6)]) await db.run("insert into group_members (group_id, user_id) values ($1,$2) on conflict do nothing", [g!.id, p.id]);
    }
    for (const [i, [cat, prio, subject, body, status]] of demo.demoTickets.entries()) {
      const p = players[i + 3]!;
      const t = await db.one("insert into support_tickets (user_id, category, priority, subject, status, created_at, updated_at, first_response_at, resolved_at) values ($1,$2,$3,$4,$5,$6::timestamptz,$6::timestamptz,$7,$8) returning id", [p.id, cat, prio, subject, status, ago(i + 0.4), status === "open" ? null : ago(i + 0.2), status === "resolved" ? ago(i) : null]);
      await db.run("insert into support_messages (ticket_id, author_id, body, created_at) values ($1,$2,$3,$4)", [t!.id, p.id, body, ago(i + 0.4)]);
      if (status !== "open") await db.run("insert into support_messages (ticket_id, author_id, is_staff, body, created_at) values ($1,$2,true,$3,$4)", [t!.id, admin.id, status === "resolved" ? "You can change your country in Settings, under Profile. I have checked that it saves correctly." : "Yes. A downgrade takes effect at the end of the period you already have. Shall I leave it scheduled?", ago(i + 0.2)]);
    }
    await db.run("insert into player_reports (reporter_id, reported_id, reason, detail, created_at) values ($1,$2,'abusive_chat','Rude messages after losing.',$3), ($4,$2,'unsporting','Leaves every match before the end.',$5)", [noor.id, players[15]!.id, ago(1), zayd.id, ago(3)]);
    await db.run("insert into anti_cheat_flags (user_id, game_id, rule, detail, severity, created_at) values ($1,'reflex-battle','superhuman_reaction','Demo row: average reaction 96 ms over 9 hits','medium',$2)", [players[18]!.id, ago(2)]);
    await db.run("insert into partners (name, kind, stage, contact_email, notes, is_demo) values ('Example Sponsor','sponsor','prospect','hello@example.com','Demo row',true), ('Example Studio','content','negotiating','studio@example.com','Demo row',true)");
    await db.run("insert into notification_broadcasts (title, title_ar, body, body_ar, link, audience) values ('Opening tower is live','برج الافتتاح متاح الآن','Join the free event and post your best tower.','انضم إلى الفعالية المجانية وسجّل أفضل برج لك.','/tournaments','all')");
    await db.run("insert into event_entries (event_id, user_id, joined_at) select e.id, p.id, e.starts_at from events e, profiles p where e.game_id = 'tower-clash' and p.id = any($1::uuid[])", [players.slice(0, 24).map((p) => p.id)]);
    await db.run("insert into game_favourites (user_id, game_id) values ($1,'tower-clash'), ($1,'xo-clash')", [noor.id]);
    await db.run("insert into notifications (user_id, category, title, title_ar, body, body_ar, link) values ($1,'news','Welcome to Nexora Gaming','مرحبًا بك في Nexora Gaming','This is a demo account on your local copy.','هذا حساب تجريبي على نسختك المحلية.','/games')", [noor.id]);
    await db.run("update games g set popularity = (select count(*) from matches m where m.game_id = g.id)");
  });
  return true;
}
