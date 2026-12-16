import { ApiClientError } from "@/api/client";
import { recordAuditEvent } from "@/mocks/auditEvents";
import { generateMockNotification } from "@/mocks/notificationMock";
import { getMockOrganizationSnapshot } from "@/mocks/organizationMock";
import { getMockTeamsSnapshot } from "@/mocks/teamMock";
import { getMockUsersSnapshot } from "@/mocks/userMock";
import type { PaginatedResult } from "@/types/organization.types";
import type {
  AddProjectMemberPayload,
  CreateProjectPayload,
  Project,
  ProjectActorContext,
  ProjectListParams,
  ProjectPriority,
  ProjectStatus,
  UpdateProjectPayload,
} from "@/types/project.types";
import { ROLES } from "@/types/roles";

const PRIORITY_RANK: Record<ProjectPriority, number> = {
  CRITICAL: 4,
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

const STATUS_RANK: Record<ProjectStatus, number> = {
  ACTIVE: 1,
  PLANNING: 2,
  ON_HOLD: 3,
  COMPLETED: 4,
  ARCHIVED: 5,
};

const SEED_PROJECTS: Project[] = [
  {
    id: 1,
    name: "Core API Gateway v3",
    key: "CORE-API",
    description:
      "Multi-tenant FastAPI routing layer, JWT middleware hardening, and zero-downtime ECS Fargate rollouts.",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    ownerId: 2,
    ownerName: "Priya Nair",
    ownerEmail: "priya.nair@acmecloud.io",
    teamId: 1,
    teamName: "Platform Engineering",
    status: "ACTIVE",
    priority: "HIGH",
    startDate: "2026-02-01",
    dueDate: "2026-08-30",
    completionPercentage: 72,
    createdAt: "2026-01-25",
    updatedAt: "2026-06-14",
    stats: {
      totalTasks: 42,
      completedTasks: 30,
      inProgressTasks: 9,
      overdueTasks: 2,
      openIncidents: 1,
      criticalIncidents: 0,
      resolvedIncidents: 6,
    },
    members: [
      {
        userId: 2,
        fullName: "Priya Nair",
        email: "priya.nair@acmecloud.io",
        organizationRole: ROLES.MANAGER,
        projectRole: "LEAD",
        addedAt: "2026-01-25",
      },
      {
        userId: 1,
        fullName: "Aarav Mehta",
        email: "aarav.mehta@acmecloud.io",
        organizationRole: ROLES.ORG_ADMIN,
        projectRole: "CONTRIBUTOR",
        addedAt: "2026-01-26",
      },
      {
        userId: 4,
        fullName: "Riya Sharma",
        email: "riya.sharma@acmecloud.io",
        organizationRole: ROLES.EMPLOYEE,
        projectRole: "CONTRIBUTOR",
        addedAt: "2026-02-18",
      },
    ],
    activities: [
      {
        id: "act-101",
        actorName: "Priya Nair",
        action: "Updated milestone progress",
        detail: "API Gateway v3 canary rollout reached 72% completion.",
        timestamp: "2 hours ago",
      },
      {
        id: "act-102",
        actorName: "Riya Sharma",
        action: "Completed schema review",
        detail: "Validated tenant isolation indexes on core_workflows.",
        timestamp: "Yesterday",
      },
    ],
  },
  {
    id: 2,
    name: "Checkout Failover Engine",
    key: "PAY-FAIL",
    description:
      "Multi-region SQS dead-letter queue replay and automatic payment processor failover workflows.",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    ownerId: 3,
    ownerName: "Rohan Kapoor",
    ownerEmail: "rohan.kapoor@acmecloud.io",
    teamId: 2,
    teamName: "Checkout SRE",
    workflowId: 2,
    status: "ACTIVE",
    priority: "CRITICAL",
    startDate: "2026-03-01",
    dueDate: "2026-07-15",
    completionPercentage: 58,
    createdAt: "2026-02-20",
    updatedAt: "2026-06-15",
    stats: {
      totalTasks: 36,
      completedTasks: 21,
      inProgressTasks: 11,
      overdueTasks: 3,
      openIncidents: 2,
      criticalIncidents: 1,
      resolvedIncidents: 9,
    },
    members: [
      {
        userId: 3,
        fullName: "Rohan Kapoor",
        email: "rohan.kapoor@acmecloud.io",
        organizationRole: ROLES.MANAGER,
        projectRole: "LEAD",
        addedAt: "2026-02-20",
      },
      {
        userId: 5,
        fullName: "Sneha Verma",
        email: "sneha.verma@acmecloud.io",
        organizationRole: ROLES.EMPLOYEE,
        projectRole: "CONTRIBUTOR",
        addedAt: "2026-05-12",
      },
    ],
    activities: [
      {
        id: "act-201",
        actorName: "Rohan Kapoor",
        action: "Flagged SEV-2 incident",
        detail: "Linked INC-089 read-replica latency spike to failover test.",
        timestamp: "35 mins ago",
      },
      {
        id: "act-202",
        actorName: "Sneha Verma",
        action: "Updated runbook validation",
        detail: "Added SQS visibility timeout guardrails.",
        timestamp: "3 days ago",
      },
    ],
  },
  {
    id: 3,
    name: "Zero-Trust RBAC Rollout",
    key: "IAM-ZERO",
    description:
      "Organization-scoped permission matrices, audit log enrichment, and automated token rotation verification.",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    ownerId: 2,
    ownerName: "Priya Nair",
    ownerEmail: "priya.nair@acmecloud.io",
    teamId: 3,
    teamName: "Security Ops",
    status: "PLANNING",
    priority: "HIGH",
    startDate: "2026-06-20",
    dueDate: "2026-10-01",
    completionPercentage: 18,
    createdAt: "2026-05-10",
    updatedAt: "2026-06-10",
    stats: {
      totalTasks: 24,
      completedTasks: 4,
      inProgressTasks: 5,
      overdueTasks: 0,
      openIncidents: 0,
      criticalIncidents: 0,
      resolvedIncidents: 1,
    },
    members: [
      {
        userId: 2,
        fullName: "Priya Nair",
        email: "priya.nair@acmecloud.io",
        organizationRole: ROLES.MANAGER,
        projectRole: "LEAD",
        addedAt: "2026-05-10",
      },
    ],
    activities: [
      {
        id: "act-301",
        actorName: "Priya Nair",
        action: "Created project charter",
        detail: "Defined Q3 RBAC enforcement milestones for Security Ops.",
        timestamp: "4 days ago",
      },
    ],
  },
  {
    id: 4,
    name: "CloudWatch SLA Pipeline",
    key: "OBS-SLA",
    description:
      "EventBridge alert normalization and automated SLA breach escalation timers across worker tiers.",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    ownerId: 1,
    ownerName: "Aarav Mehta",
    ownerEmail: "aarav.mehta@acmecloud.io",
    teamId: 1,
    teamName: "Platform Engineering",
    status: "ON_HOLD",
    priority: "MEDIUM",
    startDate: "2026-04-01",
    dueDate: "2026-09-15",
    completionPercentage: 35,
    createdAt: "2026-03-22",
    updatedAt: "2026-06-01",
    stats: {
      totalTasks: 20,
      completedTasks: 7,
      inProgressTasks: 3,
      overdueTasks: 1,
      openIncidents: 0,
      criticalIncidents: 0,
      resolvedIncidents: 2,
    },
    members: [
      {
        userId: 1,
        fullName: "Aarav Mehta",
        email: "aarav.mehta@acmecloud.io",
        organizationRole: ROLES.ORG_ADMIN,
        projectRole: "LEAD",
        addedAt: "2026-03-22",
      },
      {
        userId: 4,
        fullName: "Riya Sharma",
        email: "riya.sharma@acmecloud.io",
        organizationRole: ROLES.EMPLOYEE,
        projectRole: "CONTRIBUTOR",
        addedAt: "2026-04-05",
      },
    ],
    activities: [
      {
        id: "act-401",
        actorName: "Aarav Mehta",
        action: "Paused project execution",
        detail: "Waiting for CloudWatch metric stream quota increase.",
        timestamp: "1 week ago",
      },
    ],
  },
  {
    id: 5,
    name: "Aurora MySQL Partitioning",
    key: "RDS-MIG",
    description:
      "Partitioning high-volume audit logs and incident SLA events cleanly for Amazon RDS read replicas.",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    ownerId: 2,
    ownerName: "Priya Nair",
    ownerEmail: "priya.nair@acmecloud.io",
    teamId: 1,
    teamName: "Platform Engineering",
    status: "COMPLETED",
    priority: "MEDIUM",
    startDate: "2026-01-15",
    dueDate: "2026-05-01",
    completionPercentage: 100,
    createdAt: "2026-01-10",
    updatedAt: "2026-05-02",
    stats: {
      totalTasks: 28,
      completedTasks: 28,
      inProgressTasks: 0,
      overdueTasks: 0,
      openIncidents: 0,
      criticalIncidents: 0,
      resolvedIncidents: 3,
    },
    members: [
      {
        userId: 2,
        fullName: "Priya Nair",
        email: "priya.nair@acmecloud.io",
        organizationRole: ROLES.MANAGER,
        projectRole: "LEAD",
        addedAt: "2026-01-10",
      },
      {
        userId: 4,
        fullName: "Riya Sharma",
        email: "riya.sharma@acmecloud.io",
        organizationRole: ROLES.EMPLOYEE,
        projectRole: "CONTRIBUTOR",
        addedAt: "2026-01-18",
      },
    ],
    activities: [
      {
        id: "act-501",
        actorName: "Priya Nair",
        action: "Marked project Completed",
        detail: "All partition cutover validations passed in staging & prod.",
        timestamp: "1 month ago",
      },
    ],
  },
  {
    id: 6,
    name: "Compliance Evidence Archive",
    key: "SOC2-ARC",
    description:
      "Legacy S3 evidence bucket indexing and audit bundle retention automation.",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    ownerId: 1,
    ownerName: "Aarav Mehta",
    ownerEmail: "aarav.mehta@acmecloud.io",
    teamId: 3,
    teamName: "Security Ops",
    status: "ARCHIVED",
    priority: "LOW",
    startDate: "2025-11-01",
    dueDate: "2026-02-15",
    completionPercentage: 100,
    createdAt: "2025-10-20",
    updatedAt: "2026-02-20",
    stats: {
      totalTasks: 15,
      completedTasks: 15,
      inProgressTasks: 0,
      overdueTasks: 0,
      openIncidents: 0,
      criticalIncidents: 0,
      resolvedIncidents: 0,
    },
    members: [
      {
        userId: 1,
        fullName: "Aarav Mehta",
        email: "aarav.mehta@acmecloud.io",
        organizationRole: ROLES.ORG_ADMIN,
        projectRole: "LEAD",
        addedAt: "2025-10-20",
      },
    ],
    activities: [
      {
        id: "act-601",
        actorName: "Aarav Mehta",
        action: "Archived project",
        detail: "FY25 compliance evidence retention verified.",
        timestamp: "3 months ago",
      },
    ],
  },
  {
    id: 7,
    name: "Edge Telemetry Collector",
    key: "NS-TELEM",
    description:
      "High-throughput collector ingesting regional health pings and latency percentiles for Northstar.",
    organizationId: 2,
    organizationName: "Northstar Systems",
    ownerId: 8,
    ownerName: "Marcus Cole",
    ownerEmail: "marcus@northstar.dev",
    teamId: 4,
    teamName: "Core Telemetry",
    status: "ACTIVE",
    priority: "CRITICAL",
    startDate: "2026-02-15",
    dueDate: "2026-08-01",
    completionPercentage: 64,
    createdAt: "2026-02-10",
    updatedAt: "2026-06-12",
    stats: {
      totalTasks: 31,
      completedTasks: 20,
      inProgressTasks: 8,
      overdueTasks: 1,
      openIncidents: 1,
      criticalIncidents: 0,
      resolvedIncidents: 4,
    },
    members: [
      {
        userId: 8,
        fullName: "Marcus Cole",
        email: "marcus@northstar.dev",
        organizationRole: ROLES.MANAGER,
        projectRole: "LEAD",
        addedAt: "2026-02-10",
      },
      {
        userId: 7,
        fullName: "Elena Vance",
        email: "elena@northstar.dev",
        organizationRole: ROLES.ORG_ADMIN,
        projectRole: "CONTRIBUTOR",
        addedAt: "2026-02-11",
      },
    ],
    activities: [
      {
        id: "act-701",
        actorName: "Marcus Cole",
        action: "Deployed collector shard 4",
        detail: "Throughput stabilized at 18k events/sec.",
        timestamp: "5 hours ago",
      },
    ],
  },
  {
    id: 8,
    name: "SQS Escalation Bridge",
    key: "NS-ALERT",
    description:
      "Asynchronous incident webhook fan-out with deduplication rules for Northstar tenants.",
    organizationId: 2,
    organizationName: "Northstar Systems",
    ownerId: 7,
    ownerName: "Elena Vance",
    ownerEmail: "elena@northstar.dev",
    teamId: 4,
    teamName: "Core Telemetry",
    status: "PLANNING",
    priority: "HIGH",
    startDate: "2026-07-01",
    dueDate: "2026-10-15",
    completionPercentage: 10,
    createdAt: "2026-06-05",
    updatedAt: "2026-06-11",
    stats: {
      totalTasks: 12,
      completedTasks: 1,
      inProgressTasks: 2,
      overdueTasks: 0,
      openIncidents: 0,
      criticalIncidents: 0,
      resolvedIncidents: 0,
    },
    members: [
      {
        userId: 7,
        fullName: "Elena Vance",
        email: "elena@northstar.dev",
        organizationRole: ROLES.ORG_ADMIN,
        projectRole: "LEAD",
        addedAt: "2026-06-05",
      },
      {
        userId: 8,
        fullName: "Marcus Cole",
        email: "marcus@northstar.dev",
        organizationRole: ROLES.MANAGER,
        projectRole: "CONTRIBUTOR",
        addedAt: "2026-06-06",
      },
    ],
    activities: [
      {
        id: "act-801",
        actorName: "Elena Vance",
        action: "Opened architecture RFC",
        detail: "Defined SQS FIFO deduplication key schema.",
        timestamp: "2 days ago",
      },
    ],
  },
];

function cloneProject(project: Project): Project {
  return {
    ...project,
    stats: { ...project.stats },
    members: project.members.map((m) => ({ ...m })),
    activities: project.activities.map((a) => ({ ...a })),
  };
}

let projectsStore: Project[] = SEED_PROJECTS.map(cloneProject);
let nextProjectId = 9;

export function resetProjectMocks(): void {
  projectsStore = SEED_PROJECTS.map(cloneProject);
  nextProjectId = 9;
}

export function getMockProjectsSnapshot(): Project[] {
  return projectsStore.map(cloneProject);
}

export function updateMockProjectWorkflowRef(
  projectId: number,
  workflowId: number | null
): void {
  const today = new Date().toISOString().slice(0, 10);
  projectsStore = projectsStore.map((p) =>
    p.id === projectId ? { ...p, workflowId, updatedAt: today } : p
  );
}

export function updateMockProjectSlaPolicyRef(
  projectId: number,
  slaPolicyId: number | null
): void {
  const today = new Date().toISOString().slice(0, 10);
  projectsStore = projectsStore.map((p) =>
    p.id === projectId ? { ...p, slaPolicyId, updatedAt: today } : p
  );
}

export function canCreateProject(role: ProjectActorContext["role"]): boolean {
  return role === ROLES.ORG_ADMIN || role === ROLES.MANAGER;
}

export function canViewProject(
  project: Project,
  actor: ProjectActorContext
): boolean {
  if (actor.role === ROLES.SUPER_ADMIN) {
    return true;
  }
  if (actor.organizationId === null || project.organizationId !== actor.organizationId) {
    return false;
  }
  if (actor.role === ROLES.ORG_ADMIN) {
    return true;
  }
  if (actor.role === ROLES.MANAGER) {
    const teams = getMockTeamsSnapshot();
    const assignedTeam = teams.find((t) => t.id === project.teamId);
    const leadsTeam = Boolean(
      actor.userId !== null && assignedTeam?.managerId === actor.userId
    );
    const isOwner = actor.userId !== null && project.ownerId === actor.userId;
    const isMember =
      actor.userId !== null &&
      project.members.some((m) => m.userId === actor.userId);
    return leadsTeam || isOwner || isMember;
  }
  if (actor.role === ROLES.EMPLOYEE) {
    return (
      actor.userId !== null &&
      project.members.some((m) => m.userId === actor.userId)
    );
  }
  return false;
}

export function canEditProject(
  project: Project,
  actor: ProjectActorContext
): boolean {
  // SUPER_ADMIN has platform-wide read visibility without automatic cross-org editing.
  if (actor.role === ROLES.SUPER_ADMIN) {
    return false;
  }
  if (actor.organizationId === null || project.organizationId !== actor.organizationId) {
    return false;
  }
  if (actor.role === ROLES.ORG_ADMIN) {
    return true;
  }
  if (actor.role === ROLES.MANAGER) {
    const teams = getMockTeamsSnapshot();
    const assignedTeam = teams.find((t) => t.id === project.teamId);
    const leadsTeam = Boolean(
      actor.userId !== null && assignedTeam?.managerId === actor.userId
    );
    const isOwner = actor.userId !== null && project.ownerId === actor.userId;
    return leadsTeam || isOwner;
  }
  return false;
}

export function canManageProjectMembers(
  project: Project,
  actor: ProjectActorContext
): boolean {
  return canEditProject(project, actor);
}

function assertProjectViewScope(project: Project, actor: ProjectActorContext): void {
  if (!canViewProject(project, actor)) {
    throw new ApiClientError({
      message: "Project not found or outside your authorized workspace scope.",
      statusCode: 404,
      code: "PROJECT_NOT_FOUND",
    });
  }
}

function assertProjectEditScope(project: Project, actor: ProjectActorContext): void {
  assertProjectViewScope(project, actor);
  if (!canEditProject(project, actor)) {
    throw new ApiClientError({
      message: "You do not have permission to modify this project.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }
}

export function mockListProjects(
  params: ProjectListParams,
  actor: ProjectActorContext
): PaginatedResult<Project> {
  if (actor.role !== ROLES.SUPER_ADMIN && actor.organizationId === null) {
    return {
      items: [],
      total: 0,
      page: 1,
      pageSize: params.pageSize ?? 5,
      totalPages: 1,
    };
  }

  const search = (params.search ?? "").trim().toLowerCase();
  const statusFilter = params.status ?? "all";
  const priorityFilter = params.priority ?? "all";
  const teamFilter = params.teamId ?? "all";
  const sortBy = params.sortBy ?? "createdAt";
  const sortOrder = params.sortOrder ?? "desc";
  const pageSize = Math.max(1, params.pageSize ?? 5);

  const filtered = projectsStore.filter((project) => {
    if (!canViewProject(project, actor)) {
      return false;
    }
    const matchesStatus =
      statusFilter === "all" || project.status === statusFilter;
    const matchesPriority =
      priorityFilter === "all" || project.priority === priorityFilter;
    const matchesTeam =
      teamFilter === "all" || project.teamId === teamFilter;
    const matchesSearch =
      !search ||
      project.name.toLowerCase().includes(search) ||
      project.key.toLowerCase().includes(search) ||
      project.ownerName.toLowerCase().includes(search) ||
      project.teamName.toLowerCase().includes(search);

    return matchesStatus && matchesPriority && matchesTeam && matchesSearch;
  });

  const sorted = [...filtered].sort((a, b) => {
    let cmp = 0;
    switch (sortBy) {
      case "name":
        cmp = a.name.localeCompare(b.name);
        break;
      case "dueDate":
        cmp = a.dueDate.localeCompare(b.dueDate);
        break;
      case "priority":
        cmp = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
        break;
      case "status":
        cmp = STATUS_RANK[a.status] - STATUS_RANK[b.status];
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
    items: sorted.slice(start, start + pageSize).map(cloneProject),
    total,
    page,
    pageSize,
    totalPages,
  };
}

export function mockGetProjectById(
  id: number,
  actor: ProjectActorContext
): Project {
  const found = projectsStore.find((p) => p.id === id);
  if (!found) {
    throw new ApiClientError({
      message: "Project not found.",
      statusCode: 404,
      code: "PROJECT_NOT_FOUND",
    });
  }
  assertProjectViewScope(found, actor);
  return cloneProject(found);
}

export function mockCreateProject(
  payload: CreateProjectPayload,
  actor: ProjectActorContext
): Project {
  if (!canCreateProject(actor.role)) {
    throw new ApiClientError({
      message: "Your role does not allow creating projects.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  const targetOrgId = actor.organizationId;
  if (targetOrgId === null || payload.organizationId !== targetOrgId) {
    throw new ApiClientError({
      message: "Projects must belong to your authenticated organization.",
      statusCode: 403,
      code: "CROSS_ORG_FORBIDDEN",
    });
  }

  if (payload.dueDate < payload.startDate) {
    throw new ApiClientError({
      message: "Due date cannot be earlier than start date.",
      statusCode: 422,
      code: "INVALID_DATE_RANGE",
    });
  }

  const normalizedKey = payload.key.trim().toUpperCase();
  const duplicateKey = projectsStore.some(
    (p) =>
      p.organizationId === targetOrgId &&
      p.key.toUpperCase() === normalizedKey
  );
  if (duplicateKey) {
    throw new ApiClientError({
      message: `Project key "${normalizedKey}" already exists in this organization.`,
      statusCode: 409,
      code: "DUPLICATE_PROJECT_KEY",
    });
  }

  const owner = getMockUsersSnapshot().find(
    (u) => u.id === payload.ownerId && u.organizationId === targetOrgId
  );
  if (!owner) {
    throw new ApiClientError({
      message: "Selected project owner must belong to the current organization.",
      statusCode: 400,
      code: "INVALID_PROJECT_OWNER",
    });
  }

  const team = getMockTeamsSnapshot().find(
    (t) => t.id === payload.teamId && t.organizationId === targetOrgId
  );
  if (!team) {
    throw new ApiClientError({
      message: "Selected team must belong to the current organization.",
      statusCode: 400,
      code: "INVALID_PROJECT_TEAM",
    });
  }

  const org = getMockOrganizationSnapshot().find((o) => o.id === targetOrgId);
  const today = new Date().toISOString().slice(0, 10);
  const status = payload.status ?? "PLANNING";

  const created: Project = {
    id: nextProjectId++,
    name: payload.name.trim(),
    key: normalizedKey,
    description: payload.description.trim(),
    organizationId: targetOrgId,
    organizationName: org?.name ?? `Organization #${targetOrgId}`,
    ownerId: owner.id,
    ownerName: owner.fullName,
    ownerEmail: owner.email,
    teamId: team.id,
    teamName: team.name,
    status,
    priority: payload.priority,
    startDate: payload.startDate,
    dueDate: payload.dueDate,
    completionPercentage: status === "COMPLETED" ? 100 : 0,
    createdAt: today,
    updatedAt: today,
    stats: {
      totalTasks: 0,
      completedTasks: 0,
      inProgressTasks: 0,
      overdueTasks: 0,
      openIncidents: 0,
      criticalIncidents: 0,
      resolvedIncidents: 0,
    },
    members: [
      {
        userId: owner.id,
        fullName: owner.fullName,
        email: owner.email,
        organizationRole: owner.role,
        projectRole: "LEAD",
        addedAt: today,
      },
    ],
    activities: [
      {
        id: `act-${Date.now()}`,
        actorName: owner.fullName,
        action: "Created project",
        detail: `Initialized ${normalizedKey} under ${team.name}.`,
        timestamp: "Just now",
      },
    ],
  };

  projectsStore = [created, ...projectsStore];
  const actorName =
    getMockUsersSnapshot().find((u) => u.id === actor.userId)?.fullName ??
    owner.fullName;
  recordAuditEvent(
    {
      organizationId: created.organizationId,
      organizationName: created.organizationName,
      action: "CREATED",
      category: "PROJECT",
      entityType: "PROJECT",
      entityId: created.id,
      entityDisplayName: `${created.key} · ${created.name}`,
      description: `Created project ${created.key} (${created.name}) assigned to ${created.teamName}.`,
      severity: "INFO",
      source: "USER_ACTION",
      changes: [{ field: "status", before: null, after: created.status }],
      metadata: {
        projectId: created.id,
        projectKey: created.key,
        teamId: created.teamId,
      },
    },
    {
      userId: actor.userId,
      role: actor.role,
      organizationId: actor.organizationId,
      fullName: actorName,
    }
  );
  return cloneProject(created);
}

export function mockUpdateProject(
  id: number,
  payload: UpdateProjectPayload,
  actor: ProjectActorContext
): Project {
  const existing = projectsStore.find((p) => p.id === id);
  if (!existing) {
    throw new ApiClientError({
      message: "Project not found.",
      statusCode: 404,
      code: "PROJECT_NOT_FOUND",
    });
  }
  assertProjectEditScope(existing, actor);

  if (payload.dueDate < payload.startDate) {
    throw new ApiClientError({
      message: "Due date cannot be earlier than start date.",
      statusCode: 422,
      code: "INVALID_DATE_RANGE",
    });
  }

  const owner = getMockUsersSnapshot().find(
    (u) => u.id === payload.ownerId && u.organizationId === existing.organizationId
  );
  if (!owner) {
    throw new ApiClientError({
      message: "Selected project owner must belong to the project's organization.",
      statusCode: 400,
      code: "INVALID_PROJECT_OWNER",
    });
  }

  const team = getMockTeamsSnapshot().find(
    (t) => t.id === payload.teamId && t.organizationId === existing.organizationId
  );
  if (!team) {
    throw new ApiClientError({
      message: "Selected team must belong to the project's organization.",
      statusCode: 400,
      code: "INVALID_PROJECT_TEAM",
    });
  }

  const today = new Date().toISOString().slice(0, 10);
  const hasOwnerMembership = existing.members.some((m) => m.userId === owner.id);
  const nextMembers = hasOwnerMembership
    ? existing.members.map((m) => ({ ...m }))
    : [
        {
          userId: owner.id,
          fullName: owner.fullName,
          email: owner.email,
          organizationRole: owner.role,
          projectRole: "LEAD" as const,
          addedAt: today,
        },
        ...existing.members.map((m) => ({ ...m })),
      ];

  const updated: Project = {
    ...existing,
    name: payload.name.trim(),
    description: payload.description.trim(),
    ownerId: owner.id,
    ownerName: owner.fullName,
    ownerEmail: owner.email,
    teamId: team.id,
    teamName: team.name,
    priority: payload.priority,
    status: payload.status,
    startDate: payload.startDate,
    dueDate: payload.dueDate,
    completionPercentage:
      payload.status === "COMPLETED" ? 100 : existing.completionPercentage,
    updatedAt: today,
    members: nextMembers,
    activities: [
      {
        id: `act-${Date.now()}`,
        actorName: owner.fullName,
        action: "Updated project configuration",
        detail: `Status: ${payload.status} · Priority: ${payload.priority} · Team: ${team.name}.`,
        timestamp: "Just now",
      },
      ...existing.activities,
    ],
  };

  projectsStore = projectsStore.map((p) => (p.id === id ? updated : p));
  const actorName =
    getMockUsersSnapshot().find((u) => u.id === actor.userId)?.fullName ??
    "Project Lead";
  recordAuditEvent(
    {
      organizationId: updated.organizationId,
      organizationName: updated.organizationName,
      action: "UPDATED",
      category: "PROJECT",
      entityType: "PROJECT",
      entityId: updated.id,
      entityDisplayName: `${updated.key} · ${updated.name}`,
      description: `Updated project ${updated.key} (${updated.status}, ${updated.priority}).`,
      severity: "LOW",
      source: "USER_ACTION",
      changes: [
        ...(existing.status !== updated.status
          ? [{ field: "status", before: existing.status, after: updated.status }]
          : []),
        ...(existing.priority !== updated.priority
          ? [{ field: "priority", before: existing.priority, after: updated.priority }]
          : []),
      ],
      metadata: {
        projectId: updated.id,
        projectKey: updated.key,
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
  generateMockNotification({
    organizationId: updated.organizationId,
    recipientUserId: updated.ownerId,
    actorUserId: actor.userId,
    actorName: "Workspace Admin",
    title: `Project ${updated.key} updated`,
    message: `${updated.name} status transitioned to ${updated.status}.`,
    type: "PROJECT_UPDATED",
    category: "PROJECT",
    priority: "NORMAL",
    relatedEntityType: "PROJECT",
    relatedEntityId: updated.id,
    actionUrl: `/projects/${updated.id}`,
  });
  return cloneProject(updated);
}

export function mockUpdateProjectStatus(
  id: number,
  status: ProjectStatus,
  actor: ProjectActorContext
): Project {
  const existing = projectsStore.find((p) => p.id === id);
  if (!existing) {
    throw new ApiClientError({
      message: "Project not found.",
      statusCode: 404,
      code: "PROJECT_NOT_FOUND",
    });
  }
  assertProjectEditScope(existing, actor);

  const today = new Date().toISOString().slice(0, 10);
  const updated: Project = {
    ...existing,
    status,
    completionPercentage:
      status === "COMPLETED" ? 100 : existing.completionPercentage,
    updatedAt: today,
    activities: [
      {
        id: `act-${Date.now()}`,
        actorName: "Workspace Admin",
        action: `Changed status to ${status}`,
        detail: `Transitioned ${existing.key} from ${existing.status} to ${status}.`,
        timestamp: "Just now",
      },
      ...existing.activities,
    ],
  };

  projectsStore = projectsStore.map((p) => (p.id === id ? updated : p));
  const actorName =
    getMockUsersSnapshot().find((u) => u.id === actor.userId)?.fullName ??
    "Workspace Admin";
  if (existing.status !== status) {
    recordAuditEvent(
      {
        organizationId: updated.organizationId,
        organizationName: updated.organizationName,
        action: status === "ARCHIVED" ? "ARCHIVED" : "STATUS_CHANGED",
        category: "PROJECT",
        entityType: "PROJECT",
        entityId: updated.id,
        entityDisplayName: `${updated.key} · ${updated.name}`,
        description: `Transitioned ${updated.key} status from ${existing.status} to ${status}.`,
        severity: status === "ARCHIVED" ? "MEDIUM" : "LOW",
        source: "USER_ACTION",
        changes: [{ field: "status", before: existing.status, after: status }],
        metadata: {
          projectId: updated.id,
          projectKey: updated.key,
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
  }
  generateMockNotification({
    organizationId: updated.organizationId,
    recipientUserId: updated.ownerId,
    actorUserId: actor.userId,
    actorName: "Workspace Admin",
    title: `Project ${updated.key} updated`,
    message: `${updated.name} status transitioned to ${updated.status}.`,
    type: "PROJECT_UPDATED",
    category: "PROJECT",
    priority: "NORMAL",
    relatedEntityType: "PROJECT",
    relatedEntityId: updated.id,
    actionUrl: `/projects/${updated.id}`,
  });
  return cloneProject(updated);
}

export function mockAddProjectMember(
  projectId: number,
  payload: AddProjectMemberPayload,
  actor: ProjectActorContext
): Project {
  const existing = projectsStore.find((p) => p.id === projectId);
  if (!existing) {
    throw new ApiClientError({
      message: "Project not found.",
      statusCode: 404,
      code: "PROJECT_NOT_FOUND",
    });
  }
  assertProjectEditScope(existing, actor);

  const user = getMockUsersSnapshot().find((u) => u.id === payload.userId);
  if (!user) {
    throw new ApiClientError({
      message: "Selected user could not be found.",
      statusCode: 404,
      code: "USER_NOT_FOUND",
    });
  }

  if (user.organizationId !== existing.organizationId) {
    throw new ApiClientError({
      message:
        "Cannot assign a user from another organization to this project.",
      statusCode: 400,
      code: "CROSS_ORG_MEMBER",
    });
  }

  if (existing.members.some((m) => m.userId === user.id)) {
    throw new ApiClientError({
      message: `${user.fullName} is already assigned to this project.`,
      statusCode: 409,
      code: "DUPLICATE_PROJECT_MEMBER",
    });
  }

  const today = new Date().toISOString().slice(0, 10);
  const updated: Project = {
    ...existing,
    updatedAt: today,
    members: [
      ...existing.members,
      {
        userId: user.id,
        fullName: user.fullName,
        email: user.email,
        organizationRole: user.role,
        projectRole: payload.projectRole,
        addedAt: today,
      },
    ],
    activities: [
      {
        id: `act-${Date.now()}`,
        actorName: "Project Admin",
        action: "Added project member",
        detail: `Assigned ${user.fullName} as ${payload.projectRole}.`,
        timestamp: "Just now",
      },
      ...existing.activities,
    ],
  };

  projectsStore = projectsStore.map((p) => (p.id === projectId ? updated : p));
  const actorName =
    getMockUsersSnapshot().find((u) => u.id === actor.userId)?.fullName ??
    "Project Admin";
  recordAuditEvent(
    {
      organizationId: updated.organizationId,
      organizationName: updated.organizationName,
      action: "ASSIGNED",
      category: "PROJECT",
      entityType: "PROJECT",
      entityId: updated.id,
      entityDisplayName: `${updated.key} · ${updated.name}`,
      description: `Added ${user.fullName} to project ${updated.key} as ${payload.projectRole}.`,
      severity: "INFO",
      source: "USER_ACTION",
      metadata: {
        projectId: updated.id,
        teamId: updated.teamId,
        targetUserId: user.id,
      },
    },
    {
      userId: actor.userId,
      role: actor.role,
      organizationId: actor.organizationId,
      fullName: actorName,
    }
  );
  generateMockNotification({
    organizationId: updated.organizationId,
    recipientUserId: user.id,
    actorUserId: actor.userId,
    actorName: "Project Admin",
    title: `Added to project ${updated.key}`,
    message: `You were assigned to "${updated.name}" with role ${payload.projectRole}.`,
    type: "PROJECT_UPDATED",
    category: "PROJECT",
    priority: "NORMAL",
    relatedEntityType: "PROJECT",
    relatedEntityId: updated.id,
    actionUrl: `/projects/${updated.id}`,
    dedupeKey: `project-member-${updated.id}-${user.id}`,
  });
  return cloneProject(updated);
}

export function mockRemoveProjectMember(
  projectId: number,
  userId: number,
  actor: ProjectActorContext
): Project {
  const existing = projectsStore.find((p) => p.id === projectId);
  if (!existing) {
    throw new ApiClientError({
      message: "Project not found.",
      statusCode: 404,
      code: "PROJECT_NOT_FOUND",
    });
  }
  assertProjectEditScope(existing, actor);

  if (userId === existing.ownerId) {
    throw new ApiClientError({
      message:
        "Reassign the project owner before removing the current owner from project members.",
      statusCode: 400,
      code: "CANNOT_REMOVE_OWNER",
    });
  }

  const target = existing.members.find((m) => m.userId === userId);
  if (!target) {
    throw new ApiClientError({
      message: "Project member not found.",
      statusCode: 404,
      code: "MEMBER_NOT_FOUND",
    });
  }

  const today = new Date().toISOString().slice(0, 10);
  const updated: Project = {
    ...existing,
    updatedAt: today,
    members: existing.members.filter((m) => m.userId !== userId),
    activities: [
      {
        id: `act-${Date.now()}`,
        actorName: "Project Admin",
        action: "Removed project member",
        detail: `Removed ${target.fullName} from ${existing.key}.`,
        timestamp: "Just now",
      },
      ...existing.activities,
    ],
  };

  projectsStore = projectsStore.map((p) => (p.id === projectId ? updated : p));
  return cloneProject(updated);
}
