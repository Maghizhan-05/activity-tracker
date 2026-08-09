-- ============================================================================
-- Row Level Security — the real authorization boundary.
--   * resources can only read/write their own activities
--   * admins can read the profiles/activities of resources assigned to them
--   * clients are readable by any authenticated user; only admins mutate them
--   * reminder_logs are written only by the service role (RLS-bypassing cron)
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Helper functions (SECURITY DEFINER so they read without recursing into RLS)
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Does the current user manage the given resource?
create or replace function public.manages(target uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.manager_resources
    where manager_id = auth.uid() and resource_id = target
  );
$$;

grant execute on function public.is_admin() to authenticated;
grant execute on function public.manages(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Enable RLS
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.clients enable row level security;
alter table public.activities enable row level security;
alter table public.manager_resources enable row level security;
alter table public.reminder_logs enable row level security;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.manages(id));

drop policy if exists profiles_insert_self on public.profiles;
create policy profiles_insert_self on public.profiles
  for insert to authenticated
  with check (id = auth.uid());

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- ---------------------------------------------------------------------------
-- clients (any authenticated user may read; only admins mutate)
-- ---------------------------------------------------------------------------
drop policy if exists clients_select on public.clients;
create policy clients_select on public.clients
  for select to authenticated
  using (true);

drop policy if exists clients_insert_admin on public.clients;
create policy clients_insert_admin on public.clients
  for insert to authenticated
  with check (public.is_admin() and created_by = auth.uid());

drop policy if exists clients_update_admin on public.clients;
create policy clients_update_admin on public.clients
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists clients_delete_admin on public.clients;
create policy clients_delete_admin on public.clients
  for delete to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- activities (own, or a managed resource's for admins — read only)
-- ---------------------------------------------------------------------------
drop policy if exists activities_select on public.activities;
create policy activities_select on public.activities
  for select to authenticated
  using (user_id = auth.uid() or public.manages(user_id));

drop policy if exists activities_insert_own on public.activities;
create policy activities_insert_own on public.activities
  for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists activities_update_own on public.activities;
create policy activities_update_own on public.activities
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists activities_delete_own on public.activities;
create policy activities_delete_own on public.activities
  for delete to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- manager_resources (visible to the two parties + admins; admins manage)
-- ---------------------------------------------------------------------------
drop policy if exists manager_resources_select on public.manager_resources;
create policy manager_resources_select on public.manager_resources
  for select to authenticated
  using (
    manager_id = auth.uid()
    or resource_id = auth.uid()
    or public.is_admin()
  );

drop policy if exists manager_resources_write_admin on public.manager_resources;
create policy manager_resources_write_admin on public.manager_resources
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- reminder_logs (readable by owner/manager/admin; writes only via service role)
-- ---------------------------------------------------------------------------
drop policy if exists reminder_logs_select on public.reminder_logs;
create policy reminder_logs_select on public.reminder_logs
  for select to authenticated
  using (
    user_id = auth.uid()
    or public.manages(user_id)
    or public.is_admin()
  );
