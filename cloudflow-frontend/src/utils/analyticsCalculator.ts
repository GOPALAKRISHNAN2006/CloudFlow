import type {
  AnalyticsActorContext,
  AnalyticsDashboardData,
  AnalyticsDateRange,
  AnalyticsFilterOptions,
  AnalyticsFilters,
  AnalyticsReport,
  AnalyticsReportType,
  AnalyticsSummary,
  AnalyticsTrendPoint,
  IncidentAnalytics,
  ProjectAnalytics,
  ProjectAnalyticsItem,
  SLAAnalytics,
  TaskAnalytics,
  TeamPerformance,
  UserPerformance,
  WorkflowAnalytics,
} from "@/types/analytics.types";
import type { EscalationEvent } from "@/types/escalation.types";
import type {
  Incident,
  IncidentSeverity,
  IncidentStatus,
} from "@/types/incident.types";
import type { Organization } from "@/types/organization.types";
import type { Project, ProjectStatus } from "@/types/project.types";
import { ROLES } from "@/types/roles";
import type { SlaEvaluation } from "@/types/sla.types";
import type { Task, TaskPriority, TaskStatus } from "@/types/task.types";
import type { Team } from "@/types/team.types";
import type { ManagedUser } from "@/types/user.types";
import type { Workflow } from "@/types/workflow.types";
import {
  extractUtcDateOnly,
  formatMonthPeriodLabel,
  getUtcMonthKey,
  isDateInRange,
  listMonthsBetween,
  toUtcDateString,
} from "@/utils/analyticsDates";

export interface ScopedAnalyticsInput {
  actor: AnalyticsActorContext;
  resolvedDateRange: AnalyticsDateRange;
  referenceDate?: string;
  filters: AnalyticsFilters;
  organizations: Organization[];
  projects: Project[];
  tasks: Task[];
  incidents: Incident[];
  slaRows: Array<{ incident: Incident; evaluation: SlaEvaluation }>;
  escalationEvents: EscalationEvent[];
  workflows: Workflow[];
  teams: Team[];
  users: ManagedUser[];
  filterOptions: AnalyticsFilterOptions;
  scopeDescription: string;
}

const PROJECT_STATUS_META: Array<{ status: ProjectStatus; label: string }> = [
  { status: "PLANNING", label: "Planning" },
  { status: "ACTIVE", label: "Active" },
  { status: "ON_HOLD", label: "On Hold" },
  { status: "COMPLETED", label: "Completed" },
  { status: "ARCHIVED", label: "Archived" },
];

const TASK_STATUS_META: Array<{ status: TaskStatus; label: string }> = [
  { status: "TODO", label: "To Do" },
  { status: "IN_PROGRESS", label: "In Progress" },
  { status: "IN_REVIEW", label: "In Review" },
  { status: "BLOCKED", label: "Blocked" },
  { status: "DONE", label: "Done" },
  { status: "CANCELLED", label: "Cancelled" },
];

const TASK_PRIORITY_META: Array<{ priority: TaskPriority; label: string }> = [
  { priority: "CRITICAL", label: "Critical" },
  { priority: "HIGH", label: "High" },
  { priority: "MEDIUM", label: "Medium" },
  { priority: "LOW", label: "Low" },
];

const INCIDENT_SEVERITY_META: Array<{ severity: IncidentSeverity; label: string }> =
  [
    { severity: "SEV1", label: "SEV1 – Critical" },
    { severity: "SEV2", label: "SEV2 – High" },
    { severity: "SEV3", label: "SEV3 – Medium" },
    { severity: "SEV4", label: "SEV4 – Low" },
  ];

const INCIDENT_STATUS_META: Array<{ status: IncidentStatus; label: string }> = [
  { status: "OPEN", label: "Open" },
  { status: "ACKNOWLEDGED", label: "Acknowledged" },
  { status: "INVESTIGATING", label: "Investigating" },
  { status: "MITIGATED", label: "Mitigated" },
  { status: "RESOLVED", label: "Resolved" },
  { status: "CLOSED", label: "Closed" },
];

