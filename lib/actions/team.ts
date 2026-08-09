"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/services/profile-service";
import type { ActionResult } from "./types";

/** Assign a resource to the current admin's team. Idempotent. */
export async function assignResourceAction(
  resourceId: string,
): Promise<ActionResult> {
  const profile = await getCurrentProfile();
  if (!profile) return { ok: false, error: "You are not signed in." };
  if (profile.role !== "admin") {
    return { ok: false, error: "Only admins can manage team assignments." };
  }
  if (resourceId === profile.id) {
    return { ok: false, error: "You cannot assign yourself." };
  }

  const supabase = await createClient();
  // Scope the write to this admin. Duplicate assignment is a no-op.
  const { error } = await supabase
    .from("manager_resources")
    .insert({ manager_id: profile.id, resource_id: resourceId });

  if (error && (error as { code?: string }).code !== "23505") {
    return { ok: false, error: "Unable to assign this resource. Please try again." };
  }

  revalidatePath("/admin/resources");
  revalidatePath("/admin");
  return { ok: true, data: undefined };
}

/** Remove a resource from the current admin's team. */
export async function unassignResourceAction(
  resourceId: string,
): Promise<ActionResult> {
  const profile = await getCurrentProfile();
  if (!profile) return { ok: false, error: "You are not signed in." };
  if (profile.role !== "admin") {
    return { ok: false, error: "Only admins can manage team assignments." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("manager_resources")
    .delete()
    .eq("manager_id", profile.id)
    .eq("resource_id", resourceId);

  if (error) {
    return { ok: false, error: "Unable to remove this resource. Please try again." };
  }

  revalidatePath("/admin/resources");
  revalidatePath("/admin");
  return { ok: true, data: undefined };
}
