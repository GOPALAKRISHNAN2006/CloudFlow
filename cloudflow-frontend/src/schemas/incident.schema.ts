import { z } from "zod";

export const incidentSeverityEnum = z.enum(["SEV1", "SEV2", "SEV3", "SEV4"]);

export const incidentPriorityEnum = z.enum(["P1", "P2", "P3", "P4"]);

export const incidentStatusEnum = z.enum([
  "OPEN",
  "ACKNOWLEDGED",
  "INVESTIGATING",
  "MITIGATED",
  "RESOLVED",
  "CLOSED",
]);

export const incidentCategoryEnum = z.enum([
  "Infrastructure",
  "Application",
  "Security",
  "Database",
  "Network",
  "Deployment",
  "Other",
]);

const optionalIdField = z
  .union([z.coerce.number().int().nonnegative(), z.literal("")])
  .transform((val) => (val === "" || val === 0 ? null : val));

export const incidentFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, "Incident title must be at least 5 characters.")
    .max(160, "Incident title cannot exceed 160 characters."),
  description: z
    .string()
    .trim()
    .min(10, "Provide clear symptoms and impact (at least 10 characters).")
    .max(3000, "Description cannot exceed 3000 characters."),
  severity: incidentSeverityEnum,
  priority: incidentPriorityEnum,
  category: incidentCategoryEnum,
  assigneeId: optionalIdField,
  teamId: z.coerce
    .number({ invalid_type_error: "Select an assigned response team." })
    .int()
    .positive("Assigned team is required."),
  projectId: optionalIdField,
  relatedTaskId: optionalIdField,
});

export type IncidentFormValues = z.infer<typeof incidentFormSchema>;

export const assignIncidentSchema = z.object({
  assigneeId: optionalIdField,
  teamId: z.coerce
    .number({ invalid_type_error: "Select a response team." })
    .int()
    .positive("Response team is required."),
});

export type AssignIncidentFormValues = z.infer<typeof assignIncidentSchema>;

export const resolveIncidentSchema = z.object({
  resolutionSummary: z
    .string()
    .trim()
    .min(10, "Resolution summary must be at least 10 characters.")
    .max(1500, "Resolution summary cannot exceed 1500 characters."),
});

export type ResolveIncidentFormValues = z.infer<typeof resolveIncidentSchema>;

export const incidentCommentSchema = z.object({
  content: z
    .string()
    .trim()
    .min(2, "Comment cannot be empty.")
    .max(1000, "Comment cannot exceed 1000 characters."),
});

export type IncidentCommentFormValues = z.infer<typeof incidentCommentSchema>;
