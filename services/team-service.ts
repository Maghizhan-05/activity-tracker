import { createClient } from "@/lib/supabase/server";
import type { AssignableResource } from "@/types";

/**
 * Every resource, flagged with whether it's currently assigned to `managerId`.
 * Powers the admin team-assignment picker. Relies on the admin profile-read
 * policy added in migration 20260809000003.
 */
export async function getAssignableResources(
  managerId: string,
): Promise<AssignableResource[]> {
  const supabase = await createClient();

  const [{ data: resources, error }, { data: links, error: linkErr }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("id, full_name, email, is_active")
        .eq("role", "resource")
        .order("full_name", { ascending: true }),
      supabase
        .from("manager_resources")
        .select("resource_id")
        .eq("manager_id", managerId),
    ]);

  if (error) throw new Error(error.message);
  if (linkErr) throw new Error(linkErr.message);

  const assigned = new Set((links ?? []).map((l) => l.resource_id));
  return (resources ?? []).map((r) => ({
    id: r.id,
    full_name: r.full_name,
    email: r.email,
    is_active: r.is_active,
    assigned: assigned.has(r.id),
  }));
}
