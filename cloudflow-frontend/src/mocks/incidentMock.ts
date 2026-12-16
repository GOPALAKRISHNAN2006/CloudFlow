import { ApiClientError } from "@/api/client";
import { recordAuditEvent } from "@/mocks/auditEvents";
import { generateMockNotification } from "@/mocks/notificationMock";
import { canViewProject, getMockProjectsSnapshot } from "@/mocks/projectMock";
import { getMockTasksSnapshot } from "@/mocks/taskMock";
import { getMockTeamsSnapshot } from "@/mocks/teamMock";
import { getMockUsersSnapshot } from "@/mocks/userMock";
import {
  INCIDENT_ALLOWED_TRANSITIONS,
  INCIDENT_CATEGORIES,
  INCIDENT_SEVERITY_LABELS,
  INCIDENT_STATUS_LABELS,
  type AssignIncidentPayload,
  type CreateIncidentPayload,
  type Incident,
  type IncidentActivity,
  type IncidentActorContext,
  type IncidentComment,
  type IncidentListParams,
  type IncidentMetrics,
  type IncidentPriority,
  type IncidentSeverity,
  type IncidentStatus,
  type UpdateIncidentPayload,
  type UpdateIncidentStatusPayload,
} from "@/types/incident.types";
import type { PaginatedResult } from "@/types/organization.types";
import { ROLES } from "@/types/roles";

const SEVERITY_RANK: Record<IncidentSeverity, number> = {
  SEV1: 4,
  SEV2: 3,
  SEV3: 2,
  SEV4: 1,
};

const PRIORITY_RANK: Record<IncidentPriority, number> = {
  P1: 4,
  P2: 3,
  P3: 2,
  P4: 1,
};

const STATUS_RANK: Record<IncidentStatus, number> = {
  OPEN: 1,
  ACKNOWLEDGED: 2,
  INVESTIGATING: 3,
  MITIGATED: 4,
  RESOLVED: 5,
  CLOSED: 6,
};

