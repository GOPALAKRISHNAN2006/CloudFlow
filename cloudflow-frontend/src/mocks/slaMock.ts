import { ApiClientError } from "@/api/client";
import { recordAuditEvent } from "@/mocks/auditEvents";
import {
  getMockEscalationEventsSnapshot,
  getMockEscalationPoliciesSnapshot,
  recordSimulatedEscalationEvents,
} from "@/mocks/escalationMock";
import { generateMockNotification } from "@/mocks/notificationMock";
import {
  canViewIncident,
  getMockIncidentsSnapshot,
  updateMockIncidentSlaPolicyRef,
} from "@/mocks/incidentMock";
import {
  canViewProject,
  getMockProjectsSnapshot,
  updateMockProjectSlaPolicyRef,
} from "@/mocks/projectMock";
import { getMockTeamsSnapshot } from "@/mocks/teamMock";
import { getMockUsersSnapshot } from "@/mocks/userMock";
import type { EscalationEvent } from "@/types/escalation.types";
import type { Incident, IncidentSeverity } from "@/types/incident.types";
import type { PaginatedResult } from "@/types/organization.types";
import type { Project } from "@/types/project.types";
import { ROLES } from "@/types/roles";
import type {
  CreateSlaPolicyPayload,
  SlaActorContext,
  SlaEvaluation,
  SlaMetrics,
  SlaPolicy,
  SlaPolicyActivity,
  SlaPolicyListParams,
  SlaPolicyStatus,
  SlaStatus,
  UpdateSlaPolicyPayload,
} from "@/types/sla.types";
import { evaluateOverallSla } from "@/utils/slaCalculator";

const SEED_SLA_POLICIES: SlaPolicy[] = [
  {
    id: 1,
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    name: "Enterprise 24/7 Production SLA",
    description:
      "Round-the-clock response and resolution commitments for revenue-critical payment and infrastructure workloads.",
    status: "ACTIVE",
    isDefault: true,
    applicableSeverities: ["SEV1", "SEV2", "SEV3", "SEV4"],
    targets: {
      SEV1: { severity: "SEV1", responseTargetMinutes: 15, resolutionTargetMinutes: 240, enabled: true },
      SEV2: { severity: "SEV2", responseTargetMinutes: 30, resolutionTargetMinutes: 480, enabled: true },
      SEV3: { severity: "SEV3", responseTargetMinutes: 120, resolutionTargetMinutes: 1440, enabled: true },
      SEV4: { severity: "SEV4", responseTargetMinutes: 240, resolutionTargetMinutes: 4320, enabled: true },
    },
    businessHours: {
      timezone: "UTC",
      workingDays: [0, 1, 2, 3, 4, 5, 6],
      startTime: "00:00",
      endTime: "23:59",
      holidayDates: [],
      is24x7: true,
    },
    applicableProjectIds: [2],
    escalationPolicyId: 1,
    escalationPolicyName: "Production Critical Escalation Chain",
    createdBy: 1,
    createdByName: "Aarav Mehta",
    createdAt: "2026-02-15",
    updatedAt: "2026-06-14",
  },
  {
    id: 2,
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    name: "Core Business-Hours SLA",
    description:
      "Mon–Fri 09:00–17:00 America/New_York coverage excluding scheduled corporate holidays for internal platform services.",
    status: "ACTIVE",
    isDefault: false,
    applicableSeverities: ["SEV1", "SEV2", "SEV3", "SEV4"],
    targets: {
      SEV1: { severity: "SEV1", responseTargetMinutes: 30, resolutionTargetMinutes: 360, enabled: true },
      SEV2: { severity: "SEV2", responseTargetMinutes: 60, resolutionTargetMinutes: 720, enabled: true },
      SEV3: { severity: "SEV3", responseTargetMinutes: 240, resolutionTargetMinutes: 1920, enabled: true },
      SEV4: { severity: "SEV4", responseTargetMinutes: 480, resolutionTargetMinutes: 3840, enabled: true },
    },
    businessHours: {
      timezone: "America/New_York",
      workingDays: [1, 2, 3, 4, 5],
      startTime: "09:00",
      endTime: "17:00",
      holidayDates: ["2026-07-03", "2026-12-25"],
      is24x7: false,
    },
    applicableProjectIds: [1, 3],
    escalationPolicyId: 2,
    escalationPolicyName: "Standard Engineering Escalation",
    createdBy: 1,
    createdByName: "Aarav Mehta",
    createdAt: "2026-03-05",
    updatedAt: "2026-06-12",
  },
  {
    id: 3,
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    name: "Legacy Standard Support SLA",
    description:
      "Archived legacy SLA profile retained only for reference and not eligible for new project or incident assignment.",
    status: "INACTIVE",
    isDefault: false,
    applicableSeverities: ["SEV2", "SEV3", "SEV4"],
    targets: {
      SEV1: { severity: "SEV1", responseTargetMinutes: 60, resolutionTargetMinutes: 480, enabled: false },
      SEV2: { severity: "SEV2", responseTargetMinutes: 120, resolutionTargetMinutes: 960, enabled: true },
      SEV3: { severity: "SEV3", responseTargetMinutes: 360, resolutionTargetMinutes: 2880, enabled: true },
      SEV4: { severity: "SEV4", responseTargetMinutes: 720, resolutionTargetMinutes: 5760, enabled: true },
    },
    businessHours: {
      timezone: "UTC",
      workingDays: [1, 2, 3, 4, 5],
      startTime: "08:00",
      endTime: "18:00",
      holidayDates: [],
      is24x7: false,
    },
    applicableProjectIds: [],
    escalationPolicyId: null,
    escalationPolicyName: null,
    createdBy: 1,
    createdByName: "Aarav Mehta",
    createdAt: "2025-10-12",
    updatedAt: "2026-02-20",
  },
  {
    id: 4,
    organizationId: 2,
    organizationName: "Northstar Systems",
    name: "Northstar Telemetry 24/7 SLA",
    description:
      "Always-on response and resolution commitments for Northstar real-time telemetry ingestion clusters.",
    status: "ACTIVE",
    isDefault: true,
    applicableSeverities: ["SEV1", "SEV2", "SEV3", "SEV4"],
    targets: {
      SEV1: { severity: "SEV1", responseTargetMinutes: 15, resolutionTargetMinutes: 180, enabled: true },
      SEV2: { severity: "SEV2", responseTargetMinutes: 30, resolutionTargetMinutes: 360, enabled: true },
      SEV3: { severity: "SEV3", responseTargetMinutes: 90, resolutionTargetMinutes: 960, enabled: true },
      SEV4: { severity: "SEV4", responseTargetMinutes: 180, resolutionTargetMinutes: 2880, enabled: true },
    },
    businessHours: {
      timezone: "UTC",
      workingDays: [0, 1, 2, 3, 4, 5, 6],
      startTime: "00:00",
      endTime: "23:59",
      holidayDates: [],
      is24x7: true,
    },
    applicableProjectIds: [7],
    escalationPolicyId: 4,
    escalationPolicyName: "Northstar Telemetry Escalation",
    createdBy: 7,
    createdByName: "Elena Vance",
    createdAt: "2026-03-20",
    updatedAt: "2026-06-11",
  },
];

