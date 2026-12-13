import { z } from "zod";

import { taskStatusEnum } from "@/schemas/task.schema";
import { ROLES } from "@/types/roles";
import type { WorkflowStage, WorkflowTransition } from "@/types/workflow.types";

export const workflowStageColorEnum = z.enum([
  "slate",
  "blue",
  "indigo",
  "amber",
  "emerald",
  "rose",
]);

export const workflowRequiredFieldEnum = z.enum([
  "assigneeId",
  "dueDate",
  "estimatedHours",
  "description",
]);

export const roleEnum = z.enum([
  ROLES.SUPER_ADMIN,
  ROLES.ORG_ADMIN,
  ROLES.MANAGER,
  ROLES.EMPLOYEE,
]);

export const workflowStageSchema = z.object({
  id: z.string().trim().min(2, "Stage ID is required."),
  name: z
    .string()
    .trim()
    .min(2, "Stage display name must be at least 2 characters.")
    .max(60, "Stage display name cannot exceed 60 characters."),
  description: z
    .string()
    .trim()
    .min(4, "Provide a brief stage description.")
    .max(240, "Stage description cannot exceed 240 characters."),
  order: z.coerce.number().int().positive("Stage order must be positive."),
  color: workflowStageColorEnum,
  taskStatus: taskStatusEnum,
  isTerminal: z.boolean(),
});

export const workflowTransitionSchema = z
  .object({
    id: z.string().trim().min(2, "Transition ID is required."),
    fromStageId: z.string().trim().min(1, "Select a source stage."),
    toStageId: z.string().trim().min(1, "Select a destination stage."),
    description: z.string().trim().max(240).optional(),
    allowedRoles: z
      .array(roleEnum)
      .min(1, "Select at least one permitted role."),
    requireConfirmation: z.boolean(),
    requiredFields: z.array(workflowRequiredFieldEnum),
  })
  .refine((t) => t.fromStageId !== t.toStageId, {
    message: "Source and destination stages cannot be the same.",
    path: ["toStageId"],
  });

export const workflowFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, "Workflow name must be at least 3 characters.")
      .max(100, "Workflow name cannot exceed 100 characters."),
    description: z
      .string()
      .trim()
      .min(10, "Provide a clear workflow description (at least 10 characters).")
      .max(600, "Description cannot exceed 600 characters."),
    isActive: z.boolean(),
    isDefault: z.boolean(),
    stages: z
      .array(workflowStageSchema)
      .min(1, "At least one workflow stage is required."),
    transitions: z.array(workflowTransitionSchema),
  })
  .superRefine((data, ctx) => {
    const stageIds = new Set<string>();
    const mappedStatuses = new Set<string>();
    const orders = new Set<number>();
    let terminalCount = 0;

    data.stages.forEach((stage, index) => {
      if (stageIds.has(stage.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate stage ID "${stage.id}".`,
          path: ["stages", index, "id"],
        });
      }
      stageIds.add(stage.id);

      if (mappedStatuses.has(stage.taskStatus)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `TaskStatus "${stage.taskStatus}" is already mapped to another stage.`,
          path: ["stages", index, "taskStatus"],
        });
      }
      mappedStatuses.add(stage.taskStatus);

      if (orders.has(stage.order)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate stage order ${stage.order}.`,
          path: ["stages", index, "order"],
        });
      }
      orders.add(stage.order);

      if (stage.isTerminal) {
        terminalCount += 1;
      }
    });

    if (terminalCount === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Configure at least one terminal stage (e.g. Done).",
        path: ["stages"],
      });
    }

    const pairKeys = new Set<string>();
    data.transitions.forEach((tr, index) => {
      if (!stageIds.has(tr.fromStageId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Source stage no longer exists.",
          path: ["transitions", index, "fromStageId"],
        });
      }
      if (!stageIds.has(tr.toStageId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Destination stage no longer exists.",
          path: ["transitions", index, "toStageId"],
        });
      }
      const pair = `${tr.fromStageId}->${tr.toStageId}`;
      if (pairKeys.has(pair)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Duplicate transition between the same stages.",
          path: ["transitions", index, "toStageId"],
        });
      }
      pairKeys.add(pair);
    });
  });

