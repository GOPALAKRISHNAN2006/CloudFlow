import type { UserRole } from "@/types/roles";
import type { TaskStatus } from "@/types/task.types";

export type WorkflowStageColor =
  | "slate"
  | "blue"
  | "indigo"
  | "amber"
  | "emerald"
  | "rose";

export type WorkflowRequiredField =
  | "assigneeId"
  | "dueDate"
  | "estimatedHours"
  | "description";

export interface WorkflowStage {
  id: string;
  name: string;
  description: string;
  order: number;
  color: WorkflowStageColor;
  taskStatus: TaskStatus;
  isTerminal: boolean;
}

export interface WorkflowTransition {
  id: string;
  fromStageId: string;
  toStageId: string;
  description?: string;
  allowedRoles: UserRole[];
  requireConfirmation: boolean;
  requiredFields: WorkflowRequiredField[];
}

export type WorkflowTransitionRule = WorkflowTransition;

export interface WorkflowActivity {
  id: string;
  actorName: string;
  action: string;
  detail: string;
  timestamp: string;
}

export interface Workflow {
  id: number;
  organizationId: number;
  organizationName: string;
  name: string;
  description: string;
  version: number;
  isActive: boolean;
  isDefault: boolean;
  stages: WorkflowStage[];
  transitions: WorkflowTransition[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  activities: WorkflowActivity[];
}

export interface WorkflowListParams {
  search?: string;
  status?: "all" | "active" | "inactive";
  organizationId?: number | "all";
  page?: number;
  pageSize?: number;
}

export interface CreateWorkflowPayload {
  name: string;
  description: string;
  isActive: boolean;
  isDefault: boolean;
  stages: WorkflowStage[];
  transitions: WorkflowTransition[];
}

export interface UpdateWorkflowPayload {
  name: string;
  description: string;
  isActive: boolean;
  isDefault: boolean;
  stages: WorkflowStage[];
  transitions: WorkflowTransition[];
}

export interface AssignProjectWorkflowPayload {
  projectId: number;
  workflowId: number | null;
}

export interface WorkflowActorContext {
  userId: number | null;
  role: UserRole | null;
  organizationId: number | null;
  fullName?: string | null;
}

export interface EffectiveWorkflowResult {
  workflow: Workflow;
  source: "project" | "organization_default";
}

export interface TransitionValidationResult {
  allowed: boolean;
  reason?: string;
  code?:
    | "SAME_STAGE"
    | "STAGE_NOT_MAPPED"
    | "TRANSITION_NOT_ALLOWED"
    | "WORKFLOW_ROLE_FORBIDDEN"
    | "WORKFLOW_REQUIRED_FIELD_MISSING";
  requireConfirmation: boolean;
  requiredFields: WorkflowRequiredField[];
  missingFields: WorkflowRequiredField[];
  workflow: Workflow;
  fromStage?: WorkflowStage;
  toStage?: WorkflowStage;
  transition?: WorkflowTransition;
}

export const WORKFLOW_STAGE_COLOR_LABELS: Record<WorkflowStageColor, string> = {
  slate: "Slate",
  blue: "Blue",
  indigo: "Indigo",
  amber: "Amber",
  emerald: "Emerald",
  rose: "Rose",
};

export const WORKFLOW_REQUIRED_FIELD_LABELS: Record<
  WorkflowRequiredField,
  string
> = {
  assigneeId: "Assigned Member",
  dueDate: "Due Date",
  estimatedHours: "Estimated Effort",
  description: "Description",
};