const SEED_SLA_ACTIVITIES: SlaPolicyActivity[] = [
  {
    id: "sact-1",
    policyId: 1,
    actorId: 1,
    actorName: "Aarav Mehta",
    action: "POLICY_CREATED",
    description: "Created Enterprise 24/7 Production SLA as Acme Cloud Corp default.",
    timestamp: "2026-02-15T10:00:00Z",
  },
  {
    id: "sact-2",
    policyId: 2,
    actorId: 1,
    actorName: "Aarav Mehta",
    action: "PROJECTS_ASSIGNED",
    description: "Assigned Core Business-Hours SLA to CORE-API and IAM-ZERO.",
    timestamp: "2026-03-05T11:30:00Z",
  },
  {
    id: "sact-3",
    policyId: 4,
    actorId: 7,
    actorName: "Elena Vance",
    action: "POLICY_CREATED",
    description: "Configured Northstar Telemetry 24/7 SLA as default policy.",
    timestamp: "2026-03-20T09:00:00Z",
  },
];

function clonePolicy(p: SlaPolicy): SlaPolicy {
  return {
    ...p,
    applicableSeverities: [...p.applicableSeverities],
    targets: {
      SEV1: { ...p.targets.SEV1 },
      SEV2: { ...p.targets.SEV2 },
      SEV3: { ...p.targets.SEV3 },
      SEV4: { ...p.targets.SEV4 },
    },
    businessHours: {
      ...p.businessHours,
      workingDays: [...p.businessHours.workingDays],
      holidayDates: [...p.businessHours.holidayDates],
    },
    applicableProjectIds: [...p.applicableProjectIds],
  };
}

let slaPoliciesStore: SlaPolicy[] = SEED_SLA_POLICIES.map(clonePolicy);
let slaActivitiesStore: SlaPolicyActivity[] = SEED_SLA_ACTIVITIES.map((a) => ({
  ...a,
}));
let nextSlaPolicyId = 5;

export function resetSlaMocks(): void {
  slaPoliciesStore = SEED_SLA_POLICIES.map(clonePolicy);
  slaActivitiesStore = SEED_SLA_ACTIVITIES.map((a) => ({ ...a }));
  nextSlaPolicyId = 5;
}

export function getMockSlaPoliciesSnapshot(): SlaPolicy[] {
  return slaPoliciesStore.map(clonePolicy);
}

export function canViewSlaPolicies(actor: SlaActorContext): boolean {
  if (actor.role === ROLES.SUPER_ADMIN) return true;
  return (
    actor.organizationId !== null &&
    (actor.role === ROLES.ORG_ADMIN ||
      actor.role === ROLES.MANAGER ||
      actor.role === ROLES.EMPLOYEE)
  );
}

export function canManageSlaPolicies(actor: SlaActorContext): boolean {
  return actor.role === ROLES.ORG_ADMIN && actor.organizationId !== null;
}

