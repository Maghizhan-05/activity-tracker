-- ============================================================================
-- In-app team assignment (admins manage which resources they oversee).
--
-- Adds one capability: an admin may READ every resource profile, so the
-- assignment picker can list resources not yet assigned to them. Everything
-- else (managed-resource data access, write scoping) is unchanged.
--
-- Run this AFTER the initial migrations.
-- ============================================================================

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated
  using (
    id = auth.uid()
    or public.manages(id)
    or (public.is_admin() and role = 'resource')
  );

-- manager_resources already has an admin write policy (insert/update/delete).
-- The application scopes every write to manager_id = auth.uid(), so an admin
-- only ever edits their own assignment list.
