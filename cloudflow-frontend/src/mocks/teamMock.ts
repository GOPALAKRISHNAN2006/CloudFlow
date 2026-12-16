import { ApiClientError } from "@/api/client";
import { recordAuditEvent } from "@/mocks/auditEvents";
import { getMockOrganizationSnapshot } from "@/mocks/organizationMock";
import { getMockUsersSnapshot, type UserActorContext } from "@/mocks/userMock";
import type { PaginatedResult } from "@/types/organization.types";
import { ROLES } from "@/types/roles";
import type {
  CreateTeamPayload,
  Team,
  TeamListParams,
  TeamMemberSummary,
  UpdateTeamPayload,
} from "@/types/team.types";

const SEED_TEAMS: Team[] = [
  {
    id: 1,
    name: "Platform Engineering",
    description:
      "Core multi-tenant FastAPI services, database reliability, and IAM architecture.",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    managerId: 2,
    managerName: "Priya Nair",
    members: [
      {
        userId: 1,
        fullName: "Aarav Mehta",
        email: "aarav.mehta@acmecloud.io",
        role: ROLES.ORG_ADMIN,
      },
      {
        userId: 2,
        fullName: "Priya Nair",
        email: "priya.nair@acmecloud.io",
        role: ROLES.MANAGER,
      },
      {
        userId: 4,
        fullName: "Riya Sharma",
        email: "riya.sharma@acmecloud.io",
        role: ROLES.EMPLOYEE,
      },
    ],
    createdAt: "2026-01-15",
  },
  {
    id: 2,
    name: "Checkout SRE",
    description:
      "Production incident response, SLA compliance, and payment failover workflows.",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    managerId: 3,
    managerName: "Rohan Kapoor",
    members: [
      {
        userId: 3,
        fullName: "Rohan Kapoor",
        email: "rohan.kapoor@acmecloud.io",
        role: ROLES.MANAGER,
      },
      {
        userId: 5,
        fullName: "Sneha Verma",
        email: "sneha.verma@acmecloud.io",
        role: ROLES.EMPLOYEE,
      },
    ],
    createdAt: "2026-02-02",
  },
  {
    id: 3,
    name: "Security Ops",
    description:
      "Audit governance, RBAC verification, and compliance incident triage.",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    managerId: 2,
    managerName: "Priya Nair",
    members: [
      {
        userId: 2,
        fullName: "Priya Nair",
        email: "priya.nair@acmecloud.io",
        role: ROLES.MANAGER,
      },
      {
        userId: 6,
        fullName: "Vikram Joshi",
        email: "vikram.joshi@acmecloud.io",
        role: ROLES.EMPLOYEE,
      },
    ],
    createdAt: "2026-03-01",
  },
  {
    id: 4,
    name: "Core Telemetry",
    description:
      "CloudWatch pipeline ingestion and SLA breach metrics for Northstar.",
    organizationId: 2,
    organizationName: "Northstar Systems",
    managerId: 8,
    managerName: "Marcus Cole",
    members: [
      {
        userId: 7,
        fullName: "Elena Vance",
        email: "elena@northstar.dev",
        role: ROLES.ORG_ADMIN,
      },
      {
        userId: 8,
        fullName: "Marcus Cole",
        email: "marcus@northstar.dev",
        role: ROLES.MANAGER,
      },
    ],
    createdAt: "2026-02-08",
  },
];

let teamsStore: Team[] = SEED_TEAMS.map((t) => ({
  ...t,
  members: t.members.map((m) => ({ ...m })),
}));
let nextTeamId = 5;

export function resetTeamMocks(): void {
  teamsStore = SEED_TEAMS.map((t) => ({
    ...t,
    members: t.members.map((m) => ({ ...m })),
  }));
  nextTeamId = 5;
}

export function getMockTeamNameById(teamId: number | null): string | null {
  if (teamId === null) return null;
  return teamsStore.find((t) => t.id === teamId)?.name ?? null;
}

export function getMockTeamsSnapshot(): Team[] {
  return teamsStore.map((t) => ({
    ...t,
    members: t.members.map((m) => ({ ...m })),
  }));
}

function assertTeamTenantScope(team: Team, actor: UserActorContext): void {
  if (actor.role === ROLES.SUPER_ADMIN) return;
  if (actor.organizationId === null || team.organizationId !== actor.organizationId) {
    throw new ApiClientError({
      message: "Team not found in your organization.",
      statusCode: 404,
      code: "TEAM_NOT_FOUND",
    });
  }
}

