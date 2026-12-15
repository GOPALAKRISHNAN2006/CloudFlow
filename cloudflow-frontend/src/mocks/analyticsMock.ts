import { ApiClientError } from "@/api/client";
import { getMockEscalationEventsSnapshot } from "@/mocks/escalationMock";
import { canViewIncident, getMockIncidentsSnapshot } from "@/mocks/incidentMock";
import { getMockOrganizationSnapshot } from "@/mocks/organizationMock";
import { canViewProject, getMockProjectsSnapshot } from "@/mocks/projectMock";
import { mockListIncidentsBySlaStatus } from "@/mocks/slaMock";
import { canViewTask, getMockTasksSnapshot } from "@/mocks/taskMock";
import { getMockTeamsSnapshot } from "@/mocks/teamMock";
import { getMockUsersSnapshot } from "@/mocks/userMock";
import { canViewWorkflow, getMockWorkflowsSnapshot } from "@/mocks/workflowMock";
import type {
  AnalyticsActorContext,
  AnalyticsDashboardData,
  AnalyticsFilters,
  AnalyticsQueryParams,
  AnalyticsReport,
  AnalyticsReportType,
} from "@/types/analytics.types";
import { ROLES } from "@/types/roles";
import {
  aggregateAnalyticsFromRecords,
  buildAnalyticsReportFromScopedRecords,
  filterScopedEntities,
  type ScopedAnalyticsInput,
} from "@/utils/analyticsCalculator";
import {
  extractUtcDateOnly,
  resolveDateRangeWindow,
  toUtcDateString,
} from "@/utils/analyticsDates";

function buildScopeDescription(actor: AnalyticsActorContext): string {
  switch (actor.role) {
    case ROLES.SUPER_ADMIN:
      return "Platform-wide analytics across authorized organizations.";
    case ROLES.ORG_ADMIN:
      return "Organization-scoped analytics across your projects, teams, tasks, incidents, and SLAs.";
    case ROLES.MANAGER:
      return "Manager-scoped analytics covering projects and teams within your authorization.";
    case ROLES.EMPLOYEE:
      return "Personal task and workload analytics only.";
    default:
      return "No active analytics scope.";
  }
}

