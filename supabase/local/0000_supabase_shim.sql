-- LOCAL ONLY. Recreates the parts of a Supabase project that the migrations depend on, so the same
-- migration files run on embedded Postgres. Never run this against a real Supabase project.
do $$ begin
  if not exists (select from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;
create schema if not exists auth;
create table if not exists auth.users (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  encrypted_password text not null,          -- scrypt hash, never plaintext
  email_confirmed_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists users_email_key on auth.users (lower(email));
create or replace function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claims', true)::jsonb ->> 'sub', '')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role;
