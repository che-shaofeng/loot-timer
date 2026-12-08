-- Bypass any RLS/cache quirks when checking the current user's approval
create or replace function public.get_my_approval_status()
returns table (
  display_name text,
  approval_status text,
  is_admin boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select p.display_name, p.approval_status, p.is_admin
  from public.profiles p
  where p.id = auth.uid()
  limit 1;
$$;

grant execute on function public.get_my_approval_status() to authenticated;
