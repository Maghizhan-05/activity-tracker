import { createClient } from "@/lib/supabase/server";
import type { Client } from "@/types";
import type { ClientInput } from "@/lib/validations/client";

/** Active clients only — used to populate the activity client dropdown. */
export async function getActiveClients(): Promise<Client[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("clients")
    .select("*")
    .eq("is_active", true)
    .order("name", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as Client[];
}

/** All clients (active + inactive) — admin management view. */
export async function getAllClients(): Promise<Client[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("clients")
    .select("*")
    .order("name", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as Client[];
}

export async function createClientRecord(
  input: ClientInput,
  createdBy: string,
): Promise<Client> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("clients")
    .insert({
      name: input.name,
      description: input.description || null,
      is_active: input.is_active ?? true,
      created_by: createdBy,
    })
    .select("*")
    .single();
  if (error) throw error;
  return data as Client;
}

export async function updateClientRecord(
  id: string,
  input: Partial<ClientInput>,
): Promise<Client> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("clients")
    .update({
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.description !== undefined
        ? { description: input.description || null }
        : {}),
      ...(input.is_active !== undefined ? { is_active: input.is_active } : {}),
    })
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;
  return data as Client;
}
