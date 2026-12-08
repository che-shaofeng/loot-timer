-- Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null unique,
  created_at timestamptz not null default now()
);

-- Teams
create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  invite_code text not null unique,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists teams_invite_code_idx on public.teams (invite_code);
create index if not exists teams_owner_id_idx on public.teams (owner_id);

-- Team members
create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('owner', 'member')) default 'member',
  created_at timestamptz not null default now(),
  unique (team_id, user_id)
);

create index if not exists team_members_user_id_idx on public.team_members (user_id);
create index if not exists team_members_team_id_idx on public.team_members (team_id);

-- Loot points
create table if not exists public.loot_points (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams (id) on delete cascade,
  name text not null,
  duration_seconds integer not null check (duration_seconds > 0),
  looted_at timestamptz,
  looted_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists loot_points_team_id_idx on public.loot_points (team_id);

-- Friendships
create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles (id) on delete cascade,
  addressee_id uuid not null references public.profiles (id) on delete cascade,
  status text not null check (status in ('pending', 'accepted', 'rejected')) default 'pending',
  created_at timestamptz not null default now(),
  check (requester_id <> addressee_id),
  unique (requester_id, addressee_id)
);

create index if not exists friendships_requester_id_idx on public.friendships (requester_id);
create index if not exists friendships_addressee_id_idx on public.friendships (addressee_id);

-- Auto-create profile on signup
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

  insert into public.profiles (id, display_name)
  values (new.id, final_name);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helpers for RLS
create or replace function public.is_team_member(p_team_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.team_members tm
    where tm.team_id = p_team_id
      and tm.user_id = auth.uid()
  );
$$;

create or replace function public.is_team_owner(p_team_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.teams t
    where t.id = p_team_id
      and t.owner_id = auth.uid()
  );
$$;

-- Enable RLS
alter table public.profiles enable row level security;
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.loot_points enable row level security;
alter table public.friendships enable row level security;

-- Profiles policies
drop policy if exists "profiles_select_authenticated" on public.profiles;
create policy "profiles_select_authenticated"
  on public.profiles for select
  to authenticated
  using (true);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Join / lookup by invite code (security definer)
create or replace function public.get_team_by_invite(p_code text)
returns table (id uuid, name text, invite_code text)
language sql
stable
security definer
set search_path = public
as $$
  select t.id, t.name, t.invite_code
  from public.teams t
  where upper(t.invite_code) = upper(trim(p_code))
  limit 1;
$$;

create or replace function public.join_team_by_invite(p_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_team_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  select t.id into v_team_id
  from public.teams t
  where upper(t.invite_code) = upper(trim(p_code))
  limit 1;

  if v_team_id is null then
    raise exception 'Invalid invite code';
  end if;

  insert into public.team_members (team_id, user_id, role)
  values (v_team_id, auth.uid(), 'member')
  on conflict (team_id, user_id) do nothing;

  return v_team_id;
end;
$$;

grant execute on function public.get_team_by_invite(text) to authenticated;
grant execute on function public.join_team_by_invite(text) to authenticated;

-- Teams policies
drop policy if exists "teams_select_member" on public.teams;
create policy "teams_select_member"
  on public.teams for select
  to authenticated
  using (public.is_team_member(id) or owner_id = auth.uid());

drop policy if exists "teams_insert_authenticated" on public.teams;
create policy "teams_insert_authenticated"
  on public.teams for insert
  to authenticated
  with check (owner_id = auth.uid());

drop policy if exists "teams_update_owner" on public.teams;
create policy "teams_update_owner"
  on public.teams for update
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists "teams_delete_owner" on public.teams;
create policy "teams_delete_owner"
  on public.teams for delete
  to authenticated
  using (owner_id = auth.uid());

-- Team members policies
drop policy if exists "team_members_select" on public.team_members;
create policy "team_members_select"
  on public.team_members for select
  to authenticated
  using (
    public.is_team_member(team_id)
    or user_id = auth.uid()
  );

drop policy if exists "team_members_insert" on public.team_members;
create policy "team_members_insert"
  on public.team_members for insert
  to authenticated
  with check (
    user_id = auth.uid()
    or public.is_team_member(team_id)
  );

drop policy if exists "team_members_delete" on public.team_members;
create policy "team_members_delete"
  on public.team_members for delete
  to authenticated
  using (
    user_id = auth.uid()
    or public.is_team_owner(team_id)
  );

-- Loot points policies
drop policy if exists "loot_points_select" on public.loot_points;
create policy "loot_points_select"
  on public.loot_points for select
  to authenticated
  using (public.is_team_member(team_id));

drop policy if exists "loot_points_insert" on public.loot_points;
create policy "loot_points_insert"
  on public.loot_points for insert
  to authenticated
  with check (public.is_team_member(team_id));

drop policy if exists "loot_points_update" on public.loot_points;
create policy "loot_points_update"
  on public.loot_points for update
  to authenticated
  using (public.is_team_member(team_id))
  with check (public.is_team_member(team_id));

drop policy if exists "loot_points_delete" on public.loot_points;
create policy "loot_points_delete"
  on public.loot_points for delete
  to authenticated
  using (public.is_team_member(team_id));

-- Friendships policies
drop policy if exists "friendships_select" on public.friendships;
create policy "friendships_select"
  on public.friendships for select
  to authenticated
  using (
    requester_id = auth.uid()
    or addressee_id = auth.uid()
  );

drop policy if exists "friendships_insert" on public.friendships;
create policy "friendships_insert"
  on public.friendships for insert
  to authenticated
  with check (requester_id = auth.uid() and status = 'pending');

drop policy if exists "friendships_update" on public.friendships;
create policy "friendships_update"
  on public.friendships for update
  to authenticated
  using (
    requester_id = auth.uid()
    or addressee_id = auth.uid()
  )
  with check (
    requester_id = auth.uid()
    or addressee_id = auth.uid()
  );

drop policy if exists "friendships_delete" on public.friendships;
create policy "friendships_delete"
  on public.friendships for delete
  to authenticated
  using (
    requester_id = auth.uid()
    or addressee_id = auth.uid()
  );

-- Realtime
alter publication supabase_realtime add table public.loot_points;
alter publication supabase_realtime add table public.team_members;

-- Table privileges (RLS still controls row access)
grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.profiles to authenticated;
grant select, insert, update, delete on table public.teams to authenticated;
grant select, insert, update, delete on table public.team_members to authenticated;
grant select, insert, update, delete on table public.loot_points to authenticated;
grant select, insert, update, delete on table public.friendships to authenticated;
grant usage, select on all sequences in schema public to authenticated;
