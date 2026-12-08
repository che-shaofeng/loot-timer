-- User approval: creator/admin must approve new registrations

alter table public.profiles
  add column if not exists approval_status text not null default 'pending'
    check (approval_status in ('pending', 'approved', 'rejected')),
  add column if not exists is_admin boolean not null default false;

-- Existing users: earliest account becomes the creator (approved admin)
update public.profiles p
set
  approval_status = 'approved',
  is_admin = true
where p.id = (
  select id from public.profiles order by created_at asc limit 1
);

-- New signups: first ever user is admin; later users wait for approval
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_name text;
  final_name text;
  suffix integer := 0;
  admin_exists boolean;
begin
  base_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    split_part(new.email, '@', 1),
    '玩家'
  );
  final_name := base_name;

  while exists (select 1 from public.profiles where display_name = final_name) loop
    suffix := suffix + 1;
    final_name := base_name || suffix::text;
  end loop;

  select exists (
    select 1 from public.profiles where is_admin = true and approval_status = 'approved'
  ) into admin_exists;

  insert into public.profiles (id, display_name, approval_status, is_admin)
  values (
    new.id,
    final_name,
    case when admin_exists then 'pending' else 'approved' end,
    not admin_exists
  );

  return new;
end;
$$;

-- Admins can update any profile (for approval); users can still update themselves
drop policy if exists "profiles_admin_update" on public.profiles;
create policy "profiles_admin_update"
  on public.profiles for update
  to authenticated
  using (
    exists (
      select 1
      from public.profiles me
      where me.id = auth.uid()
        and me.is_admin = true
        and me.approval_status = 'approved'
    )
  )
  with check (
    exists (
      select 1
      from public.profiles me
      where me.id = auth.uid()
        and me.is_admin = true
        and me.approval_status = 'approved'
    )
  );
