"use server";

import { revalidatePath } from "next/cache";
import { getCurrentProfile } from "@/services/profile-service";
import {
  createClientRecord,
  updateClientRecord,
} from "@/services/client-service";
import { clientSchema } from "@/lib/validations/client";
import type { ActionResult } from "./types";
import type { Client } from "@/types";

export async function createClientAction(
  raw: unknown,
): Promise<ActionResult<Client>> {
  const profile = await getCurrentProfile();
  if (!profile) return { ok: false, error: "You are not signed in." };

  const parsed = clientSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  try {
    const client = await createClientRecord(parsed.data, profile.id);
    revalidatePath("/dashboard/clients");
    revalidatePath("/admin/clients");
    return { ok: true, data: client };
  } catch (err: unknown) {
    const message =
      typeof err === "object" && err && "code" in err && err.code === "23505"
        ? "A client with that name already exists."
        : "Unable to create client. Please try again.";
    return { ok: false, error: message };
  }
}

export async function updateClientAction(
  id: string,
  raw: unknown,
): Promise<ActionResult<Client>> {
  const profile = await getCurrentProfile();
  if (!profile) return { ok: false, error: "You are not signed in." };
  if (profile.role !== "admin") {
    return { ok: false, error: "Only admins can edit clients." };
  }

  const parsed = clientSchema.partial().safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  try {
    const client = await updateClientRecord(id, parsed.data);
    revalidatePath("/dashboard/clients");
    revalidatePath("/admin/clients");
    return { ok: true, data: client };
  } catch (err: unknown) {
    const message =
      typeof err === "object" && err && "code" in err && err.code === "23505"
        ? "A client with that name already exists."
        : "Unable to update client. Please try again.";
    return { ok: false, error: message };
  }
}

export async function toggleClientActiveAction(
  id: string,
  isActive: boolean,
): Promise<ActionResult<Client>> {
  return updateClientAction(id, { is_active: isActive });
}
