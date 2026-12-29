-- The product is called Nexora Gaming (before: LUSH ARENA). For a project that was filled under the old name: new projects start with the new one.
-- Nothing runs this by itself. The owner starts it with "npm run db:rename", which shows what will change and asks first.
-- It changes the name in the texts that the product shows, and keeps every other edit made in the admin portal.
-- It leaves alone what people wrote and what is a record: messages, tickets, notifications already sent, audit logs, match results.
-- In Arabic the old word is also the end of "كلاش" (clash), so it only counts as a word of its own in front of the three names.
-- IDs stay as they are ("lush-hunt"), because other tables and the pictures point to them. Only the web address of the three games changes.
do $$
declare t text; c text;
begin
  for t, c in
    select table_name, column_name from information_schema.columns
    where table_schema = 'public' and data_type = 'text' and table_name in ('games', 'game_categories', 'game_providers', 'game_versions', 'achievements', 'membership_plans', 'cosmetic_products', 'system_settings', 'email_templates', 'content_pages', 'legal_documents', 'faqs', 'banners', 'announcements', 'events', 'ads')
  loop
    execute format($q$update public.%1$I set %2$I = regexp_replace(regexp_replace(replace(replace(replace(%2$I, 'LUSH ARENA', 'Nexora Gaming'), 'LUSH Originals', 'Nexora Originals'), 'ألعاب LUSH', 'ألعاب Nexora'), '(^|[^ء-ي])لاش (هنت|إسكيب|كلاش)', '\1نيكسورا \2', 'g'), 'LUSH (HUNT|ESCAPE|CLASH)', 'NEXORA \1', 'g')
      where %2$I ~ 'LUSH (ARENA|Originals|HUNT|ESCAPE|CLASH)|ألعاب LUSH|(^|[^ء-ي])لاش (هنت|إسكيب|كلاش)'$q$, t, c);
  end loop;
end $$;
update public.games set slug = replace(slug, 'lush-', 'nexora-') where slug in ('lush-hunt', 'lush-escape', 'lush-clash');
update public.banners set cta_link = replace(cta_link, '/games/lush-', '/games/nexora-') where cta_link like '%/games/lush-%';
update public.ads set link = replace(link, '/games/lush-', '/games/nexora-') where link like '%/games/lush-%';
