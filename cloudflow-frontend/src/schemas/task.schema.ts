import { z } from "zod";

export const TASK_KEY_REGEX = /^[A-Z][A-Z0-9-]{1,19}$/;

export function normalizeTaskKeyInput(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9-]+/g, "-")
    .replace(/^-+/, "")
    .slice(0, 20);
}

export const taskStatusEnum = z.enum([
  "TODO",
  "IN_PROGRESS",
  "IN_REVIEW",
  "BLOCKED",
  "DONE",
  "CANCELLED",
]);

export const taskPriorityEnum = z.enum([
  "LOW",
  "MEDIUM",
  "HIGH",
  "CRITICAL",
]);

export const taskTypeEnum = z.enum([
  "FEATURE",
  "BUG",
  "IMPROVEMENT",
  "MAINTENANCE",
  "SUPPORT",
]);

export const taskFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Task title must be at least 3 characters.")
      .max(140, "Task title cannot exceed 140 characters."),
    key: z
      .string()
      .trim()
      .transform((val) => val.toUpperCase())
      .refine((val) => TASK_KEY_REGEX.test(val), {
        message:
          "Task key must be 2–20 uppercase characters (A–Z, 0–9, hyphen) starting with a letter.",
      }),
    description: z
      .string()
      .trim()
      .min(10, "Provide a clear task description (at least 10 characters).")
      .max(2000, "Description cannot exceed 2000 characters."),
    projectId: z.coerce
      .number({ invalid_type_error: "Select a parent project." })
      .int()
      .positive("Parent project is required."),
    assigneeId: z
      .union([z.coerce.number().int().nonnegative(), z.literal("")])
      .transform((val) => (val === "" || val === 0 ? null : val)),
    reporterId: z.coerce
      .number({ invalid_type_error: "Select a reporter." })
      .int()
      .positive("Reporter is required."),
    teamId: z.coerce
      .number({ invalid_type_error: "Select a team." })
      .int()
      .positive("Assigned team is required."),
    priority: taskPriorityEnum,
    taskType: taskTypeEnum,
    status: taskStatusEnum,
    startDate: z.string().trim().min(1, "Start date is required."),
    dueDate: z.string().trim().min(1, "Due date is required."),
    estimatedHours: z.coerce
      .number({ invalid_type_error: "Estimated effort must be a number." })
      .positive("Estimated effort must be greater than 0 hours.")
      .max(500, "Estimated effort cannot exceed 500 hours."),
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

export type TaskFormValues = z.infer<typeof taskFormSchema>;

export const subtaskFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Subtask title must be at least 2 characters.")
    .max(120, "Subtask title cannot exceed 120 characters."),
});

export type SubtaskFormValues = z.infer<typeof subtaskFormSchema>;

export const commentFormSchema = z.object({
  content: z
    .string()
    .trim()
    .min(2, "Comment cannot be empty.")
    .max(1000, "Comment cannot exceed 1000 characters."),
});

export type CommentFormValues = z.infer<typeof commentFormSchema>;
