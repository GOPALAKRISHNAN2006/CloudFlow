import type { SemanticVariant } from "@/types/design";
import type { UserRole } from "@/types/roles";

export type DashboardMetricKey =
  | "organizations"
  | "activeOrganizations"
  | "users"
  | "projects"
  | "tasks"
  | "pendingTasks"
  | "completedTasks"
  | "inProgress"
  | "overdueTasks"
  | "incidents";

export interface DashboardStat {
  id: string;
  label: string;
  value: string;
  description: string;
  delta?: string;
  deltaLabel?: string;
  variant: SemanticVariant;
  metricKey: DashboardMetricKey;
}

export interface ActivityItem {
  id: string;
  actor: string;
  action: string;
  targetCode: string;
  targetTitle: string;
  timestamp: string;
  variant: SemanticVariant;
}

export interface TaskSummary {
  id: string;
  title: string;
  project: string;
  status: "To Do" | "In Progress" | "In Review" | "Done";
  dueDate: string;
  priority: "Low" | "Medium" | "High" | "Critical";
  assignee?: string;
}

export interface ProjectSummary {
  id: string;
  key: string;
  name: string;
  team: string;
  lead: string;
  status: "Active" | "On Hold" | "Planned" | "Completed";
  openTasks: number;
  openIncidents: number;
  slaHealth: string;
  updatedAt: string;
  completion: number;
}

export interface IncidentSummary {
  id: string;
  title: string;
  severity: "SEV-1" | "SEV-2" | "SEV-3" | "SEV-4";
  status: "Open" | "Investigating" | "Mitigating";
  project: string;
  updatedAt: string;
}

export interface WorkloadData {
  name: string;
  assigned: number;
  completed: number;
}

export interface TrendData {
  period: string;
  tasksCompleted?: number;
  incidentsResolved?: number;
  registrations?: number;
  activeUsers?: number;
  organizations?: number;
}

export interface OrganizationSummary {
  id: string;
  name: string;
  users: number;
  projects: number;
  status: "Active" | "Trial" | "Suspended";
  registeredAt: string;
}

export interface NotificationSummary {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  severity: "critical" | "warning" | "info" | "success";
}

export interface DashboardData {
  role: UserRole;
  organizationId: number | null;
  userId?: number | null;
  stats: DashboardStat[];
  trends: TrendData[];
  workload: WorkloadData[];
  projects: ProjectSummary[];
  tasks: TaskSummary[];
  incidents: IncidentSummary[];
  activities: ActivityItem[];
  organizations: OrganizationSummary[];
  notifications: NotificationSummary[];
}
