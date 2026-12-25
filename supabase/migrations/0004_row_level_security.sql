-- Row Level Security. The API uses the service role; these policies protect any direct client access.
-- Default is deny: a table with RLS on and no policy is invisible to anon and authenticated.
do $$ declare t record; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
    execute format('revoke all on public.%I from anon, authenticated', t.tablename);
    execute format('grant all on public.%I to service_role', t.tablename);
  end loop;
end $$;
grant usage on schema public to anon, authenticated, service_role;

-- Public catalogue and published content
grant select on public.game_categories, public.game_providers, public.games, public.achievements, public.membership_plans, public.cosmetic_products,
  public.regions, public.faqs, public.banners, public.announcements, public.events, public.content_pages, public.legal_documents to anon, authenticated;
create policy read_categories on public.game_categories for select using (is_active);
create policy read_providers on public.game_providers for select using (is_active);
create policy read_games on public.games for select using (status in ('published','coming_soon','maintenance'));
create policy read_achievements on public.achievements for select using (is_active);
create policy read_plans on public.membership_plans for select using (is_active);
create policy read_cosmetics on public.cosmetic_products for select using (is_active);
create policy read_regions on public.regions for select using (true);
create policy read_faqs on public.faqs for select using (is_published);
create policy read_banners on public.banners for select using (is_published);
create policy read_announcements on public.announcements for select using (is_published);
create policy read_events on public.events for select using (is_published);
create policy read_pages on public.content_pages for select using (is_published);
create policy read_legal on public.legal_documents for select using (status = 'published');

-- Own rows only
do $$ declare t text; begin
  foreach t in array array['profile_private','user_preferences','responsible_limits','game_favourites','recently_played','match_results','player_stats','user_achievements',
    'points_accounts','points_ledger','subscriptions','subscription_invoices','user_cosmetics','notifications','support_tickets','event_entries'] loop
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy own_rows on public.%I for select to authenticated using (user_id = (select auth.uid()))', t);
  end loop;
end $$;
grant select on public.profiles to authenticated;
create policy own_profile on public.profiles for select to authenticated using (id = (select auth.uid()));
grant select on public.friendships to authenticated;
create policy own_friendships on public.friendships for select to authenticated using ((select auth.uid()) in (user_a, user_b));
grant select on public.friend_requests to authenticated;
create policy own_requests on public.friend_requests for select to authenticated using ((select auth.uid()) in (from_user, to_user));
grant select on public.support_messages to authenticated;
create policy own_ticket_messages on public.support_messages for select to authenticated using (
  not is_internal and exists (select 1 from public.support_tickets t where t.id = ticket_id and t.user_id = (select auth.uid())));

-- The only direct writes a client may make
grant insert, delete on public.game_favourites to authenticated;
create policy add_favourite on public.game_favourites for insert to authenticated with check (user_id = (select auth.uid()));
create policy remove_favourite on public.game_favourites for delete to authenticated using (user_id = (select auth.uid()));
