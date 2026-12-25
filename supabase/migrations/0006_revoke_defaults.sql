-- Supabase gives its browser roles some permissions on everything new. 0004 removed them from tables;
-- this does the same for the one view and the one trigger function.
revoke all on public.leaderboard_scores from anon, authenticated;
revoke execute on function public.reject_change() from public, anon, authenticated;
