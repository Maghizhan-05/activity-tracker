"use server";

import { revalidatePath } from "next/cache";
import { getCurrentProfile } from "@/services/profile-service";
import {
  createActivity,
  updateActivity,
  deleteActivity,
} from "@/services/activity-service";
import { activitySchema } from "@/lib/validations/activity";
import type { ActionResult } from "./types";
import type { Activity } from "@/types";

function firstZodError(issues: { message: string }[]): string {
  return issues[0]?.message ?? "Invalid input.";
}

export async function createActivityAction(
  raw: unknown,
): Promise<ActionResult<Activity>> {
  const profile = await getCurrentProfile();
  if (!profile) return { ok: false, error: "You are not signed in." };

  const parsed = activitySchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodError(parsed.error.issues) };
  }

  try {
    const activity = await createActivity(profile.id, parsed.data);
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/activities");
    return { ok: true, data: activity };
  } catch {
    return { ok: false, error: "Unable to save this activity. Please try again." };
  }
}

export async function updateActivityAction(
  id: string,
  raw: unknown,
): Promise<ActionResult<Activity>> {
  const profile = await getCurrentProfile();
  if (!profile) return { ok: false, error: "You are not signed in." };

  const parsed = activitySchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodError(parsed.error.issues) };
  }

  try {
    const activity = await updateActivity(profile.id, id, parsed.data);
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/activities");
    return { ok: true, data: activity };
  } catch {
    return { ok: false, error: "Unable to update this activity. Please try again." };
  }
}

export async function deleteActivityAction(
  id: string,
): Promise<ActionResult> {
  const profile = await getCurrentProfile();
  if (!profile) return { ok: false, error: "You are not signed in." };

  try {
    await deleteActivity(profile.id, id);
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/activities");
    return { ok: true, data: undefined };
  } catch {
    return { ok: false, error: "Unable to delete this activity. Please try again." };
  }
}