export function canAssignProjectSlaPolicy(
  project: Pick<Project, "organizationId" | "ownerId" | "teamId">,
  actor: SlaActorContext
): boolean {
  if (actor.role === ROLES.SUPER_ADMIN || actor.role === ROLES.EMPLOYEE) {
    return false;
  }
  if (
    actor.organizationId === null ||
    project.organizationId !== actor.organizationId
  ) {
    return false;
  }
  if (actor.role === ROLES.ORG_ADMIN) return true;
  if (actor.role === ROLES.MANAGER && actor.userId !== null) {
    const leadsTeam = getMockTeamsSnapshot().some(
      (t) => t.id === project.teamId && t.managerId === actor.userId
    );
    return leadsTeam || project.ownerId === actor.userId;
  }
  return false;
}

export function canAssignIncidentSlaPolicy(
  incident: Incident,
  actor: SlaActorContext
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
  return canViewIncident(incident, {
    role: actor.role,
    userId: actor.userId,
    organizationId: actor.organizationId,
  });
}

function getPolicyOrThrow(id: number): SlaPolicy {
  const found = slaPoliciesStore.find((p) => p.id === id);
  if (!found) {
    throw new ApiClientError({
      message: "SLA policy not found.",
      statusCode: 404,
      code: "SLA_POLICY_NOT_FOUND",
    });
  }
  return found;
}

function assertViewScope(policy: SlaPolicy, actor: SlaActorContext): void {
  if (actor.role === ROLES.SUPER_ADMIN) return;
  if (
    actor.organizationId === null ||
    policy.organizationId !== actor.organizationId
  ) {
    throw new ApiClientError({
      message: "SLA policy not found or outside your organization.",
      statusCode: 404,
      code: "SLA_POLICY_NOT_FOUND",
    });
  }
}

function validateSlaPolicyRelations(
  organizationId: number,
  payload: CreateSlaPolicyPayload
): string | null {
  if (payload.applicableSeverities.length === 0) {
    throw new ApiClientError({
      message: "Select at least one applicable severity level.",
      statusCode: 422,
      code: "INVALID_SLA_SEVERITIES",
    });
  }

  const severities: IncidentSeverity[] = ["SEV1", "SEV2", "SEV3", "SEV4"];
  for (const sev of severities) {
    const t = payload.targets[sev];
    if (!t) continue;
    if (t.responseTargetMinutes <= 0 || t.resolutionTargetMinutes <= 0) {
      throw new ApiClientError({
        message: `${sev} SLA targets must be positive minute durations.`,
        statusCode: 422,
        code: "INVALID_SLA_TARGET",
      });
    }
    if (t.resolutionTargetMinutes < t.responseTargetMinutes) {
      throw new ApiClientError({
        message: `${sev} resolution target cannot be shorter than response target.`,
        statusCode: 422,
        code: "INVALID_SLA_TARGET",
      });
    }
  }

  const projects = getMockProjectsSnapshot();
  for (const projectId of payload.applicableProjectIds) {
    const project = projects.find((p) => p.id === projectId);
    if (!project || project.organizationId !== organizationId) {
      throw new ApiClientError({
        message: "Applicable projects must belong to the policy's organization.",
        statusCode: 400,
        code: "CROSS_ORG_PROJECT",
      });
    }
  }

  let escalationPolicyName: string | null = null;
  if (payload.escalationPolicyId !== null) {
    const escPolicies = getMockEscalationPoliciesSnapshot();
    const esc = escPolicies.find((e) => e.id === payload.escalationPolicyId);
    if (!esc || esc.organizationId !== organizationId) {
      throw new ApiClientError({
        message: "Escalation policy must belong to the same organization.",
        statusCode: 400,
        code: "CROSS_ORG_ESCALATION_POLICY",
      });
    }
    escalationPolicyName = esc.name;
  }

  return escalationPolicyName;
}