export function isTaskOverdue(task: Task, referenceDate: string): boolean {
  if (task.status === "DONE" || task.status === "CANCELLED") return false;
  const due = extractUtcDateOnly(task.dueDate);
  if (!due) return false;
  return due < referenceDate;
}

export function isIncidentOpen(status: IncidentStatus): boolean {
  return (
    status === "OPEN" ||
    status === "ACKNOWLEDGED" ||
    status === "INVESTIGATING" ||
    status === "MITIGATED"
  );
}

/**
 * Computes reliable MTTA / MTTR in minutes only when valid non-negative ISO timestamps exist.
 */
function calculateIncidentTimingStats(incidents: Incident[]): {
  mttaMinutes: number | null;
  mttaSampleSize: number;
  mttrMinutes: number | null;
  mttrSampleSize: number;
} {
  let ackSum = 0;
  let ackCount = 0;
  let resSum = 0;
  let resCount = 0;

  for (const inc of incidents) {
    const createdMs = Date.parse(inc.createdAt);
    if (Number.isNaN(createdMs)) continue;

    if (inc.acknowledgedAt) {
      const ackMs = Date.parse(inc.acknowledgedAt);
      if (!Number.isNaN(ackMs) && ackMs >= createdMs) {
        ackSum += Math.round((ackMs - createdMs) / 60000);
        ackCount += 1;
      }
    }

    if (inc.resolvedAt) {
      const resMs = Date.parse(inc.resolvedAt);
      if (!Number.isNaN(resMs) && resMs >= createdMs) {
        resSum += Math.round((resMs - createdMs) / 60000);
        resCount += 1;
      }
    }
  }

  return {
    mttaMinutes: ackCount > 0 ? Math.round(ackSum / ackCount) : null,
    mttaSampleSize: ackCount,
    mttrMinutes: resCount > 0 ? Math.round(resSum / resCount) : null,
    mttrSampleSize: resCount,
  };
}

/**
 * Pure, deterministic filtering + aggregation of scoped platform entities.
 */
