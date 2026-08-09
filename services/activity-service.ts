import { createClient } from "@/lib/supabase/server";
import type { Activity, ActivityWithClient } from "@/types";
import type { ActivityInput } from "@/lib/validations/activity";

export interface ActivityQuery {
  userId: string;
  from?: string;
  to?: string;
  clientId?: string;
}

type JoinedRow = Activity & { clients: { name: string } | null };

/**
 * Fetch a user's activities (newest first), optionally filtered by date range
 * and client. RLS ensures a caller can only read their own or a managed
 * resource's rows, but we still scope by userId explicitly.
 */
export async function getActivities(
  query: ActivityQuery,
): Promise<ActivityWithClient[]> {
  const supabase = await createClient();
  let q = supabase
    .from("activities")
    .select("*, clients(name)")
    .eq("user_id", query.userId)
    .order("activity_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (query.from) q = q.gte("activity_date", query.from);
  if (query.to) q = q.lte("activity_date", query.to);
  if (query.clientId) q = q.eq("client_id", query.clientId);

  const { data, error } = await q.returns<JoinedRow[]>();
  if (error) throw new Error(error.message);

  return (data ?? []).map((row) => {
    const { clients, ...rest } = row;
    return {
      ...rest,
      hours_worked: Number(rest.hours_worked),
      client_name: clients?.name ?? "Unknown client",
    };
  });
}

export async function createActivity(
  userId: string,
  input: ActivityInput,
): Promise<Activity> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("activities")
    .insert({
      user_id: userId,
      client_id: input.client_id,
      activity_date: input.activity_date,
      hours_worked: input.hours_worked,
      description: input.description,
    })
    .select("*")
    .single();
  if (error) throw error;
  return data as Activity;
}

export async function updateActivity(
  userId: string,
  id: string,
  input: ActivityInput,
): Promise<Activity> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("activities")
    .update({
      client_id: input.client_id,
      activity_date: input.activity_date,
      hours_worked: input.hours_worked,
      description: input.description,
    })
    .eq("id", id)
    .eq("user_id", userId) // defence in depth alongside RLS
    .select("*")
    .single();
  if (error) throw error;
  return data as Activity;
}

export async function deleteActivity(
  userId: string,
  id: string,
): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("activities")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
}

/** True if the user already logged at least one activity on the given date. */
export async function hasActivityOnDate(
  userId: string,
  date: string,
): Promise<boolean> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("activities")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("activity_date", date);
  if (error) throw new Error(error.message);
  return (count ?? 0) > 0;
}
