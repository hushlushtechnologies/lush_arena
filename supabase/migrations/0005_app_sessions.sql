-- Sessions, sign-in challenges and authenticator secrets, used by the API only. They sit outside "public",
-- so Supabase's Data API never exposes them. Passwords stay in auth.users, which Supabase Auth owns.
-- "if not exists": local databases made before this file already have these tables.
create schema if not exists app_auth;
create table if not exists app_auth.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  token_hash text not null unique,
  audience text not null check (audience in ('web', 'admin')),
  user_agent text, ip text,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz
);
create index if not exists sessions_user_idx on app_auth.sessions (user_id);
create table if not exists app_auth.one_time_codes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('verify_email', 'reset_password', 'login_2fa')),
  code_hash text not null, attempts int not null default 0,
  expires_at timestamptz not null, used_at timestamptz, created_at timestamptz not null default now()
);
create index if not exists otc_user_idx on app_auth.one_time_codes (user_id, kind);
create table if not exists app_auth.totp (
  user_id uuid primary key references auth.users(id) on delete cascade,
  secret text not null, enabled_at timestamptz, created_at timestamptz not null default now()
);
revoke all on schema app_auth from public;
revoke all on all tables in schema app_auth from public, anon, authenticated;