export function filterScopedEntities(input: ScopedAnalyticsInput): {
  projects: Project[];
  tasks: Task[];
  incidents: Incident[];
  slaRows: Array<{ incident: Incident; evaluation: SlaEvaluation }>;
  escalationEvents: EscalationEvent[];
  workflows: Workflow[];
  teams: Team[];
  users: ManagedUser[];
  referenceDate: string;
} {
  const { filters, resolvedDateRange } = input;
  const referenceDate =
    extractUtcDateOnly(input.referenceDate) ?? toUtcDateString(new Date());

  const tasks = input.tasks.filter((task) => {
    if (
      filters.organizationId !== "all" &&
      task.organizationId !== filters.organizationId
    ) {
      return false;
    }
    if (filters.projectId !== "all" && task.projectId !== filters.projectId) {
      return false;
    }
    if (filters.teamId !== "all" && task.teamId !== filters.teamId) {
      return false;
    }
    if (filters.taskStatus !== "all" && task.status !== filters.taskStatus) {
      return false;
    }
    if (
      filters.taskPriority !== "all" &&
      task.priority !== filters.taskPriority
    ) {
      return false;
    }
    return isDateInRange(task.createdAt, resolvedDateRange);
  });

  const incidents = input.incidents.filter((inc) => {
    if (
      filters.organizationId !== "all" &&
      inc.organizationId !== filters.organizationId
    ) {
      return false;
    }
    if (filters.projectId !== "all" && inc.projectId !== filters.projectId) {
      return false;
    }
    if (filters.teamId !== "all" && inc.teamId !== filters.teamId) {
      return false;
    }
    if (
      filters.incidentSeverity !== "all" &&
      inc.severity !== filters.incidentSeverity
    ) {
      return false;
    }
    if (
      filters.incidentStatus !== "all" &&
      inc.status !== filters.incidentStatus
    ) {
      return false;
    }
    return isDateInRange(inc.createdAt, resolvedDateRange);
  });

  const filteredIncidentIds = new Set(incidents.map((i) => i.id));
  const slaRows = input.slaRows.filter((row) =>
    filteredIncidentIds.has(row.incident.id)
  );
  const escalationEvents = input.escalationEvents.filter((ev) => {
    if (!filteredIncidentIds.has(ev.incidentId)) return false;
    return isDateInRange(ev.triggeredAt, resolvedDateRange);
  });

  const taskProjectIds = new Set(tasks.map((t) => t.projectId));
  const incidentProjectIds = new Set(
    incidents.map((i) => i.projectId).filter((id): id is number => id !== null)
  );

  const projects = input.projects.filter((project) => {
    if (
      filters.organizationId !== "all" &&
      project.organizationId !== filters.organizationId
    ) {
      return false;
    }
    if (filters.projectId !== "all" && project.id !== filters.projectId) {
      return false;
    }
    if (filters.teamId !== "all" && project.teamId !== filters.teamId) {
      return false;
    }
    const createdInRange = isDateInRange(project.createdAt, resolvedDateRange);
    const activeWindowOverlaps =
      project.startDate <= resolvedDateRange.endDate &&
      project.dueDate >= resolvedDateRange.startDate;
    return (
      createdInRange ||
      activeWindowOverlaps ||
      taskProjectIds.has(project.id) ||
      incidentProjectIds.has(project.id)
    );
  });

  const workflows = input.workflows.filter((wf) => {
    if (
      filters.organizationId !== "all" &&
      wf.organizationId !== filters.organizationId
    ) {
      return false;
    }
    return true;
  });

  const teams = input.teams.filter((team) => {
    if (
      filters.organizationId !== "all" &&
      team.organizationId !== filters.organizationId
    ) {
      return false;
    }
    if (filters.teamId !== "all" && team.id !== filters.teamId) {
      return false;
    }
    return true;
  });

  const users = input.users.filter((user) => {
    if (
      filters.organizationId !== "all" &&
      user.organizationId !== filters.organizationId
    ) {
      return false;
    }
    if (filters.teamId !== "all" && user.teamId !== filters.teamId) {
      return false;
    }
    return true;
  });

  return {
    projects,
    tasks,
    incidents,
    slaRows,
    escalationEvents,
    workflows,
    teams,
    users,
    referenceDate,
  };
}

