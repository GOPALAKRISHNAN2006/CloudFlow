import { z } from "zod";

import { MAX_FILE_SIZE_BYTES } from "@/schemas/file.schema";
import { UNSUPPORTED_EXECUTABLE_EXTENSIONS } from "@/types/settings.types";

const TIME_HH_MM_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
const PHONE_REGEX = /^[+\d()\-\s]{7,24}$/;
const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

export function isValidIanaTimezone(tz: string): boolean {
  const trimmed = tz.trim();
  if (!trimmed) return false;
  try {
    Intl.DateTimeFormat(undefined, { timeZone: trimmed });
    return true;
  } catch {
    return false;
  }
}

export const settingsLanguageSchema = z.enum(["en-US", "en-GB", "en-IN"]);

export const userProfileSettingsSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "Display name must be at least 2 characters.")
    .max(80, "Display name cannot exceed 80 characters."),
  avatarColor: z
    .string()
    .regex(HEX_COLOR_REGEX, "Choose a valid hex accent color."),
  jobTitle: z
    .string()
    .trim()
    .min(2, "Job title must be at least 2 characters.")
    .max(80, "Job title cannot exceed 80 characters."),
  phoneNumber: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || PHONE_REGEX.test(val),
      "Enter a valid phone number (7–24 digits/symbols) or leave blank."
    ),
  timezone: z
    .string()
    .trim()
    .refine(isValidIanaTimezone, "Select a valid IANA timezone."),
  language: settingsLanguageSchema,
  theme: z.enum(["light", "dark"]),
  dashboardCompactMode: z.boolean(),
});

export const organizationSettingsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Organization name must be at least 2 characters.")
    .max(100, "Organization name cannot exceed 100 characters."),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters.")
    .max(500, "Description cannot exceed 500 characters."),
  contactEmail: z
    .string()
    .trim()
    .email("Enter a valid organization contact email."),
  contactPhone: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || PHONE_REGEX.test(val),
      "Enter a valid contact phone number."
    ),
  website: z
    .string()
    .trim()
    .refine((val) => {
      if (!val) return true;
      try {
        const u = new URL(val);
        return u.protocol === "https:" || u.protocol === "http:";
      } catch {
        return false;
      }
    }, "Website must be a valid http(s) URL or blank."),
  defaultTimezone: z
    .string()
    .trim()
    .refine(isValidIanaTimezone, "Select a valid IANA timezone."),
  defaultLanguage: settingsLanguageSchema,
  logoText: z
    .string()
    .trim()
    .min(2, "Logo text must be 2–6 characters.")
    .max(6, "Logo text cannot exceed 6 characters."),
  logoColor: z
    .string()
    .regex(HEX_COLOR_REGEX, "Choose a valid hex brand color."),
});

export const securityPreferencesSchema = z.object({
  sessionTimeoutMinutes: z
    .number({ invalid_type_error: "Session timeout must be a number." })
    .int("Session timeout must be a whole number of minutes.")
    .min(15, "Minimum session timeout preference is 15 minutes.")
    .max(480, "Maximum session timeout preference is 480 minutes."),
  requireReauthForSensitiveActions: z.boolean(),
  loginAlertsEnabled: z.boolean(),
});

export const workflowDefaultSettingsSchema = z.object({
  workflowId: z
    .number({ invalid_type_error: "Select an active workflow." })
    .int()
    .positive("Select an active workflow."),
});

const slaTargetSettingSchema = z
  .object({
    severity: z.enum(["SEV1", "SEV2", "SEV3", "SEV4"]),
    responseTargetMinutes: z.number().int().positive().max(43200),
    resolutionTargetMinutes: z.number().int().positive().max(129600),
    enabled: z.boolean(),
  })
  .refine(
    (t) => t.resolutionTargetMinutes >= t.responseTargetMinutes,
    {
      message: "Resolution target must be greater than or equal to response target.",
      path: ["resolutionTargetMinutes"],
    }
  );

export const slaConfigurationSettingsSchema = z.object({
  defaultPolicyId: z
    .number({ invalid_type_error: "Select an active default SLA policy." })
    .int()
    .positive("Select an active default SLA policy."),
  businessHours: z
    .object({
      timezone: z
        .string()
        .trim()
        .refine(isValidIanaTimezone, "Invalid IANA timezone."),
      workingDays: z.array(z.number().int().min(0).max(6)),
      startTime: z
        .string()
        .regex(TIME_HH_MM_REGEX, "Start time must use HH:mm (00:00–23:59)."),
      endTime: z
        .string()
        .regex(TIME_HH_MM_REGEX, "End time must use HH:mm (00:00–23:59)."),
      holidayDates: z.array(
        z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Dates must use YYYY-MM-DD.")
      ),
      is24x7: z.boolean(),
    })
    .refine(
      (bh) => bh.is24x7 || bh.workingDays.length > 0,
      {
        message: "Select at least one working day when 24/7 mode is off.",
        path: ["workingDays"],
      }
    )
    .refine(
      (bh) => bh.is24x7 || bh.startTime < bh.endTime,
      {
        message: "End time must be after start time.",
        path: ["endTime"],
      }
    ),
  targets: z.object({
    SEV1: slaTargetSettingSchema,
    SEV2: slaTargetSettingSchema,
    SEV3: slaTargetSettingSchema,
    SEV4: slaTargetSettingSchema,
  }),
});

export const fileManagementSettingsSchema = z.object({
  maxUploadSizeBytes: z
    .number({ invalid_type_error: "Maximum upload size is required." })
    .int()
    .min(1024 * 1024, "Minimum allowed ceiling is 1 MB.")
    .max(
      MAX_FILE_SIZE_BYTES * 5,
      "Simulated maximum upload ceiling cannot exceed 50 MB."
    ),
  allowedExtensions: z
    .array(
      z
        .string()
        .trim()
        .toLowerCase()
        .regex(/^[a-z0-9]{1,10}$/, "Extensions must be alphanumeric without dots.")
        .refine(
          (ext) =>
            !(UNSUPPORTED_EXECUTABLE_EXTENSIONS as readonly string[]).includes(
              ext
            ),
          "Executable file extensions are prohibited."
        )
    )
    .min(1, "Allow at least one file extension."),
  allowedCategories: z
    .array(
      z.enum([
        "DOCUMENT",
        "IMAGE",
        "SPREADSHEET",
        "PRESENTATION",
        "ARCHIVE",
        "OTHER",
      ])
    )
    .min(1, "Select at least one allowed file category."),
  defaultVisibility: z.enum(["ORGANIZATION", "PROJECT", "PRIVATE"]),
  restrictExternalSharing: z.boolean(),
});

export const systemPreferencesSchema = z.object({
  maintenanceModePlanned: z.boolean(),
  maintenanceBannerMessage: z
    .string()
    .trim()
    .max(240, "Notice message cannot exceed 240 characters."),
  defaultTimezone: z
    .string()
    .trim()
    .refine(isValidIanaTimezone, "Select a valid IANA timezone."),
  defaultLanguage: settingsLanguageSchema,
});