const SEED_INCIDENTS: Incident[] = [
  {
    id: 1,
    incidentNumber: "INC-2026-0001",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    title: "Checkout API read-replica lag spike",
    description:
      "Amazon RDS read replica latency climbed above 900ms causing intermittent checkout confirmation timeouts.",
    severity: "SEV1",
    priority: "P1",
    status: "INVESTIGATING",
    category: "Database",
    reporterId: 3,
    reporterName: "Rohan Kapoor",
    assigneeId: 3,
    assigneeName: "Rohan Kapoor",
    assigneeEmail: "rohan.kapoor@acmecloud.io",
    teamId: 2,
    teamName: "Checkout SRE",
    projectId: 2,
    projectKey: "PAY-FAIL",
    projectName: "Checkout Failover Engine",
    relatedTaskId: 3,
    relatedTaskKey: "PAY-087",
    createdAt: "2026-06-15T08:15:00Z",
    updatedAt: "2026-06-15T09:05:00Z",
    acknowledgedAt: "2026-06-15T08:23:00Z",
    resolvedAt: null,
    closedAt: null,
    dueAt: "2026-06-15T12:15:00Z",
    resolutionSummary: null,
    attachments: [
      {
        id: "att-1",
        fileName: "rds-replica-lag-trace.json",
        contentType: "application/json",
        sizeBytes: 42180,
        uploadedBy: "Rohan Kapoor",
        uploadedAt: "2026-06-15T08:30:00Z",
      },
    ],
  },
  {
    id: 2,
    incidentNumber: "INC-2026-0002",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    title: "Elevated JWT verification latency in EU cluster",
    description:
      "ALB edge targets in eu-west-1 reported 5xx bursts during peak login token rotation.",
    severity: "SEV2",
    priority: "P2",
    status: "MITIGATED",
    category: "Application",
    reporterId: 2,
    reporterName: "Priya Nair",
    assigneeId: 4,
    assigneeName: "Riya Sharma",
    assigneeEmail: "riya.sharma@acmecloud.io",
    teamId: 1,
    teamName: "Platform Engineering",
    projectId: 1,
    projectKey: "CORE-API",
    projectName: "Core API Gateway v3",
    relatedTaskId: 1,
    relatedTaskKey: "CORE-142",
    createdAt: "2026-06-14T14:00:00Z",
    updatedAt: "2026-06-14T16:40:00Z",
    acknowledgedAt: "2026-06-14T14:18:00Z",
    resolvedAt: null,
    closedAt: null,
    dueAt: "2026-06-14T22:00:00Z",
    resolutionSummary: null,
  },
  {
    id: 3,
    incidentNumber: "INC-2026-0003",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    title: "Unassigned webhook retry dead-letter backlog",
    description:
      "SQS DLQ message depth exceeded 2,500 events after third-party payment callback outage.",
    severity: "SEV2",
    priority: "P2",
    status: "OPEN",
    category: "Infrastructure",
    reporterId: 5,
    reporterName: "Sneha Verma",
    assigneeId: null,
    assigneeName: null,
    assigneeEmail: null,
    teamId: 2,
    teamName: "Checkout SRE",
    projectId: 2,
    projectKey: "PAY-FAIL",
    projectName: "Checkout Failover Engine",
    relatedTaskId: null,
    relatedTaskKey: null,
    createdAt: "2026-06-15T10:10:00Z",
    updatedAt: "2026-06-15T10:10:00Z",
    acknowledgedAt: null,
    resolvedAt: null,
    closedAt: null,
    dueAt: "2026-06-15T18:10:00Z",
    resolutionSummary: null,
  },
  {
    id: 4,
    incidentNumber: "INC-2026-0004",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    title: "Suspicious IAM role assumption attempt from legacy CI key",
    description:
      "CloudTrail flagged repeated unauthorized AssumeRole calls from an expired build runner credential.",
    severity: "SEV1",
    priority: "P1",
    status: "ACKNOWLEDGED",
    category: "Security",
    reporterId: 1,
    reporterName: "Aarav Mehta",
    assigneeId: 2,
    assigneeName: "Priya Nair",
    assigneeEmail: "priya.nair@acmecloud.io",
    teamId: 3,
    teamName: "Security Ops",
    projectId: 3,
    projectKey: "IAM-ZERO",
    projectName: "Zero-Trust RBAC Rollout",
    relatedTaskId: null,
    relatedTaskKey: null,
    createdAt: "2026-06-15T07:00:00Z",
    updatedAt: "2026-06-15T07:12:00Z",
    acknowledgedAt: "2026-06-15T07:10:00Z",
    resolvedAt: null,
    closedAt: null,
    dueAt: "2026-06-15T11:00:00Z",
    resolutionSummary: null,
  },
  {
    id: 5,
    incidentNumber: "INC-2026-0005",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    title: "ECS Fargate container rolling deployment health-check timeout",
    description:
      "Blue/green deployment paused at 40% traffic shift due to slow /health/ready response.",
    severity: "SEV3",
    priority: "P3",
    status: "RESOLVED",
    category: "Deployment",
    reporterId: 4,
    reporterName: "Riya Sharma",
    assigneeId: 2,
    assigneeName: "Priya Nair",
    assigneeEmail: "priya.nair@acmecloud.io",
    teamId: 1,
    teamName: "Platform Engineering",
    projectId: 1,
    projectKey: "CORE-API",
    projectName: "Core API Gateway v3",
    relatedTaskId: 2,
    relatedTaskKey: "CORE-145",
    createdAt: "2026-06-12T09:00:00Z",
    updatedAt: "2026-06-12T13:20:00Z",
    acknowledgedAt: "2026-06-12T09:20:00Z",
    resolvedAt: "2026-06-12T13:20:00Z",
    closedAt: null,
    dueAt: "2026-06-13T09:00:00Z",
    resolutionSummary:
      "Pre-warmed SQLAlchemy pool connections during container startup and tuned ALB grace period to 30s.",
  },
  {
    id: 6,
    incidentNumber: "INC-2026-0006",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    title: "NAT Gateway intermittent packet drops on outbound S3 sync",
    description:
      "Scheduled archive jobs experienced transient TLS reset errors on private subnet NAT gateway.",
    severity: "SEV4",
    priority: "P4",
    status: "CLOSED",
    category: "Network",
    reporterId: 1,
    reporterName: "Aarav Mehta",
    assigneeId: 1,
    assigneeName: "Aarav Mehta",
    assigneeEmail: "aarav.mehta@acmecloud.io",
    teamId: 1,
    teamName: "Platform Engineering",
    projectId: 6,
    projectKey: "SOC2-ARC",
    projectName: "Compliance Evidence Archive",
    relatedTaskId: null,
    relatedTaskKey: null,
    createdAt: "2026-06-01T10:00:00Z",
    updatedAt: "2026-06-02T11:30:00Z",
    acknowledgedAt: "2026-06-01T10:45:00Z",
    resolvedAt: "2026-06-01T16:00:00Z",
    closedAt: "2026-06-02T11:30:00Z",
    dueAt: "2026-06-04T10:00:00Z",
    resolutionSummary:
      "Enabled S3 VPC Gateway Endpoint bypassing NAT gateway for internal artifact transfers.",
  },
  {
    id: 7,
    incidentNumber: "INC-2026-0007",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    title: "CloudWatch custom metric stream delayed by quota ceiling",
    description:
      "SLA latency metrics dropped for 12 minutes due to PutMetricData throttling.",
    severity: "SEV3",
    priority: "P3",
    status: "OPEN",
    category: "Other",
    reporterId: 4,
    reporterName: "Riya Sharma",
    assigneeId: null,
    assigneeName: null,
    assigneeEmail: null,
    teamId: 1,
    teamName: "Platform Engineering",
    projectId: 4,
    projectKey: "OBS-SLA",
    projectName: "CloudWatch SLA Pipeline",
    relatedTaskId: 4,
    relatedTaskKey: "OBS-318",
    createdAt: "2026-06-15T06:30:00Z",
    updatedAt: "2026-06-15T06:30:00Z",
    acknowledgedAt: null,
    resolvedAt: null,
    closedAt: null,
    dueAt: "2026-06-16T06:30:00Z",
    resolutionSummary: null,
  },
  {
    id: 8,
    incidentNumber: "INC-2026-0008",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    title: "Aurora partition job lock contention on audit_events",
    description:
      "Monthly DDL maintenance briefly delayed write transactions by 1.8 seconds.",
    severity: "SEV3",
    priority: "P3",
    status: "RESOLVED",
    category: "Database",
    reporterId: 2,
    reporterName: "Priya Nair",
    assigneeId: 4,
    assigneeName: "Riya Sharma",
    assigneeEmail: "riya.sharma@acmecloud.io",
    teamId: 1,
    teamName: "Platform Engineering",
    projectId: 5,
    projectKey: "RDS-MIG",
    projectName: "Aurora MySQL Partitioning",
    relatedTaskId: 5,
    relatedTaskKey: "RDS-204",
    createdAt: "2026-06-09T03:00:00Z",
    updatedAt: "2026-06-09T05:15:00Z",
    acknowledgedAt: "2026-06-09T03:15:00Z",
    resolvedAt: "2026-06-09T05:15:00Z",
    closedAt: null,
    dueAt: "2026-06-10T03:00:00Z",
    resolutionSummary:
      "Rescheduled partition pre-allocation to off-peak 02:00 UTC maintenance window with lock_wait_timeout.",
  },
  {
    id: 9,
    incidentNumber: "INC-2026-0009",
    organizationId: 2,
    organizationName: "Northstar Systems",
    title: "Edge collector shard 4 memory saturation alert",
    description:
      "Northstar telemetry ingestion pod exceeded 92% memory ceiling under burst traffic.",
    severity: "SEV1",
    priority: "P1",
    status: "INVESTIGATING",
    category: "Infrastructure",
    reporterId: 7,
    reporterName: "Elena Vance",
    assigneeId: 8,
    assigneeName: "Marcus Cole",
    assigneeEmail: "marcus@northstar.dev",
    teamId: 4,
    teamName: "Core Telemetry",
    projectId: 7,
    projectKey: "NS-TELEM",
    projectName: "Edge Telemetry Collector",
    relatedTaskId: 7,
    relatedTaskKey: "NS-412",
    createdAt: "2026-06-15T09:00:00Z",
    updatedAt: "2026-06-15T09:30:00Z",
    acknowledgedAt: "2026-06-15T09:08:00Z",
    resolvedAt: null,
    closedAt: null,
    dueAt: "2026-06-15T13:00:00Z",
    resolutionSummary: null,
  },
  {
    id: 10,
    incidentNumber: "INC-2026-0010",
    organizationId: 2,
    organizationName: "Northstar Systems",
    title: "PagerDuty SQS FIFO deduplication drop",
    description:
      "Rapid multi-region alerts collapsed duplicate payload hashes aggressively.",
    severity: "SEV2",
    priority: "P2",
    status: "OPEN",
    category: "Application",
    reporterId: 8,
    reporterName: "Marcus Cole",
    assigneeId: null,
    assigneeName: null,
    assigneeEmail: null,
    teamId: 4,
    teamName: "Core Telemetry",
    projectId: 8,
    projectKey: "NS-ALERT",
    projectName: "SQS Escalation Bridge",
    relatedTaskId: null,
    relatedTaskKey: null,
    createdAt: "2026-06-15T11:00:00Z",
    updatedAt: "2026-06-15T11:00:00Z",
    acknowledgedAt: null,
    resolvedAt: null,
    closedAt: null,
    dueAt: "2026-06-15T19:00:00Z",
    resolutionSummary: null,
  },
  {
    id: 11,
    incidentNumber: "INC-2026-0011",
    organizationId: 2,
    organizationName: "Northstar Systems",
    title: "TLS certificate renewal drift on telemetry ingress",
    description:
      "Staging ingress endpoint missed automated ACM certificate sync check.",
    severity: "SEV4",
    priority: "P4",
    status: "CLOSED",
    category: "Security",
    reporterId: 7,
    reporterName: "Elena Vance",
    assigneeId: 7,
    assigneeName: "Elena Vance",
    assigneeEmail: "elena@northstar.dev",
    teamId: 4,
    teamName: "Core Telemetry",
    projectId: 7,
    projectKey: "NS-TELEM",
    projectName: "Edge Telemetry Collector",
    relatedTaskId: null,
    relatedTaskKey: null,
    createdAt: "2026-06-05T12:00:00Z",
    updatedAt: "2026-06-06T09:00:00Z",
    acknowledgedAt: "2026-06-05T12:40:00Z",
    resolvedAt: "2026-06-05T15:30:00Z",
    closedAt: "2026-06-06T09:00:00Z",
    dueAt: "2026-06-08T12:00:00Z",
    resolutionSummary: "Renewed ACM DNS validation CNAME and verified ingress reload.",
  },
];