export function aggregateAnalyticsFromRecords(
  input: ScopedAnalyticsInput
): AnalyticsDashboardData {
  const role = input.actor.role ?? ROLES.EMPLOYEE;
  const isPersonalOnly = role === ROLES.EMPLOYEE;

  const {
    projects,
    tasks,
    incidents,
    slaRows,
    escalationEvents,
    workflows,
    teams,
    users,
    referenceDate,
  } = filterScopedEntities(input);

  // Project analytics
  const projectItems: ProjectAnalyticsItem[] = isPersonalOnly
    ? []
    : projects.map((project) => {
        const projTasks = tasks.filter((t) => t.projectId === project.id);
        const projCompleted = projTasks.filter(
          (t) => t.status === "DONE"
        ).length;
        const projOverdue = projTasks.filter((t) =>
          isTaskOverdue(t, referenceDate)
        ).length;
        const projEstimatedHours = projTasks.reduce(
          (acc, t) => acc + t.estimatedHours,
          0
        );
        const projIncidents = incidents.filter(
          (i) => i.projectId === project.id
        );
        const projOpenIncidents = projIncidents.filter((i) =>
          isIncidentOpen(i.status)
        ).length;
        const projResolvedIncidents = projIncidents.filter(
          (i) => i.status === "RESOLVED" || i.status === "CLOSED"
        ).length;

        return {
          projectId: project.id,
          projectKey: project.key,
          name: project.name,
          organizationId: project.organizationId,
          organizationName: project.organizationName,
          teamId: project.teamId,
          teamName: project.teamName,
          status: project.status,
          priority: project.priority,
          completionPercentage: project.completionPercentage,
          totalTasks: projTasks.length,
          completedTasks: projCompleted,
          overdueTasks: projOverdue,
          estimatedHours: projEstimatedHours,
          openIncidents: projOpenIncidents,
          resolvedIncidents: projResolvedIncidents,
        };
      });

  const activeProjectsCount = projects.filter(
    (p) => p.status === "ACTIVE"
  ).length;
  const avgProjectCompletion =
    projectItems.length > 0
      ? Math.round(
          projectItems.reduce((sum, p) => sum + p.completionPercentage, 0) /
            projectItems.length
        )
      : null;

  const projectAnalytics: ProjectAnalytics = {
    totalProjects: projects.length,
    activeProjects: activeProjectsCount,
    averageCompletionPercentage: avgProjectCompletion,
    byStatus: PROJECT_STATUS_META.map((meta) => ({
      status: meta.status,
      label: meta.label,
      count: projects.filter((p) => p.status === meta.status).length,
    })),
    projects: projectItems,
  };

  // Task analytics
  const completedTasks = tasks.filter((t) => t.status === "DONE").length;
  const overdueTasks = tasks.filter((t) =>
    isTaskOverdue(t, referenceDate)
  ).length;
  const activeTasks = tasks.filter(
    (t) => t.status !== "DONE" && t.status !== "CANCELLED"
  ).length;
  const totalEstimatedHours = tasks.reduce(
    (sum, t) => sum + t.estimatedHours,
    0
  );
  const completedEstimatedHours = tasks
    .filter((t) => t.status === "DONE")
    .reduce((sum, t) => sum + t.estimatedHours, 0);

  const taskAnalytics: TaskAnalytics = {
    totalTasks: tasks.length,
    completedTasks,
    activeTasks,
    overdueTasks,
    totalEstimatedHours,
    completedEstimatedHours,
    averageCompletionDays: null,
    averageCompletionReason:
      "Unavailable: task records in mock mode do not store a dedicated completion timestamp (completedAt).",
    byStatus: TASK_STATUS_META.map((meta) => ({
      status: meta.status,
      label: meta.label,
      count: tasks.filter((t) => t.status === meta.status).length,
    })),
    byPriority: TASK_PRIORITY_META.map((meta) => ({
      priority: meta.priority,
      label: meta.label,
      count: tasks.filter((t) => t.priority === meta.priority).length,
    })),
  };

  // Incident & SLA analytics (hidden/empty for personal EMPLOYEE scope)
  const effectiveIncidents = isPersonalOnly ? [] : incidents;
  const effectiveSlaRows = isPersonalOnly ? [] : slaRows;
  const effectiveEscalations = isPersonalOnly ? [] : escalationEvents;

  const timingStats = calculateIncidentTimingStats(effectiveIncidents);
  const openIncidentsCount = effectiveIncidents.filter((i) =>
    isIncidentOpen(i.status)
  ).length;
  const resolvedIncidentsCount = effectiveIncidents.filter(
    (i) => i.status === "RESOLVED"
  ).length;
  const closedIncidentsCount = effectiveIncidents.filter(
    (i) => i.status === "CLOSED"
  ).length;

  const projectIncidentGroups = new Map<
    string,
    { projectId: number | null; projectKey: string; projectName: string; count: number }
  >();
  for (const inc of effectiveIncidents) {
    const key = inc.projectId !== null ? String(inc.projectId) : "unlinked";
    const existing = projectIncidentGroups.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      projectIncidentGroups.set(key, {
        projectId: inc.projectId,
        projectKey: inc.projectKey ?? "UNLINKED",
        projectName: inc.projectName ?? "No linked project",
        count: 1,
      });
    }
  }

  const incidentAnalytics: IncidentAnalytics = {
    totalIncidents: effectiveIncidents.length,
    openIncidents: openIncidentsCount,
    resolvedIncidents: resolvedIncidentsCount,
    closedIncidents: closedIncidentsCount,
    mttaMinutes: timingStats.mttaMinutes,
    mttaSampleSize: timingStats.mttaSampleSize,
    mttrMinutes: timingStats.mttrMinutes,
    mttrSampleSize: timingStats.mttrSampleSize,
    bySeverity: INCIDENT_SEVERITY_META.map((meta) => ({
      severity: meta.severity,
      label: meta.label,
      count: effectiveIncidents.filter((i) => i.severity === meta.severity)
        .length,
    })),
    byStatus: INCIDENT_STATUS_META.map((meta) => ({
      status: meta.status,
      label: meta.label,
      count: effectiveIncidents.filter((i) => i.status === meta.status).length,
    })),
    byProject: Array.from(projectIncidentGroups.values()).sort(
      (a, b) => b.count - a.count
    ),
  };

  const totalEvaluated = effectiveSlaRows.length;
  const metCount = effectiveSlaRows.filter(
    (r) => r.evaluation.overallStatus === "MET"
  ).length;
  const withinTargetCount = effectiveSlaRows.filter(
    (r) => r.evaluation.overallStatus === "WITHIN_TARGET"
  ).length;
  const atRiskCount = effectiveSlaRows.filter(
    (r) => r.evaluation.overallStatus === "AT_RISK"
  ).length;
  const breachedCount = effectiveSlaRows.filter(
    (r) => r.evaluation.overallStatus === "BREACHED"
  ).length;
  const notStartedCount = effectiveSlaRows.filter(
    (r) => r.evaluation.overallStatus === "NOT_STARTED"
  ).length;

  const responseCompliantCount = effectiveSlaRows.filter(
    (r) => r.evaluation.responseStatus !== "BREACHED"
  ).length;
  const resolutionCompliantCount = effectiveSlaRows.filter(
    (r) => r.evaluation.resolutionStatus !== "BREACHED"
  ).length;

  const slaAnalytics: SLAAnalytics = {
    totalEvaluated,
    metCount,
    withinTargetCount,
    atRiskCount,
    breachedCount,
    notStartedCount,
    metPercentage:
      totalEvaluated > 0 ? Math.round((metCount / totalEvaluated) * 100) : null,
    compliancePercentage:
      totalEvaluated > 0
        ? Math.round(((totalEvaluated - breachedCount) / totalEvaluated) * 100)
        : null,
    breachedPercentage:
      totalEvaluated > 0
        ? Math.round((breachedCount / totalEvaluated) * 100)
        : null,
    responseCompliancePercentage:
      totalEvaluated > 0
        ? Math.round((responseCompliantCount / totalEvaluated) * 100)
        : null,
    resolutionCompliancePercentage:
      totalEvaluated > 0
        ? Math.round((resolutionCompliantCount / totalEvaluated) * 100)
        : null,
    escalationCount: effectiveEscalations.length,
    isSimulated: true,
  };

  // Workflow analytics (default stage mapping across filtered tasks)
  const defaultWorkflow =
    workflows.find((w) => w.isDefault) ?? workflows[0] ?? null;
  const workflowAnalytics: WorkflowAnalytics = {
    totalWorkflows: isPersonalOnly ? 0 : workflows.length,
    activeWorkflows: isPersonalOnly
      ? 0
      : workflows.filter((w) => w.isActive).length,
    projectsUsingCustomWorkflow: isPersonalOnly
      ? 0
      : projects.filter((p) => Boolean(p.workflowId)).length,
    stageDistribution: TASK_STATUS_META.map((meta) => {
      const matchedStage = defaultWorkflow?.stages.find(
        (s) => s.taskStatus === meta.status
      );
      return {
        status: meta.status,
        stageName: matchedStage?.name ?? meta.label,
        taskCount: tasks.filter((t) => t.status === meta.status).length,
      };
    }),
  };

  // Team performance (omitted for EMPLOYEE personal scope)
  const teamPerformance: TeamPerformance[] = isPersonalOnly
    ? []
    : teams.map((team) => {
        const teamTasks = tasks.filter((t) => t.teamId === team.id);
        const tCompleted = teamTasks.filter((t) => t.status === "DONE").length;
        const tOverdue = teamTasks.filter((t) =>
          isTaskOverdue(t, referenceDate)
        ).length;
        const tActive = teamTasks.filter(
          (t) => t.status !== "DONE" && t.status !== "CANCELLED"
        ).length;
        const tHours = teamTasks.reduce((s, t) => s + t.estimatedHours, 0);
        const teamIncidents = effectiveIncidents.filter(
          (i) => i.teamId === team.id
        );
        return {
          teamId: team.id,
          teamName: team.name,
          organizationId: team.organizationId,
          organizationName: team.organizationName,
          memberCount: team.members.length,
          tasksAssigned: teamTasks.length,
          tasksCompleted: tCompleted,
          overdueTasks: tOverdue,
          activeWorkload: tActive,
          estimatedHours: tHours,
          openIncidents: teamIncidents.filter((i) => isIncidentOpen(i.status))
            .length,
          resolvedIncidents: teamIncidents.filter(
            (i) => i.status === "RESOLVED" || i.status === "CLOSED"
          ).length,
          completionRate:
            teamTasks.length > 0
              ? Math.round((tCompleted / teamTasks.length) * 100)
              : null,
        };
      });

  // User workload summary (for EMPLOYEE: strictly own record only)
  const scopedUsers = isPersonalOnly
    ? users.filter((u) => u.id === input.actor.userId)
    : users;

  const userPerformance: UserPerformance[] = scopedUsers.map((u) => {
    const uTasks = tasks.filter((t) => t.assigneeId === u.id);
    const uCompleted = uTasks.filter((t) => t.status === "DONE").length;
    const uOverdue = uTasks.filter((t) =>
      isTaskOverdue(t, referenceDate)
    ).length;
    const uActive = uTasks.filter(
      (t) => t.status !== "DONE" && t.status !== "CANCELLED"
    ).length;
    const uHours = uTasks.reduce((s, t) => s + t.estimatedHours, 0);
    const uIncidents = effectiveIncidents.filter(
      (i) => i.assigneeId === u.id
    ).length;

    return {
      userId: u.id,
      fullName: u.fullName,
      email: u.email,
      role: u.role,
      organizationId: u.organizationId,
      teamId: u.teamId,
      teamName: u.teamName,
      tasksAssigned: uTasks.length,
      tasksCompleted: uCompleted,
      overdueTasks: uOverdue,
      activeWorkload: uActive,
      estimatedHours: uHours,
      incidentAssignments: uIncidents,
    };
  });

  // Monthly time-series trend buckets from filtered records
  const monthKeysSet = new Set<string>();
  for (const t of tasks) {
    const mk = getUtcMonthKey(t.createdAt);
    if (mk) monthKeysSet.add(mk);
    if (t.status === "DONE") {
      const doneMk = getUtcMonthKey(t.updatedAt);
      if (doneMk) monthKeysSet.add(doneMk);
    }
  }
  for (const inc of effectiveIncidents) {
    const mk = getUtcMonthKey(inc.createdAt);
    if (mk) monthKeysSet.add(mk);
    if (inc.resolvedAt) {
      const resMk = getUtcMonthKey(inc.resolvedAt);
      if (resMk) monthKeysSet.add(resMk);
    }
  }

  let orderedMonths: string[] = [];
  if (monthKeysSet.size > 0) {
    const sortedPresent = Array.from(monthKeysSet).sort();
    const minMonth = sortedPresent[0]!;
    const maxMonth = sortedPresent[sortedPresent.length - 1]!;
    orderedMonths = listMonthsBetween(
      `${minMonth}-01`,
      `${maxMonth}-01`,
      24
    );
  }

  const trends: AnalyticsTrendPoint[] = orderedMonths.map((monthKey) => {
    const tasksCreated = tasks.filter(
      (t) => getUtcMonthKey(t.createdAt) === monthKey
    ).length;
    const tasksCompletedMonth = tasks.filter(
      (t) => t.status === "DONE" && getUtcMonthKey(t.updatedAt) === monthKey
    ).length;
    const incidentsCreated = effectiveIncidents.filter(
      (i) => getUtcMonthKey(i.createdAt) === monthKey
    ).length;
    const incidentsResolved = effectiveIncidents.filter(
      (i) => i.resolvedAt && getUtcMonthKey(i.resolvedAt) === monthKey
    ).length;

    const monthSlaRows = effectiveSlaRows.filter(
      (r) => getUtcMonthKey(r.incident.createdAt) === monthKey
    );

    return {
      period: monthKey,
      label: formatMonthPeriodLabel(monthKey),
      tasksCreated,
      tasksCompleted: tasksCompletedMonth,
      incidentsCreated,
      incidentsResolved,
      slaMet: monthSlaRows.filter((r) => r.evaluation.overallStatus === "MET")
        .length,
      slaWithinTarget: monthSlaRows.filter(
        (r) => r.evaluation.overallStatus === "WITHIN_TARGET"
      ).length,
      slaAtRisk: monthSlaRows.filter(
        (r) => r.evaluation.overallStatus === "AT_RISK"
      ).length,
      slaBreached: monthSlaRows.filter(
        (r) => r.evaluation.overallStatus === "BREACHED"
      ).length,
    };
  });

  const summary: AnalyticsSummary = {
    totalProjects: projectAnalytics.totalProjects,
    activeProjects: projectAnalytics.activeProjects,
    totalTasks: taskAnalytics.totalTasks,
    completedTasks: taskAnalytics.completedTasks,
    overdueTasks: taskAnalytics.overdueTasks,
    openIncidents: incidentAnalytics.openIncidents,
    slaCompliancePercentage: slaAnalytics.compliancePercentage,
    evaluatedIncidentsCount: slaAnalytics.totalEvaluated,
  };

  return {
    actorScope: {
      role,
      organizationId: input.actor.organizationId,
      userId: input.actor.userId,
      scopeDescription: input.scopeDescription,
      isPersonalOnly,
    },
    resolvedDateRange: input.resolvedDateRange,
    summary,
    projectAnalytics,
    taskAnalytics,
    incidentAnalytics,
    slaAnalytics,
    workflowAnalytics,
    teamPerformance,
    userPerformance,
    trends,
    filterOptions: input.filterOptions,
    isSimulated: true,
  };
}

