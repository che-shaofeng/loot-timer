-- Admin helpers for approving users from the settings page

create or replace function public.list_pending_users()
returns table (
  id uuid,
  display_name text,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1
    from public.profiles me
    where me.id = auth.uid()
      and me.is_admin = true
      and me.approval_status = 'approved'
  ) then
    raise exception 'Not an admin';
  end if;

  return query
  select p.id, p.display_name, p.created_at
  from public.profiles p
  where p.approval_status = 'pending'
  order by p.created_at asc;
end;
$$;

create or replace function public.set_user_approval(p_user_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_status not in ('approved', 'rejected') then
    raise exception 'Invalid status';
  end if;

  if not exists (
    select 1
    from public.profiles me
    where me.id = auth.uid()
      and me.is_admin = true
      and me.approval_status = 'approved'
  ) then
    raise exception 'Not an admin';
  end if;

  update public.profiles
  set approval_status = p_status
  where id = p_user_id;
end;
$$;

grant execute on function public.list_pending_users() to authenticated;
grant execute on function public.set_user_approval(uuid, text) to authenticated;
