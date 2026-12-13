import { z } from "zod";

export const createNotificationSchema = z.object({
  organizationId: z.coerce.number().int().positive(),
  recipientUserId: z.coerce.number().int().positive(),
  title: z
    .string()
    .trim()
    .min(3, "Notification title must be at least 3 characters.")
    .max(140, "Notification title cannot exceed 140 characters."),
  message: z
    .string()
    .trim()
    .min(5, "Notification message must be at least 5 characters.")
    .max(500, "Notification message cannot exceed 500 characters."),
  type: z.enum([
    "TASK_ASSIGNED",
    "TASK_STATUS_CHANGED",
    "TASK_COMMENTED",
    "PROJECT_UPDATED",
    "WORKFLOW_TRANSITION",
    "INCIDENT_CREATED",
    "INCIDENT_ASSIGNED",
    "INCIDENT_STATUS_CHANGED",
    "INCIDENT_RESOLVED",
    "SLA_AT_RISK",
    "SLA_BREACHED",
    "ESCALATION_TRIGGERED",
    "SYSTEM_ANNOUNCEMENT",
  ]),
  category: z.enum([
    "TASK",
    "PROJECT",
    "WORKFLOW",
    "INCIDENT",
    "SLA",
    "ESCALATION",
    "SYSTEM",
  ]),
  priority: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]),
  relatedEntityType: z.enum([
    "TASK",
    "PROJECT",
    "WORKFLOW",
    "INCIDENT",
    "SLA",
    "ESCALATION",
    "SYSTEM",
  ]),
  relatedEntityId: z.union([z.number(), z.string(), z.null()]),
  actionUrl: z.string().trim().optional(),
});

export type CreateNotificationFormValues = z.infer<
  typeof createNotificationSchema
>;
