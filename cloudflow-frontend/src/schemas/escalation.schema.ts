import { z } from "zod";

export const escalationLevelSchema = z
  .object({
    id: z.string().min(1),
    levelNumber: z.coerce.number().int().min(1).max(10),
    triggerCondition: z.enum([
      "RESPONSE_APPROACHING",
      "RESPONSE_BREACHED",
      "RESOLUTION_APPROACHING",
      "RESOLUTION_BREACHED",
    ]),
    triggerThresholdPercentage: z.coerce
      .number()
      .int("Threshold must be a whole percentage.")
      .min(10, "Threshold must be at least 10%.")
      .max(200, "Threshold cannot exceed 200%."),
    targetType: z.enum(["ASSIGNEE", "TEAM_LEAD", "MANAGER", "ORG_ADMIN"]),
    targetUserId: z.preprocess(
      (val) => (val === "" || val === undefined || val === null ? null : Number(val)),
      z.number().int().positive().nullable()
    ),
    targetTeamId: z.preprocess(
      (val) => (val === "" || val === undefined || val === null ? null : Number(val)),
      z.number().int().positive().nullable()
    ),
    notificationDescription: z
      .string()
      .trim()
      .min(5, "Notification summary must be at least 5 characters.")
      .max(300, "Notification summary cannot exceed 300 characters."),
  })
  .superRefine((lvl, ctx) => {
    const isApproaching =
      lvl.triggerCondition === "RESPONSE_APPROACHING" ||
      lvl.triggerCondition === "RESOLUTION_APPROACHING";
    if (isApproaching && (lvl.triggerThresholdPercentage < 50 || lvl.triggerThresholdPercentage >= 100)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Approaching trigger thresholds must be between 50% and 99%.",
        path: ["triggerThresholdPercentage"],
      });
    }
    if (!isApproaching && lvl.triggerThresholdPercentage < 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Breached trigger thresholds must be 100% or higher.",
        path: ["triggerThresholdPercentage"],
      });
    }
  });

export const escalationPolicyFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, "Escalation policy name must be at least 3 characters.")
      .max(120, "Escalation policy name cannot exceed 120 characters."),
    description: z
      .string()
      .trim()
      .min(10, "Description must be at least 10 characters.")
      .max(600, "Description cannot exceed 600 characters."),
    status: z.enum(["ACTIVE", "INACTIVE"]),
    levels: z
      .array(escalationLevelSchema)
      .min(1, "Configure at least one escalation level."),
  })
  .superRefine((policy, ctx) => {
    const seenLevels = new Set<number>();
    policy.levels.forEach((lvl, idx) => {
      if (seenLevels.has(lvl.levelNumber)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate escalation level number ${lvl.levelNumber}.`,
          path: ["levels", idx, "levelNumber"],
        });
      }
      seenLevels.add(lvl.levelNumber);
    });
  });

export type EscalationPolicyFormValues = z.infer<
  typeof escalationPolicyFormSchema
>;
