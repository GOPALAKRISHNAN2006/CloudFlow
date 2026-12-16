import { ApiClientError } from "@/api/client";
import { recordAuditEvent } from "@/mocks/auditEvents";
import { getMockOrganizationSnapshot } from "@/mocks/organizationMock";
import type { PaginatedResult } from "@/types/organization.types";
import { ROLES, type UserRole } from "@/types/roles";
import type {
  AccountStatus,
  InviteUserPayload,
  ManagedUser,
  UpdateUserPayload,
  UserListParams,
} from "@/types/user.types";

export interface UserActorContext {
  userId?: number | null;
  role: UserRole | null;
  organizationId: number | null;
  fullName?: string | null;
}

const SEED_USERS: ManagedUser[] = [
  {
    id: 1,
    fullName: "Aarav Mehta",
    email: "aarav.mehta@acmecloud.io",
    role: ROLES.ORG_ADMIN,
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    teamId: 1,
    teamName: "Platform Engineering",
    accountStatus: "Active",
    invitationStatus: "Accepted",
    joinedAt: "2026-01-14",
  },
  {
    id: 2,
    fullName: "Priya Nair",
    email: "priya.nair@acmecloud.io",
    role: ROLES.MANAGER,
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    teamId: 1,
    teamName: "Platform Engineering",
    accountStatus: "Active",
    invitationStatus: "Accepted",
    joinedAt: "2026-01-18",
  },
  {
    id: 3,
    fullName: "Rohan Kapoor",
    email: "rohan.kapoor@acmecloud.io",
    role: ROLES.MANAGER,
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    teamId: 2,
    teamName: "Checkout SRE",
    accountStatus: "Active",
    invitationStatus: "Accepted",
    joinedAt: "2026-02-01",
  },
  {
    id: 4,
    fullName: "Riya Sharma",
    email: "riya.sharma@acmecloud.io",
    role: ROLES.EMPLOYEE,
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    teamId: 1,
    teamName: "Platform Engineering",
    accountStatus: "Active",
    invitationStatus: "Accepted",
    joinedAt: "2026-02-15",
  },
  {
    id: 5,
    fullName: "Sneha Verma",
    email: "sneha.verma@acmecloud.io",
    role: ROLES.EMPLOYEE,
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    teamId: 2,
    teamName: "Checkout SRE",
    accountStatus: "Active",
    invitationStatus: "Pending",
    joinedAt: "2026-05-11",
  },
  {
    id: 6,
    fullName: "Vikram Joshi",
    email: "vikram.joshi@acmecloud.io",
    role: ROLES.EMPLOYEE,
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    teamId: 3,
    teamName: "Security Ops",
    accountStatus: "Inactive",
    invitationStatus: "Expired",
    joinedAt: "2026-03-04",
  },
  {
    id: 7,
    fullName: "Elena Vance",
    email: "elena@northstar.dev",
    role: ROLES.ORG_ADMIN,
    organizationId: 2,
    organizationName: "Northstar Systems",
    teamId: 4,
    teamName: "Core Telemetry",
    accountStatus: "Active",
    invitationStatus: "Accepted",
    joinedAt: "2026-02-06",
  },
  {
    id: 8,
    fullName: "Marcus Cole",
    email: "marcus@northstar.dev",
    role: ROLES.MANAGER,
    organizationId: 2,
    organizationName: "Northstar Systems",
    teamId: 4,
    teamName: "Core Telemetry",
    accountStatus: "Active",
    invitationStatus: "Accepted",
    joinedAt: "2026-02-12",
  },
  {
    id: 9,
    fullName: "Nadia Patel",
    email: "nadia@vertexdigital.co",
    role: ROLES.ORG_ADMIN,
    organizationId: 3,
    organizationName: "Vertex Digital",
    teamId: null,
    teamName: null,
    accountStatus: "Active",
    invitationStatus: "Pending",
    joinedAt: "2026-03-20",
  },
];

let usersStore: ManagedUser[] = SEED_USERS.map((u) => ({ ...u }));
let nextUserId = 10;

export function resetUserMocks(): void {
  usersStore = SEED_USERS.map((u) => ({ ...u }));
  nextUserId = 10;
}

export function getMockUsersSnapshot(): ManagedUser[] {
  return usersStore.map((u) => ({ ...u }));
}

function assertTenantScope(user: ManagedUser, actor: UserActorContext): void {
  if (actor.role === ROLES.SUPER_ADMIN) return;
  if (actor.organizationId === null || user.organizationId !== actor.organizationId) {
    throw new ApiClientError({
      message: "User not found in your organization.",
      statusCode: 404,
      code: "USER_NOT_FOUND",
    });
  }
}

