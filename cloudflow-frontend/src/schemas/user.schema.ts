import { z } from "zod";

import { ROLES } from "@/types/roles";

export const userRoleEnum = z.enum([
  ROLES.SUPER_ADMIN,
  ROLES.ORG_ADMIN,
  ROLES.MANAGER,
  ROLES.EMPLOYEE,
]);

export const accountStatusEnum = z.enum(["Active", "Inactive"]);

export const inviteUserSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(120, "Full name must not exceed 120 characters."),
  email: z
    .string()
    .trim()
    .min(1, "Email address is required.")
    .email("Enter a valid email address."),
  role: userRoleEnum,
  organizationId: z.coerce
    .number({ invalid_type_error: "Select an organization." })
    .int()
    .positive("Select an organization."),
  teamId: z.string(),
});

export type InviteUserFormValues = z.infer<typeof inviteUserSchema>;

export const editUserSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(120, "Full name must not exceed 120 characters."),
  email: z
    .string()
    .trim()
    .min(1, "Email address is required.")
    .email("Enter a valid email address."),
  role: userRoleEnum,
  teamId: z.string(),
  accountStatus: accountStatusEnum,
});

export type EditUserFormValues = z.infer<typeof editUserSchema>;
