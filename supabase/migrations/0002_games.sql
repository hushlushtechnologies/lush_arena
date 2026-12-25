-- Catalogue, matches, verified results, statistics and virtual points.
create table public.game_categories (
  id text primary key, name text not null, name_ar text not null, icon text not null default 'gamepad-2', position int not null default 0, is_active boolean not null default true
);
create table public.game_providers (
  id text primary key, name text not null, kind text not null default 'internal' check (kind in ('internal','licensed')), website text,
  is_active boolean not null default true, licence_reference text, created_at timestamptz not null default now()
);
create table public.games (
  id text primary key, slug text not null unique, name text not null, name_ar text not null,
  short_description text not null, short_description_ar text not null, description text not null, description_ar text not null,
  instructions text not null default '', instructions_ar text not null default '',
  category_id text not null references public.game_categories(id), provider_id text not null references public.game_providers(id),
  developer text not null default 'Hush Lush Technologies', artwork text not null,
  devices text[] not null default '{desktop,tablet,mobile}', min_players int not null default 1, max_players int not null default 2,
  duration_seconds int not null default 60, difficulty text not null default 'medium' check (difficulty in ('easy','medium','hard')),
  modes text[] not null default '{}', release_date date, version text not null default '1.0.0',
  status text not null default 'coming_soon' check (status in ('draft','coming_soon','published','maintenance','retired')),
  is_playable boolean not null default false, -- set by engineering when an engine ships; publishing requires it
  also_in text[] not null default '{}', is_featured boolean not null default false, is_original boolean not null default false, popularity int not null default 0, position int not null default 0,
  accessibility text not null default '', created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint only_built_games_go_live check (is_playable or status in ('draft','coming_soon','retired'))
);
create index games_category_idx on public.games (category_id);
create index games_provider_idx on public.games (provider_id);
create table public.game_versions (
  game_id text not null references public.games(id) on delete cascade, version text not null, notes text not null, released_at timestamptz not null default now(), primary key (game_id, version)
);
create table public.game_favourites (user_id uuid not null references public.profiles(id) on delete cascade, game_id text not null references public.games(id) on delete cascade, created_at timestamptz not null default now(), primary key (user_id, game_id));
create table public.recently_played (user_id uuid not null references public.profiles(id) on delete cascade, game_id text not null references public.games(id) on delete cascade, played_at timestamptz not null default now(), primary key (user_id, game_id));

create table public.rooms (
  id uuid primary key default gen_random_uuid(), code char(6) not null, game_id text not null references public.games(id), host_id uuid references public.profiles(id) on delete set null,
  visibility text not null check (visibility in ('public','private','matchmaking')), capacity int not null check (capacity in (2, 3, 4)), difficulty int not null default 2 check (difficulty between 1 and 3),
  status text not null default 'open' check (status in ('open','playing','closed')), created_at timestamptz not null default now(), closed_at timestamptz
);
create index rooms_status_idx on public.rooms (status);
create table public.matches (
  id uuid primary key default gen_random_uuid(), game_id text not null references public.games(id), room_id uuid references public.rooms(id) on delete set null,
  mode text not null check (mode in ('solo','multiplayer')), difficulty int not null default 2, seed bigint not null, engine_version int not null default 1,
  status text not null default 'in_progress' check (status in ('in_progress','completed','cancelled','abandoned')),
  winner_id uuid references public.profiles(id) on delete set null, is_draw boolean not null default false, is_demo boolean not null default false,
  started_at timestamptz not null default now(), ended_at timestamptz, cancel_reason text
);
create index matches_game_idx on public.matches (game_id, started_at desc);
create index matches_started_idx on public.matches (started_at desc);
create table public.match_participants (
  match_id uuid not null references public.matches(id) on delete cascade, user_id uuid not null references public.profiles(id) on delete cascade,
  seat int not null default 0, outcome text check (outcome in ('win','loss','draw','finished','forfeit')), primary key (match_id, user_id)
);
create index match_participants_user_idx on public.match_participants (user_id);
-- One row per verified result. Written by the server after replay, then frozen.
create table public.match_results (
  id uuid primary key default gen_random_uuid(), match_id uuid not null references public.matches(id) on delete cascade, user_id uuid not null references public.profiles(id) on delete cascade,
  game_id text not null references public.games(id), score int not null check (score >= 0), stats jsonb not null default '{}', duration_ms int not null,
  verification text not null check (verification in ('replay','server_authoritative','demo_seed')), difficulty int not null default 2, created_at timestamptz not null default now(),
  unique (match_id, user_id)
);
create index match_results_board_idx on public.match_results (game_id, score desc);
create index match_results_user_idx on public.match_results (user_id, created_at desc);
create index match_results_created_idx on public.match_results (created_at);
create trigger match_results_immutable before update or delete on public.match_results for each row
  when (pg_trigger_depth() = 0) execute function public.reject_change();