const SEED_COMMENTS: IncidentComment[] = [
  {
    id: "icmt-1",
    incidentId: 1,
    authorId: 3,
    authorName: "Rohan Kapoor",
    authorRole: ROLES.MANAGER,
    content: "Read replica CPU spiked after batch report query; scaling replica tier now.",
    createdAt: "2026-06-15T08:45:00Z",
  },
  {
    id: "icmt-2",
    incidentId: 2,
    authorId: 4,
    authorName: "Riya Sharma",
    authorRole: ROLES.EMPLOYEE,
    content: "Enabled JWKS in-memory cache; p99 latency dropped back under 45ms.",
    createdAt: "2026-06-14T16:35:00Z",
  },
];

const SEED_ACTIVITIES: IncidentActivity[] = [
  {
    id: "iact-1",
    incidentId: 1,
    actorId: 3,
    actorName: "Rohan Kapoor",
    actionType: "CREATED",
    description: "Reported INC-2026-0001 (SEV1 – Critical / P1).",
    timestamp: "2026-06-15T08:15:00Z",
  },
  {
    id: "iact-2",
    incidentId: 1,
    actorId: 3,
    actorName: "Rohan Kapoor",
    actionType: "STATUS_CHANGED",
    description: "Transitioned INC-2026-0001 from ACKNOWLEDGED to INVESTIGATING.",
    timestamp: "2026-06-15T09:05:00Z",
  },
  {
    id: "iact-3",
    incidentId: 5,
    actorId: 2,
    actorName: "Priya Nair",
    actionType: "RESOLVED",
    description: "Resolved INC-2026-0005 with documented pool warm-up fix.",
    timestamp: "2026-06-12T13:20:00Z",
  },
];

function cloneIncident(incident: Incident): Incident {
  return {
    ...incident,
    attachments: incident.attachments?.map((a) => ({ ...a })),
  };
}

let incidentsStore: Incident[] = SEED_INCIDENTS.map(cloneIncident);
let commentsStore: IncidentComment[] = SEED_COMMENTS.map((c) => ({ ...c }));
let activitiesStore: IncidentActivity[] = SEED_ACTIVITIES.map((a) => ({ ...a }));
let nextIncidentId = 12;

export function resetIncidentMocks(): void {
  incidentsStore = SEED_INCIDENTS.map(cloneIncident);
  commentsStore = SEED_COMMENTS.map((c) => ({ ...c }));
  activitiesStore = SEED_ACTIVITIES.map((a) => ({ ...a }));
  nextIncidentId = 12;
}

export function getMockIncidentsSnapshot(): Incident[] {
  return incidentsStore.map(cloneIncident);
}

export function updateMockIncidentSlaPolicyRef(
  incidentId: number,
  slaPolicyId: number | null
): void {
  const nowIso = new Date().toISOString();
  incidentsStore = incidentsStore.map((inc) =>
    inc.id === incidentId ? { ...inc, slaPolicyId, updatedAt: nowIso } : inc
  );
}