function resolveMemberSummaries(
  organizationId: number,
  memberIds: number[],
  managerId: number
): { managerName: string; members: TeamMemberSummary[] } {
  const orgUsers = getMockUsersSnapshot().filter(
    (u) => u.organizationId === organizationId
  );
  const manager = orgUsers.find((u) => u.id === managerId);
  if (!manager) {
    throw new ApiClientError({
      message: "Selected team manager must belong to the target organization.",
      statusCode: 400,
      code: "INVALID_TEAM_MANAGER",
    });
  }

  const uniqueIds = Array.from(new Set([managerId, ...memberIds]));
  const members: TeamMemberSummary[] = uniqueIds
    .map((id) => orgUsers.find((u) => u.id === id))
    .filter((u): u is NonNullable<typeof u> => Boolean(u))
    .map((u) => ({
      userId: u.id,
      fullName: u.fullName,
      email: u.email,
      role: u.role,
    }));

  return { managerName: manager.fullName, members };
}

export function mockListTeams(
  params: TeamListParams,
  actor: UserActorContext
): PaginatedResult<Team> {
  if (actor.role !== ROLES.SUPER_ADMIN && actor.organizationId === null) {
    return { items: [], total: 0, page: 1, pageSize: params.pageSize ?? 5, totalPages: 1 };
  }

  const search = (params.search ?? "").trim().toLowerCase();
  const managerFilter = params.managerId ?? "all";
  const orgFilter = params.organizationId ?? "all";
  const pageSize = Math.max(1, params.pageSize ?? 5);

  const filtered = teamsStore.filter((team) => {
    if (actor.role !== ROLES.SUPER_ADMIN && team.organizationId !== actor.organizationId) {
      return false;
    }
    if (actor.role === ROLES.SUPER_ADMIN && orgFilter !== "all" && team.organizationId !== orgFilter) {
      return false;
    }
    const matchesManager =
      managerFilter === "all" || team.managerId === managerFilter;
    const matchesSearch =
      !search ||
      team.name.toLowerCase().includes(search) ||
      team.description.toLowerCase().includes(search) ||
      team.managerName.toLowerCase().includes(search);
    return matchesManager && matchesSearch;
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, params.page ?? 1), totalPages);
  const start = (page - 1) * pageSize;

  return {
    items: filtered.slice(start, start + pageSize).map((t) => ({
      ...t,
      members: t.members.map((m) => ({ ...m })),
    })),
    total,
    page,
    pageSize,
    totalPages,
  };
}

export function mockGetTeamById(id: number, actor: UserActorContext): Team {
  const found = teamsStore.find((t) => t.id === id);
  if (!found) {
    throw new ApiClientError({
      message: "Team not found.",
      statusCode: 404,
      code: "TEAM_NOT_FOUND",
    });
  }
  assertTeamTenantScope(found, actor);
  return { ...found, members: found.members.map((m) => ({ ...m })) };
}

export function mockCreateTeam(
  payload: CreateTeamPayload,
  actor: UserActorContext
): Team {
  const targetOrgId =
    actor.role === ROLES.SUPER_ADMIN
      ? payload.organizationId
      : actor.organizationId;

  if (targetOrgId === null) {
    throw new ApiClientError({
      message: "Organization context is required to create a team.",
      statusCode: 400,
      code: "ORG_REQUIRED",
    });
  }

  const normalizedName = payload.name.trim().toLowerCase();
  const duplicate = teamsStore.some(
    (t) =>
      t.organizationId === targetOrgId &&
      t.name.trim().toLowerCase() === normalizedName
  );
  if (duplicate) {
    throw new ApiClientError({
      message: `A team named "${payload.name.trim()}" already exists in this organization.`,
      statusCode: 409,
      code: "DUPLICATE_TEAM_NAME",
    });
  }

  const org = getMockOrganizationSnapshot().find((o) => o.id === targetOrgId);
  const { managerName, members } = resolveMemberSummaries(
    targetOrgId,
    payload.memberIds,
    payload.managerId
  );

  const created: Team = {
    id: nextTeamId++,
    name: payload.name.trim(),
    description: payload.description.trim(),
    organizationId: targetOrgId,
    organizationName: org?.name ?? `Organization #${targetOrgId}`,
    managerId: payload.managerId,
    managerName,
    members,
    createdAt: new Date().toISOString().slice(0, 10),
  };

  teamsStore = [created, ...teamsStore];
  recordAuditEvent(
    {
      organizationId: created.organizationId,
      organizationName: created.organizationName,
      action: "CREATED",
      category: "TEAM_MANAGEMENT",
      entityType: "TEAM",
      entityId: created.id,
      entityDisplayName: created.name,
      description: `Created team "${created.name}" led by ${created.managerName}.`,
      severity: "INFO",
      source: "USER_ACTION",
      metadata: { teamId: created.id, memberCount: created.members.length },
    },
    {
      userId: actor.userId ?? null,
      role: actor.role,
      organizationId: actor.organizationId,
      fullName: actor.fullName ?? "Workspace Administrator",
    }
  );
  return { ...created, members: created.members.map((m) => ({ ...m })) };
}

