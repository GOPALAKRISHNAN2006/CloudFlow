import { ApiClientError } from "@/api/client";
import {
  getMockAuditLogsSnapshot,
  recordAuditEvent,
  resetAuditMocks,
  subscribeAuditUpdates,
} from "@/mocks/auditEvents";
import { canViewIncident, getMockIncidentsSnapshot } from "@/mocks/incidentMock";
import { canViewProject, getMockProjectsSnapshot } from "@/mocks/projectMock";
import { canViewTask, getMockTasksSnapshot } from "@/mocks/taskMock";
import { getMockTeamsSnapshot } from "@/mocks/teamMock";
import { getMockUsersSnapshot } from "@/mocks/userMock";
import {
  AUDIT_ACTION_LABELS,
  AUDIT_CATEGORY_LABELS,
  AUDIT_ENTITY_TYPE_LABELS,
  AUDIT_SEVERITY_LABELS,
  type AuditActorContext,
  type AuditCategory,
  type AuditEntityType,
  type AuditListParams,
  type AuditLog,
  type AuditMetrics,
  type AuditSeverity,
} from "@/types/audit.types";
import type { PaginatedResult } from "@/types/organization.types";
import { ROLES } from "@/types/roles";
import {
  addUtcDays,
  extractUtcDateOnly,
  toUtcDateString,
} from "@/utils/analyticsDates";
import { buildCsvContent } from "@/utils/csvExport";

export {
  getMockAuditLogsSnapshot,
  recordAuditEvent,
  resetAuditMocks,
  subscribeAuditUpdates,
};

const SEVERITY_RANK: Record<AuditSeverity, number> = {
  CRITICAL: 5,
  HIGH: 4,
  MEDIUM: 3,
  LOW: 2,
  INFO: 1,
};

const ALL_CATEGORIES: AuditCategory[] = [
  "AUTHENTICATION",
  "ORGANIZATION",
  "USER_MANAGEMENT",
  "TEAM_MANAGEMENT",
  "PROJECT",
  "TASK",
  "WORKFLOW",
  "INCIDENT",
  "SLA",
  "ESCALATION",
  "FILE",
  "NOTIFICATION",
  "SYSTEM",
];

const ALL_SEVERITIES: AuditSeverity[] = [
  "CRITICAL",
  "HIGH",
  "MEDIUM",
  "LOW",
  "INFO",
];

function numericId(value: string | number | null | undefined): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && /^\d+$/.test(value)) return Number(value);
  return null;
}

/**
 * Role-based & multi-tenant read permission check for an audit record.
 */
export function canViewAuditLog(
  log: AuditLog,
  actor: AuditActorContext
): boolean {
  if (actor.role === ROLES.SUPER_ADMIN) {
    return true;
  }

  if (
    !actor.role ||
    actor.organizationId === null ||
    log.organizationId !== actor.organizationId
  ) {
    return false;
  }

  if (actor.role === ROLES.ORG_ADMIN) {
    return true;
  }

  const isOwnAction =
    actor.userId !== null && log.actor.userId === actor.userId;

  if (actor.role === ROLES.EMPLOYEE) {
    if (isOwnAction) {
      return true;
    }
    if (
      log.category === "AUTHENTICATION" ||
      log.category === "ORGANIZATION" ||
      log.category === "USER_MANAGEMENT" ||
      log.category === "TEAM_MANAGEMENT" ||
      log.category === "NOTIFICATION"
    ) {
      return false;
    }

    const metaProjectId = numericId(log.metadata.projectId as string | number | undefined);
    const metaIncidentId = numericId(log.metadata.incidentId as string | number | undefined);

    if (log.entityType === "PROJECT" || metaProjectId !== null) {
      const pid =
        log.entityType === "PROJECT" ? numericId(log.entityId) : metaProjectId;
      const proj = getMockProjectsSnapshot().find((p) => p.id === pid);
      if (
        proj &&
        canViewProject(proj, {
          userId: actor.userId,
          role: actor.role,
          organizationId: actor.organizationId,
        })
      ) {
        return log.entityType !== "FILE";
      }
    }

    if (log.entityType === "TASK") {
      const tid = numericId(log.entityId);
      const task = getMockTasksSnapshot().find((t) => t.id === tid);
      if (
        task &&
        canViewTask(task, {
          userId: actor.userId,
          role: actor.role,
          organizationId: actor.organizationId,
          fullName: actor.fullName,
        })
      ) {
        return true;
      }
    }

    if (log.entityType === "INCIDENT" || metaIncidentId !== null) {
      const iid =
        log.entityType === "INCIDENT" ? numericId(log.entityId) : metaIncidentId;
      const inc = getMockIncidentsSnapshot().find((i) => i.id === iid);
      if (
        inc &&
        canViewIncident(inc, {
          userId: actor.userId,
          role: actor.role,
          organizationId: actor.organizationId,
        })
      ) {
        return true;
      }
    }

    return false;
  }

  if (actor.role === ROLES.MANAGER) {
    if (isOwnAction) return true;

    if (
      log.category === "AUTHENTICATION" ||
      log.category === "ORGANIZATION" ||
      log.category === "USER_MANAGEMENT" ||
      log.category === "NOTIFICATION"
    ) {
      return false;
    }

    const teams = getMockTeamsSnapshot();
    const managedTeamIds = new Set(
      teams
        .filter(
          (t) =>
            t.organizationId === actor.organizationId &&
            actor.userId !== null &&
            t.managerId === actor.userId
        )
        .map((t) => t.id)
    );

    const metaTeamId = numericId(log.metadata.teamId as string | number | undefined);
    if (metaTeamId !== null && managedTeamIds.has(metaTeamId)) {
      return true;
    }

    if (log.entityType === "TEAM") {
      const teamId = numericId(log.entityId);
      return teamId !== null && managedTeamIds.has(teamId);
    }

    const metaProjectId = numericId(log.metadata.projectId as string | number | undefined);
    if (log.entityType === "PROJECT" || metaProjectId !== null) {
      const pid =
        log.entityType === "PROJECT" ? numericId(log.entityId) : metaProjectId;
      const proj = getMockProjectsSnapshot().find((p) => p.id === pid);
      if (
        proj &&
        canViewProject(proj, {
          userId: actor.userId,
          role: actor.role,
          organizationId: actor.organizationId,
        })
      ) {
        return true;
      }
    }

    if (log.entityType === "TASK") {
      const tid = numericId(log.entityId);
      const task = getMockTasksSnapshot().find((t) => t.id === tid);
      if (
        task &&
        canViewTask(task, {
          userId: actor.userId,
          role: actor.role,
          organizationId: actor.organizationId,
          fullName: actor.fullName,
        })
      ) {
        return true;
      }
    }

    const metaIncidentId = numericId(log.metadata.incidentId as string | number | undefined);
    if (log.entityType === "INCIDENT" || metaIncidentId !== null) {
      const iid =
        log.entityType === "INCIDENT" ? numericId(log.entityId) : metaIncidentId;
      const inc = getMockIncidentsSnapshot().find((i) => i.id === iid);
      if (
        inc &&
        canViewIncident(inc, {
          userId: actor.userId,
          role: actor.role,
          organizationId: actor.organizationId,
        })
      ) {
        return true;
      }
    }

    return false;
  }

  return false;
}

