import { z } from "zod";

export const clientSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Client name is required")
    .max(120, "Client name is too long (max 120)"),
  description: z
    .string()
    .trim()
    .max(500, "Description is too long (max 500)")
    .optional()
    .or(z.literal("")),
  is_active: z.boolean().optional(),
});

export type ClientInput = z.infer<typeof clientSchema>;
