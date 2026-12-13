import { z } from "zod";

export const PROJECT_KEY_REGEX = /^[A-Z][A-Z0-9-]{1,15}$/;

export function normalizeProjectKeyInput(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9-]+/g, "-")
    .replace(/^-+/, "")
    .slice(0, 16);
}

export const projectStatusEnum = z.enum([
  "PLANNING",
  "ACTIVE",
  "ON_HOLD",
  "COMPLETED",
  "ARCHIVED",
]);

export const projectPriorityEnum = z.enum([
  "LOW",
  "MEDIUM",
  "HIGH",
  "CRITICAL",
]);

export const projectMemberRoleEnum = z.enum(["LEAD", "CONTRIBUTOR", "VIEWER"]);

export const projectFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, "Project name must be at least 3 characters.")
      .max(100, "Project name cannot exceed 100 characters."),
    key: z
      .string()
      .trim()
      .transform((val) => val.toUpperCase())
      .refine((val) => PROJECT_KEY_REGEX.test(val), {
        message:
          "Project key must be 2–16 uppercase characters (A–Z, 0–9, hyphen) starting with a letter.",
      }),
    description: z
      .string()
      .trim()
      .min(10, "Provide a concise project description (at least 10 characters).")
      .max(1000, "Description cannot exceed 1000 characters."),
    ownerId: z.coerce
      .number({ invalid_type_error: "Select a project owner." })
      .int()
      .positive("Project owner is required."),
    teamId: z.coerce
      .number({ invalid_type_error: "Select an assigned team." })
      .int()
      .positive("Assigned team is required."),
    priority: projectPriorityEnum,
    status: projectStatusEnum,
    startDate: z.string().trim().min(1, "Start date is required."),
    dueDate: z.string().trim().min(1, "Due date is required."),
  })
  .refine(
    (values) => {
      if (!values.startDate || !values.dueDate) return true;
      return values.dueDate >= values.startDate;
    },
    {
      message: "Due date cannot be earlier than start date.",
      path: ["dueDate"],
    }
  );

export type ProjectFormValues = z.infer<typeof projectFormSchema>;

export const addProjectMemberSchema = z.object({
  userId: z.coerce
    .number({ invalid_type_error: "Select a user to assign." })
    .int()
    .positive("Select an organization user."),
  projectRole: projectMemberRoleEnum,
});

export type AddProjectMemberFormValues = z.infer<typeof addProjectMemberSchema>;
