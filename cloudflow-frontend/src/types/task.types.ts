import type { UserRole } from "@/types/roles";

export type TaskStatus =
  | "TODO"
  | "IN_PROGRESS"
  | "IN_REVIEW"
  | "BLOCKED"
  | "DONE"
  | "CANCELLED";

export type TaskPriority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export type TaskType =
  | "FEATURE"
  | "BUG"
  | "IMPROVEMENT"
  | "MAINTENANCE"
  | "SUPPORT";

export type TaskSortField = "createdAt" | "dueDate" | "priority" | "title";

export type SortDirection = "asc" | "desc";

export interface Subtask {
  id: number;
  parentTaskId: number;
  title: string;
  completed: boolean;
  assigneeId: number | null;
  assigneeName: string | null;
  createdAt: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
  completed: boolean;
}

export interface TaskComment {
  id: string;
  taskId: number;
  authorId: number;
  authorName: string;
  authorRole: UserRole;
  content: string;
  createdAt: string;
  updatedAt?: string;
}

export interface TaskActivity {
  id: string;
  actorName: string;
  action: string;
  detail: string;
  timestamp: string;
}

export interface Task {
  id: number;
  title: string;
  key: string;
  description: string;
  organizationId: number;
  projectId: number;
  projectKey: string;
  projectName: string;
  assigneeId: number | null;
  assigneeName: string | null;
  assigneeEmail: string | null;
  reporterId: number;
  reporterName: string;
  teamId: number;
  teamName: string;
  status: TaskStatus;
  priority: TaskPriority;
  taskType: TaskType;
  startDate: string;
  dueDate: string;
  estimatedHours: number;
  createdAt: string;
  updatedAt: string;
  subtasks: Subtask[];
  checklist: ChecklistItem[];
  comments: TaskComment[];
  activities: TaskActivity[];
}

export interface TaskListParams {
  search?: string;
  projectId?: number | "all";
  status?: TaskStatus | "all";
  priority?: TaskPriority | "all";
  taskType?: TaskType | "all";
  assigneeId?: number | "all";
  dueBefore?: string;
  sortBy?: TaskSortField;
  sortOrder?: SortDirection;
  page?: number;
  pageSize?: number;
}

export interface CreateTaskPayload {
  title: string;
  key: string;
  description: string;
  projectId: number;
  assigneeId: number | null;
  reporterId: number;
  teamId: number;
  priority: TaskPriority;
  taskType: TaskType;
  status: TaskStatus;
  startDate: string;
  dueDate: string;
  estimatedHours: number;
}

export interface UpdateTaskPayload {
  title: string;
  description: string;
  assigneeId: number | null;
  reporterId: number;
  teamId: number;
  priority: TaskPriority;
  taskType: TaskType;
  status: TaskStatus;
  startDate: string;
  dueDate: string;
  estimatedHours: number;
}

export interface TaskActorContext {
  userId: number | null;
  role: UserRole | null;
  organizationId: number | null;
  fullName?: string | null;
}

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  TODO: "To Do",
  IN_PROGRESS: "In Progress",
  IN_REVIEW: "In Review",
  BLOCKED: "Blocked",
  DONE: "Done",
  CANCELLED: "Cancelled",
};

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  CRITICAL: "Critical",
};

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  FEATURE: "Feature",
  BUG: "Bug",
  IMPROVEMENT: "Improvement",
  MAINTENANCE: "Maintenance",
  SUPPORT: "Support",
};

export const KANBAN_STATUSES: readonly TaskStatus[] = [
  "TODO",
  "IN_PROGRESS",
  "IN_REVIEW",
  "BLOCKED",
  "DONE",
];

export const TASK_ALLOWED_TRANSITIONS: Record<TaskStatus, readonly TaskStatus[]> = {
  TODO: ["IN_PROGRESS", "BLOCKED", "CANCELLED"],
  IN_PROGRESS: ["IN_REVIEW", "BLOCKED", "TODO", "DONE", "CANCELLED"],
  IN_REVIEW: ["DONE", "IN_PROGRESS", "BLOCKED", "CANCELLED"],
  BLOCKED: ["IN_PROGRESS", "TODO", "CANCELLED"],
  DONE: ["IN_PROGRESS"],
  CANCELLED: ["TODO"],
};