function buildScopedInput(
  params: AnalyticsQueryParams,
  actor: AnalyticsActorContext
): ScopedAnalyticsInput {
  const referenceDate =
    extractUtcDateOnly(params.referenceDate) ?? toUtcDateString(new Date());
  const referenceMs = Date.parse(`${referenceDate}T23:59:59Z`);

  const resolvedDateRange = resolveDateRangeWindow(params.dateRange.preset, {
    customStartDate: params.dateRange.startDate,
    customEndDate: params.dateRange.endDate,
    referenceDate,
  });

  // Never trust a client-supplied organizationId for non-SUPER_ADMIN actors.
  const effectiveFilters: AnalyticsFilters = {
    ...params.filters,
    organizationId:
      actor.role === ROLES.SUPER_ADMIN
        ? params.filters.organizationId
        : actor.organizationId ?? -1,
  };

  if (!actor.role || (actor.role !== ROLES.SUPER_ADMIN && actor.organizationId === null)) {
    return {
      actor,
      resolvedDateRange,
      referenceDate,
      filters: effectiveFilters,
      organizations: [],
      projects: [],
      tasks: [],
      incidents: [],
      slaRows: [],
      escalationEvents: [],
      workflows: [],
      teams: [],
      users: [],
      filterOptions: { organizations: [], projects: [], teams: [] },
      scopeDescription: buildScopeDescription(actor),
    };
  }

  const allOrgs = getMockOrganizationSnapshot();
  const visibleOrgs =
    actor.role === ROLES.SUPER_ADMIN
      ? allOrgs
      : allOrgs.filter((o) => o.id === actor.organizationId);

  const visibleProjects = getMockProjectsSnapshot().filter((p) =>
    canViewProject(p, {
      userId: actor.userId,
      role: actor.role,
      organizationId: actor.organizationId,
    })
  );
  const visibleProjectIds = new Set(visibleProjects.map((p) => p.id));

  const visibleTasks = getMockTasksSnapshot().filter((t) => {
    if (actor.role === ROLES.EMPLOYEE) {
      // Employee analytics is strictly scoped to personal assignments within their organization.
      return (
        t.organizationId === actor.organizationId &&
        actor.userId !== null &&
        t.assigneeId === actor.userId
      );
    }
    return canViewTask(t, {
      userId: actor.userId,
      role: actor.role,
      organizationId: actor.organizationId,
      fullName: actor.fullName,
    });
  });

  const visibleIncidents =
    actor.role === ROLES.EMPLOYEE
      ? []
      : getMockIncidentsSnapshot().filter((inc) =>
          canViewIncident(inc, {
            userId: actor.userId,
            role: actor.role,
            organizationId: actor.organizationId,
          })
        );

  // Reuse the single canonical SLA engine via mockListIncidentsBySlaStatus.
  const visibleSlaRows =
    actor.role === ROLES.EMPLOYEE
      ? []
      : mockListIncidentsBySlaStatus(
          "all",
          {
            userId: actor.userId,
            role: actor.role,
            organizationId: actor.organizationId,
            fullName: actor.fullName,
          },
          Number.isNaN(referenceMs) ? Date.now() : referenceMs
        );

  const visibleIncidentIds = new Set(visibleIncidents.map((i) => i.id));
  const visibleEscalations =
    actor.role === ROLES.EMPLOYEE
      ? []
      : getMockEscalationEventsSnapshot().filter(
          (ev) =>
            (actor.role === ROLES.SUPER_ADMIN ||
              ev.organizationId === actor.organizationId) &&
            visibleIncidentIds.has(ev.incidentId)
        );

  const visibleWorkflows =
    actor.role === ROLES.EMPLOYEE
      ? []
      : getMockWorkflowsSnapshot().filter((wf) =>
          canViewWorkflow(wf, {
            userId: actor.userId,
            role: actor.role,
            organizationId: actor.organizationId,
          })
        );

  const allTeams = getMockTeamsSnapshot();
  const managerAuthorizedTeamIds = new Set<number>();
  if (actor.role === ROLES.MANAGER) {
    for (const team of allTeams) {
      if (
        team.organizationId === actor.organizationId &&
        (team.managerId === actor.userId ||
          visibleProjects.some((p) => p.teamId === team.id))
      ) {
        managerAuthorizedTeamIds.add(team.id);
      }
    }
  }

  const visibleTeams =
    actor.role === ROLES.EMPLOYEE
      ? []
      : allTeams.filter((team) => {
          if (actor.role === ROLES.SUPER_ADMIN) return true;
          if (team.organizationId !== actor.organizationId) return false;
          if (actor.role === ROLES.ORG_ADMIN) return true;
          return managerAuthorizedTeamIds.has(team.id);
        });

  const visibleTeamIds = new Set(visibleTeams.map((t) => t.id));
  const assigneeOrReporterIds = new Set<number>();
  for (const t of visibleTasks) {
    if (t.assigneeId !== null) assigneeOrReporterIds.add(t.assigneeId);
  }
  for (const inc of visibleIncidents) {
    if (inc.assigneeId !== null) assigneeOrReporterIds.add(inc.assigneeId);
  }

  const visibleUsers = getMockUsersSnapshot().filter((u) => {
    if (actor.role === ROLES.SUPER_ADMIN) return true;
    if (u.organizationId !== actor.organizationId) return false;
    if (actor.role === ROLES.ORG_ADMIN) return true;
    if (actor.role === ROLES.MANAGER) {
      return (
        (u.teamId !== null && visibleTeamIds.has(u.teamId)) ||
        assigneeOrReporterIds.has(u.id) ||
        u.id === actor.userId
      );
    }
    return actor.userId !== null && u.id === actor.userId;
  });

  // Restrict filter dropdowns strictly to entities visible to this actor
  const orgScopedForOptions =
    effectiveFilters.organizationId !== "all"
      ? effectiveFilters.organizationId
      : null;

  const projectOptions =
    actor.role === ROLES.EMPLOYEE
      ? Array.from(visibleProjectIds).map((pid) => {
          const p = visibleProjects.find((vp) => vp.id === pid)!;
          return {
            id: p.id,
            key: p.key,
            name: p.name,
            organizationId: p.organizationId,
          };
        })
      : visibleProjects
          .filter((p) =>
            orgScopedForOptions !== null
              ? p.organizationId === orgScopedForOptions
              : true
          )
          .map((p) => ({
            id: p.id,
            key: p.key,
            name: p.name,
            organizationId: p.organizationId,
          }));

  const teamOptions = visibleTeams
    .filter((t) =>
      orgScopedForOptions !== null
        ? t.organizationId === orgScopedForOptions
        : true
    )
    .map((t) => ({
      id: t.id,
      name: t.name,
      organizationId: t.organizationId,
    }));

  return {
    actor,
    resolvedDateRange,
    referenceDate,
    filters: effectiveFilters,
    organizations: visibleOrgs,
    projects: visibleProjects,
    tasks: visibleTasks,
    incidents: visibleIncidents,
    slaRows: visibleSlaRows,
    escalationEvents: visibleEscalations,
    workflows: visibleWorkflows,
    teams: visibleTeams,
    users: visibleUsers,
    filterOptions: {
      organizations:
        actor.role === ROLES.SUPER_ADMIN
          ? visibleOrgs.map((o) => ({ id: o.id, name: o.name }))
          : [],
      projects: projectOptions,
      teams: teamOptions,
    },
    scopeDescription: buildScopeDescription(actor),
  };
}

export function mockGetAnalyticsDashboard(
  params: AnalyticsQueryParams,
  actor: AnalyticsActorContext
): AnalyticsDashboardData {
  const scopedInput = buildScopedInput(params, actor);
  return aggregateAnalyticsFromRecords(scopedInput);
}

export function mockBuildAnalyticsReport(
  reportType: AnalyticsReportType,
  params: AnalyticsQueryParams,
  actor: AnalyticsActorContext
): AnalyticsReport {
  if (
    actor.role === ROLES.EMPLOYEE &&
    reportType !== "TASK_SUMMARY" &&
    reportType !== "TEAM_WORKLOAD"
  ) {
    throw new ApiClientError({
      message:
        "Employees can only export personal task summary and personal workload reports.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  const scopedInput = buildScopedInput(params, actor);
  const dashboard = aggregateAnalyticsFromRecords(scopedInput);
  const filtered = filterScopedEntities(scopedInput);

  return buildAnalyticsReportFromScopedRecords({
    reportType,
    dashboard,
    tasks: filtered.tasks,
    incidents: filtered.incidents,
    slaRows: filtered.slaRows,
    referenceDate: filtered.referenceDate,
  });
}