function recordSlaActivity(
  policyId: number,
  actor: SlaActorContext,
  action: string,
  description: string
): void {
  const users = getMockUsersSnapshot();
  const actorUser = users.find((u) => u.id === actor.userId);
  slaActivitiesStore = [
    {
      id: `sact-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      policyId,
      actorId: actor.userId,
      actorName: actorUser?.fullName ?? actor.fullName ?? "Workspace Admin",
      action,
      description,
      timestamp: new Date().toISOString(),
    },
    ...slaActivitiesStore,
  ];
}

export function mockListSlaPolicies(
  params: SlaPolicyListParams,
  actor: SlaActorContext
): PaginatedResult<SlaPolicy> {
  if (!canViewSlaPolicies(actor)) {
    return {
      items: [],
      total: 0,
      page: 1,
      pageSize: params.pageSize ?? 8,
      totalPages: 1,
    };
  }

  const search = (params.search ?? "").trim().toLowerCase();
  const status = params.status ?? "all";
  const sortBy = params.sortBy ?? "updatedAt";
  const sortOrder = params.sortOrder ?? "desc";
  const pageSize = Math.max(1, params.pageSize ?? 8);

  const filtered = slaPoliciesStore.filter((p) => {
    if (
      actor.role !== ROLES.SUPER_ADMIN &&
      p.organizationId !== actor.organizationId
    ) {
      return false;
    }
    if (status !== "all" && p.status !== status) return false;
    if (
      search &&
      !p.name.toLowerCase().includes(search) &&
      !p.description.toLowerCase().includes(search) &&
      !p.organizationName.toLowerCase().includes(search)
    ) {
      return false;
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    let cmp = 0;
    switch (sortBy) {
      case "name":
        cmp = a.name.localeCompare(b.name);
        break;
      case "status":
        cmp = a.status.localeCompare(b.status);
        break;
      case "responseTarget":
        cmp =
          a.targets.SEV1.responseTargetMinutes -
          b.targets.SEV1.responseTargetMinutes;
        break;
      case "updatedAt":
      default:
        cmp = a.updatedAt.localeCompare(b.updatedAt);
        break;
    }
    return sortOrder === "asc" ? cmp : -cmp;
  });

  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, params.page ?? 1), totalPages);
  const start = (page - 1) * pageSize;

  return {
    items: sorted.slice(start, start + pageSize).map(clonePolicy),
    total,
    page,
    pageSize,
    totalPages,
  };
}

export function mockGetSlaPolicy(
  id: number,
  actor: SlaActorContext
): SlaPolicy {
  const policy = getPolicyOrThrow(id);
  assertViewScope(policy, actor);
  return clonePolicy(policy);
}

export function mockGetSlaPolicyActivity(
  policyId: number,
  actor: SlaActorContext
): SlaPolicyActivity[] {
  const policy = getPolicyOrThrow(policyId);
  assertViewScope(policy, actor);
  return slaActivitiesStore
    .filter((a) => a.policyId === policyId)
    .map((a) => ({ ...a }));
}

export function mockCreateSlaPolicy(
  payload: CreateSlaPolicyPayload,
  actor: SlaActorContext
): SlaPolicy {
  if (
    !canManageSlaPolicies(actor) ||
    actor.organizationId === null ||
    actor.userId === null
  ) {
    throw new ApiClientError({
      message: "Only Organization Admins can create SLA policies.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  const escalationPolicyName = validateSlaPolicyRelations(
    actor.organizationId,
    payload
  );

  const users = getMockUsersSnapshot();
  const creator = users.find((u) => u.id === actor.userId);
  const today = new Date().toISOString().slice(0, 10);
  const id = nextSlaPolicyId++;

  if (payload.isDefault) {
    slaPoliciesStore = slaPoliciesStore.map((p) =>
      p.organizationId === actor.organizationId ? { ...p, isDefault: false } : p
    );
  }

  const created: SlaPolicy = {
    id,
    organizationId: actor.organizationId,
    organizationName:
      actor.organizationId === 1 ? "Acme Cloud Corp" : "Northstar Systems",
    name: payload.name.trim(),
    description: payload.description.trim(),
    status: payload.status,
    isDefault: Boolean(payload.isDefault),
    applicableSeverities: [...payload.applicableSeverities],
    targets: {
      SEV1: { ...payload.targets.SEV1 },
      SEV2: { ...payload.targets.SEV2 },
      SEV3: { ...payload.targets.SEV3 },
      SEV4: { ...payload.targets.SEV4 },
    },
    businessHours: {
      ...payload.businessHours,
      workingDays: [...payload.businessHours.workingDays],
      holidayDates: [...payload.businessHours.holidayDates],
    },
    applicableProjectIds: [...payload.applicableProjectIds],
    escalationPolicyId: payload.escalationPolicyId,
    escalationPolicyName,
    createdBy: actor.userId,
    createdByName: creator?.fullName ?? actor.fullName ?? "Org Admin",
    createdAt: today,
    updatedAt: today,
  };

  slaPoliciesStore = [created, ...slaPoliciesStore];
  recordSlaActivity(
    id,
    actor,
    "POLICY_CREATED",
    `Created SLA policy "${created.name}".`
  );
  recordAuditEvent(
    {
      organizationId: created.organizationId,
      organizationName: created.organizationName,
      action: "CREATED",
      category: "SLA",
      entityType: "SLA_POLICY",
      entityId: created.id,
      entityDisplayName: created.name,
      description: `Created SLA policy "${created.name}".`,
      severity: "MEDIUM",
      source: "USER_ACTION",
      metadata: { slaPolicyId: created.id, isDefault: created.isDefault },
    },
    {
      userId: actor.userId,
      role: actor.role,
      organizationId: actor.organizationId,
      fullName: created.createdByName,
    }
  );
  return clonePolicy(created);
}

export function mockUpdateSlaPolicy(
  id: number,
  payload: UpdateSlaPolicyPayload,
  actor: SlaActorContext
): SlaPolicy {
  const existing = getPolicyOrThrow(id);
  if (
    !canManageSlaPolicies(actor) ||
    existing.organizationId !== actor.organizationId
  ) {
    throw new ApiClientError({
      message: "Only Organization Admins of this tenant can edit SLA policies.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  const escalationPolicyName = validateSlaPolicyRelations(
    existing.organizationId,
    payload
  );

  if (payload.isDefault) {
    slaPoliciesStore = slaPoliciesStore.map((p) =>
      p.organizationId === existing.organizationId && p.id !== id
        ? { ...p, isDefault: false }
        : p
    );
  }

  const updated: SlaPolicy = {
    ...existing,
    name: payload.name.trim(),
    description: payload.description.trim(),
    status: payload.status,
    isDefault: payload.isDefault ?? existing.isDefault,
    applicableSeverities: [...payload.applicableSeverities],
    targets: {
      SEV1: { ...payload.targets.SEV1 },
      SEV2: { ...payload.targets.SEV2 },
      SEV3: { ...payload.targets.SEV3 },
      SEV4: { ...payload.targets.SEV4 },
    },
    businessHours: {
      ...payload.businessHours,
      workingDays: [...payload.businessHours.workingDays],
      holidayDates: [...payload.businessHours.holidayDates],
    },
    applicableProjectIds: [...payload.applicableProjectIds],
    escalationPolicyId: payload.escalationPolicyId,
    escalationPolicyName,
    updatedAt: new Date().toISOString().slice(0, 10),
  };

  slaPoliciesStore = slaPoliciesStore.map((p) => (p.id === id ? updated : p));
  recordSlaActivity(
    id,
    actor,
    "POLICY_UPDATED",
    `Updated targets and schedule for "${updated.name}".`
  );
  recordAuditEvent(
    {
      organizationId: updated.organizationId,
      organizationName: updated.organizationName,
      action: "CONFIGURATION_CHANGED",
      category: "SLA",
      entityType: "SLA_POLICY",
      entityId: updated.id,
      entityDisplayName: updated.name,
      description: `Updated SLA policy "${updated.name}".`,
      severity: "MEDIUM",
      source: "USER_ACTION",
      metadata: { slaPolicyId: updated.id },
    },
    {
      userId: actor.userId,
      role: actor.role,
      organizationId: actor.organizationId,
      fullName: actor.fullName ?? "Organization Admin",
    }
  );
  return clonePolicy(updated);
}

export function mockToggleSlaPolicyStatus(
  id: number,
  status: SlaPolicyStatus,
  actor: SlaActorContext
): SlaPolicy {
  const existing = getPolicyOrThrow(id);
  if (
    !canManageSlaPolicies(actor) ||
    existing.organizationId !== actor.organizationId
  ) {
    throw new ApiClientError({
      message: "Only Organization Admins can activate or deactivate SLA policies.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  const updated: SlaPolicy = {
    ...existing,
    status,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
  slaPoliciesStore = slaPoliciesStore.map((p) => (p.id === id ? updated : p));
  recordSlaActivity(
    id,
    actor,
    status === "ACTIVE" ? "POLICY_ACTIVATED" : "POLICY_DEACTIVATED",
    `${status === "ACTIVE" ? "Activated" : "Deactivated"} SLA policy "${updated.name}".`
  );
  recordAuditEvent(
    {
      organizationId: updated.organizationId,
      organizationName: updated.organizationName,
      action: "STATUS_CHANGED",
      category: "SLA",
      entityType: "SLA_POLICY",
      entityId: updated.id,
      entityDisplayName: updated.name,
      description: `${status === "ACTIVE" ? "Activated" : "Deactivated"} SLA policy "${updated.name}".`,
      severity: "MEDIUM",
      source: "USER_ACTION",
      changes: [{ field: "status", before: existing.status, after: status }],
      metadata: { slaPolicyId: updated.id },
    },
    {
      userId: actor.userId,
      role: actor.role,
      organizationId: actor.organizationId,
      fullName: actor.fullName ?? "Organization Admin",
    }
  );
  return clonePolicy(updated);
}

export function resolveEffectiveProjectSlaPolicy(project: Project): {
  policy: SlaPolicy | null;
  source: "project" | "org_default" | "fallback";
} {
  if (project.slaPolicyId) {
    const explicit = slaPoliciesStore.find(
      (p) =>
        p.id === project.slaPolicyId &&
        p.organizationId === project.organizationId &&
        p.status === "ACTIVE"
    );
    if (explicit) {
      return { policy: clonePolicy(explicit), source: "project" };
    }
  }

  const projectMapped = slaPoliciesStore.find(
    (p) =>
      p.organizationId === project.organizationId &&
      p.status === "ACTIVE" &&
      p.applicableProjectIds.includes(project.id)
  );
  if (projectMapped) {
    return { policy: clonePolicy(projectMapped), source: "project" };
  }

  const orgDefault = slaPoliciesStore.find(
    (p) =>
      p.organizationId === project.organizationId &&
      p.status === "ACTIVE" &&
      p.isDefault
  );
  if (orgDefault) {
    return { policy: clonePolicy(orgDefault), source: "org_default" };
  }

  return { policy: null, source: "fallback" };
}

export function resolveEffectiveIncidentSlaPolicy(incident: Incident): {
  policy: SlaPolicy | null;
  source: SlaEvaluation["resolutionSource"];
} {
  if (incident.slaPolicyId) {
    const explicit = slaPoliciesStore.find(
      (p) =>
        p.id === incident.slaPolicyId &&
        p.organizationId === incident.organizationId &&
        p.status === "ACTIVE"
    );
    if (explicit) {
      return { policy: clonePolicy(explicit), source: "incident" };
    }
  }

  if (incident.projectId !== null) {
    const project = getMockProjectsSnapshot().find(
      (p) => p.id === incident.projectId
    );
    if (project) {
      const fromProject = resolveEffectiveProjectSlaPolicy(project);
      if (fromProject.policy) {
        return fromProject;
      }
    }
  }

  const orgDefault = slaPoliciesStore.find(
    (p) =>
      p.organizationId === incident.organizationId &&
      p.status === "ACTIVE" &&
      p.isDefault
  );
  if (orgDefault) {
    return { policy: clonePolicy(orgDefault), source: "org_default" };
  }

  return { policy: null, source: "fallback" };
}

export function mockGetEffectiveProjectSlaPolicy(
  projectId: number,
  actor: SlaActorContext
): { policy: SlaPolicy | null; source: "project" | "org_default" | "fallback" } {
  const project = getMockProjectsSnapshot().find((p) => p.id === projectId);
  if (!project) {
    throw new ApiClientError({
      message: "Project not found.",
      statusCode: 404,
      code: "PROJECT_NOT_FOUND",
    });
  }
  if (
    actor.role !== ROLES.SUPER_ADMIN &&
    !canViewProject(project, {
      userId: actor.userId,
      role: actor.role,
      organizationId: actor.organizationId,
    })
  ) {
    throw new ApiClientError({
      message: "Project not found or outside your access scope.",
      statusCode: 404,
      code: "PROJECT_NOT_FOUND",
    });
  }
  return resolveEffectiveProjectSlaPolicy(project);
}

export function mockAssignProjectSlaPolicy(
  projectId: number,
  slaPolicyId: number | null,
  actor: SlaActorContext
): { projectId: number; policy: SlaPolicy | null; source: "project" | "org_default" | "fallback" } {
  const project = getMockProjectsSnapshot().find((p) => p.id === projectId);
  if (!project) {
    throw new ApiClientError({
      message: "Project not found.",
      statusCode: 404,
      code: "PROJECT_NOT_FOUND",
    });
  }
  if (!canAssignProjectSlaPolicy(project, actor)) {
    throw new ApiClientError({
      message: "You do not have permission to assign an SLA policy to this project.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  if (slaPolicyId !== null) {
    const policy = getPolicyOrThrow(slaPolicyId);
    if (policy.organizationId !== project.organizationId) {
      throw new ApiClientError({
        message: "SLA policy must belong to the project's organization.",
        statusCode: 400,
        code: "CROSS_ORG_SLA_POLICY",
      });
    }
    if (policy.status !== "ACTIVE") {
      throw new ApiClientError({
        message: "Inactive SLA policies cannot be assigned to a project.",
        statusCode: 422,
        code: "INACTIVE_SLA_POLICY",
      });
    }
  }

  updateMockProjectSlaPolicyRef(projectId, slaPolicyId);
  const updatedProject = getMockProjectsSnapshot().find((p) => p.id === projectId)!;
  const resolved = resolveEffectiveProjectSlaPolicy(updatedProject);

  if (slaPolicyId !== null && resolved.policy) {
    recordSlaActivity(
      slaPolicyId,
      actor,
      "PROJECT_ASSIGNED",
      `Assigned SLA policy to project ${project.key}.`
    );
  }

  return {
    projectId,
    policy: resolved.policy,
    source: resolved.source,
  };
}

export function mockAssignIncidentSlaPolicy(
  incidentId: number,
  slaPolicyId: number | null,
  actor: SlaActorContext
): SlaEvaluation {
  const incident = getMockIncidentsSnapshot().find((i) => i.id === incidentId);
  if (!incident) {
    throw new ApiClientError({
      message: "Incident not found.",
      statusCode: 404,
      code: "INCIDENT_NOT_FOUND",
    });
  }
  if (!canAssignIncidentSlaPolicy(incident, actor)) {
    throw new ApiClientError({
      message: "You do not have permission to assign an SLA policy to this incident.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  if (slaPolicyId !== null) {
    const policy = getPolicyOrThrow(slaPolicyId);
    if (policy.organizationId !== incident.organizationId) {
      throw new ApiClientError({
        message: "SLA policy must belong to the incident's organization.",
        statusCode: 400,
        code: "CROSS_ORG_SLA_POLICY",
      });
    }
    if (policy.status !== "ACTIVE") {
      throw new ApiClientError({
        message: "Inactive SLA policies cannot be assigned to an incident.",
        statusCode: 422,
        code: "INACTIVE_SLA_POLICY",
      });
    }
  }

  updateMockIncidentSlaPolicyRef(incidentId, slaPolicyId);
  const updatedIncident = getMockIncidentsSnapshot().find((i) => i.id === incidentId)!;
  const { policy, source } = resolveEffectiveIncidentSlaPolicy(updatedIncident);
  return evaluateOverallSla(updatedIncident, policy, Date.now(), source);
}

export function mockEvaluateIncidentSla(
  incidentId: number,
  actor: SlaActorContext,
  referenceNowMs: number = Date.now()
): SlaEvaluation {
  const incident = getMockIncidentsSnapshot().find((i) => i.id === incidentId);
  if (!incident) {
    throw new ApiClientError({
      message: "Incident not found.",
      statusCode: 404,
      code: "INCIDENT_NOT_FOUND",
    });
  }
  if (
    !canViewIncident(incident, {
      role: actor.role,
      userId: actor.userId,
      organizationId: actor.organizationId,
    })
  ) {
    throw new ApiClientError({
      message: "Incident not found or outside your workspace scope.",
      statusCode: 404,
      code: "INCIDENT_NOT_FOUND",
    });
  }

  const { policy, source } = resolveEffectiveIncidentSlaPolicy(incident);
  return evaluateOverallSla(incident, policy, referenceNowMs, source);
}

export function mockEvaluateAndRecordIncidentEscalations(
  incidentId: number,
  actor: SlaActorContext,
  referenceNowMs: number = Date.now()
): { evaluation: SlaEvaluation; triggeredEvents: EscalationEvent[] } {
  const incident = getMockIncidentsSnapshot().find((i) => i.id === incidentId);
  if (!incident) {
    throw new ApiClientError({
      message: "Incident not found.",
      statusCode: 404,
      code: "INCIDENT_NOT_FOUND",
    });
  }
  if (!canAssignIncidentSlaPolicy(incident, actor)) {
    throw new ApiClientError({
      message: "Only authorized admins or managers can trigger simulated escalation evaluation.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  const { policy, source } = resolveEffectiveIncidentSlaPolicy(incident);
  const evaluation = evaluateOverallSla(incident, policy, referenceNowMs, source);

  if (!policy || !policy.escalationPolicyId) {
    return { evaluation, triggeredEvents: [] };
  }

  const escPolicy = getMockEscalationPoliciesSnapshot().find(
    (e) =>
      e.id === policy.escalationPolicyId &&
      e.organizationId === incident.organizationId
  );

  if (!escPolicy) {
    return { evaluation, triggeredEvents: [] };
  }

  const triggeredEvents = recordSimulatedEscalationEvents(
    incident,
    evaluation,
    escPolicy,
    referenceNowMs
  );

  const slaRecipient = incident.assigneeId ?? incident.reporterId;
  if (
    evaluation.overallStatus === "AT_RISK" ||
    evaluation.overallStatus === "BREACHED"
  ) {
    recordAuditEvent(
      {
        organizationId: incident.organizationId,
        organizationName: incident.organizationName,
        action: "ESCALATED",
        category: "SLA",
        entityType: "SLA_POLICY",
        entityId: policy.id,
        entityDisplayName: `${incident.incidentNumber} · ${policy.name}`,
        description: `Simulated SLA evaluation reported ${evaluation.overallStatus} for ${incident.incidentNumber}.`,
        severity: evaluation.overallStatus === "BREACHED" ? "CRITICAL" : "HIGH",
        source: "SYSTEM",
        systemActorName: "SLA Simulation Engine",
        dedupeKey: `audit-sla-${evaluation.overallStatus}-${incident.id}-${policy.id}`,
        metadata: {
          incidentId: incident.id,
          projectId: incident.projectId,
          teamId: incident.teamId,
          slaStatus: evaluation.overallStatus,
        },
      },
      { userId: null, role: null, organizationId: incident.organizationId }
    );
    generateMockNotification({
      organizationId: incident.organizationId,
      recipientUserId: slaRecipient,
      actorUserId: null,
      actorName: "SLA Simulation Engine",
      title:
        evaluation.overallStatus === "BREACHED"
          ? `SLA breached on ${incident.incidentNumber}`
          : `SLA at risk on ${incident.incidentNumber}`,
      message: `${incident.title} (${policy.name}) status evaluated as ${evaluation.overallStatus}.`,
      type:
        evaluation.overallStatus === "BREACHED" ? "SLA_BREACHED" : "SLA_AT_RISK",
      category: "SLA",
      priority: evaluation.overallStatus === "BREACHED" ? "URGENT" : "HIGH",
      relatedEntityType: "INCIDENT",
      relatedEntityId: incident.id,
      actionUrl: `/incidents/${incident.id}`,
      dedupeKey: `sla-${evaluation.overallStatus}-${incident.id}-${policy.id}`,
      allowSelfNotify: true,
    });
  }

  for (const ev of triggeredEvents) {
    recordAuditEvent(
      {
        organizationId: incident.organizationId,
        organizationName: incident.organizationName,
        action: "ESCALATED",
        category: "ESCALATION",
        entityType: "ESCALATION_POLICY",
        entityId: escPolicy.id,
        entityDisplayName: `${ev.incidentNumber} · ${ev.escalationPolicyName}`,
        description: `Level ${ev.levelNumber} escalation triggered (${ev.triggerCondition}).`,
        severity: "HIGH",
        source: "SYSTEM",
        systemActorName: "Escalation Engine (Simulated)",
        dedupeKey: `audit-esc-${ev.id}`,
        metadata: {
          incidentId: incident.id,
          projectId: incident.projectId,
          teamId: incident.teamId,
          escalationPolicyId: escPolicy.id,
          levelNumber: ev.levelNumber,
        },
      },
      { userId: null, role: null, organizationId: incident.organizationId }
    );
    const matchedLevel = escPolicy.levels.find((l) => l.id === ev.levelId);
    const escRecipient =
      matchedLevel?.targetUserId ?? incident.assigneeId ?? incident.reporterId;
    generateMockNotification({
      organizationId: incident.organizationId,
      recipientUserId: escRecipient,
      actorUserId: null,
      actorName: "Escalation Engine (Simulated)",
      title: `Escalation Level ${ev.levelNumber} triggered on ${ev.incidentNumber}`,
      message: `${ev.escalationPolicyName}: ${ev.notificationDescription}`,
      type: "ESCALATION_TRIGGERED",
      category: "ESCALATION",
      priority: "URGENT",
      relatedEntityType: "INCIDENT",
      relatedEntityId: incident.id,
      actionUrl: `/incidents/${incident.id}`,
      dedupeKey: `esc-notif-${ev.id}`,
      allowSelfNotify: true,
    });
  }

  return { evaluation, triggeredEvents };
}

export function mockListIncidentsBySlaStatus(
  statusFilter: SlaStatus | "all",
  actor: SlaActorContext,
  referenceNowMs: number = Date.now()
): Array<{ incident: Incident; evaluation: SlaEvaluation }> {
  const visible = getMockIncidentsSnapshot().filter((inc) =>
    canViewIncident(inc, {
      role: actor.role,
      userId: actor.userId,
      organizationId: actor.organizationId,
    })
  );

  return visible
    .map((incident) => {
      const { policy, source } = resolveEffectiveIncidentSlaPolicy(incident);
      const evaluation = evaluateOverallSla(
        incident,
        policy,
        referenceNowMs,
        source
      );
      return { incident, evaluation };
    })
    .filter((row) =>
      statusFilter === "all" ? true : row.evaluation.overallStatus === statusFilter
    );
}

export function mockGetSlaMetrics(
  actor: SlaActorContext,
  referenceNowMs: number = Date.now()
): SlaMetrics {
  const rows = mockListIncidentsBySlaStatus("all", actor, referenceNowMs);
  const totalEvaluated = rows.length;

  const met = rows.filter((r) => r.evaluation.overallStatus === "MET").length;
  const withinTarget = rows.filter(
    (r) => r.evaluation.overallStatus === "WITHIN_TARGET"
  ).length;
  const atRisk = rows.filter(
    (r) => r.evaluation.overallStatus === "AT_RISK"
  ).length;
  const breached = rows.filter(
    (r) => r.evaluation.overallStatus === "BREACHED"
  ).length;
  const notStarted = rows.filter(
    (r) => r.evaluation.overallStatus === "NOT_STARTED"
  ).length;

  const responseCompliant = rows.filter(
    (r) => r.evaluation.responseStatus !== "BREACHED"
  ).length;
  const resolutionCompliant = rows.filter(
    (r) => r.evaluation.resolutionStatus !== "BREACHED"
  ).length;

  const responseCompliancePercentage =
    totalEvaluated > 0 ? Math.round((responseCompliant / totalEvaluated) * 100) : 100;
  const resolutionCompliancePercentage =
    totalEvaluated > 0
      ? Math.round((resolutionCompliant / totalEvaluated) * 100)
      : 100;

  const visibleIncidentIds = new Set(rows.map((r) => r.incident.id));
  const escalationCount = getMockEscalationEventsSnapshot().filter(
    (ev) =>
      (actor.role === ROLES.SUPER_ADMIN ||
        ev.organizationId === actor.organizationId) &&
      visibleIncidentIds.has(ev.incidentId)
  ).length;

  const severities: IncidentSeverity[] = ["SEV1", "SEV2", "SEV3", "SEV4"];
  const bySeverity = severities.map((sev) => {
    const subset = rows.filter((r) => r.incident.severity === sev);
    const sevMetOrWithin = subset.filter(
      (r) =>
        r.evaluation.overallStatus === "MET" ||
        r.evaluation.overallStatus === "WITHIN_TARGET"
    ).length;
    const sevAtRisk = subset.filter(
      (r) => r.evaluation.overallStatus === "AT_RISK"
    ).length;
    const sevBreached = subset.filter(
      (r) => r.evaluation.overallStatus === "BREACHED"
    ).length;
    const compliancePercentage =
      subset.length > 0
        ? Math.round(((subset.length - sevBreached) / subset.length) * 100)
        : 100;

    return {
      severity: sev,
      total: subset.length,
      metOrWithin: sevMetOrWithin,
      atRisk: sevAtRisk,
      breached: sevBreached,
      compliancePercentage,
    };
  });

  return {
    totalEvaluated,
    met,
    withinTarget,
    atRisk,
    breached,
    notStarted,
    responseCompliancePercentage,
    resolutionCompliancePercentage,
    escalationCount,
    bySeverity,
    breachTrends: [
      { period: "Mon", met: 3, atRisk: 1, breached: 0 },
      { period: "Tue", met: 2, atRisk: 1, breached: 1 },
      { period: "Wed", met: 4, atRisk: 2, breached: 1 },
      { period: "Thu", met: 3, atRisk: 1, breached: 0 },
      { period: "Fri", met, atRisk, breached },
    ],
    isSimulated: true,
  };
}
