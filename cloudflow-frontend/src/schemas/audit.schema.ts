import { z } from "zod";

import type { AuditAction, AuditCategory } from "@/types/audit.types";

export const auditActionSchema = z.enum([
  "CREATED",
  "UPDATED",
  "DELETED",
  "VIEWED",
  "ASSIGNED",
  "STATUS_CHANGED",
  "LOGIN",
  "LOGOUT",
  "LOGIN_FAILED",
  "ROLE_CHANGED",
  "INVITED",
  "UPLOADED",
  "DOWNLOADED",
  "ARCHIVED",
  "ESCALATED",
  "CONFIGURATION_CHANGED",
]);

export const auditCategorySchema = z.enum([
  "AUTHENTICATION",
  "ORGANIZATION",
  "USER_MANAGEMENT",
  "TEAM_MANAGEMENT",
  "PROJECT",
  "TASK",
  "WORKFLOW",
  "INCIDENT",
  "SLA",
  "ESCALATION",
  "FILE",
  "NOTIFICATION",
  "SYSTEM",
]);

export const auditSeveritySchema = z.enum([
  "INFO",
  "LOW",
  "MEDIUM",
  "HIGH",
  "CRITICAL",
]);

export const auditEntityTypeSchema = z.enum([
  "AUTH_SESSION",
  "ORGANIZATION",
  "USER",
  "TEAM",
  "PROJECT",
  "TASK",
  "WORKFLOW",
  "INCIDENT",
  "SLA_POLICY",
  "ESCALATION_POLICY",
  "FILE",
  "NOTIFICATION_PREFERENCES",
  "SYSTEM",
]);

export const auditSourceSchema = z.enum(["USER_ACTION", "SYSTEM"]);

/**
 * Valid category -> allowed actions matrix to prevent arbitrary mismatched audit pairs.
 */
export const AUDIT_CATEGORY_ACTIONS: Record<
  AuditCategory,
  readonly AuditAction[]
> = {
  AUTHENTICATION: ["LOGIN", "LOGOUT", "LOGIN_FAILED", "UPDATED"],
  ORGANIZATION: [
    "CREATED",
    "UPDATED",
    "STATUS_CHANGED",
    "CONFIGURATION_CHANGED",
  ],
  USER_MANAGEMENT: [
    "INVITED",
    "CREATED",
    "UPDATED",
    "ROLE_CHANGED",
    "STATUS_CHANGED",
  ],
  TEAM_MANAGEMENT: ["CREATED", "UPDATED", "ASSIGNED", "DELETED"],
  PROJECT: [
    "CREATED",
    "UPDATED",
    "STATUS_CHANGED",
    "ASSIGNED",
    "ARCHIVED",
    "CONFIGURATION_CHANGED",
  ],
  TASK: [
    "CREATED",
    "UPDATED",
    "DELETED",
    "ASSIGNED",
    "STATUS_CHANGED",
    "CONFIGURATION_CHANGED",
  ],
  WORKFLOW: [
    "CREATED",
    "UPDATED",
    "STATUS_CHANGED",
    "CONFIGURATION_CHANGED",
  ],
  INCIDENT: [
    "CREATED",
    "UPDATED",
    "ASSIGNED",
    "STATUS_CHANGED",
    "ESCALATED",
    "CONFIGURATION_CHANGED",
  ],
  SLA: [
    "CREATED",
    "UPDATED",
    "STATUS_CHANGED",
    "CONFIGURATION_CHANGED",
    "ESCALATED",
  ],
  ESCALATION: [
    "CREATED",
    "UPDATED",
    "STATUS_CHANGED",
    "ESCALATED",
    "CONFIGURATION_CHANGED",
  ],
  FILE: ["UPLOADED", "UPDATED", "DOWNLOADED", "DELETED", "VIEWED"],
  NOTIFICATION: ["CONFIGURATION_CHANGED", "UPDATED", "DELETED"],
  SYSTEM: ["CONFIGURATION_CHANGED", "UPDATED", "STATUS_CHANGED", "ESCALATED"],
};

export function isValidCategoryAction(
  category: AuditCategory,
  action: AuditAction
): boolean {
  return AUDIT_CATEGORY_ACTIONS[category]?.includes(action) ?? false;
}

export const auditFiltersSchema = z
  .object({
    search: z.string().max(120).optional(),
    organizationId: z
      .union([z.number().int().positive(), z.literal("all")])
      .optional(),
    category: z.union([auditCategorySchema, z.literal("all")]).optional(),
    action: z.union([auditActionSchema, z.literal("all")]).optional(),
    severity: z.union([auditSeveritySchema, z.literal("all")]).optional(),
    actorUserId: z
      .union([z.number().int().positive(), z.literal("all")])
      .optional(),
    entityType: z.union([auditEntityTypeSchema, z.literal("all")]).optional(),
    source: z.union([auditSourceSchema, z.literal("all")]).optional(),
    startDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional()
      .or(z.literal("")),
    endDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional()
      .or(z.literal("")),
  })
  .refine(
    (v) => !v.startDate || !v.endDate || v.startDate <= v.endDate,
    {
      message: "End date must be on or after start date.",
      path: ["endDate"],
    }
  );