export function buildAnalyticsReportFromScopedRecords(params: {
  reportType: AnalyticsReportType;
  dashboard: AnalyticsDashboardData;
  tasks: Task[];
  incidents: Incident[];
  slaRows: Array<{ incident: Incident; evaluation: SlaEvaluation }>;
  referenceDate: string;
}): AnalyticsReport {
  const { reportType, dashboard, tasks, incidents, slaRows, referenceDate } =
    params;
  const generatedAt = toUtcDateString(new Date());
  const rangeSlug = `${dashboard.resolvedDateRange.startDate}_to_${dashboard.resolvedDateRange.endDate}`;

  switch (reportType) {
    case "TASK_SUMMARY":
      return {
        type: "TASK_SUMMARY",
        title: "Task Summary Report (Mock Data)",
        generatedAt,
        isSimulated: true,
        filename: `cloudflow-task-summary-mock-${rangeSlug}.csv`,
        headers: [
          "Task Key",
          "Title",
          "Project Key",
          "Team",
          "Assignee",
          "Status",
          "Priority",
          "Due Date",
          "Overdue",
          "Estimated Hours",
        ],
        rows: tasks.map((t) => [
          t.key,
          t.title,
          t.projectKey,
          t.teamName,
          t.assigneeName ?? "Unassigned",
          t.status,
          t.priority,
          t.dueDate,
          isTaskOverdue(t, referenceDate) ? "Yes" : "No",
          t.estimatedHours,
        ]),
      };

    case "PROJECT_PERFORMANCE":
      return {
        type: "PROJECT_PERFORMANCE",
        title: "Project Performance Report (Mock Data)",
        generatedAt,
        isSimulated: true,
        filename: `cloudflow-project-performance-mock-${rangeSlug}.csv`,
        headers: [
          "Project Key",
          "Project Name",
          "Organization",
          "Team",
          "Status",
          "Priority",
          "Completion %",
          "Total Tasks",
          "Completed Tasks",
          "Overdue Tasks",
          "Estimated Hours",
          "Open Incidents",
        ],
        rows: dashboard.projectAnalytics.projects.map((p) => [
          p.projectKey,
          p.name,
          p.organizationName,
          p.teamName,
          p.status,
          p.priority,
          p.completionPercentage,
          p.totalTasks,
          p.completedTasks,
          p.overdueTasks,
          p.estimatedHours,
          p.openIncidents,
        ]),
      };

    case "INCIDENT_REPORT":
      return {
        type: "INCIDENT_REPORT",
        title: "Incident Operations Report (Mock Data)",
        generatedAt,
        isSimulated: true,
        filename: `cloudflow-incident-report-mock-${rangeSlug}.csv`,
        headers: [
          "Incident Number",
          "Title",
          "Organization",
          "Severity",
          "Priority",
          "Status",
          "Category",
          "Project Key",
          "Team",
          "Assignee",
          "Created At",
          "Resolved At",
        ],
        rows: incidents.map((inc) => [
          inc.incidentNumber,
          inc.title,
          inc.organizationName,
          inc.severity,
          inc.priority,
          inc.status,
          inc.category,
          inc.projectKey ?? "Unlinked",
          inc.teamName,
          inc.assigneeName ?? "Unassigned",
          inc.createdAt,
          inc.resolvedAt ?? "",
        ]),
      };

    case "SLA_REPORT":
      return {
        type: "SLA_REPORT",
        title: "SLA Compliance Report (Simulated Mock Evaluation)",
        generatedAt,
        isSimulated: true,
        filename: `cloudflow-sla-report-mock-${rangeSlug}.csv`,
        headers: [
          "Incident Number",
          "Severity",
          "SLA Policy",
          "Overall Status",
          "Response Status",
          "Resolution Status",
          "Response Elapsed (min)",
          "Response Target (min)",
          "Resolution Elapsed (min)",
          "Resolution Target (min)",
        ],
        rows: slaRows.map(({ incident, evaluation }) => [
          incident.incidentNumber,
          incident.severity,
          evaluation.policyName,
          evaluation.overallStatus,
          evaluation.responseStatus,
          evaluation.resolutionStatus,
          evaluation.responseElapsedMinutes,
          evaluation.responseTargetMinutes,
          evaluation.resolutionElapsedMinutes,
          evaluation.resolutionTargetMinutes,
        ]),
      };

    case "TEAM_WORKLOAD": {
      if (dashboard.actorScope.isPersonalOnly) {
        return {
          type: "TEAM_WORKLOAD",
          title: "Personal Workload Report (Mock Data)",
          generatedAt,
          isSimulated: true,
          filename: `cloudflow-personal-workload-mock-${rangeSlug}.csv`,
          headers: [
            "User Name",
            "Role",
            "Team",
            "Tasks Assigned",
            "Tasks Completed",
            "Active Workload",
            "Overdue Tasks",
            "Estimated Hours",
          ],
          rows: dashboard.userPerformance.map((u) => [
            u.fullName,
            u.role,
            u.teamName ?? "Unassigned",
            u.tasksAssigned,
            u.tasksCompleted,
            u.activeWorkload,
            u.overdueTasks,
            u.estimatedHours,
          ]),
        };
      }

      return {
        type: "TEAM_WORKLOAD",
        title: "Team Workload Report (Mock Data)",
        generatedAt,
        isSimulated: true,
        filename: `cloudflow-team-workload-mock-${rangeSlug}.csv`,
        headers: [
          "Team Name",
          "Organization",
          "Members",
          "Tasks Assigned",
          "Tasks Completed",
          "Active Workload",
          "Overdue Tasks",
          "Completion Rate %",
          "Estimated Hours",
          "Open Incidents",
        ],
        rows: dashboard.teamPerformance.map((t) => [
          t.teamName,
          t.organizationName,
          t.memberCount,
          t.tasksAssigned,
          t.tasksCompleted,
          t.activeWorkload,
          t.overdueTasks,
          t.completionRate ?? "Unavailable",
          t.estimatedHours,
          t.openIncidents,
        ]),
      };
    }
  }
}