export function canCreateIncident(actor: IncidentActorContext): boolean {
  return (
    actor.organizationId !== null &&
    (actor.role === ROLES.ORG_ADMIN ||
      actor.role === ROLES.MANAGER ||
      actor.role === ROLES.EMPLOYEE)
  );
}

export function canViewIncident(
  incident: Incident,
  actor: IncidentActorContext
): boolean {
  if (actor.role === ROLES.SUPER_ADMIN) return true;
  if (
    actor.organizationId === null ||
    incident.organizationId !== actor.organizationId
  ) {
    return false;
  }
  if (actor.role === ROLES.ORG_ADMIN) return true;

  const teams = getMockTeamsSnapshot();
  const leadsTeam = Boolean(
    actor.userId !== null &&
      teams.some((t) => t.id === incident.teamId && t.managerId === actor.userId)
  );
  const isReporterOrAssignee =
    actor.userId !== null &&
    (incident.reporterId === actor.userId ||
      incident.assigneeId === actor.userId);

  if (actor.role === ROLES.MANAGER) {
    if (leadsTeam || isReporterOrAssignee) return true;
    if (incident.projectId !== null) {
      const proj = getMockProjectsSnapshot().find(
        (p) => p.id === incident.projectId
      );
      if (proj) {
        return canViewProject(proj, {
          userId: actor.userId,
          role: actor.role,
          organizationId: actor.organizationId,
        });
      }
    }
    return false;
  }

  if (actor.role === ROLES.EMPLOYEE) {
    if (isReporterOrAssignee) return true;
    if (incident.projectId !== null) {
      const proj = getMockProjectsSnapshot().find(
        (p) => p.id === incident.projectId
      );
      if (proj) {
        return canViewProject(proj, {
          userId: actor.userId,
          role: actor.role,
          organizationId: actor.organizationId,
        });
      }
    }
    return false;
  }

  return false;
}

function isManagerAuthorizedForIncident(
  incident: Incident,
  actor: IncidentActorContext
): boolean {
  if (actor.role !== ROLES.MANAGER || actor.userId === null) return false;
  if (incident.organizationId !== actor.organizationId) return false;
  const leadsTeam = getMockTeamsSnapshot().some(
    (t) => t.id === incident.teamId && t.managerId === actor.userId
  );
  return (
    leadsTeam ||
    incident.reporterId === actor.userId ||
    incident.assigneeId === actor.userId
  );
}

export function canEditIncident(
  incident: Incident,
  actor: IncidentActorContext
): boolean {
  if (actor.role === ROLES.SUPER_ADMIN) return false;
  if (
    actor.organizationId === null ||
    incident.organizationId !== actor.organizationId
  ) {
    return false;
  }
  if (actor.role === ROLES.ORG_ADMIN) return true;
  if (actor.role === ROLES.MANAGER) {
    return isManagerAuthorizedForIncident(incident, actor);
  }
  if (actor.role === ROLES.EMPLOYEE) {
    return (
      actor.userId !== null &&
      incident.reporterId === actor.userId &&
      incident.status !== "CLOSED"
    );
  }
  return false;
}

export function canAssignIncident(
  incident: Incident,
  actor: IncidentActorContext
): boolean {
  if (actor.role === ROLES.SUPER_ADMIN || actor.role === ROLES.EMPLOYEE) {
    return false;
  }
  if (
    actor.organizationId === null ||
    incident.organizationId !== actor.organizationId
  ) {
    return false;
  }
  if (actor.role === ROLES.ORG_ADMIN) return true;
  return isManagerAuthorizedForIncident(incident, actor);
}

export function canExecuteIncidentTransition(
  incident: Incident,
  targetStatus: IncidentStatus,
  actor: IncidentActorContext
): boolean {
  if (actor.role === ROLES.SUPER_ADMIN) return false;
  if (
    actor.organizationId === null ||
    incident.organizationId !== actor.organizationId
  ) {
    return false;
  }
  if (actor.role === ROLES.ORG_ADMIN) return true;

  if (actor.role === ROLES.MANAGER) {
    if (targetStatus === "CLOSED" || incident.status === "CLOSED") {
      return isManagerAuthorizedForIncident(incident, actor);
    }
    return canViewIncident(incident, actor);
  }

  if (actor.role === ROLES.EMPLOYEE) {
    if (!canViewIncident(incident, actor)) return false;
    // Employees cannot resolve, close, or reopen closed/resolved incidents.
    if (
      targetStatus === "RESOLVED" ||
      targetStatus === "CLOSED" ||
      incident.status === "RESOLVED" ||
      incident.status === "CLOSED"
    ) {
      return false;
    }
    return true;
  }

  return false;
}

export function canCommentOnIncident(
  incident: Incident,
  actor: IncidentActorContext
): boolean {
  if (actor.role === ROLES.SUPER_ADMIN) return false;
  return canViewIncident(incident, actor);
}

function getIncidentOrThrow(id: number): Incident {
  const found = incidentsStore.find((inc) => inc.id === id);
  if (!found) {
    throw new ApiClientError({
      message: "Incident not found.",
      statusCode: 404,
      code: "INCIDENT_NOT_FOUND",
    });
  }
  return found;
}

function assertIncidentViewScope(
  incident: Incident,
  actor: IncidentActorContext
): void {
  if (!canViewIncident(incident, actor)) {
    throw new ApiClientError({
      message: "Incident not found or outside your authorized workspace scope.",
      statusCode: 404,
      code: "INCIDENT_NOT_FOUND",
    });
  }
}