create table public.match_replays (match_id uuid not null, user_id uuid not null, log jsonb not null, primary key (match_id, user_id), foreign key (match_id, user_id) references public.match_results(match_id, user_id) on delete cascade);
create table public.result_reviews (
  id uuid primary key default gen_random_uuid(), result_id uuid not null references public.match_results(id) on delete cascade, raised_by uuid references public.profiles(id), reason text not null,
  status text not null default 'open' check (status in ('open','upheld','excluded')), decided_by uuid references public.profiles(id), decided_at timestamptz, created_at timestamptz not null default now()
);
create index result_reviews_result_idx on public.result_reviews (result_id);
create table public.anti_cheat_flags (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade, match_id uuid references public.matches(id) on delete cascade, game_id text references public.games(id),
  rule text not null, detail text not null, severity text not null default 'medium' check (severity in ('low','medium','high')),
  status text not null default 'open' check (status in ('open','cleared','confirmed')), reviewed_by uuid references public.profiles(id), reviewed_at timestamptz, created_at timestamptz not null default now()
);
create index anti_cheat_user_idx on public.anti_cheat_flags (user_id);
create table public.player_stats (
  user_id uuid not null references public.profiles(id) on delete cascade, game_id text not null references public.games(id) on delete cascade,
  played int not null default 0, wins int not null default 0, losses int not null default 0, draws int not null default 0, best_score int not null default 0,
  total_score bigint not null default 0, rating int not null default 1000, updated_at timestamptz not null default now(), primary key (user_id, game_id)
);
create table public.achievements (
  id text primary key, name text not null, name_ar text not null, description text not null, description_ar text not null, icon text not null, points int not null default 25,
  rule jsonb not null, position int not null default 0, is_active boolean not null default true
);
create table public.user_achievements (user_id uuid not null references public.profiles(id) on delete cascade, achievement_id text not null references public.achievements(id) on delete cascade, earned_at timestamptz not null default now(), primary key (user_id, achievement_id));

-- Virtual points: no monetary value, cannot be bought, transferred or redeemed. There is deliberately no currency column.
create table public.points_accounts (user_id uuid primary key references public.profiles(id) on delete cascade, balance bigint not null default 0 check (balance >= 0), updated_at timestamptz not null default now());
create table public.points_ledger (
  id bigint generated always as identity primary key, reference text not null unique default 'VP-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)),
  user_id uuid not null references public.profiles(id) on delete cascade, amount int not null check (amount <> 0), balance_after bigint not null check (balance_after >= 0),
  category text not null check (category in ('welcome','match','win','achievement','event','cosmetic','adjustment')), description text not null,
  match_id uuid references public.matches(id) on delete set null, created_by uuid references public.profiles(id) on delete set null, created_at timestamptz not null default now()
);
create index points_ledger_user_idx on public.points_ledger (user_id, created_at desc);
create trigger points_ledger_immutable before update or delete on public.points_ledger for each row
  when (pg_trigger_depth() = 0) execute function public.reject_change();

create view public.leaderboard_scores with (security_invoker = true) as
  select r.id, r.user_id, r.game_id, r.score, r.stats, r.difficulty, r.created_at, m.mode, m.is_demo, p.username, p.display_name, p.avatar, p.country, p.is_demo as player_is_demo
  from public.match_results r join public.matches m on m.id = r.match_id join public.profiles p on p.id = r.user_id
  where p.status = 'active' and not exists (select 1 from public.result_reviews x where x.result_id = r.id and x.status = 'excluded');
