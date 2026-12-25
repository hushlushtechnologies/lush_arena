-- Membership (sandbox), social, support and managed content.
create table public.membership_plans (
  id text primary key, name text not null, name_ar text not null, tagline text not null, tagline_ar text not null, monthly_aed numeric(8,2) not null check (monthly_aed >= 0), annual_aed numeric(8,2) not null check (annual_aed >= 0),
  features text[] not null, features_ar text[] not null, entitlements text[] not null default '{}', position int not null default 0, is_active boolean not null default true
);
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade, plan_id text not null references public.membership_plans(id),
  period text not null check (period in ('monthly','annual')), status text not null check (status in ('active','cancelled','expired')), provider text not null default 'sandbox' check (provider in ('sandbox','demo_seed')),
  price_aed numeric(8,2) not null, started_at timestamptz not null default now(), renews_at timestamptz not null, cancel_at_period_end boolean not null default false,
  next_plan_id text references public.membership_plans(id), ended_at timestamptz, renewal_notice_at timestamptz
);
create unique index one_active_subscription on public.subscriptions (user_id) where status = 'active';
create index subscriptions_plan_idx on public.subscriptions (plan_id);
create table public.subscription_invoices (
  id uuid primary key default gen_random_uuid(), number text not null unique, subscription_id uuid not null references public.subscriptions(id) on delete cascade, user_id uuid not null references public.profiles(id) on delete cascade,
  description text not null, amount_aed numeric(8,2) not null, status text not null default 'sandbox_paid' check (status in ('sandbox_paid','demo_seed')), issued_at timestamptz not null default now()
);
create index invoices_user_idx on public.subscription_invoices (user_id);
create index invoices_issued_idx on public.subscription_invoices (issued_at);
create table public.cosmetic_products (
  id text primary key, name text not null, name_ar text not null, kind text not null check (kind in ('avatar','accent','badge')), value text not null, required_plan text not null default 'free' references public.membership_plans(id),
  points_price int not null default 0 check (points_price >= 0), is_active boolean not null default true, position int not null default 0
);
create table public.user_cosmetics (user_id uuid not null references public.profiles(id) on delete cascade, product_id text not null references public.cosmetic_products(id) on delete cascade, acquired_at timestamptz not null default now(), equipped boolean not null default false, primary key (user_id, product_id));

create table public.friend_requests (
  id uuid primary key default gen_random_uuid(), from_user uuid not null references public.profiles(id) on delete cascade, to_user uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','declined','cancelled')), created_at timestamptz not null default now(), decided_at timestamptz, check (from_user <> to_user)
);
create unique index one_pending_request on public.friend_requests (least(from_user, to_user), greatest(from_user, to_user)) where status = 'pending';
create table public.friendships (user_a uuid not null references public.profiles(id) on delete cascade, user_b uuid not null references public.profiles(id) on delete cascade, created_at timestamptz not null default now(), primary key (user_a, user_b), check (user_a < user_b));
create index friendships_b_idx on public.friendships (user_b);
create table public.user_blocks (blocker uuid not null references public.profiles(id) on delete cascade, blocked uuid not null references public.profiles(id) on delete cascade, created_at timestamptz not null default now(), primary key (blocker, blocked), check (blocker <> blocked));
create table public.player_reports (
  id uuid primary key default gen_random_uuid(), reporter_id uuid references public.profiles(id) on delete set null, reported_id uuid not null references public.profiles(id) on delete cascade, match_id uuid references public.matches(id) on delete set null,
  reason text not null check (reason in ('cheating','abusive_chat','inappropriate_name','unsporting','other')), detail text not null default '', status text not null default 'open' check (status in ('open','actioned','dismissed')),
  handled_by uuid references public.profiles(id), handled_at timestamptz, created_at timestamptz not null default now()
);
create table public.groups (id uuid primary key default gen_random_uuid(), name text not null check (char_length(name) between 3 and 40), description text not null default '', owner_id uuid not null references public.profiles(id) on delete cascade, created_at timestamptz not null default now());
create table public.group_members (group_id uuid not null references public.groups(id) on delete cascade, user_id uuid not null references public.profiles(id) on delete cascade, joined_at timestamptz not null default now(), primary key (group_id, user_id));
create index group_members_user_idx on public.group_members (user_id);
create table public.room_messages (id bigint generated always as identity primary key, room_id uuid not null references public.rooms(id) on delete cascade, user_id uuid references public.profiles(id) on delete set null, body text not null, was_filtered boolean not null default false, created_at timestamptz not null default now());
create index room_messages_room_idx on public.room_messages (room_id);

