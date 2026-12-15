import type { IncidentSeverity, IncidentStatus } from "@/types/incident.types";
import type { ProjectPriority, ProjectStatus } from "@/types/project.types";
import type { UserRole } from "@/types/roles";
import type { TaskPriority, TaskStatus } from "@/types/task.types";

export type AnalyticsDateRangePreset =
  | "LAST_7_DAYS"
  | "LAST_30_DAYS"
  | "LAST_90_DAYS"
  | "THIS_MONTH"
  | "LAST_MONTH"
  | "CUSTOM"
  | "ALL_TIME";

export interface AnalyticsDateRange {
  preset: AnalyticsDateRangePreset;
  startDate: string; // YYYY-MM-DD (UTC date)
  endDate: string; // YYYY-MM-DD (UTC date)
}

export interface AnalyticsFilters {
  organizationId: number | "all";
  projectId: number | "all";
  teamId: number | "all";
  taskStatus: TaskStatus | "all";
  taskPriority: TaskPriority | "all";
  incidentSeverity: IncidentSeverity | "all";
  incidentStatus: IncidentStatus | "all";
}

export interface AnalyticsActorContext {
  userId: number | null;
  role: UserRole | null;
  organizationId: number | null;
  fullName?: string | null;
}

export interface AnalyticsSummary {
  totalProjects: number;
  activeProjects: number;
  totalTasks: number;
  completedTasks: number;
  overdueTasks: number;
  openIncidents: number;
  slaCompliancePercentage: number | null;
  evaluatedIncidentsCount: number;
}

export interface AnalyticsTrendPoint {
  period: string; // YYYY-MM or YYYY-MM-DD bucket
  label: string;
  tasksCreated: number;
  tasksCompleted: number;
  incidentsCreated: number;
  incidentsResolved: number;
  slaMet: number;
  slaWithinTarget: number;
  slaAtRisk: number;
  slaBreached: number;
}

export interface ProjectAnalyticsItem {
  projectId: number;
  projectKey: string;
  name: string;
  organizationId: number;
  organizationName: string;
  teamId: number;
  teamName: string;
  status: ProjectStatus;
  priority: ProjectPriority;
  completionPercentage: number;
  totalTasks: number;
  completedTasks: number;
  overdueTasks: number;
  estimatedHours: number;
  openIncidents: number;
  resolvedIncidents: number;
}

export interface ProjectAnalytics {
  totalProjects: number;
  activeProjects: number;
  averageCompletionPercentage: number | null;
  byStatus: Array<{
    status: ProjectStatus;
    label: string;
    count: number;
  }>;
  projects: ProjectAnalyticsItem[];
}

export interface TaskAnalytics {
  totalTasks: number;
  completedTasks: number;
  activeTasks: number;
  overdueTasks: number;
  totalEstimatedHours: number;
  completedEstimatedHours: number;
  averageCompletionDays: number | null;
  averageCompletionReason: string;
  byStatus: Array<{
    status: TaskStatus;
    label: string;
    count: number;
  }>;
  byPriority: Array<{
    priority: TaskPriority;
    label: string;
    count: number;
  }>;
}

export interface IncidentAnalytics {
  totalIncidents: number;
  openIncidents: number;
  resolvedIncidents: number;
  closedIncidents: number;
  mttaMinutes: number | null;
  mttaSampleSize: number;
  mttrMinutes: number | null;
  mttrSampleSize: number;
  bySeverity: Array<{
    severity: IncidentSeverity;
    label: string;
    count: number;
  }>;
  byStatus: Array<{
    status: IncidentStatus;
    label: string;
    count: number;
  }>;
  byProject: Array<{
    projectId: number | null;
    projectKey: string;
    projectName: string;
    count: number;
  }>;
}