function recordActivity(
  incidentId: number,
  actor: IncidentActorContext,
  actionType: IncidentActivity["actionType"],
  description: string
): void {
  const entry: IncidentActivity = {
    id: `iact-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    incidentId,
    actorId: actor.userId,
    actorName: actor.fullName ?? "Workspace Member",
    actionType,
    description,
    timestamp: new Date().toISOString(),
  };
  activitiesStore = [entry, ...activitiesStore];
}

function validateIncidentRelations(
  organizationId: number,
  assigneeId: number | null,
  teamId: number,
  projectId: number | null,
  relatedTaskId: number | null
) {
  const users = getMockUsersSnapshot();
  const teams = getMockTeamsSnapshot();
  const projects = getMockProjectsSnapshot();
  const tasks = getMockTasksSnapshot();

  const team = teams.find((t) => t.id === teamId);
  if (!team || team.organizationId !== organizationId) {
    throw new ApiClientError({
      message: "Assigned team must belong to the incident's organization.",
      statusCode: 400,
      code: "CROSS_ORG_TEAM",
    });
  }

  let assignee: (typeof users)[number] | null = null;
  if (assigneeId !== null) {
    const foundUser = users.find((u) => u.id === assigneeId);
    if (!foundUser || foundUser.organizationId !== organizationId) {
      throw new ApiClientError({
        message: "Assigned user must belong to the incident's organization.",
        statusCode: 400,
        code: "CROSS_ORG_ASSIGNEE",
      });
    }
    assignee = foundUser;
  }

  let project: (typeof projects)[number] | null = null;
  if (projectId !== null) {
    const foundProject = projects.find((p) => p.id === projectId);
    if (!foundProject || foundProject.organizationId !== organizationId) {
      throw new ApiClientError({
        message: "Linked project must belong to the incident's organization.",
        statusCode: 400,
        code: "CROSS_ORG_PROJECT",
      });
    }
    project = foundProject;
  }

  let task: (typeof tasks)[number] | null = null;
  if (relatedTaskId !== null) {
    const foundTask = tasks.find((t) => t.id === relatedTaskId);
    if (!foundTask || foundTask.organizationId !== organizationId) {
      throw new ApiClientError({
        message: "Linked task must belong to the incident's organization.",
        statusCode: 400,
        code: "CROSS_ORG_TASK",
      });
    }
    if (project && foundTask.projectId !== project.id) {
      throw new ApiClientError({
        message: "Linked task must belong to the selected project.",
        statusCode: 400,
        code: "TASK_PROJECT_MISMATCH",
      });
    }
    task = foundTask;
  }

  return { team, assignee, project, task };
}

export function mockListIncidents(
  params: IncidentListParams,
  actor: IncidentActorContext
): PaginatedResult<Incident> {
  if (actor.role !== ROLES.SUPER_ADMIN && actor.organizationId === null) {
    return {
      items: [],
      total: 0,
      page: 1,
      pageSize: params.pageSize ?? 6,
      totalPages: 1,
    };
  }

  const search = (params.search ?? "").trim().toLowerCase();
  const severity = params.severity ?? "all";
  const priority = params.priority ?? "all";
  const status = params.status ?? "all";
  const category = params.category ?? "all";
  const assignee = params.assigneeId ?? "all";
  const project = params.projectId ?? "all";
  const sortBy = params.sortBy ?? "createdAt";
  const sortOrder = params.sortOrder ?? "desc";
  const pageSize = Math.max(1, params.pageSize ?? 6);

  const filtered = incidentsStore.filter((inc) => {
    if (!canViewIncident(inc, actor)) return false;
    if (severity !== "all" && inc.severity !== severity) return false;
    if (priority !== "all" && inc.priority !== priority) return false;
    if (status !== "all" && inc.status !== status) return false;
    if (category !== "all" && inc.category !== category) return false;
    if (assignee === "unassigned" && inc.assigneeId !== null) return false;
    if (
      assignee !== "all" &&
      assignee !== "unassigned" &&
      inc.assigneeId !== assignee
    ) {
      return false;
    }
    if (project !== "all" && inc.projectId !== project) return false;
    if (
      search &&
      !inc.title.toLowerCase().includes(search) &&
      !inc.incidentNumber.toLowerCase().includes(search)
    ) {
      return false;
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    let cmp = 0;
    switch (sortBy) {
      case "severity":
        cmp = SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
        break;
      case "priority":
        cmp = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
        break;
      case "status":
        cmp = STATUS_RANK[a.status] - STATUS_RANK[b.status];
        break;
      case "updatedAt":
        cmp = a.updatedAt.localeCompare(b.updatedAt);
        break;
      case "createdAt":
      default:
        cmp = a.createdAt.localeCompare(b.createdAt);
        break;
    }
    return sortOrder === "asc" ? cmp : -cmp;
  });

  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, params.page ?? 1), totalPages);
  const start = (page - 1) * pageSize;

  return {
    items: sorted.slice(start, start + pageSize).map(cloneIncident),
    total,
    page,
    pageSize,
    totalPages,
  };
}

export function mockGetIncidentById(
  id: number,
  actor: IncidentActorContext
): Incident {
  const found = getIncidentOrThrow(id);
  assertIncidentViewScope(found, actor);
  return cloneIncident(found);
}

export function mockCreateIncident(
  payload: CreateIncidentPayload,
  actor: IncidentActorContext
): Incident {
  if (!canCreateIncident(actor) || actor.organizationId === null || actor.userId === null) {
    throw new ApiClientError({
      message: "You do not have permission to report incidents.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  const orgId = actor.organizationId;
  const { team, assignee, project, task } = validateIncidentRelations(
    orgId,
    payload.assigneeId,
    payload.teamId,
    payload.projectId,
    payload.relatedTaskId
  );

  const users = getMockUsersSnapshot();
  const reporter = users.find((u) => u.id === actor.userId);
  const nowIso = new Date().toISOString();
  const id = nextIncidentId++;
  const incidentNumber = `INC-2026-${String(id).padStart(4, "0")}`;

  const created: Incident = {
    id,
    incidentNumber,
    organizationId: orgId,
    organizationName: team.organizationName,
    title: payload.title.trim(),
    description: payload.description.trim(),
    severity: payload.severity,
    priority: payload.priority,
    status: "OPEN",
    category: payload.category,
    reporterId: actor.userId,
    reporterName: reporter?.fullName ?? actor.fullName ?? "Workspace Member",
    assigneeId: assignee?.id ?? null,
    assigneeName: assignee?.fullName ?? null,
    assigneeEmail: assignee?.email ?? null,
    teamId: team.id,
    teamName: team.name,
    projectId: project?.id ?? null,
    projectKey: project?.key ?? null,
    projectName: project?.name ?? null,
    relatedTaskId: task?.id ?? null,
    relatedTaskKey: task?.key ?? null,
    createdAt: nowIso,
    updatedAt: nowIso,
    acknowledgedAt: null,
    resolvedAt: null,
    closedAt: null,
    dueAt: null,
    resolutionSummary: null,
  };

  incidentsStore = [created, ...incidentsStore];
  recordActivity(
    created.id,
    actor,
    "CREATED",
    `Reported ${incidentNumber} (${INCIDENT_SEVERITY_LABELS[created.severity]} / ${created.priority}).`
  );
  recordAuditEvent(
    {
      organizationId: created.organizationId,
      organizationName: created.organizationName,
      action: "CREATED",
      category: "INCIDENT",
      entityType: "INCIDENT",
      entityId: created.id,
      entityDisplayName: `${created.incidentNumber} · ${created.title}`,
      description: `Reported incident ${created.incidentNumber} (${created.severity} / ${created.priority}).`,
      severity: created.severity === "SEV1" ? "CRITICAL" : created.severity === "SEV2" ? "HIGH" : "MEDIUM",
      source: "USER_ACTION",
      changes: [{ field: "status", before: null, after: "OPEN" }],
      metadata: {
        incidentId: created.id,
        projectId: created.projectId,
        teamId: created.teamId,
        incidentSeverity: created.severity,
      },
    },
    {
      userId: actor.userId,
      role: actor.role,
      organizationId: actor.organizationId,
      fullName: created.reporterName,
    }
  );
  const recipientUserId = created.assigneeId ?? team.managerId;
  if (recipientUserId !== null) {
    generateMockNotification({
      organizationId: created.organizationId,
      recipientUserId,
      actorUserId: actor.userId,
      actorName: created.reporterName,
      title: `New ${created.severity} incident: ${created.incidentNumber}`,
      message: `${created.reporterName} reported "${created.title}".`,
      type: "INCIDENT_CREATED",
      category: "INCIDENT",
      priority:
        created.severity === "SEV1"
          ? "URGENT"
          : created.severity === "SEV2"
            ? "HIGH"
            : "NORMAL",
      relatedEntityType: "INCIDENT",
      relatedEntityId: created.id,
      actionUrl: `/incidents/${created.id}`,
      dedupeKey: `inc-created-${created.id}-${recipientUserId}`,
    });
  }
  return cloneIncident(created);
}

export function mockUpdateIncident(
  id: number,
  payload: UpdateIncidentPayload,
  actor: IncidentActorContext
): Incident {
  const existing = getIncidentOrThrow(id);
  assertIncidentViewScope(existing, actor);
  if (!canEditIncident(existing, actor)) {
    throw new ApiClientError({
      message: "You do not have permission to edit this incident.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  const { team, assignee, project, task } = validateIncidentRelations(
    existing.organizationId,
    payload.assigneeId,
    payload.teamId,
    payload.projectId,
    payload.relatedTaskId
  );

  const nowIso = new Date().toISOString();
  const updated: Incident = {
    ...existing,
    title: payload.title.trim(),
    description: payload.description.trim(),
    severity: payload.severity,
    priority: payload.priority,
    category: payload.category,
    assigneeId: assignee?.id ?? null,
    assigneeName: assignee?.fullName ?? null,
    assigneeEmail: assignee?.email ?? null,
    teamId: team.id,
    teamName: team.name,
    projectId: project?.id ?? null,
    projectKey: project?.key ?? null,
    projectName: project?.name ?? null,
    relatedTaskId: task?.id ?? null,
    relatedTaskKey: task?.key ?? null,
    updatedAt: nowIso,
  };

  incidentsStore = incidentsStore.map((inc) => (inc.id === id ? updated : inc));

  if (existing.severity !== updated.severity || existing.priority !== updated.priority) {
    recordActivity(
      id,
      actor,
      "UPDATED",
      `Updated severity/priority to ${updated.severity} / ${updated.priority}.`
    );
  } else {
    recordActivity(id, actor, "UPDATED", `Updated incident details for ${existing.incidentNumber}.`);
  }

  const actorName =
    getMockUsersSnapshot().find((u) => u.id === actor.userId)?.fullName ??
    actor.fullName ??
    "Workspace Responder";
  recordAuditEvent(
    {
      organizationId: updated.organizationId,
      organizationName: updated.organizationName,
      action: "UPDATED",
      category: "INCIDENT",
      entityType: "INCIDENT",
      entityId: updated.id,
      entityDisplayName: `${updated.incidentNumber} · ${updated.title}`,
      description:
        existing.severity !== updated.severity
          ? `Changed ${updated.incidentNumber} severity from ${existing.severity} to ${updated.severity}.`
          : `Updated details on ${updated.incidentNumber}.`,
      severity:
        updated.severity === "SEV1" || existing.severity !== updated.severity
          ? "HIGH"
          : "MEDIUM",
      source: "USER_ACTION",
      changes: [
        ...(existing.severity !== updated.severity
          ? [{ field: "severity", before: existing.severity, after: updated.severity }]
          : []),
        ...(existing.priority !== updated.priority
          ? [{ field: "priority", before: existing.priority, after: updated.priority }]
          : []),
      ],
      metadata: {
        incidentId: updated.id,
        projectId: updated.projectId,
        teamId: updated.teamId,
      },
    },
    {
      userId: actor.userId,
      role: actor.role,
      organizationId: actor.organizationId,
      fullName: actorName,
    }
  );

  return cloneIncident(updated);
}

export function mockAssignIncident(
  id: number,
  payload: AssignIncidentPayload,
  actor: IncidentActorContext
): Incident {
  const existing = getIncidentOrThrow(id);
  assertIncidentViewScope(existing, actor);
  if (!canAssignIncident(existing, actor)) {
    throw new ApiClientError({
      message: "You do not have permission to assign this incident.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  const { team, assignee } = validateIncidentRelations(
    existing.organizationId,
    payload.assigneeId,
    payload.teamId,
    existing.projectId,
    existing.relatedTaskId
  );

  const updated: Incident = {
    ...existing,
    assigneeId: assignee?.id ?? null,
    assigneeName: assignee?.fullName ?? null,
    assigneeEmail: assignee?.email ?? null,
    teamId: team.id,
    teamName: team.name,
    updatedAt: new Date().toISOString(),
  };
  incidentsStore = incidentsStore.map((inc) => (inc.id === id ? updated : inc));

  recordActivity(
    id,
    actor,
    "ASSIGNED",
    `Assigned ${existing.incidentNumber} to ${assignee?.fullName ?? "Unassigned"} (${team.name}).`
  );
  const assignerName =
    getMockUsersSnapshot().find((u) => u.id === actor.userId)?.fullName ??
    actor.fullName ??
    "Workspace Manager";
  recordAuditEvent(
    {
      organizationId: updated.organizationId,
      organizationName: updated.organizationName,
      action: "ASSIGNED",
      category: "INCIDENT",
      entityType: "INCIDENT",
      entityId: updated.id,
      entityDisplayName: `${updated.incidentNumber} · ${updated.title}`,
      description: `Assigned ${updated.incidentNumber} to ${assignee?.fullName ?? "Unassigned"} (${team.name}).`,
      severity: "MEDIUM",
      source: "USER_ACTION",
      changes: [
        {
          field: "assigneeName",
          before: existing.assigneeName,
          after: updated.assigneeName,
        },
      ],
      metadata: {
        incidentId: updated.id,
        projectId: updated.projectId,
        teamId: updated.teamId,
      },
    },
    {
      userId: actor.userId,
      role: actor.role,
      organizationId: actor.organizationId,
      fullName: assignerName,
    }
  );
  if (updated.assigneeId !== null && updated.assigneeId !== existing.assigneeId) {
    generateMockNotification({
      organizationId: updated.organizationId,
      recipientUserId: updated.assigneeId,
      actorUserId: actor.userId,
      actorName: actor.fullName ?? "Workspace Manager",
      title: `Incident assigned: ${updated.incidentNumber}`,
      message: `You were assigned "${updated.title}" (${updated.severity} / ${team.name}).`,
      type: "INCIDENT_ASSIGNED",
      category: "INCIDENT",
      priority: updated.severity === "SEV1" ? "URGENT" : "HIGH",
      relatedEntityType: "INCIDENT",
      relatedEntityId: updated.id,
      actionUrl: `/incidents/${updated.id}`,
    });
  }
  return cloneIncident(updated);
}

export function mockUpdateIncidentStatus(
  id: number,
  payload: UpdateIncidentStatusPayload,
  actor: IncidentActorContext
): Incident {
  const existing = getIncidentOrThrow(id);
  assertIncidentViewScope(existing, actor);

  const nextStatus = payload.status;
  if (existing.status === nextStatus) return cloneIncident(existing);

  const allowed = INCIDENT_ALLOWED_TRANSITIONS[existing.status] ?? [];
  if (!allowed.includes(nextStatus)) {
    if (nextStatus === "CLOSED" && existing.status !== "RESOLVED") {
      throw new ApiClientError({
        message: "Cannot close an incident before it is resolved.",
        statusCode: 422,
        code: "CANNOT_CLOSE_UNRESOLVED",
      });
    }
    throw new ApiClientError({
      message: `Invalid incident transition from ${existing.status} to ${nextStatus}.`,
      statusCode: 422,
      code: "INVALID_INCIDENT_TRANSITION",
    });
  }

  if (!canExecuteIncidentTransition(existing, nextStatus, actor)) {
    throw new ApiClientError({
      message: `Your role is not permitted to transition incidents from ${existing.status} to ${nextStatus}.`,
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  const trimmedSummary = (payload.resolutionSummary ?? "").trim();
  if (nextStatus === "RESOLVED" && trimmedSummary.length < 10) {
    throw new ApiClientError({
      message: "A resolution summary (at least 10 characters) is required to resolve an incident.",
      statusCode: 422,
      code: "RESOLUTION_SUMMARY_REQUIRED",
    });
  }

  const nowIso = new Date().toISOString();
  const isReopen =
    (existing.status === "RESOLVED" || existing.status === "CLOSED") &&
    nextStatus === "INVESTIGATING";

  const updated: Incident = {
    ...existing,
    status: nextStatus,
    updatedAt: nowIso,
    acknowledgedAt:
      existing.acknowledgedAt ?? (nextStatus !== "OPEN" ? nowIso : null),
    resolvedAt:
      nextStatus === "RESOLVED"
        ? nowIso
        : isReopen
          ? null
          : existing.resolvedAt,
    closedAt:
      nextStatus === "CLOSED" ? nowIso : isReopen ? null : existing.closedAt,
    resolutionSummary:
      nextStatus === "RESOLVED"
        ? trimmedSummary
        : isReopen
          ? null
          : existing.resolutionSummary,
  };

  incidentsStore = incidentsStore.map((inc) => (inc.id === id ? updated : inc));

  if (nextStatus === "RESOLVED") {
    recordActivity(
      id,
      actor,
      "RESOLVED",
      `Resolved ${existing.incidentNumber}: ${trimmedSummary}`
    );
  } else if (isReopen) {
    recordActivity(
      id,
      actor,
      "REOPENED",
      `Reopened ${existing.incidentNumber} from ${existing.status} to ${nextStatus}.`
    );
  } else {
    recordActivity(
      id,
      actor,
      "STATUS_CHANGED",
      `Transitioned ${existing.incidentNumber} from ${existing.status} to ${nextStatus}.`
    );
  }

  const statusActorName =
    getMockUsersSnapshot().find((u) => u.id === actor.userId)?.fullName ??
    actor.fullName ??
    "Workspace Responder";
  recordAuditEvent(
    {
      organizationId: updated.organizationId,
      organizationName: updated.organizationName,
      action: "STATUS_CHANGED",
      category: "INCIDENT",
      entityType: "INCIDENT",
      entityId: updated.id,
      entityDisplayName: `${updated.incidentNumber} · ${updated.title}`,
      description: `Transitioned ${updated.incidentNumber} from ${existing.status} to ${nextStatus}.`,
      severity: updated.severity === "SEV1" ? "HIGH" : "MEDIUM",
      source: "USER_ACTION",
      changes: [{ field: "status", before: existing.status, after: nextStatus }],
      metadata: {
        incidentId: updated.id,
        projectId: updated.projectId,
        teamId: updated.teamId,
      },
    },
    {
      userId: actor.userId,
      role: actor.role,
      organizationId: actor.organizationId,
      fullName: statusActorName,
    }
  );

  const statusRecipients = new Set<number>([updated.reporterId]);
  if (updated.assigneeId !== null) statusRecipients.add(updated.assigneeId);
  statusRecipients.forEach((recipientUserId) => {
    generateMockNotification({
      organizationId: updated.organizationId,
      recipientUserId,
      actorUserId: actor.userId,
      actorName: actor.fullName ?? "Workspace Responder",
      title:
        nextStatus === "RESOLVED"
          ? `Incident ${updated.incidentNumber} resolved`
          : isReopen
            ? `Incident ${updated.incidentNumber} reopened`
            : `Incident ${updated.incidentNumber} → ${INCIDENT_STATUS_LABELS[nextStatus]}`,
      message:
        nextStatus === "RESOLVED"
          ? `Resolved "${updated.title}": ${trimmedSummary}`
          : `"${updated.title}" transitioned from ${existing.status} to ${nextStatus}.`,
      type:
        nextStatus === "RESOLVED"
          ? "INCIDENT_RESOLVED"
          : "INCIDENT_STATUS_CHANGED",
      category: "INCIDENT",
      priority: updated.severity === "SEV1" ? "HIGH" : "NORMAL",
      relatedEntityType: "INCIDENT",
      relatedEntityId: updated.id,
      actionUrl: `/incidents/${updated.id}`,
    });
  });

  return cloneIncident(updated);
}

export function mockReopenIncident(
  id: number,
  actor: IncidentActorContext
): Incident {
  return mockUpdateIncidentStatus(id, { status: "INVESTIGATING" }, actor);
}

export function mockGetIncidentComments(
  incidentId: number,
  actor: IncidentActorContext
): IncidentComment[] {
  const incident = getIncidentOrThrow(incidentId);
  assertIncidentViewScope(incident, actor);
  return commentsStore
    .filter((c) => c.incidentId === incidentId)
    .map((c) => ({ ...c }));
}

export function mockAddIncidentComment(
  incidentId: number,
  content: string,
  actor: IncidentActorContext
): IncidentComment {
  const incident = getIncidentOrThrow(incidentId);
  assertIncidentViewScope(incident, actor);
  if (!canCommentOnIncident(incident, actor) || actor.userId === null || !actor.role) {
    throw new ApiClientError({
      message: "You do not have permission to comment on this incident.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  const trimmed = content.trim();
  const comment: IncidentComment = {
    id: `icmt-${Date.now()}`,
    incidentId,
    authorId: actor.userId,
    authorName: actor.fullName ?? "Workspace Member",
    authorRole: actor.role,
    content: trimmed,
    createdAt: new Date().toISOString(),
  };

  commentsStore = [...commentsStore, comment];
  recordActivity(
    incidentId,
    actor,
    "COMMENTED",
    `Added comment on ${incident.incidentNumber}.`
  );
  return { ...comment };
}

export function mockGetIncidentActivity(
  incidentId: number,
  actor: IncidentActorContext
): IncidentActivity[] {
  const incident = getIncidentOrThrow(incidentId);
  assertIncidentViewScope(incident, actor);
  return activitiesStore
    .filter((a) => a.incidentId === incidentId)
    .map((a) => ({ ...a }));
}

export function mockGetIncidentMetrics(
  actor: IncidentActorContext
): IncidentMetrics {
  const visible = incidentsStore.filter((inc) => canViewIncident(inc, actor));

  const severities: IncidentSeverity[] = ["SEV1", "SEV2", "SEV3", "SEV4"];
  const statuses: IncidentStatus[] = [
    "OPEN",
    "ACKNOWLEDGED",
    "INVESTIGATING",
    "MITIGATED",
    "RESOLVED",
    "CLOSED",
  ];

  return {
    total: visible.length,
    open: visible.filter(
      (i) => i.status !== "RESOLVED" && i.status !== "CLOSED"
    ).length,
    critical: visible.filter(
      (i) =>
        i.severity === "SEV1" &&
        i.status !== "RESOLVED" &&
        i.status !== "CLOSED"
    ).length,
    investigating: visible.filter((i) => i.status === "INVESTIGATING").length,
    resolved: visible.filter(
      (i) => i.status === "RESOLVED" || i.status === "CLOSED"
    ).length,
    unassigned: visible.filter((i) => i.assigneeId === null).length,
    bySeverity: severities.map((sev) => ({
      key: sev,
      label: sev,
      count: visible.filter((i) => i.severity === sev).length,
    })),
    byStatus: statuses.map((st) => ({
      key: st,
      label: INCIDENT_STATUS_LABELS[st],
      count: visible.filter((i) => i.status === st).length,
    })),
    byCategory: INCIDENT_CATEGORIES.map((cat) => ({
      key: cat,
      label: cat,
      count: visible.filter((i) => i.category === cat).length,
    })).filter((b) => b.count > 0),
    trends: [
      { period: "Mon", reported: 2, resolved: 1 },
      { period: "Tue", reported: 1, resolved: 2 },
      { period: "Wed", reported: 3, resolved: 2 },
      { period: "Thu", reported: 1, resolved: 1 },
      { period: "Fri", reported: visible.length > 0 ? 4 : 0, resolved: 2 },
    ],
  };
}
