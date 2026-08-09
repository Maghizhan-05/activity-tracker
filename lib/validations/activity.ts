import { z } from "zod";

const MAX_HOURS = 24;
const MAX_DESCRIPTION = 2000;

export const activitySchema = z.object({
  activity_date: z
    .string()
    .min(1, "Date is required")
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date")
    .refine((v) => !Number.isNaN(Date.parse(v)), "Invalid date"),
  client_id: z.string().min(1, "Client is required").uuid("Invalid client"),
  hours_worked: z.coerce
    .number({ message: "Hours are required" })
    .refine((n) => Number.isFinite(n), "Hours must be a number")
    .refine((n) => n > 0, "Hours must be greater than 0")
    .refine((n) => n <= MAX_HOURS, `Hours cannot exceed ${MAX_HOURS}`),
  description: z
    .string()
    .trim()
    .min(1, "Description is required")
    .max(MAX_DESCRIPTION, `Description is too long (max ${MAX_DESCRIPTION})`),
});

export type ActivityInput = z.infer<typeof activitySchema>;

export const activityUpdateSchema = activitySchema.extend({
  id: z.string().uuid(),
});

export type ActivityUpdateInput = z.infer<typeof activityUpdateSchema>;
