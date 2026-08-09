-- ============================================================================
-- Activity Tracker V1 — development seed data (fictional).
--
-- Creates 2 admins + 5 resources (all with password  Password123!  ),
-- 8 clients, manager→resource assignments, and 50+ activities.
--
-- Run AFTER the migrations. Safe to re-run (idempotent via ON CONFLICT).
--
-- NOTE: this seeds auth.users directly for a ready-to-test demo. It targets the
-- current Supabase GoTrue schema. If your project's auth schema differs and the
-- auth.users / auth.identities inserts error, skip this file and create users
-- through the app's Signup page instead (then seed clients/activities manually).
-- ============================================================================

-- Fixed UUIDs so we can reference users in later inserts.
--   admins:    a1, a2
--   resources: b1..b5
--   clients:   c1..c8

-- ---------------------------------------------------------------------------
-- Auth users
-- ---------------------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  created_at, updated_at, raw_app_meta_data, raw_user_meta_data,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select
  '00000000-0000-0000-0000-000000000000',
  u.id, 'authenticated', 'authenticated', u.email,
  crypt('Password123!', gen_salt('bf')), now(), now(), now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  jsonb_build_object('full_name', u.full_name, 'role', u.role),
  '', '', '', ''
from (values
  ('00000000-0000-0000-0000-0000000000a1'::uuid, 'manager.a@example.com', 'Maya Menon',   'admin'),
  ('00000000-0000-0000-0000-0000000000a2'::uuid, 'manager.b@example.com', 'Arun Prasad',  'admin'),
  ('00000000-0000-0000-0000-0000000000b1'::uuid, 'john@example.com',      'John Doe',     'resource'),
  ('00000000-0000-0000-0000-0000000000b2'::uuid, 'rahul@example.com',     'Rahul Nair',   'resource'),
  ('00000000-0000-0000-0000-0000000000b3'::uuid, 'priya@example.com',     'Priya Sharma', 'resource'),
  ('00000000-0000-0000-0000-0000000000b4'::uuid, 'david@example.com',     'David Kim',    'resource'),
  ('00000000-0000-0000-0000-0000000000b5'::uuid, 'sarah@example.com',     'Sarah Iyer',   'resource')
) as u(id, email, full_name, role)
on conflict (id) do nothing;

-- Email/password identity rows (current GoTrue schema uses provider_id).
insert into auth.identities (
  id, provider_id, user_id, identity_data, provider,
  last_sign_in_at, created_at, updated_at
)
select
  gen_random_uuid(), u.id::text, u.id,
  jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
  'email', now(), now(), now()
from auth.users u
where u.id in (
  '00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000a2',
  '00000000-0000-0000-0000-0000000000b1','00000000-0000-0000-0000-0000000000b2',
  '00000000-0000-0000-0000-0000000000b3','00000000-0000-0000-0000-0000000000b4',
  '00000000-0000-0000-0000-0000000000b5'
)
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- Profiles (trigger may already have created these; force correct role/name).
-- ---------------------------------------------------------------------------
insert into public.profiles (id, email, full_name, role, is_active) values
  ('00000000-0000-0000-0000-0000000000a1', 'manager.a@example.com', 'Maya Menon',   'admin',    true),
  ('00000000-0000-0000-0000-0000000000a2', 'manager.b@example.com', 'Arun Prasad',  'admin',    true),
  ('00000000-0000-0000-0000-0000000000b1', 'john@example.com',      'John Doe',     'resource', true),
  ('00000000-0000-0000-0000-0000000000b2', 'rahul@example.com',     'Rahul Nair',   'resource', true),
  ('00000000-0000-0000-0000-0000000000b3', 'priya@example.com',     'Priya Sharma', 'resource', true),
  ('00000000-0000-0000-0000-0000000000b4', 'david@example.com',     'David Kim',    'resource', true),
  ('00000000-0000-0000-0000-0000000000b5', 'sarah@example.com',     'Sarah Iyer',   'resource', true)
on conflict (id) do update
  set full_name = excluded.full_name,
      role = excluded.role,
      is_active = excluded.is_active;