create table public.notifications (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade, category text not null check (category in ('social','matches','membership','news','security','support')),
  title text not null, title_ar text not null, body text not null default '', body_ar text not null default '', link text, read_at timestamptz, created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
create table public.notification_broadcasts (
  id uuid primary key default gen_random_uuid(), title text not null, title_ar text not null, body text not null, body_ar text not null, link text, audience text not null default 'all' check (audience in ('all','free','plus','elite')),
  status text not null default 'draft' check (status in ('draft','sent')), sent_at timestamptz, recipients int, created_at timestamptz not null default now()
);
create table public.email_templates (id text primary key, name text not null, subject text not null, subject_ar text not null, body text not null, body_ar text not null, updated_at timestamptz not null default now());
create table public.email_outbox (id uuid primary key default gen_random_uuid(), to_email text not null, template_id text references public.email_templates(id), subject text not null, body text not null, transport text not null default 'local_outbox', created_at timestamptz not null default now());

create table public.support_tickets (
  id uuid primary key default gen_random_uuid(), number bigint generated always as identity (start with 1001), user_id uuid not null references public.profiles(id) on delete cascade,
  category text not null check (category in ('technical','game_result','account','subscription','feedback','other')), priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  subject text not null, status text not null default 'open' check (status in ('open','waiting_player','resolved','closed')), match_id uuid references public.matches(id) on delete set null, assigned_to uuid references public.profiles(id) on delete set null,
  first_response_at timestamptz, resolved_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index support_tickets_user_idx on public.support_tickets (user_id);
create table public.support_messages (id uuid primary key default gen_random_uuid(), ticket_id uuid not null references public.support_tickets(id) on delete cascade, author_id uuid references public.profiles(id) on delete set null, is_staff boolean not null default false, is_internal boolean not null default false, body text not null, created_at timestamptz not null default now());
create index support_messages_ticket_idx on public.support_messages (ticket_id);
create table public.faqs (id uuid primary key default gen_random_uuid(), topic text not null, question text not null, question_ar text not null, answer text not null, answer_ar text not null, position int not null default 0, is_published boolean not null default true);

create table public.banners (
  id uuid primary key default gen_random_uuid(), title text not null, title_ar text not null, subtitle text not null, subtitle_ar text not null, cta_label text not null, cta_label_ar text not null, cta_link text not null,
  artwork text not null default 'arena', placement text not null default 'hero' check (placement in ('hero','strip')), position int not null default 0, is_published boolean not null default false, starts_at timestamptz, ends_at timestamptz, updated_at timestamptz not null default now()
);
create table public.announcements (id uuid primary key default gen_random_uuid(), title text not null, title_ar text not null, body text not null, body_ar text not null, is_published boolean not null default false, published_at timestamptz not null default now());
create table public.events (
  id uuid primary key default gen_random_uuid(), name text not null, name_ar text not null, description text not null, description_ar text not null, game_id text not null references public.games(id), difficulty int not null default 2,
  starts_at timestamptz not null, ends_at timestamptz not null, points_reward int not null default 100, is_published boolean not null default false, check (ends_at > starts_at)
);
create table public.event_entries (event_id uuid not null references public.events(id) on delete cascade, user_id uuid not null references public.profiles(id) on delete cascade, joined_at timestamptz not null default now(), primary key (event_id, user_id));
create table public.content_pages (slug text primary key, title text not null, title_ar text not null, body text not null, body_ar text not null, is_published boolean not null default false, updated_at timestamptz not null default now());
create table public.legal_documents (id uuid primary key default gen_random_uuid(), slug text not null, version text not null, title text not null, title_ar text not null, body text not null, body_ar text not null, status text not null default 'draft' check (status in ('draft','published','archived')), effective_at date, updated_at timestamptz not null default now(), unique (slug, version));
create table public.ads (id uuid primary key default gen_random_uuid(), sponsor text not null, headline text not null, headline_ar text not null, link text not null, placement text not null default 'home' check (placement in ('home','game')), impressions int not null default 0, clicks int not null default 0, is_active boolean not null default false, created_at timestamptz not null default now());
create table public.partners (id uuid primary key default gen_random_uuid(), name text not null, kind text not null check (kind in ('sponsor','technology','content','media')), contact_email text, stage text not null default 'prospect' check (stage in ('prospect','negotiating','active','ended')), notes text not null default '', is_demo boolean not null default false, created_at timestamptz not null default now());
create table public.translations (id uuid primary key default gen_random_uuid(), locale text not null check (locale in ('en','ar')), key text not null, value text not null, updated_at timestamptz not null default now(), unique (locale, key));
create table public.expenses (id uuid primary key default gen_random_uuid(), category text not null check (category in ('hosting','staff','marketing','licensing','support','other')), description text not null, amount_aed numeric(12,2) not null check (amount_aed > 0), incurred_on date not null, is_demo boolean not null default false, created_at timestamptz not null default now());
create index expenses_date_idx on public.expenses (incurred_on);
create table public.maintenance_windows (id uuid primary key default gen_random_uuid(), title text not null, title_ar text not null, starts_at timestamptz not null, ends_at timestamptz not null, blocks_play boolean not null default false, is_active boolean not null default true, check (ends_at > starts_at));
