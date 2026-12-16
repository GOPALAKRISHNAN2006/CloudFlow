import { ApiClientError } from "@/api/client";
import { recordAuditEvent } from "@/mocks/auditEvents";
import { canViewIncident, getMockIncidentsSnapshot } from "@/mocks/incidentMock";
import { getMockTeamsSnapshot } from "@/mocks/teamMock";
import { getMockUsersSnapshot } from "@/mocks/userMock";
import type {
  CreateEscalationPolicyPayload,
  EscalationActorContext,
  EscalationEvent,
  EscalationLevel,
  EscalationPolicy,
  EscalationPolicyListParams,
  EscalationPolicyStatus,
  UpdateEscalationPolicyPayload,
} from "@/types/escalation.types";
import type { Incident } from "@/types/incident.types";
import type { PaginatedResult } from "@/types/organization.types";
import { ROLES } from "@/types/roles";
import type { SlaEvaluation } from "@/types/sla.types";

const SEED_ESCALATION_POLICIES: EscalationPolicy[] = [
  {
    id: 1,
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    name: "Production Critical Escalation Chain",
    description:
      "Multi-tier escalation notifying assignee, team lead, and org administrator when critical SLAs approach or breach targets.",
    status: "ACTIVE",
    levels: [
      {
        id: "esc-lvl-1",
        levelNumber: 1,
        triggerCondition: "RESPONSE_APPROACHING",
        triggerThresholdPercentage: 75,
        targetType: "ASSIGNEE",
        targetUserId: null,
        targetTeamId: null,
        notificationDescription:
          "Alert primary responder when 75% of acknowledgement window has elapsed.",
      },
      {
        id: "esc-lvl-2",
        levelNumber: 2,
        triggerCondition: "RESPONSE_BREACHED",
        triggerThresholdPercentage: 100,
        targetType: "TEAM_LEAD",
        targetUserId: null,
        targetTeamId: 2,
        notificationDescription:
          "Escalate to Checkout SRE team lead immediately upon response SLA breach.",
      },
      {
        id: "esc-lvl-3",
        levelNumber: 3,
        triggerCondition: "RESOLUTION_BREACHED",
        triggerThresholdPercentage: 100,
        targetType: "ORG_ADMIN",
        targetUserId: 1,
        targetTeamId: null,
        notificationDescription:
          "Notify Organization Admin Aarav Mehta if resolution target is exceeded.",
      },
    ],
    createdBy: 1,
    createdByName: "Aarav Mehta",
    createdAt: "2026-03-01",
    updatedAt: "2026-06-10",
  },
  {
    id: 2,
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    name: "Standard Engineering Escalation",
    description:
      "Business-hours escalation path alerting engineering managers at 80% resolution threshold and on breach.",
    status: "ACTIVE",
    levels: [
      {
        id: "esc-lvl-4",
        levelNumber: 1,
        triggerCondition: "RESOLUTION_APPROACHING",
        triggerThresholdPercentage: 80,
        targetType: "MANAGER",
        targetUserId: 2,
        targetTeamId: 1,
        notificationDescription:
          "Notify Platform Engineering manager Priya Nair at 80% of resolution window.",
      },
      {
        id: "esc-lvl-5",
        levelNumber: 2,
        triggerCondition: "RESOLUTION_BREACHED",
        triggerThresholdPercentage: 100,
        targetType: "ORG_ADMIN",
        targetUserId: 1,
        targetTeamId: null,
        notificationDescription:
          "Escalate breached business-hours incident to Organization Admin.",
      },
    ],
    createdBy: 1,
    createdByName: "Aarav Mehta",
    createdAt: "2026-03-14",
    updatedAt: "2026-06-12",
  },
  {
    id: 3,
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    name: "Legacy Pager Escalation",
    description:
      "Deprecated two-step escalation chain preserved for historical records.",
    status: "INACTIVE",
    levels: [
      {
        id: "esc-lvl-6",
        levelNumber: 1,
        triggerCondition: "RESOLUTION_BREACHED",
        triggerThresholdPercentage: 100,
        targetType: "ORG_ADMIN",
        targetUserId: 1,
        targetTeamId: null,
        notificationDescription: "Legacy fallback breach notification.",
      },
    ],
    createdBy: 1,
    createdByName: "Aarav Mehta",
    createdAt: "2025-11-10",
    updatedAt: "2026-02-01",
  },
  {
    id: 4,
    organizationId: 2,
    organizationName: "Northstar Systems",
    name: "Northstar Telemetry Escalation",
    description:
      "Immediate manager and org-admin escalation for Northstar ingestion incidents.",
    status: "ACTIVE",
    levels: [
      {
        id: "esc-lvl-7",
        levelNumber: 1,
        triggerCondition: "RESPONSE_BREACHED",
        triggerThresholdPercentage: 100,
        targetType: "MANAGER",
        targetUserId: 8,
        targetTeamId: 4,
        notificationDescription:
          "Escalate unacknowledged telemetry incident to Core Telemetry lead Marcus Cole.",
      },
      {
        id: "esc-lvl-8",
        levelNumber: 2,
        triggerCondition: "RESOLUTION_BREACHED",
        triggerThresholdPercentage: 100,
        targetType: "ORG_ADMIN",
        targetUserId: 7,
        targetTeamId: null,
        notificationDescription:
          "Notify Northstar Org Admin Elena Vance on resolution breach.",
      },
    ],
    createdBy: 7,
    createdByName: "Elena Vance",
    createdAt: "2026-04-02",
    updatedAt: "2026-06-05",
  },
];

