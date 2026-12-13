import type { UserRole } from "@/types/roles";

export type ProjectStatus =
  | "PLANNING"
  | "ACTIVE"
  | "ON_HOLD"
  | "COMPLETED"
  | "ARCHIVED";

export type ProjectPriority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export type ProjectMemberRole = "LEAD" | "CONTRIBUTOR" | "VIEWER";

export type ProjectSortField =
  | "name"
  | "createdAt"
  | "dueDate"
  | "priority"
  | "status";

export type SortDirection = "asc" | "desc";

export interface ProjectMember {
  userId: number;
  fullName: string;
  email: string;
  organizationRole: UserRole;
  projectRole: ProjectMemberRole;
  addedAt: string;
}

export interface ProjectActivity {
  id: string;
  actorName: string;
  action: string;
  detail: string;
  timestamp: string;
}

export interface ProjectStats {
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  overdueTasks: number;
  openIncidents: number;
  criticalIncidents: number;
  resolvedIncidents: number;
}

export interface Project {
  id: number;
  name: string;
  key: string;
  description: string;
  organizationId: number;
  organizationName: string;
  ownerId: number;
  ownerName: string;
  ownerEmail: string;
  teamId: number;
  teamName: string;
  workflowId?: number | null;
  slaPolicyId?: number | null;
  status: ProjectStatus;
  priority: ProjectPriority;
  startDate: string;
  dueDate: string;
  completionPercentage: number;
  createdAt: string;
  updatedAt: string;
  stats: ProjectStats;
  members: ProjectMember[];
  activities: ProjectActivity[];
}

export interface ProjectListParams {
  search?: string;
  status?: ProjectStatus | "all";
  priority?: ProjectPriority | "all";
  teamId?: number | "all";
  sortBy?: ProjectSortField;
  sortOrder?: SortDirection;
  page?: number;
  pageSize?: number;
}

export interface CreateProjectPayload {
  name: string;
  key: string;
  description: string;
  organizationId: number;
  ownerId: number;
  teamId: number;
  priority: ProjectPriority;
  status?: ProjectStatus;
  startDate: string;
  dueDate: string;
}

export interface UpdateProjectPayload {
  name: string;
  description: string;
  ownerId: number;
  teamId: number;
  priority: ProjectPriority;
  status: ProjectStatus;
  startDate: string;
  dueDate: string;
}

export interface AddProjectMemberPayload {
  userId: number;
  projectRole: ProjectMemberRole;
}

export interface ProjectActorContext {
  userId: number | null;
  role: UserRole | null;
  organizationId: number | null;
}

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  PLANNING: "Planning",
  ACTIVE: "Active",
  ON_HOLD: "On Hold",
  COMPLETED: "Completed",
  ARCHIVED: "Archived",
};

export const PROJECT_PRIORITY_LABELS: Record<ProjectPriority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  CRITICAL: "Critical",
};

export const PROJECT_MEMBER_ROLE_LABELS: Record<ProjectMemberRole, string> = {
  LEAD: "Project Lead",
  CONTRIBUTOR: "Contributor",
  VIEWER: "Viewer",
};