export function mockListUsers(
  params: UserListParams,
  actor: UserActorContext,
  teamNameLookup?: (teamId: number | null) => string | null
): PaginatedResult<ManagedUser> {
  if (actor.role !== ROLES.SUPER_ADMIN && actor.organizationId === null) {
    return { items: [], total: 0, page: 1, pageSize: params.pageSize ?? 5, totalPages: 1 };
  }

  const search = (params.search ?? "").trim().toLowerCase();
  const roleFilter = params.role ?? "all";
  const statusFilter = params.status ?? "all";
  const orgFilter = params.organizationId ?? "all";
  const pageSize = Math.max(1, params.pageSize ?? 5);

  const filtered = usersStore.filter((user) => {
    if (actor.role !== ROLES.SUPER_ADMIN && user.organizationId !== actor.organizationId) {
      return false;
    }
    if (actor.role === ROLES.SUPER_ADMIN && orgFilter !== "all" && user.organizationId !== orgFilter) {
      return false;
    }
    const matchesRole = roleFilter === "all" || user.role === roleFilter;
    const matchesStatus = statusFilter === "all" || user.accountStatus === statusFilter;
    const matchesSearch =
      !search ||
      user.fullName.toLowerCase().includes(search) ||
      user.email.toLowerCase().includes(search) ||
      (user.teamName ?? "").toLowerCase().includes(search);
    return matchesRole && matchesStatus && matchesSearch;
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, params.page ?? 1), totalPages);
  const start = (page - 1) * pageSize;

  return {
    items: filtered.slice(start, start + pageSize).map((u) => ({
      ...u,
      teamName: teamNameLookup ? teamNameLookup(u.teamId) : u.teamName,
    })),
    total,
    page,
    pageSize,
    totalPages,
  };
}

export function mockGetUserById(
  id: number,
  actor: UserActorContext,
  teamNameLookup?: (teamId: number | null) => string | null
): ManagedUser {
  const found = usersStore.find((u) => u.id === id);
  if (!found) {
    throw new ApiClientError({
      message: "User not found.",
      statusCode: 404,
      code: "USER_NOT_FOUND",
    });
  }
  assertTenantScope(found, actor);
  return {
    ...found,
    teamName: teamNameLookup ? teamNameLookup(found.teamId) : found.teamName,
  };
}