const SEED_ESCALATION_EVENTS: EscalationEvent[] = [
  {
    id: "eevt-1",
    incidentId: 1,
    incidentNumber: "INC-2026-0001",
    incidentTitle: "Checkout API read-replica lag spike",
    organizationId: 1,
    slaPolicyId: 1,
    escalationPolicyId: 1,
    escalationPolicyName: "Production Critical Escalation Chain",
    levelId: "esc-lvl-3",
    levelNumber: 3,
    triggerCondition: "RESOLUTION_BREACHED",
    targetType: "ORG_ADMIN",
    targetLabel: "Aarav Mehta (Organization Administrator)",
    notificationDescription:
      "Notify Organization Admin Aarav Mehta if resolution target is exceeded.",
    triggeredAt: "2026-06-15T12:16:00Z",
    isSimulated: true,
  },
  {
    id: "eevt-2",
    incidentId: 3,
    incidentNumber: "INC-2026-0003",
    incidentTitle: "Unassigned webhook retry dead-letter backlog",
    organizationId: 1,
    slaPolicyId: 1,
    escalationPolicyId: 1,
    escalationPolicyName: "Production Critical Escalation Chain",
    levelId: "esc-lvl-1",
    levelNumber: 1,
    triggerCondition: "RESPONSE_APPROACHING",
    targetType: "ASSIGNEE",
    targetLabel: "Checkout SRE On-Call (Incident Assignee)",
    notificationDescription:
      "Alert primary responder when 75% of acknowledgement window has elapsed.",
    triggeredAt: "2026-06-15T10:34:00Z",
    isSimulated: true,
  },
  {
    id: "eevt-3",
    incidentId: 9,
    incidentNumber: "INC-2026-0009",
    incidentTitle: "Northstar Kafka partition consumer rebalance stall",
    organizationId: 2,
    slaPolicyId: 4,
    escalationPolicyId: 4,
    escalationPolicyName: "Northstar Telemetry Escalation",
    levelId: "esc-lvl-7",
    levelNumber: 1,
    triggerCondition: "RESPONSE_BREACHED",
    targetType: "MANAGER",
    targetLabel: "Marcus Cole (Manager)",
    notificationDescription:
      "Escalate unacknowledged telemetry incident to Core Telemetry lead Marcus Cole.",
    triggeredAt: "2026-06-15T06:20:00Z",
    isSimulated: true,
  },
];

function clonePolicy(p: EscalationPolicy): EscalationPolicy {
  return {
    ...p,
    levels: p.levels.map((l) => ({ ...l })),
  };
}

let escalationPoliciesStore: EscalationPolicy[] =
  SEED_ESCALATION_POLICIES.map(clonePolicy);
let escalationEventsStore: EscalationEvent[] = SEED_ESCALATION_EVENTS.map((e) => ({
  ...e,
}));
let nextEscalationPolicyId = 5;

export function resetEscalationMocks(): void {
  escalationPoliciesStore = SEED_ESCALATION_POLICIES.map(clonePolicy);
  escalationEventsStore = SEED_ESCALATION_EVENTS.map((e) => ({ ...e }));
  nextEscalationPolicyId = 5;
}

export function getMockEscalationPoliciesSnapshot(): EscalationPolicy[] {
  return escalationPoliciesStore.map(clonePolicy);
}

export function getMockEscalationEventsSnapshot(): EscalationEvent[] {
  return escalationEventsStore.map((e) => ({ ...e }));
}

