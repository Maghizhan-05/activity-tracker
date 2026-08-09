import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

import "server-only";

/**
 * Privileged, service-role Supabase client that BYPASSES Row Level Security.
 *
 * ONLY for server-side jobs that legitimately run without a user session —
 * specifically the reminder cron, which must read activity across every
 * resource. Never import this into client code and never expose the key.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error(
      "Missing Supabase service-role configuration (NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).",
    );
  }

  return createClient<Database>(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