export function mockInviteUser(
  payload: InviteUserPayload,
  actor: UserActorContext,
  teamNameLookup?: (teamId: number | null) => string | null
): ManagedUser {
  if (actor.role !== ROLES.SUPER_ADMIN && actor.role !== ROLES.ORG_ADMIN) {
    throw new ApiClientError({
      message: "Only administrators can invite organization users.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  const targetOrgId =
    actor.role === ROLES.SUPER_ADMIN
      ? payload.organizationId
      : actor.organizationId;

  if (targetOrgId === null) {
    throw new ApiClientError({
      message: "Organization context is required to invite a user.",
      statusCode: 400,
      code: "ORG_REQUIRED",
    });
  }

  if (actor.role !== ROLES.SUPER_ADMIN && payload.role === ROLES.SUPER_ADMIN) {
    throw new ApiClientError({
      message: "Organization administrators cannot assign Super Admin role.",
      statusCode: 403,
      code: "FORBIDDEN_ROLE",
    });
  }

  const normalizedEmail = payload.email.trim().toLowerCase();
  if (usersStore.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    throw new ApiClientError({
      message: `A user with email "${normalizedEmail}" already exists.`,
      statusCode: 409,
      code: "DUPLICATE_EMAIL",
    });
  }

  const org = getMockOrganizationSnapshot().find((o) => o.id === targetOrgId);
  const created: ManagedUser = {
    id: nextUserId++,
    fullName: payload.fullName.trim(),
    email: normalizedEmail,
    role: payload.role,
    organizationId: targetOrgId,
    organizationName: org?.name ?? `Organization #${targetOrgId}`,
    teamId: payload.teamId,
    teamName: teamNameLookup ? teamNameLookup(payload.teamId) : null,
    accountStatus: "Active",
    invitationStatus: "Pending",
    joinedAt: new Date().toISOString().slice(0, 10),
  };

  usersStore = [created, ...usersStore];
  recordAuditEvent(
    {
      organizationId: created.organizationId,
      organizationName: created.organizationName,
      action: "INVITED",
      category: "USER_MANAGEMENT",
      entityType: "USER",
      entityId: created.id,
      entityDisplayName: created.fullName,
      description: `Invited ${created.fullName} as ${created.role}.`,
      severity: "LOW",
      source: "USER_ACTION",
      changes: [{ field: "role", before: null, after: created.role }],
      metadata: { targetUserId: created.id, assignedRole: created.role },
    },
    {
      userId: actor.userId ?? null,
      role: actor.role,
      organizationId: actor.organizationId,
      fullName: actor.fullName ?? "Workspace Administrator",
    }
  );
  return { ...created };
}

export function mockUpdateUser(
  id: number,
  payload: UpdateUserPayload,
  actor: UserActorContext,
  teamNameLookup?: (teamId: number | null) => string | null
): ManagedUser {
  if (actor.role !== ROLES.SUPER_ADMIN && actor.role !== ROLES.ORG_ADMIN) {
    throw new ApiClientError({
      message: "Only administrators can edit user accounts.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  const existing = mockGetUserById(id, actor);
  if (actor.role !== ROLES.SUPER_ADMIN && payload.role === ROLES.SUPER_ADMIN) {
    throw new ApiClientError({
      message: "Organization administrators cannot assign Super Admin role.",
      statusCode: 403,
      code: "FORBIDDEN_ROLE",
    });
  }

  const normalizedEmail = payload.email.trim().toLowerCase();
  if (
    usersStore.some(
      (u) => u.id !== id && u.email.toLowerCase() === normalizedEmail
    )
  ) {
    throw new ApiClientError({
      message: `Email "${normalizedEmail}" is already assigned to another user.`,
      statusCode: 409,
      code: "DUPLICATE_EMAIL",
    });
  }

  const updated: ManagedUser = {
    ...existing,
    fullName: payload.fullName.trim(),
    email: normalizedEmail,
    role: payload.role,
    teamId: payload.teamId,
    teamName: teamNameLookup ? teamNameLookup(payload.teamId) : existing.teamName,
    accountStatus: payload.accountStatus,
  };

  usersStore = usersStore.map((u) => (u.id === id ? updated : u));
  const roleChanged = existing.role !== updated.role;
  recordAuditEvent(
    {
      organizationId: updated.organizationId,
      organizationName: updated.organizationName,
      action: roleChanged ? "ROLE_CHANGED" : "UPDATED",
      category: "USER_MANAGEMENT",
      entityType: "USER",
      entityId: updated.id,
      entityDisplayName: updated.fullName,
      description: roleChanged
        ? `Changed role for ${updated.fullName} from ${existing.role} to ${updated.role}.`
        : `Updated account profile for ${updated.fullName}.`,
      severity: roleChanged ? "HIGH" : "LOW",
      source: "USER_ACTION",
      changes: [
        ...(roleChanged
          ? [{ field: "role", before: existing.role, after: updated.role }]
          : []),
        ...(existing.teamId !== updated.teamId
          ? [{ field: "teamId", before: existing.teamId, after: updated.teamId }]
          : []),
      ],
      metadata: { targetUserId: updated.id },
    },
    {
      userId: actor.userId ?? null,
      role: actor.role,
      organizationId: actor.organizationId,
      fullName: actor.fullName ?? "Workspace Administrator",
    }
  );
  return { ...updated };
}

export function mockUpdateUserStatus(
  id: number,
  accountStatus: AccountStatus,
  actor: UserActorContext
): ManagedUser {
  if (actor.role !== ROLES.SUPER_ADMIN && actor.role !== ROLES.ORG_ADMIN) {
    throw new ApiClientError({
      message: "Only administrators can change user account status.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  const existing = mockGetUserById(id, actor);
  const updated: ManagedUser = { ...existing, accountStatus };
  usersStore = usersStore.map((u) => (u.id === id ? updated : u));
  recordAuditEvent(
    {
      organizationId: updated.organizationId,
      organizationName: updated.organizationName,
      action: "STATUS_CHANGED",
      category: "USER_MANAGEMENT",
      entityType: "USER",
      entityId: updated.id,
      entityDisplayName: updated.fullName,
      description: `Changed ${updated.fullName} account status from ${existing.accountStatus} to ${accountStatus}.`,
      severity: accountStatus === "Inactive" ? "HIGH" : "MEDIUM",
      source: "USER_ACTION",
      changes: [
        {
          field: "accountStatus",
          before: existing.accountStatus,
          after: accountStatus,
        },
      ],
      metadata: { targetUserId: updated.id },
    },
    {
      userId: actor.userId ?? null,
      role: actor.role,
      organizationId: actor.organizationId,
      fullName: actor.fullName ?? "Workspace Administrator",
    }
  );
  return { ...updated };
}
