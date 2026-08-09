import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types";

/**
 * The resources assigned to a manager, via manager_resources.
 * RLS additionally guarantees a manager can only read their own assignments.
 */
export async function getAssignedResources(
  managerId: string,
): Promise<Profile[]> {
  const supabase = await createClient();

  const { data: links, error: linkErr } = await supabase
    .from("manager_resources")
    .select("resource_id")
    .eq("manager_id", managerId);
  if (linkErr) throw new Error(linkErr.message);

  const ids = (links ?? []).map((l) => l.resource_id);
  if (ids.length === 0) return [];

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .in("id", ids)
    .order("full_name", { ascending: true });
  if (error) throw new Error(error.message);

  return (data ?? []) as Profile[];
}

/**
 * True if `resourceId` is assigned to `managerId`. The authorization gate for
 * the admin resource views — an admin cannot open a resource outside their list.
 */
export async function isResourceAssignedTo(
  managerId: string,
  resourceId: string,
): Promise<boolean> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("manager_resources")
    .select("id", { count: "exact", head: true })
    .eq("manager_id", managerId)
    .eq("resource_id", resourceId);
  if (error) throw new Error(error.message);
  return (count ?? 0) > 0;
}
