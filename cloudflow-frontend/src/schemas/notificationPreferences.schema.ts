import { z } from "zod";

export const notificationPreferencesSchema = z.object({
  inAppEnabled: z.boolean(),
  categories: z.object({
    TASK: z.boolean(),
    PROJECT: z.boolean(),
    WORKFLOW: z.boolean(),
    INCIDENT: z.boolean(),
    SLA: z.boolean(),
    ESCALATION: z.boolean(),
    SYSTEM: z.boolean(),
  }),
  highPriorityOnly: z.boolean(),
  dailySummaryEnabled: z.boolean(),
});

export type NotificationPreferencesFormValues = z.infer<
  typeof notificationPreferencesSchema
>;
