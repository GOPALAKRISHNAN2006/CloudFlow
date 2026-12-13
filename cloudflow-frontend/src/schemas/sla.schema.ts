import { z } from "zod";

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const slaTargetSchema = z
  .object({
    severity: z.enum(["SEV1", "SEV2", "SEV3", "SEV4"]),
    responseTargetMinutes: z.coerce
      .number()
      .int("Response target must be a whole number of minutes.")
      .positive("Response target must be greater than 0 minutes.")
      .max(10080, "Response target cannot exceed 7 days (10,080 minutes)."),
    resolutionTargetMinutes: z.coerce
      .number()
      .int("Resolution target must be a whole number of minutes.")
      .positive("Resolution target must be greater than 0 minutes.")
      .max(43200, "Resolution target cannot exceed 30 days."),
    enabled: z.boolean(),
  })
  .refine(
    (val) => val.resolutionTargetMinutes >= val.responseTargetMinutes,
    {
      message: "Resolution target must not be shorter than response target.",
      path: ["resolutionTargetMinutes"],
    }
  );

function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

export const businessHoursSchema = z
  .object({
    timezone: z.string().trim().min(2, "Time zone is required."),
    workingDays: z
      .array(z.number().int().min(0).max(6))
      .default([1, 2, 3, 4, 5]),
    startTime: z
      .string()
      .regex(TIME_PATTERN, "Start time must be in HH:mm (24h) format."),
    endTime: z
      .string()
      .regex(TIME_PATTERN, "End time must be in HH:mm (24h) format."),
    holidayDates: z
      .array(z.string().regex(DATE_PATTERN, "Holidays must be YYYY-MM-DD."))
      .default([]),
    is24x7: z.boolean(),
  })
  .superRefine((cfg, ctx) => {
    try {
      new Intl.DateTimeFormat("en-US", { timeZone: cfg.timezone }).format(
        new Date()
      );
    } catch {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Provide a valid IANA time zone (e.g., UTC, America/New_York).",
        path: ["timezone"],
      });
    }

    if (!cfg.is24x7) {
      if (cfg.workingDays.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Select at least one working day when not using 24/7 mode.",
          path: ["workingDays"],
        });
      }
      if (timeToMinutes(cfg.endTime) <= timeToMinutes(cfg.startTime)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Business end time must be later than start time.",
          path: ["endTime"],
        });
      }
    }
  });

export const slaPolicyFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Policy name must be at least 3 characters.")
    .max(120, "Policy name cannot exceed 120 characters."),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters.")
    .max(600, "Description cannot exceed 600 characters."),
  status: z.enum(["ACTIVE", "INACTIVE"]),
  isDefault: z.boolean().default(false),
  applicableSeverities: z
    .array(z.enum(["SEV1", "SEV2", "SEV3", "SEV4"]))
    .min(1, "Select at least one applicable severity level."),
  targets: z.object({
    SEV1: slaTargetSchema,
    SEV2: slaTargetSchema,
    SEV3: slaTargetSchema,
    SEV4: slaTargetSchema,
  }),
  businessHours: businessHoursSchema,
  applicableProjectIds: z.array(z.coerce.number().int().positive()).default([]),
  escalationPolicyId: z.preprocess(
    (val) => (val === "" || val === undefined || val === null ? null : Number(val)),
    z.number().int().positive().nullable()
  ),
});

export type SlaPolicyFormValues = z.infer<typeof slaPolicyFormSchema>;