export type WorkflowFormValues = z.infer<typeof workflowFormSchema>;

export function buildDefaultStagesTemplate(): WorkflowStage[] {
  return [
    {
      id: "stage-todo",
      name: "To Do",
      description: "Backlog tasks queued and prioritized for sprint intake.",
      order: 1,
      color: "slate",
      taskStatus: "TODO",
      isTerminal: false,
    },
    {
      id: "stage-in-progress",
      name: "In Progress",
      description: "Active engineering or operational execution.",
      order: 2,
      color: "blue",
      taskStatus: "IN_PROGRESS",
      isTerminal: false,
    },
    {
      id: "stage-in-review",
      name: "In Review",
      description: "Peer code review, QA checks, and lead verification.",
      order: 3,
      color: "indigo",
      taskStatus: "IN_REVIEW",
      isTerminal: false,
    },
    {
      id: "stage-blocked",
      name: "Blocked",
      description: "Paused waiting on external approval or upstream fix.",
      order: 4,
      color: "rose",
      taskStatus: "BLOCKED",
      isTerminal: false,
    },
    {
      id: "stage-done",
      name: "Done",
      description: "Completed and verified deliverable.",
      order: 5,
      color: "emerald",
      taskStatus: "DONE",
      isTerminal: true,
    },
    {
      id: "stage-cancelled",
      name: "Cancelled",
      description: "Closed without execution or superseded by another task.",
      order: 6,
      color: "amber",
      taskStatus: "CANCELLED",
      isTerminal: true,
    },
  ];
}

export function buildDefaultTransitionsTemplate(): WorkflowTransition[] {
  return [
    {
      id: "tr-todo-progress",
      fromStageId: "stage-todo",
      toStageId: "stage-in-progress",
      description: "Start work on queued task",
      allowedRoles: [ROLES.ORG_ADMIN, ROLES.MANAGER, ROLES.EMPLOYEE],
      requireConfirmation: false,
      requiredFields: [],
    },
    {
      id: "tr-progress-review",
      fromStageId: "stage-in-progress",
      toStageId: "stage-in-review",
      description: "Submit completed implementation for review",
      allowedRoles: [ROLES.ORG_ADMIN, ROLES.MANAGER, ROLES.EMPLOYEE],
      requireConfirmation: false,
      requiredFields: ["assigneeId"],
    },
    {
      id: "tr-review-done",
      fromStageId: "stage-in-review",
      toStageId: "stage-done",
      description: "Approve reviewed work as complete",
      allowedRoles: [ROLES.ORG_ADMIN, ROLES.MANAGER],
      requireConfirmation: false,
      requiredFields: [],
    },
    {
      id: "tr-review-progress",
      fromStageId: "stage-in-review",
      toStageId: "stage-in-progress",
      description: "Return task for follow-up revisions",
      allowedRoles: [ROLES.ORG_ADMIN, ROLES.MANAGER, ROLES.EMPLOYEE],
      requireConfirmation: false,
      requiredFields: [],
    },
    {
      id: "tr-progress-blocked",
      fromStageId: "stage-in-progress",
      toStageId: "stage-blocked",
      description: "Flag blocker during execution",
      allowedRoles: [ROLES.ORG_ADMIN, ROLES.MANAGER, ROLES.EMPLOYEE],
      requireConfirmation: false,
      requiredFields: [],
    },
    {
      id: "tr-blocked-progress",
      fromStageId: "stage-blocked",
      toStageId: "stage-in-progress",
      description: "Resume work once blocker clears",
      allowedRoles: [ROLES.ORG_ADMIN, ROLES.MANAGER, ROLES.EMPLOYEE],
      requireConfirmation: false,
      requiredFields: [],
    },
  ];
}