export function canViewEscalationPolicies(
  actor: EscalationActorContext
): boolean {
  if (actor.role === ROLES.SUPER_ADMIN) return true;
  return (
    actor.organizationId !== null &&
    (actor.role === ROLES.ORG_ADMIN ||
      actor.role === ROLES.MANAGER ||
      actor.role === ROLES.EMPLOYEE)
  );
}

export function canManageEscalationPolicies(
  actor: EscalationActorContext
): boolean {
  return actor.role === ROLES.ORG_ADMIN && actor.organizationId !== null;
}

function validateEscalationTargets(
  organizationId: number,
  levels: EscalationLevel[]
): void {
  const users = getMockUsersSnapshot();
  const teams = getMockTeamsSnapshot();

  const seenLevels = new Set<number>();
  for (const lvl of levels) {
    if (seenLevels.has(lvl.levelNumber)) {
      throw new ApiClientError({
        message: `Duplicate escalation level number ${lvl.levelNumber}.`,
        statusCode: 422,
        code: "DUPLICATE_ESCALATION_LEVEL",
      });
    }
    seenLevels.add(lvl.levelNumber);

    const isApproaching =
      lvl.triggerCondition === "RESPONSE_APPROACHING" ||
      lvl.triggerCondition === "RESOLUTION_APPROACHING";
    if (
      isApproaching &&
      (lvl.triggerThresholdPercentage < 50 || lvl.triggerThresholdPercentage >= 100)
    ) {
      throw new ApiClientError({
        message: "Approaching trigger thresholds must be between 50% and 99%.",
        statusCode: 422,
        code: "INVALID_ESCALATION_THRESHOLD",
      });
    }
    if (!isApproaching && lvl.triggerThresholdPercentage < 100) {
      throw new ApiClientError({
        message: "Breached trigger thresholds must be at least 100%.",
        statusCode: 422,
        code: "INVALID_ESCALATION_THRESHOLD",
      });
    }

    if (lvl.targetUserId !== null) {
      const user = users.find((u) => u.id === lvl.targetUserId);
      if (!user || user.organizationId !== organizationId) {
        throw new ApiClientError({
          message: "Escalation target user must belong to the same organization.",
          statusCode: 400,
          code: "CROSS_ORG_ESCALATION_TARGET",
        });
      }
    }

    if (lvl.targetTeamId !== null) {
      const team = teams.find((t) => t.id === lvl.targetTeamId);
      if (!team || team.organizationId !== organizationId) {
        throw new ApiClientError({
          message: "Escalation target team must belong to the same organization.",
          statusCode: 400,
          code: "CROSS_ORG_ESCALATION_TARGET",
        });
      }
    }
  }
}

function getPolicyOrThrow(id: number): EscalationPolicy {
  const found = escalationPoliciesStore.find((p) => p.id === id);
  if (!found) {
    throw new ApiClientError({
      message: "Escalation policy not found.",
      statusCode: 404,
      code: "ESCALATION_POLICY_NOT_FOUND",
    });
  }
  return found;
}

function assertViewScope(
  policy: EscalationPolicy,
  actor: EscalationActorContext
): void {
  if (actor.role === ROLES.SUPER_ADMIN) return;
  if (
    actor.organizationId === null ||
    policy.organizationId !== actor.organizationId
  ) {
    throw new ApiClientError({
      message: "Escalation policy not found or outside your organization.",
      statusCode: 404,
      code: "ESCALATION_POLICY_NOT_FOUND",
    });
  }
}