export interface SLAAnalytics {
  totalEvaluated: number;
  metCount: number;
  withinTargetCount: number;
  atRiskCount: number;
  breachedCount: number;
  notStartedCount: number;
  metPercentage: number | null;
  compliancePercentage: number | null;
  breachedPercentage: number | null;
  responseCompliancePercentage: number | null;
  resolutionCompliancePercentage: number | null;
  escalationCount: number;
  isSimulated: true;
}

export interface WorkflowAnalytics {
  totalWorkflows: number;
  activeWorkflows: number;
  projectsUsingCustomWorkflow: number;
  stageDistribution: Array<{
    status: TaskStatus;
    stageName: string;
    taskCount: number;
  }>;
}

export interface TeamPerformance {
  teamId: number;
  teamName: string;
  organizationId: number;
  organizationName: string;
  memberCount: number;
  tasksAssigned: number;
  tasksCompleted: number;
  overdueTasks: number;
  activeWorkload: number;
  estimatedHours: number;
  openIncidents: number;
  resolvedIncidents: number;
  completionRate: number | null;
}

export interface UserPerformance {
  userId: number;
  fullName: string;
  email: string;
  role: UserRole;
  organizationId: number;
  teamId: number | null;
  teamName: string | null;
  tasksAssigned: number;
  tasksCompleted: number;
  overdueTasks: number;
  activeWorkload: number;
  estimatedHours: number;
  incidentAssignments: number;
}

export type AnalyticsReportType =
  | "TASK_SUMMARY"
  | "PROJECT_PERFORMANCE"
  | "INCIDENT_REPORT"
  | "SLA_REPORT"
  | "TEAM_WORKLOAD";

export type AnalyticsExportFormat = "CSV";

export interface AnalyticsReport {
  type: AnalyticsReportType;
  title: string;
  generatedAt: string;
  isSimulated: true;
  headers: string[];
  rows: Array<Array<string | number | null>>;
  filename: string;
}

export interface AnalyticsFilterOptions {
  organizations: Array<{ id: number; name: string }>;
  projects: Array<{
    id: number;
    key: string;
    name: string;
    organizationId: number;
  }>;
  teams: Array<{ id: number; name: string; organizationId: number }>;
}

export interface AnalyticsQueryParams {
  dateRange: AnalyticsDateRange;
  filters: AnalyticsFilters;
  referenceDate?: string; // YYYY-MM-DD UTC reference for deterministic evaluation
}

export interface AnalyticsDashboardData {
  actorScope: {
    role: UserRole;
    organizationId: number | null;
    userId: number | null;
    scopeDescription: string;
    isPersonalOnly: boolean;
  };
  resolvedDateRange: AnalyticsDateRange;
  summary: AnalyticsSummary;
  projectAnalytics: ProjectAnalytics;
  taskAnalytics: TaskAnalytics;
  incidentAnalytics: IncidentAnalytics;
  slaAnalytics: SLAAnalytics;
  workflowAnalytics: WorkflowAnalytics;
  teamPerformance: TeamPerformance[];
  userPerformance: UserPerformance[];
  trends: AnalyticsTrendPoint[];
  filterOptions: AnalyticsFilterOptions;
  isSimulated: true;
}

export const DATE_RANGE_PRESET_LABELS: Record<AnalyticsDateRangePreset, string> =
  {
    ALL_TIME: "All available dates",
    LAST_7_DAYS: "Last 7 days",
    LAST_30_DAYS: "Last 30 days",
    LAST_90_DAYS: "Last 90 days",
    THIS_MONTH: "This month",
    LAST_MONTH: "Last month",
    CUSTOM: "Custom range",
  };

export const ANALYTICS_REPORT_LABELS: Record<AnalyticsReportType, string> = {
  TASK_SUMMARY: "Task Summary Report",
  PROJECT_PERFORMANCE: "Project Performance Report",
  INCIDENT_REPORT: "Incident Operations Report",
  SLA_REPORT: "SLA Compliance Report",
  TEAM_WORKLOAD: "Team Workload Report",
};
