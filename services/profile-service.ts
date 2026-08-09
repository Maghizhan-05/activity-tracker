import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types";

/** Fetch a single profile by id (respects RLS: users can read their own; admins their resources'). */
export async function getProfile(id: string): Promise<Profile | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) return null;
  return data as Profile | null;
}

/**
 * Resolve the authenticated user's profile, or null if not signed in.
 * Use this at the top of protected pages/actions.
 */
export async function getCurrentProfile(): Promise<Profile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  return getProfile(user.id);
}
