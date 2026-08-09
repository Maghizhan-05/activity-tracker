-- ============================================================================
-- Allow ANY authenticated user (resources included) to add a client.
-- Editing / deactivating a client remains admin-only.
--
-- Run this AFTER the earlier migrations.
-- ============================================================================

drop policy if exists clients_insert_admin on public.clients;
drop policy if exists clients_insert on public.clients;

create policy clients_insert on public.clients
  for insert to authenticated
  with check (created_by = auth.uid());
