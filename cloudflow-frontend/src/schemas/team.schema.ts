import { z } from "zod";

export const teamFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Team name must be at least 2 characters.")
    .max(100, "Team name must not exceed 100 characters."),
  description: z
    .string()
    .trim()
    .min(5, "Team description must be at least 5 characters.")
    .max(400, "Team description must not exceed 400 characters."),
  organizationId: z.coerce
    .number({ invalid_type_error: "Select an organization." })
    .int()
    .positive("Select an organization."),
  managerId: z.coerce
    .number({ invalid_type_error: "Select a team manager." })
    .int()
    .positive("A team manager is required."),
  memberIds: z.array(z.number().int().positive()),
});

export type TeamFormValues = z.infer<typeof teamFormSchema>;
