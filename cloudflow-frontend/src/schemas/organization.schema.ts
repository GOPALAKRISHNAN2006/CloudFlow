import { z } from "zod";

export const organizationStatusEnum = z.enum(["Active", "Suspended", "Pending"]);

export const organizationFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Organization name must be at least 2 characters.")
    .max(120, "Organization name must not exceed 120 characters."),
  slug: z
    .string()
    .trim()
    .min(2, "Slug must be at least 2 characters.")
    .max(64, "Slug must not exceed 64 characters.")
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug may contain only lowercase letters, numbers, and hyphens."
    ),
  description: z
    .string()
    .trim()
    .max(500, "Description must not exceed 500 characters."),
  contactEmail: z
    .string()
    .trim()
    .min(1, "Contact email is required.")
    .email("Enter a valid contact email address."),
  status: organizationStatusEnum,
});

export type OrganizationFormValues = z.infer<typeof organizationFormSchema>;

export function toOrganizationSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}
