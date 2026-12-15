import { z } from "zod";

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const analyticsDateRangePresetSchema = z.enum([
  "LAST_7_DAYS",
  "LAST_30_DAYS",
  "LAST_90_DAYS",
  "THIS_MONTH",
  "LAST_MONTH",
  "CUSTOM",
  "ALL_TIME",
]);

export const analyticsDateRangeSchema = z
  .object({
    preset: analyticsDateRangePresetSchema,
    startDate: z
      .string()
      .regex(DATE_ONLY_REGEX, "Start date must use YYYY-MM-DD format."),
    endDate: z
      .string()
      .regex(DATE_ONLY_REGEX, "End date must use YYYY-MM-DD format."),
  })
  .refine((val) => val.startDate <= val.endDate, {
    message: "End date must be on or after start date.",
    path: ["endDate"],
  });

export const analyticsFiltersSchema = z.object({
  organizationId: z.union([z.number().int().positive(), z.literal("all")]),
  projectId: z.union([z.number().int().positive(), z.literal("all")]),
  teamId: z.union([z.number().int().positive(), z.literal("all")]),
  taskStatus: z.enum([
    "all",
    "TODO",
    "IN_PROGRESS",
    "IN_REVIEW",
    "BLOCKED",
    "DONE",
    "CANCELLED",
  ]),
  taskPriority: z.enum(["all", "LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  incidentSeverity: z.enum(["all", "SEV1", "SEV2", "SEV3", "SEV4"]),
  incidentStatus: z.enum([
    "all",
    "OPEN",
    "ACKNOWLEDGED",
    "INVESTIGATING",
    "MITIGATED",
    "RESOLVED",
    "CLOSED",
  ]),
});

export const analyticsReportTypeSchema = z.enum([
  "TASK_SUMMARY",
  "PROJECT_PERFORMANCE",
  "INCIDENT_REPORT",
  "SLA_REPORT",
  "TEAM_WORKLOAD",
]);

export const analyticsExportFormatSchema = z.literal("CSV");
