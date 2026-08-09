-- ============================================================================
-- Activity Tracker V1 — schema
-- Tables: profiles, clients, activities, manager_resources, reminder_logs
-- ============================================================================

create extension if not exists "pgcrypto"; -- gen_random_uuid()

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
do $$ begin
  create type public.user_role as enum ('admin', 'resource');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.reminder_status as enum ('sent', 'failed', 'skipped');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- profiles (1:1 with auth.users)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  full_name   text not null,
  role        public.user_role not null default 'resource',
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- clients
-- ---------------------------------------------------------------------------
create table if not exists public.clients (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  description text,
  is_active   boolean not null default true,
  created_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint clients_name_not_blank check (length(btrim(name)) > 0)
);

-- Case-insensitive uniqueness of client names.
create unique index if not exists clients_name_lower_key
  on public.clients (lower(name));

-- ---------------------------------------------------------------------------
-- activities (primary data table)
-- ---------------------------------------------------------------------------
create table if not exists public.activities (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles (id) on delete cascade,
  client_id     uuid not null references public.clients (id) on delete restrict,
  activity_date date not null,
  hours_worked  numeric(4,2) not null,
  description   text not null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint activities_hours_positive check (hours_worked > 0),
  constraint activities_hours_max check (hours_worked <= 24),
  constraint activities_description_not_blank check (length(btrim(description)) > 0)
);

create index if not exists activities_user_id_idx on public.activities (user_id);
create index if not exists activities_activity_date_idx on public.activities (activity_date);
create index if not exists activities_client_id_idx on public.activities (client_id);
create index if not exists activities_user_date_idx on public.activities (user_id, activity_date);

-- ---------------------------------------------------------------------------
-- manager_resources (which resources belong to which manager)
-- ---------------------------------------------------------------------------
create table if not exists public.manager_resources (
  id          uuid primary key default gen_random_uuid(),
  manager_id  uuid not null references public.profiles (id) on delete cascade,
  resource_id uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  constraint manager_resources_unique unique (manager_id, resource_id),
  constraint manager_resources_distinct check (manager_id <> resource_id)
);

create index if not exists manager_resources_manager_idx on public.manager_resources (manager_id);
create index if not exists manager_resources_resource_idx on public.manager_resources (resource_id);

-- ---------------------------------------------------------------------------
-- reminder_logs (audit + duplicate-send guard)
-- ---------------------------------------------------------------------------
create table if not exists public.reminder_logs (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles (id) on delete cascade,
  reminder_date date not null,
  email         text not null,
  sent_at       timestamptz not null default now(),
  status        public.reminder_status not null,
  error_message text,
  constraint reminder_logs_user_date_unique unique (user_id, reminder_date)
);

create index if not exists reminder_logs_date_idx on public.reminder_logs (reminder_date);

-- ---------------------------------------------------------------------------
-- updated_at trigger
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists set_clients_updated_at on public.clients;
create trigger set_clients_updated_at
  before update on public.clients
  for each row execute function public.set_updated_at();

drop trigger if exists set_activities_updated_at on public.activities;
create trigger set_activities_updated_at
  before update on public.activities
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Create a profile row automatically when a new auth user signs up.
-- Role + full_name are taken from the signup metadata.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(new.email, '@', 1)),
    coalesce((new.raw_user_meta_data ->> 'role')::public.user_role, 'resource')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