export function mockUpdateTeam(
  id: number,
  payload: UpdateTeamPayload,
  actor: UserActorContext
): Team {
  const existing = mockGetTeamById(id, actor);
  const normalizedName = payload.name.trim().toLowerCase();

  const duplicate = teamsStore.some(
    (t) =>
      t.id !== id &&
      t.organizationId === existing.organizationId &&
      t.name.trim().toLowerCase() === normalizedName
  );
  if (duplicate) {
    throw new ApiClientError({
      message: `A team named "${payload.name.trim()}" already exists in this organization.`,
      statusCode: 409,
      code: "DUPLICATE_TEAM_NAME",
    });
  }

  const { managerName, members } = resolveMemberSummaries(
    existing.organizationId,
    payload.memberIds,
    payload.managerId
  );

  const updated: Team = {
    ...existing,
    name: payload.name.trim(),
    description: payload.description.trim(),
    managerId: payload.managerId,
    managerName,
    members,
  };

  teamsStore = teamsStore.map((t) => (t.id === id ? updated : t));
  recordAuditEvent(
    {
      organizationId: updated.organizationId,
      organizationName: updated.organizationName,
      action: "UPDATED",
      category: "TEAM_MANAGEMENT",
      entityType: "TEAM",
      entityId: updated.id,
      entityDisplayName: updated.name,
      description: `Updated team "${updated.name}" (${updated.members.length} members).`,
      severity: "INFO",
      source: "USER_ACTION",
      metadata: { teamId: updated.id, managerId: updated.managerId },
    },
    {
      userId: actor.userId ?? null,
      role: actor.role,
      organizationId: actor.organizationId,
      fullName: actor.fullName ?? "Workspace Administrator",
    }
  );
  return { ...updated, members: updated.members.map((m) => ({ ...m })) };
}

export function mockAssignTeamMembers(
  teamId: number,
  memberIds: number[],
  actor: UserActorContext
): Team {
  const existing = mockGetTeamById(teamId, actor);
  const { managerName, members } = resolveMemberSummaries(
    existing.organizationId,
    memberIds,
    existing.managerId
  );
  const updated: Team = { ...existing, managerName, members };
  teamsStore = teamsStore.map((t) => (t.id === teamId ? updated : t));
  recordAuditEvent(
    {
      organizationId: updated.organizationId,
      organizationName: updated.organizationName,
      action: "ASSIGNED",
      category: "TEAM_MANAGEMENT",
      entityType: "TEAM",
      entityId: updated.id,
      entityDisplayName: updated.name,
      description: `Assigned ${updated.members.length} members to team "${updated.name}".`,
      severity: "INFO",
      source: "USER_ACTION",
      changes: [
        {
          field: "memberCount",
          before: existing.members.length,
          after: updated.members.length,
        },
      ],
      metadata: { teamId: updated.id },
    },
    {
      userId: actor.userId ?? null,
      role: actor.role,
      organizationId: actor.organizationId,
      fullName: actor.fullName ?? "Workspace Administrator",
    }
  );
  return { ...updated, members: updated.members.map((m) => ({ ...m })) };
}

export function mockRemoveTeamMember(
  teamId: number,
  userId: number,
  actor: UserActorContext
): Team {
  const existing = mockGetTeamById(teamId, actor);
  if (userId === existing.managerId) {
    throw new ApiClientError({
      message: "Assign a different team manager before removing the current manager.",
      statusCode: 400,
      code: "CANNOT_REMOVE_MANAGER",
    });
  }

  const updated: Team = {
    ...existing,
    members: existing.members.filter((m) => m.userId !== userId),
  };
  teamsStore = teamsStore.map((t) => (t.id === teamId ? updated : t));
  recordAuditEvent(
    {
      organizationId: updated.organizationId,
      organizationName: updated.organizationName,
      action: "DELETED",
      category: "TEAM_MANAGEMENT",
      entityType: "TEAM",
      entityId: updated.id,
      entityDisplayName: updated.name,
      description: `Removed member #${userId} from team "${updated.name}".`,
      severity: "LOW",
      source: "USER_ACTION",
      metadata: { teamId: updated.id, removedUserId: userId },
    },
    {
      userId: actor.userId ?? null,
      role: actor.role,
      organizationId: actor.organizationId,
      fullName: actor.fullName ?? "Workspace Administrator",
    }
  );
  return { ...updated, members: updated.members.map((m) => ({ ...m })) };
}