export function mockListEscalationPolicies(
  params: EscalationPolicyListParams,
  actor: EscalationActorContext
): PaginatedResult<EscalationPolicy> {
  if (!canViewEscalationPolicies(actor)) {
    return { items: [], total: 0, page: 1, pageSize: params.pageSize ?? 8, totalPages: 1 };
  }

  const search = (params.search ?? "").trim().toLowerCase();
  const status = params.status ?? "all";
  const pageSize = Math.max(1, params.pageSize ?? 8);

  const filtered = escalationPoliciesStore.filter((p) => {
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
      !p.description.toLowerCase().includes(search)
    ) {
      return false;
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt)
  );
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

export function mockGetEscalationPolicy(
  id: number,
  actor: EscalationActorContext
): EscalationPolicy {
  const policy = getPolicyOrThrow(id);
  assertViewScope(policy, actor);
  return clonePolicy(policy);
}

export function mockCreateEscalationPolicy(
  payload: CreateEscalationPolicyPayload,
  actor: EscalationActorContext
): EscalationPolicy {
  if (!canManageEscalationPolicies(actor) || actor.organizationId === null || actor.userId === null) {
    throw new ApiClientError({
      message: "Only Organization Admins can create escalation policies.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  validateEscalationTargets(actor.organizationId, payload.levels);

  const users = getMockUsersSnapshot();
  const creator = users.find((u) => u.id === actor.userId);
  const today = new Date().toISOString().slice(0, 10);

  const created: EscalationPolicy = {
    id: nextEscalationPolicyId++,
    organizationId: actor.organizationId,
    organizationName:
      actor.organizationId === 1 ? "Acme Cloud Corp" : "Northstar Systems",
    name: payload.name.trim(),
    description: payload.description.trim(),
    status: payload.status,
    levels: payload.levels
      .map((l) => ({ ...l }))
      .sort((a, b) => a.levelNumber - b.levelNumber),
    createdBy: actor.userId,
    createdByName: creator?.fullName ?? actor.fullName ?? "Org Admin",
    createdAt: today,
    updatedAt: today,
  };

  escalationPoliciesStore = [created, ...escalationPoliciesStore];
  recordAuditEvent(
    {
      organizationId: created.organizationId,
      organizationName: created.organizationName,
      action: "CREATED",
      category: "ESCALATION",
      entityType: "ESCALATION_POLICY",
      entityId: created.id,
      entityDisplayName: created.name,
      description: `Created escalation policy "${created.name}" (${created.levels.length} levels).`,
      severity: "MEDIUM",
      source: "USER_ACTION",
      metadata: { escalationPolicyId: created.id },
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

export function mockUpdateEscalationPolicy(
  id: number,
  payload: UpdateEscalationPolicyPayload,
  actor: EscalationActorContext
): EscalationPolicy {
  const existing = getPolicyOrThrow(id);
  if (
    !canManageEscalationPolicies(actor) ||
    existing.organizationId !== actor.organizationId
  ) {
    throw new ApiClientError({
      message: "Only Organization Admins of this tenant can edit escalation policies.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  validateEscalationTargets(existing.organizationId, payload.levels);

  const today = new Date().toISOString().slice(0, 10);
  const updated: EscalationPolicy = {
    ...existing,
    name: payload.name.trim(),
    description: payload.description.trim(),
    status: payload.status,
    levels: payload.levels
      .map((l) => ({ ...l }))
      .sort((a, b) => a.levelNumber - b.levelNumber),
    updatedAt: today,
  };

  escalationPoliciesStore = escalationPoliciesStore.map((p) =>
    p.id === id ? updated : p
  );
  recordAuditEvent(
    {
      organizationId: updated.organizationId,
      organizationName: updated.organizationName,
      action: "CONFIGURATION_CHANGED",
      category: "ESCALATION",
      entityType: "ESCALATION_POLICY",
      entityId: updated.id,
      entityDisplayName: updated.name,
      description: `Updated escalation policy "${updated.name}".`,
      severity: "MEDIUM",
      source: "USER_ACTION",
      metadata: { escalationPolicyId: updated.id },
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

export function mockToggleEscalationPolicyStatus(
  id: number,
  status: EscalationPolicyStatus,
  actor: EscalationActorContext
): EscalationPolicy {
  const existing = getPolicyOrThrow(id);
  if (
    !canManageEscalationPolicies(actor) ||
    existing.organizationId !== actor.organizationId
  ) {
    throw new ApiClientError({
      message: "Only Organization Admins can activate or deactivate escalation policies.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  const updated: EscalationPolicy = {
    ...existing,
    status,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
  escalationPoliciesStore = escalationPoliciesStore.map((p) =>
    p.id === id ? updated : p
  );
  return clonePolicy(updated);
}

export function evaluateEligibleEscalationLevels(
  incident: Pick<Incident, "acknowledgedAt" | "resolvedAt" | "closedAt" | "status">,
  evaluation: SlaEvaluation,
  policy: EscalationPolicy
): EscalationLevel[] {
  if (policy.status !== "ACTIVE") return [];
  if (incident.status === "RESOLVED" || incident.status === "CLOSED") {
    return [];
  }

  const responsePct =
    evaluation.responseTargetMinutes > 0
      ? Math.round(
          (evaluation.responseElapsedMinutes / evaluation.responseTargetMinutes) *
            100
        )
      : 0;
  const resolutionPct =
    evaluation.resolutionTargetMinutes > 0
      ? Math.round(
          (evaluation.resolutionElapsedMinutes /
            evaluation.resolutionTargetMinutes) *
            100
        )
      : 0;

  return policy.levels.filter((level) => {
    switch (level.triggerCondition) {
      case "RESPONSE_APPROACHING":
        return (
          !incident.acknowledgedAt &&
          evaluation.responseStatus !== "MET" &&
          evaluation.responseStatus !== "NOT_STARTED" &&
          responsePct >= level.triggerThresholdPercentage
        );
      case "RESPONSE_BREACHED":
        return (
          evaluation.responseStatus === "BREACHED" &&
          responsePct >= level.triggerThresholdPercentage
        );
      case "RESOLUTION_APPROACHING":
        return (
          evaluation.resolutionStatus !== "MET" &&
          evaluation.resolutionStatus !== "NOT_STARTED" &&
          resolutionPct >= level.triggerThresholdPercentage
        );
      case "RESOLUTION_BREACHED":
        return (
          evaluation.resolutionStatus === "BREACHED" &&
          resolutionPct >= level.triggerThresholdPercentage
        );
      default:
        return false;
    }
  });
}

function resolveTargetLabel(incident: Incident, level: EscalationLevel): string {
  const users = getMockUsersSnapshot();
  const teams = getMockTeamsSnapshot();

  if (level.targetUserId !== null) {
    const user = users.find((u) => u.id === level.targetUserId);
    if (user) return `${user.fullName} (${level.targetType})`;
  }
  if (level.targetTeamId !== null) {
    const team = teams.find((t) => t.id === level.targetTeamId);
    if (team) return `${team.name} (${level.targetType})`;
  }

  if (level.targetType === "ASSIGNEE") {
    return incident.assigneeName
      ? `${incident.assigneeName} (Incident Assignee)`
      : `${incident.teamName} On-Call (Unassigned Assignee)`;
  }
  if (level.targetType === "TEAM_LEAD") {
    return `${incident.teamName} Lead (Team Lead)`;
  }
  return level.targetType;
}

export function recordSimulatedEscalationEvents(
  incident: Incident,
  evaluation: SlaEvaluation,
  escalationPolicy: EscalationPolicy,
  referenceNowMs: number
): EscalationEvent[] {
  const eligible = evaluateEligibleEscalationLevels(
    incident,
    evaluation,
    escalationPolicy
  );

  const newlyCreated: EscalationEvent[] = [];
  const triggeredAt = new Date(referenceNowMs).toISOString();

  for (const level of eligible) {
    const alreadyTriggered = escalationEventsStore.some(
      (ev) =>
        ev.incidentId === incident.id &&
        ev.escalationPolicyId === escalationPolicy.id &&
        ev.levelId === level.id
    );
    if (alreadyTriggered) {
      continue;
    }

    const evt: EscalationEvent = {
      id: `eevt-${incident.id}-${escalationPolicy.id}-${level.id}`,
      incidentId: incident.id,
      incidentNumber: incident.incidentNumber,
      incidentTitle: incident.title,
      organizationId: incident.organizationId,
      slaPolicyId: evaluation.policyId,
      escalationPolicyId: escalationPolicy.id,
      escalationPolicyName: escalationPolicy.name,
      levelId: level.id,
      levelNumber: level.levelNumber,
      triggerCondition: level.triggerCondition,
      targetType: level.targetType,
      targetLabel: resolveTargetLabel(incident, level),
      notificationDescription: level.notificationDescription,
      triggeredAt,
      isSimulated: true,
    };
    newlyCreated.push(evt);
  }

  if (newlyCreated.length > 0) {
    escalationEventsStore = [...newlyCreated, ...escalationEventsStore];
  }

  return newlyCreated.map((e) => ({ ...e }));
}

export function mockListEscalationHistory(
  params: { incidentId?: number; policyId?: number },
  actor: EscalationActorContext
): EscalationEvent[] {
  if (!canViewEscalationPolicies(actor)) return [];

  const incidents = getMockIncidentsSnapshot();
  return escalationEventsStore
    .filter((ev) => {
      if (
        actor.role !== ROLES.SUPER_ADMIN &&
        ev.organizationId !== actor.organizationId
      ) {
        return false;
      }
      if (params.incidentId !== undefined && ev.incidentId !== params.incidentId) {
        return false;
      }
      if (params.policyId !== undefined && ev.escalationPolicyId !== params.policyId) {
        return false;
      }
      if (actor.role === ROLES.EMPLOYEE || actor.role === ROLES.MANAGER) {
        const inc = incidents.find((i) => i.id === ev.incidentId);
        if (
          inc &&
          !canViewIncident(inc, {
            role: actor.role,
            userId: actor.userId,
            organizationId: actor.organizationId,
          })
        ) {
          return false;
        }
      }
      return true;
    })
    .sort((a, b) => b.triggeredAt.localeCompare(a.triggeredAt))
    .map((e) => ({ ...e }));
}