function applyAuditFilters(
  logs: AuditLog[],
  params: AuditListParams,
  actor: AuditActorContext
): AuditLog[] {
  const search = (params.search ?? "").trim().toLowerCase();

  const filtered = logs.filter((log) => {
    if (!canViewAuditLog(log, actor)) return false;

    if (
      params.organizationId &&
      params.organizationId !== "all" &&
      actor.role === ROLES.SUPER_ADMIN &&
      log.organizationId !== params.organizationId
    ) {
      return false;
    }

    if (
      params.category &&
      params.category !== "all" &&
      log.category !== params.category
    ) {
      return false;
    }

    if (
      params.action &&
      params.action !== "all" &&
      log.action !== params.action
    ) {
      return false;
    }

    if (
      params.severity &&
      params.severity !== "all" &&
      log.severity !== params.severity
    ) {
      return false;
    }

    if (
      params.actorUserId &&
      params.actorUserId !== "all" &&
      log.actor.userId !== params.actorUserId
    ) {
      return false;
    }

    if (
      params.entityType &&
      params.entityType !== "all" &&
      log.entityType !== params.entityType
    ) {
      return false;
    }

    if (
      params.source &&
      params.source !== "all" &&
      log.source !== params.source
    ) {
      return false;
    }

    const logDate = extractUtcDateOnly(log.timestamp);
    if (params.startDate && (!logDate || logDate < params.startDate)) {
      return false;
    }
    if (params.endDate && (!logDate || logDate > params.endDate)) {
      return false;
    }

    if (search) {
      const hay = `${log.actor.displayName} ${log.description} ${log.entityDisplayName} ${log.id} ${log.correlationId ?? ""}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }

    return true;
  });

  const sortBy = params.sortBy ?? "timestamp";
  const sortOrder = params.sortOrder ?? "desc";

  return [...filtered].sort((a, b) => {
    const cmp =
      sortBy === "severity"
        ? SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]
        : a.timestamp.localeCompare(b.timestamp);
    return sortOrder === "asc" ? cmp : -cmp;
  });
}

export function mockListAuditLogs(
  params: AuditListParams,
  actor: AuditActorContext
): PaginatedResult<AuditLog> {
  const sorted = applyAuditFilters(getMockAuditLogsSnapshot(), params, actor);
  const pageSize = Math.max(1, params.pageSize ?? 10);
  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, params.page ?? 1), totalPages);
  const start = (page - 1) * pageSize;

  return {
    items: sorted.slice(start, start + pageSize),
    total,
    page,
    pageSize,
    totalPages,
  };
}

export function mockGetAuditLogById(
  auditId: string,
  actor: AuditActorContext
): AuditLog {
  const found = getMockAuditLogsSnapshot().find((l) => l.id === auditId);
  if (!found || !canViewAuditLog(found, actor)) {
    throw new ApiClientError({
      message: "Audit log entry not found or outside your authorized scope.",
      statusCode: 404,
      code: "AUDIT_LOG_NOT_FOUND",
    });
  }
  return found;
}

export function mockGetAuditLogsByEntity(
  entityType: AuditEntityType,
  entityId: string | number,
  actor: AuditActorContext
): AuditLog[] {
  const targetId = String(entityId);
  return applyAuditFilters(
    getMockAuditLogsSnapshot().filter(
      (l) => l.entityType === entityType && l.entityId === targetId
    ),
    { sortBy: "timestamp", sortOrder: "desc" },
    actor
  );
}

export function mockGetAuditLogsByActor(
  targetUserId: number,
  actor: AuditActorContext
): AuditLog[] {
  if (
    actor.role === ROLES.EMPLOYEE &&
    (actor.userId === null || targetUserId !== actor.userId)
  ) {
    throw new ApiClientError({
      message: "Employees can only inspect audit activity for their own account.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  if (actor.role !== ROLES.SUPER_ADMIN) {
    const targetUser = getMockUsersSnapshot().find(
      (u) => u.id === targetUserId
    );
    if (targetUser && targetUser.organizationId !== actor.organizationId) {
      throw new ApiClientError({
        message: "Target user is outside your organization.",
        statusCode: 404,
        code: "USER_NOT_FOUND",
      });
    }
  }

  return applyAuditFilters(
    getMockAuditLogsSnapshot(),
    { actorUserId: targetUserId, sortBy: "timestamp", sortOrder: "desc" },
    actor
  );
}

export function mockGetAuditMetrics(
  actor: AuditActorContext,
  referenceDate: string = toUtcDateString(new Date())
): AuditMetrics {
  const visible = applyAuditFilters(
    getMockAuditLogsSnapshot(),
    { sortBy: "timestamp", sortOrder: "desc" },
    actor
  );

  const eventsToday = visible.filter(
    (l) => extractUtcDateOnly(l.timestamp) === referenceDate
  ).length;

  const highSeverityEvents = visible.filter(
    (l) => l.severity === "HIGH" || l.severity === "CRITICAL"
  ).length;

  const failedAuthAttempts = visible.filter(
    (l) => l.action === "LOGIN_FAILED"
  ).length;

  const byCategory = ALL_CATEGORIES.map((category) => ({
    category,
    label: AUDIT_CATEGORY_LABELS[category],
    count: visible.filter((l) => l.category === category).length,
  })).filter((c) => c.count > 0);

  const bySeverity = ALL_SEVERITIES.map((severity) => ({
    severity,
    label: AUDIT_SEVERITY_LABELS[severity],
    count: visible.filter((l) => l.severity === severity).length,
  }));

  const dayBuckets: string[] = [];
  for (let i = 6; i >= 0; i--) {
    dayBuckets.push(addUtcDays(referenceDate, -i));
  }
  const byDay = dayBuckets.map((dateStr) => ({
    date: dateStr,
    label: dateStr.slice(5),
    count: visible.filter((l) => extractUtcDateOnly(l.timestamp) === dateStr)
      .length,
  }));

  const recentAdminEvents = visible
    .filter(
      (l) =>
        l.category === "ORGANIZATION" ||
        l.category === "USER_MANAGEMENT" ||
        l.category === "WORKFLOW" ||
        l.category === "SLA" ||
        l.category === "ESCALATION" ||
        l.category === "SYSTEM"
    )
    .slice(0, 5);

  return {
    totalEvents: visible.length,
    eventsToday,
    highSeverityEvents,
    failedAuthAttempts,
    byCategory,
    bySeverity,
    byDay,
    recentAdminEvents,
    isSimulated: true,
  };
}

export function mockExportAuditLogs(
  params: AuditListParams,
  actor: AuditActorContext
): { filename: string; rowCount: number; csvContent: string; title: string } {
  const rows = applyAuditFilters(getMockAuditLogsSnapshot(), params, actor);
  const dateSlug = toUtcDateString(new Date());

  const headers = [
    "Audit ID",
    "Timestamp (UTC)",
    "Organization",
    "Actor",
    "Actor Role",
    "Action",
    "Category",
    "Entity Type",
    "Entity Name",
    "Severity",
    "Source",
    "Description",
    "Correlation ID",
  ];

  const csvRows = rows.map((log) => [
    log.id,
    log.timestamp,
    log.organizationName ?? "Platform",
    log.actor.displayName,
    log.actor.role,
    AUDIT_ACTION_LABELS[log.action],
    AUDIT_CATEGORY_LABELS[log.category],
    AUDIT_ENTITY_TYPE_LABELS[log.entityType],
    log.entityDisplayName,
    AUDIT_SEVERITY_LABELS[log.severity],
    log.source,
    log.description,
    log.correlationId ?? "",
  ]);

  return {
    title: "CloudFlow Audit Logs Export (Mock Audit Data)",
    filename: `cloudflow-audit-logs-mock-${dateSlug}.csv`,
    rowCount: rows.length,
    csvContent: buildCsvContent(headers, csvRows),
  };
}