-- ---------------------------------------------------------------------------
-- Clients
-- ---------------------------------------------------------------------------
insert into public.clients (id, name, description, is_active, created_by) values
  ('00000000-0000-0000-0000-0000000000c1', 'Acme Corp',        'Core platform engagement',        true,  '00000000-0000-0000-0000-0000000000a1'),
  ('00000000-0000-0000-0000-0000000000c2', 'Globex',           'Data migration project',          true,  '00000000-0000-0000-0000-0000000000a1'),
  ('00000000-0000-0000-0000-0000000000c3', 'Initech',          'Reporting & analytics',           true,  '00000000-0000-0000-0000-0000000000a1'),
  ('00000000-0000-0000-0000-0000000000c4', 'Umbrella Funds',   'Mutual fund NAV & SIF exposure',  true,  '00000000-0000-0000-0000-0000000000a2'),
  ('00000000-0000-0000-0000-0000000000c5', 'Stark Industries', 'Internal tooling',                true,  '00000000-0000-0000-0000-0000000000a2'),
  ('00000000-0000-0000-0000-0000000000c6', 'Wayne Enterprises','Security review',                 true,  '00000000-0000-0000-0000-0000000000a2'),
  ('00000000-0000-0000-0000-0000000000c7', 'Soylent Co',       'Legacy support',                  true,  '00000000-0000-0000-0000-0000000000a1'),
  ('00000000-0000-0000-0000-0000000000c8', 'Hooli',            'Retired engagement',              false, '00000000-0000-0000-0000-0000000000a1')
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Manager → resource assignments
--   Maya (a1)  manages John, Rahul, Priya
--   Arun (a2)  manages David, Sarah
-- (so an admin cannot see a resource outside their list — good for testing)
-- ---------------------------------------------------------------------------
insert into public.manager_resources (manager_id, resource_id) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b1'),
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b2'),
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b3'),
  ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-0000000000b4'),
  ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-0000000000b5')
on conflict (manager_id, resource_id) do nothing;

-- ---------------------------------------------------------------------------
-- Activities — ~70% of recent weekdays per resource, random client + hours.
-- Only inserts if the activities table is empty (keeps re-runs clean).
-- ---------------------------------------------------------------------------
insert into public.activities (user_id, client_id, activity_date, hours_worked, description)
select
  r.id,
  c.id,
  d::date,
  round((2 + random() * 6)::numeric, 1),   -- 2.0 .. 8.0, one decimal
  (array[
    'Worked on the SIF exposure calculation and fixed the offset logic.',
    'Client sync, backlog grooming and sprint planning.',
    'Implemented the reporting export and reconciled totals.',
    'Debugged the NAV reconciliation mismatch and added tests.',
    'Refactored the ingestion pipeline and updated docs.',
    'Pair-programmed the auth flow and reviewed two PRs.',
    'Investigated a production incident and shipped a hotfix.',
    'Built the dashboard filters and wired them to the API.'
  ])[1 + floor(random() * 8)::int]
from (values
  ('00000000-0000-0000-0000-0000000000b1'::uuid),
  ('00000000-0000-0000-0000-0000000000b2'::uuid),
  ('00000000-0000-0000-0000-0000000000b3'::uuid),
  ('00000000-0000-0000-0000-0000000000b4'::uuid),
  ('00000000-0000-0000-0000-0000000000b5'::uuid)
) as r(id)
cross join generate_series(current_date - 45, current_date, interval '1 day') as d
join lateral (
  select id from public.clients where is_active order by random() limit 1
) as c on true
where extract(dow from d) between 1 and 5   -- weekdays only
  and random() < 0.7
  and not exists (select 1 from public.activities);

-- Guarantee John has an entry for *today* (so the reminder "already logged"
-- branch is testable), and leave the others as-is for the "not logged" branch.
insert into public.activities (user_id, client_id, activity_date, hours_worked, description)
select
  '00000000-0000-0000-0000-0000000000b1',
  '00000000-0000-0000-0000-0000000000c1',
  current_date, 7.5,
  'Finalised today''s activity tracker build and reviewed the dashboard.'
where not exists (
  select 1 from public.activities
  where user_id = '00000000-0000-0000-0000-0000000000b1'
    and activity_date = current_date
);
