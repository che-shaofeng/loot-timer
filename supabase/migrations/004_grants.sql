-- Grant table access to authenticated users (RLS still applies)
grant usage on schema public to authenticated;

grant select, insert, update, delete on table public.profiles to authenticated;
grant select, insert, update, delete on table public.teams to authenticated;
grant select, insert, update, delete on table public.team_members to authenticated;
grant select, insert, update, delete on table public.loot_points to authenticated;
grant select, insert, update, delete on table public.friendships to authenticated;

grant usage, select on all sequences in schema public to authenticated;
