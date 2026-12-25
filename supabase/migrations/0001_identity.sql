-- Identity, roles, preferences and account safety.
create table public.roles (id text primary key, name text not null, description text not null, is_staff boolean not null default true, position int not null default 0);
create table public.permissions (id text primary key, module text not null, action text not null check (action in ('view','create','edit','delete','approve','publish','export','manage')));
create table public.role_permissions (
  role_id text not null references public.roles(id) on delete cascade,
  permission_id text not null references public.permissions(id) on delete cascade,
  primary key (role_id, permission_id)
);
create table public.regions (
  code char(2) primary key, name text not null, name_ar text not null, is_available boolean not null default true, note text, updated_at timestamptz not null default now()
);
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null check (username ~ '^[A-Za-z0-9_]{3,20}$'),
  display_name text not null check (char_length(display_name) between 2 and 30),
  avatar text not null default 'crest-01',
  country char(2) not null references public.regions(code),
  status text not null default 'active' check (status in ('active','suspended','closed')),
  status_reason text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz
);
create unique index profiles_username_key on public.profiles (lower(username));
create index profiles_created_idx on public.profiles (created_at);
-- Personal data is kept apart so no public query can reach it by accident.
create table public.profile_private (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  date_of_birth date not null, full_name text,
  terms_version text not null, terms_accepted_at timestamptz not null,
  privacy_accepted_at timestamptz not null, marketing_consent boolean not null default false
);
create table public.user_roles (
  user_id uuid not null references public.profiles(id) on delete cascade,
  role_id text not null references public.roles(id) on delete cascade,
  granted_by uuid references public.profiles(id), granted_at timestamptz not null default now(),
  primary key (user_id, role_id)
);
create table public.user_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  locale text not null default 'en' check (locale in ('en','ar')),
  privacy jsonb not null default '{"profile":"public","showOnline":true,"friendRequests":true}',
  notifications jsonb not null default '{"social":true,"matches":true,"membership":true,"news":true,"email":true}'
);
create table public.account_verifications (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null default 'age_declaration', status text not null default 'pending' check (status in ('pending','approved','rejected')),
  note text, reviewed_by uuid references public.profiles(id), reviewed_at timestamptz, created_at timestamptz not null default now()
);
create index account_verifications_user_idx on public.account_verifications (user_id);
create table public.security_events (
  id bigint generated always as identity primary key, user_id uuid references public.profiles(id) on delete set null,
  kind text not null, severity text not null default 'info' check (severity in ('info','warning','critical')),
  ip text, user_agent text, detail text, created_at timestamptz not null default now()
);
create index security_events_user_idx on public.security_events (user_id, created_at desc);
create table public.responsible_limits (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  daily_minutes int check (daily_minutes between 15 and 1440), break_until timestamptz, excluded_until timestamptz, updated_at timestamptz not null default now()
);
create table public.audit_logs (
  id bigint generated always as identity primary key, actor_id uuid references public.profiles(id) on delete set null, actor_role text,
  action text not null, entity text not null, entity_id text, reason text, before jsonb, after jsonb, ip text, created_at timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs (created_at desc);
create table public.system_settings (
  key text primary key, value jsonb not null, label text not null, description text not null, kind text not null default 'text', is_public boolean not null default false,
  updated_at timestamptz not null default now()
);
create or replace function public.reject_change() returns trigger language plpgsql as
  $$ begin raise exception '% is append-only', tg_table_name using errcode = '42501'; end $$;
create trigger audit_logs_immutable before update or delete on public.audit_logs for each row
  when (pg_trigger_depth() = 0) execute function public.reject_change();
