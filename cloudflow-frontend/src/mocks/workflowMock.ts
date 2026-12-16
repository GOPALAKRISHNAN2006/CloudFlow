import { ApiClientError } from "@/api/client";
import { recordAuditEvent } from "@/mocks/auditEvents";
import { getMockOrganizationSnapshot } from "@/mocks/organizationMock";
import {
  canEditProject,
  getMockProjectsSnapshot,
  updateMockProjectWorkflowRef,
} from "@/mocks/projectMock";
import type { PaginatedResult } from "@/types/organization.types";
import type { Project } from "@/types/project.types";
import { ROLES } from "@/types/roles";
import type { Task, TaskStatus } from "@/types/task.types";
import {
  WORKFLOW_REQUIRED_FIELD_LABELS,
  type CreateWorkflowPayload,
  type EffectiveWorkflowResult,
  type TransitionValidationResult,
  type UpdateWorkflowPayload,
  type Workflow,
  type WorkflowActorContext,
  type WorkflowListParams,
  type WorkflowRequiredField,
  type WorkflowStage,
  type WorkflowTransition,
} from "@/types/workflow.types";

const BASE_STAGES_ORG1: WorkflowStage[] = [
  {
    id: "stage-todo",
    name: "To Do",
    description: "Queued and triaged work items ready for sprint pickup.",
    order: 1,
    color: "slate",
    taskStatus: "TODO",
    isTerminal: false,
  },
  {
    id: "stage-in-progress",
    name: "In Progress",
    description: "Active engineering implementation and testing.",
    order: 2,
    color: "blue",
    taskStatus: "IN_PROGRESS",
    isTerminal: false,
  },
  {
    id: "stage-in-review",
    name: "In Review",
    description: "Pull request review and staging verification.",
    order: 3,
    color: "indigo",
    taskStatus: "IN_REVIEW",
    isTerminal: false,
  },
  {
    id: "stage-blocked",
    name: "Blocked",
    description: "Waiting on external approval, quota, or dependency.",
    order: 4,
    color: "rose",
    taskStatus: "BLOCKED",
    isTerminal: false,
  },
  {
    id: "stage-done",
    name: "Done",
    description: "Approved, merged, and verified deliverable.",
    order: 5,
    color: "emerald",
    taskStatus: "DONE",
    isTerminal: true,
  },
  {
    id: "stage-cancelled",
    name: "Cancelled",
    description: "Closed without execution or superseded.",
    order: 6,
    color: "amber",
    taskStatus: "CANCELLED",
    isTerminal: true,
  },
];

const STANDARD_TRANSITIONS: WorkflowTransition[] = [
  {
    id: "tr-1",
    fromStageId: "stage-todo",
    toStageId: "stage-in-progress",
    description: "Start active work",
    allowedRoles: [ROLES.ORG_ADMIN, ROLES.MANAGER, ROLES.EMPLOYEE],
    requireConfirmation: false,
    requiredFields: [],
  },
  {
    id: "tr-2",
    fromStageId: "stage-todo",
    toStageId: "stage-blocked",
    description: "Mark queued task as blocked",
    allowedRoles: [ROLES.ORG_ADMIN, ROLES.MANAGER, ROLES.EMPLOYEE],
    requireConfirmation: false,
    requiredFields: [],
  },
  {
    id: "tr-3",
    fromStageId: "stage-todo",
    toStageId: "stage-cancelled",
    description: "Cancel queued task",
    allowedRoles: [ROLES.ORG_ADMIN, ROLES.MANAGER],
    requireConfirmation: true,
    requiredFields: [],
  },
  {
    id: "tr-4",
    fromStageId: "stage-in-progress",
    toStageId: "stage-todo",
    description: "Return task to backlog",
    allowedRoles: [ROLES.ORG_ADMIN, ROLES.MANAGER, ROLES.EMPLOYEE],
    requireConfirmation: false,
    requiredFields: [],
  },
  {
    id: "tr-5",
    fromStageId: "stage-in-progress",
    toStageId: "stage-in-review",
    description: "Submit work for peer & lead review",
    allowedRoles: [ROLES.ORG_ADMIN, ROLES.MANAGER, ROLES.EMPLOYEE],
    requireConfirmation: false,
    requiredFields: ["assigneeId"],
  },
  {
    id: "tr-6",
    fromStageId: "stage-in-progress",
    toStageId: "stage-blocked",
    description: "Flag blocker during execution",
    allowedRoles: [ROLES.ORG_ADMIN, ROLES.MANAGER, ROLES.EMPLOYEE],
    requireConfirmation: false,
    requiredFields: [],
  },
  {
    id: "tr-7",
    fromStageId: "stage-in-progress",
    toStageId: "stage-done",
    description: "Fast-track completion by lead",
    allowedRoles: [ROLES.ORG_ADMIN, ROLES.MANAGER],
    requireConfirmation: false,
    requiredFields: [],
  },
  {
    id: "tr-8",
    fromStageId: "stage-in-progress",
    toStageId: "stage-cancelled",
    description: "Cancel active task",
    allowedRoles: [ROLES.ORG_ADMIN, ROLES.MANAGER],
    requireConfirmation: true,
    requiredFields: [],
  },
  {
    id: "tr-9",
    fromStageId: "stage-in-review",
    toStageId: "stage-done",
    description: "Approve reviewed deliverable",
    allowedRoles: [ROLES.ORG_ADMIN, ROLES.MANAGER],
    requireConfirmation: false,
    requiredFields: [],
  },
  {
    id: "tr-10",
    fromStageId: "stage-in-review",
    toStageId: "stage-in-progress",
    description: "Request revisions and return to engineering",
    allowedRoles: [ROLES.ORG_ADMIN, ROLES.MANAGER, ROLES.EMPLOYEE],
    requireConfirmation: false,
    requiredFields: [],
  },
  {
    id: "tr-11",
    fromStageId: "stage-in-review",
    toStageId: "stage-blocked",
    description: "Mark review blocked on external check",
    allowedRoles: [ROLES.ORG_ADMIN, ROLES.MANAGER, ROLES.EMPLOYEE],
    requireConfirmation: false,
    requiredFields: [],
  },
  {
    id: "tr-12",
    fromStageId: "stage-blocked",
    toStageId: "stage-in-progress",
    description: "Resume work once blocker is resolved",
    allowedRoles: [ROLES.ORG_ADMIN, ROLES.MANAGER, ROLES.EMPLOYEE],
    requireConfirmation: false,
    requiredFields: [],
  },
  {
    id: "tr-13",
    fromStageId: "stage-blocked",
    toStageId: "stage-todo",
    description: "Re-queue unblocked item",
    allowedRoles: [ROLES.ORG_ADMIN, ROLES.MANAGER, ROLES.EMPLOYEE],
    requireConfirmation: false,
    requiredFields: [],
  },
  {
    id: "tr-14",
    fromStageId: "stage-done",
    toStageId: "stage-in-progress",
    description: "Reopen completed task",
    allowedRoles: [ROLES.ORG_ADMIN, ROLES.MANAGER],
    requireConfirmation: true,
    requiredFields: [],
  },
  {
    id: "tr-15",
    fromStageId: "stage-cancelled",
    toStageId: "stage-todo",
    description: "Restore cancelled task to backlog",
    allowedRoles: [ROLES.ORG_ADMIN, ROLES.MANAGER],
    requireConfirmation: true,
    requiredFields: [],
  },
];

const SEED_WORKFLOWS: Workflow[] = [
  {
    id: 1,
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    name: "Standard Engineering Delivery",
    description:
      "Default Agile delivery pipeline for Acme Cloud Corp projects with lead approval gates for Done transitions.",
    version: 3,
    isActive: true,
    isDefault: true,
    stages: BASE_STAGES_ORG1.map((s) => ({ ...s })),
    transitions: STANDARD_TRANSITIONS.map((t) => ({
      ...t,
      allowedRoles: [...t.allowedRoles],
      requiredFields: [...t.requiredFields],
    })),
    createdBy: "Aarav Mehta",
    createdAt: "2026-01-15",
    updatedAt: "2026-06-02",
    activities: [
      {
        id: "wact-1",
        actorName: "Aarav Mehta",
        action: "Published workflow v3",
        detail: "Added assignee requirement before submitting tasks to In Review.",
        timestamp: "2026-06-02",
      },
    ],
  },
  {
    id: 2,
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    name: "Strict Production & SRE Flow",
    description:
      "Change-controlled workflow requiring peer verification, mandatory assignee & effort fields, and confirmation on release approval.",
    version: 2,
    isActive: true,
    isDefault: false,
    stages: [
      {
        id: "sre-todo",
        name: "Intake Queue",
        description: "Triaged SRE task awaiting engineer pickup.",
        order: 1,
        color: "slate",
        taskStatus: "TODO",
        isTerminal: false,
      },
      {
        id: "sre-progress",
        name: "Active Remediation",
        description: "Hands-on failover implementation or runbook execution.",
        order: 2,
        color: "blue",
        taskStatus: "IN_PROGRESS",
        isTerminal: false,
      },
      {
        id: "sre-review",
        name: "Peer & SRE Verification",
        description: "Mandatory two-person staging verification before closure.",
        order: 3,
        color: "indigo",
        taskStatus: "IN_REVIEW",
        isTerminal: false,
      },
      {
        id: "sre-blocked",
        name: "Escalation Blocked",
        description: "Halted pending cloud infrastructure approval.",
        order: 4,
        color: "rose",
        taskStatus: "BLOCKED",
        isTerminal: false,
      },
      {
        id: "sre-done",
        name: "Production Verified",
        description: "Verified in production with zero SLA regression.",
        order: 5,
        color: "emerald",
        taskStatus: "DONE",
        isTerminal: true,
      },
      {
        id: "sre-cancelled",
        name: "Withdrawn",
        description: "Withdrawn change request.",
        order: 6,
        color: "amber",
        taskStatus: "CANCELLED",
        isTerminal: true,
      },
    ],
    transitions: [
      {
        id: "sre-tr-1",
        fromStageId: "sre-todo",
        toStageId: "sre-progress",
        description: "Begin active SRE remediation",
        allowedRoles: [ROLES.ORG_ADMIN, ROLES.MANAGER, ROLES.EMPLOYEE],
        requireConfirmation: false,
        requiredFields: [],
      },
      {
        id: "sre-tr-2",
        fromStageId: "sre-progress",
        toStageId: "sre-review",
        description: "Submit to Peer & SRE Verification",
        allowedRoles: [ROLES.ORG_ADMIN, ROLES.MANAGER, ROLES.EMPLOYEE],
        requireConfirmation: false,
        requiredFields: ["assigneeId", "estimatedHours"],
      },
      {
        id: "sre-tr-3",
        fromStageId: "sre-review",
        toStageId: "sre-done",
        description: "Approve production verification with confirmation",
        allowedRoles: [ROLES.ORG_ADMIN, ROLES.MANAGER],
        requireConfirmation: true,
        requiredFields: ["assigneeId", "dueDate"],
      },
      {
        id: "sre-tr-4",
        fromStageId: "sre-review",
        toStageId: "sre-progress",
        description: "Return for additional hardening",
        allowedRoles: [ROLES.ORG_ADMIN, ROLES.MANAGER, ROLES.EMPLOYEE],
        requireConfirmation: false,
        requiredFields: [],
      },
      {
        id: "sre-tr-5",
        fromStageId: "sre-progress",
        toStageId: "sre-blocked",
        description: "Escalate execution blocker",
        allowedRoles: [ROLES.ORG_ADMIN, ROLES.MANAGER, ROLES.EMPLOYEE],
        requireConfirmation: false,
        requiredFields: [],
      },
      {
        id: "sre-tr-6",
        fromStageId: "sre-blocked",
        toStageId: "sre-progress",
        description: "Resume active remediation",
        allowedRoles: [ROLES.ORG_ADMIN, ROLES.MANAGER, ROLES.EMPLOYEE],
        requireConfirmation: false,
        requiredFields: [],
      },
    ],
    createdBy: "Aarav Mehta",
    createdAt: "2026-02-20",
    updatedAt: "2026-06-10",
    activities: [
      {
        id: "wact-2",
        actorName: "Aarav Mehta",
        action: "Assigned to PAY-FAIL",
        detail: "Enforced confirmation gate on Production Verified transitions.",
        timestamp: "2026-06-10",
      },
    ],
  },
  {
    id: 3,
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    name: "Legacy Waterfall Pilot",
    description:
      "Deprecated phased sign-off workflow kept archived for historical reference.",
    version: 1,
    isActive: false,
    isDefault: false,
    stages: BASE_STAGES_ORG1.map((s) => ({ ...s })),
    transitions: STANDARD_TRANSITIONS.slice(0, 6).map((t) => ({
      ...t,
      allowedRoles: [...t.allowedRoles],
      requiredFields: [...t.requiredFields],
    })),
    createdBy: "Aarav Mehta",
    createdAt: "2025-11-12",
    updatedAt: "2026-03-01",
    activities: [
      {
        id: "wact-3",
        actorName: "Aarav Mehta",
        action: "Deactivated workflow",
        detail: "Replaced by Standard Engineering Delivery.",
        timestamp: "2026-03-01",
      },
    ],
  },
  {
    id: 4,
    organizationId: 2,
    organizationName: "Northstar Systems",
    name: "Northstar Telemetry Flow",
    description:
      "Default observability engineering workflow for Northstar Systems tenants.",
    version: 2,
    isActive: true,
    isDefault: true,
    stages: BASE_STAGES_ORG1.map((s) => ({
      ...s,
      id: `ns-${s.id}`,
    })),
    transitions: STANDARD_TRANSITIONS.map((t) => ({
      ...t,
      id: `ns-${t.id}`,
      fromStageId: `ns-${t.fromStageId}`,
      toStageId: `ns-${t.toStageId}`,
      allowedRoles: [...t.allowedRoles],
      requiredFields: [...t.requiredFields],
    })),
    createdBy: "Elena Vance",
    createdAt: "2026-02-08",
    updatedAt: "2026-05-21",
    activities: [
      {
        id: "wact-4",
        actorName: "Elena Vance",
        action: "Set as Northstar default",
        detail: "Applied to Edge Telemetry Collector and SQS Escalation Bridge.",
        timestamp: "2026-05-21",
      },
    ],
  },
  {
    id: 5,
    organizationId: 2,
    organizationName: "Northstar Systems",
    name: "Northstar Fast-Track Triage",
    description:
      "Inactive rapid-patch workflow awaiting Northstar admin review.",
    version: 1,
    isActive: false,
    isDefault: false,
    stages: BASE_STAGES_ORG1.map((s) => ({
      ...s,
      id: `nsft-${s.id}`,
    })),
    transitions: STANDARD_TRANSITIONS.slice(0, 5).map((t) => ({
      ...t,
      id: `nsft-${t.id}`,
      fromStageId: `nsft-${t.fromStageId}`,
      toStageId: `nsft-${t.toStageId}`,
      allowedRoles: [...t.allowedRoles],
      requiredFields: [...t.requiredFields],
    })),
    createdBy: "Elena Vance",
    createdAt: "2026-04-12",
    updatedAt: "2026-04-12",
    activities: [],
  },
];

function cloneWorkflow(wf: Workflow): Workflow {
  return {
    ...wf,
    stages: wf.stages.map((s) => ({ ...s })).sort((a, b) => a.order - b.order),
    transitions: wf.transitions.map((t) => ({
      ...t,
      allowedRoles: [...t.allowedRoles],
      requiredFields: [...t.requiredFields],
    })),
    activities: wf.activities.map((a) => ({ ...a })),
  };
}

let workflowsStore: Workflow[] = SEED_WORKFLOWS.map(cloneWorkflow);
let nextWorkflowId = 6;

export function resetWorkflowMocks(): void {
  workflowsStore = SEED_WORKFLOWS.map(cloneWorkflow);
  nextWorkflowId = 6;
}

export function getMockWorkflowsSnapshot(): Workflow[] {
  return workflowsStore.map(cloneWorkflow);
}

export function canManageWorkflows(
  role: WorkflowActorContext["role"]
): boolean {
  return role === ROLES.ORG_ADMIN;
}

export function canViewWorkflow(
  workflow: Workflow,
  actor: WorkflowActorContext
): boolean {
  if (actor.role === ROLES.SUPER_ADMIN) return true;
  return (
    actor.organizationId !== null &&
    workflow.organizationId === actor.organizationId
  );
}

export function canAssignWorkflowToProject(
  project: Project,
  actor: WorkflowActorContext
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
  if (actor.role === ROLES.MANAGER) {
    return canEditProject(project, {
      userId: actor.userId,
      role: actor.role,
      organizationId: actor.organizationId,
    });
  }
  return false;
}

export function getProjectsUsingWorkflow(workflowId: number): Project[] {
  const wf = workflowsStore.find((w) => w.id === workflowId);
  if (!wf) return [];
  return getMockProjectsSnapshot().filter((project) => {
    if (project.organizationId !== wf.organizationId) return false;
    if (project.workflowId === workflowId) return true;
    return !project.workflowId && wf.isDefault;
  });
}

function getWorkflowOrThrow(id: number): Workflow {
  const found = workflowsStore.find((w) => w.id === id);
  if (!found) {
    throw new ApiClientError({
      message: "Workflow not found.",
      statusCode: 404,
      code: "WORKFLOW_NOT_FOUND",
    });
  }
  return found;
}

function assertWorkflowStructure(
  stages: WorkflowStage[],
  transitions: WorkflowTransition[]
): void {
  if (stages.length === 0) {
    throw new ApiClientError({
      message: "At least one stage is required in a workflow.",
      statusCode: 422,
      code: "INVALID_WORKFLOW_STAGES",
    });
  }
  const stageIds = new Set<string>();
  const statusSet = new Set<TaskStatus>();
  let hasTerminal = false;

  for (const stage of stages) {
    if (stageIds.has(stage.id)) {
      throw new ApiClientError({
        message: `Duplicate stage ID "${stage.id}".`,
        statusCode: 422,
        code: "DUPLICATE_STAGE_ID",
      });
    }
    stageIds.add(stage.id);

    if (statusSet.has(stage.taskStatus)) {
      throw new ApiClientError({
        message: `Task status "${stage.taskStatus}" can only be mapped once per workflow.`,
        statusCode: 422,
        code: "DUPLICATE_TASK_STATUS_MAPPING",
      });
    }
    statusSet.add(stage.taskStatus);
    if (stage.isTerminal) hasTerminal = true;
  }

  if (!hasTerminal) {
    throw new ApiClientError({
      message: "A workflow must include at least one terminal stage.",
      statusCode: 422,
      code: "MISSING_TERMINAL_STAGE",
    });
  }

  for (const tr of transitions) {
    if (tr.fromStageId === tr.toStageId) {
      throw new ApiClientError({
        message: "Self-loop transitions to the same stage are not allowed.",
        statusCode: 422,
        code: "INVALID_SELF_TRANSITION",
      });
    }
    if (!stageIds.has(tr.fromStageId) || !stageIds.has(tr.toStageId)) {
      throw new ApiClientError({
        message: "Transitions must reference valid workflow stages.",
        statusCode: 422,
        code: "INVALID_TRANSITION_STAGE",
      });
    }
  }
}

export function mockListWorkflows(
  params: WorkflowListParams,
  actor: WorkflowActorContext
): PaginatedResult<Workflow> {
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
  const statusFilter = params.status ?? "all";
  const orgFilter = params.organizationId ?? "all";
  const pageSize = Math.max(1, params.pageSize ?? 6);

  const filtered = workflowsStore.filter((wf) => {
    if (!canViewWorkflow(wf, actor)) return false;
    if (
      actor.role === ROLES.SUPER_ADMIN &&
      orgFilter !== "all" &&
      wf.organizationId !== orgFilter
    ) {
      return false;
    }
    if (statusFilter === "active" && !wf.isActive) return false;
    if (statusFilter === "inactive" && wf.isActive) return false;
    if (
      search &&
      !wf.name.toLowerCase().includes(search) &&
      !wf.description.toLowerCase().includes(search)
    ) {
      return false;
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1;
    return b.updatedAt.localeCompare(a.updatedAt);
  });

  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, params.page ?? 1), totalPages);
  const start = (page - 1) * pageSize;

  return {
    items: sorted.slice(start, start + pageSize).map(cloneWorkflow),
    total,
    page,
    pageSize,
    totalPages,
  };
}

export function mockGetWorkflowById(
  id: number,
  actor: WorkflowActorContext
): Workflow {
  const wf = getWorkflowOrThrow(id);
  if (!canViewWorkflow(wf, actor)) {
    throw new ApiClientError({
      message: "Workflow not found in your organization.",
      statusCode: 404,
      code: "WORKFLOW_NOT_FOUND",
    });
  }
  return cloneWorkflow(wf);
}

export function mockCreateWorkflow(
  payload: CreateWorkflowPayload,
  actor: WorkflowActorContext
): Workflow {
  if (!canManageWorkflows(actor.role) || actor.organizationId === null) {
    throw new ApiClientError({
      message: "Only Organization Admins can create workflows.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  assertWorkflowStructure(payload.stages, payload.transitions);

  if (payload.isDefault && !payload.isActive) {
    throw new ApiClientError({
      message: "An organization's default workflow must be active.",
      statusCode: 422,
      code: "INVALID_DEFAULT_WORKFLOW",
    });
  }

  const org = getMockOrganizationSnapshot().find(
    (o) => o.id === actor.organizationId
  );
  const today = new Date().toISOString().slice(0, 10);
  const actorName = actor.fullName ?? "Organization Admin";

  if (payload.isDefault) {
    workflowsStore = workflowsStore.map((w) =>
      w.organizationId === actor.organizationId ? { ...w, isDefault: false } : w
    );
  }

  const created: Workflow = {
    id: nextWorkflowId++,
    organizationId: actor.organizationId,
    organizationName: org?.name ?? `Organization #${actor.organizationId}`,
    name: payload.name.trim(),
    description: payload.description.trim(),
    version: 1,
    isActive: payload.isActive,
    isDefault: payload.isDefault,
    stages: payload.stages.map((s, idx) => ({ ...s, order: idx + 1 })),
    transitions: payload.transitions.map((t) => ({
      ...t,
      allowedRoles: [...t.allowedRoles],
      requiredFields: [...t.requiredFields],
    })),
    createdBy: actorName,
    createdAt: today,
    updatedAt: today,
    activities: [
      {
        id: `wact-${Date.now()}`,
        actorName,
        action: "Created workflow",
        detail: `Initialized "${payload.name.trim()}" v1 with ${payload.stages.length} stages.`,
        timestamp: "Just now",
      },
    ],
  };

  workflowsStore = [created, ...workflowsStore];
  recordAuditEvent(
    {
      organizationId: created.organizationId,
      organizationName: created.organizationName,
      action: "CREATED",
      category: "WORKFLOW",
      entityType: "WORKFLOW",
      entityId: created.id,
      entityDisplayName: created.name,
      description: `Created workflow "${created.name}" v1.`,
      severity: "MEDIUM",
      source: "USER_ACTION",
      metadata: { workflowId: created.id, isDefault: created.isDefault },
    },
    {
      userId: actor.userId,
      role: actor.role,
      organizationId: actor.organizationId,
      fullName: actorName,
    }
  );
  return cloneWorkflow(created);
}

export function mockUpdateWorkflow(
  id: number,
  payload: UpdateWorkflowPayload,
  actor: WorkflowActorContext
): Workflow {
  const existing = getWorkflowOrThrow(id);
  if (
    !canManageWorkflows(actor.role) ||
    actor.organizationId !== existing.organizationId
  ) {
    throw new ApiClientError({
      message: "You do not have permission to edit this workflow.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  assertWorkflowStructure(payload.stages, payload.transitions);

  if (existing.isDefault && !payload.isActive) {
    throw new ApiClientError({
      message:
        "Cannot deactivate the organization default workflow. Assign another default workflow first.",
      statusCode: 409,
      code: "WORKFLOW_IN_USE",
    });
  }

  const explicitProjects = getMockProjectsSnapshot().filter(
    (p) =>
      p.organizationId === existing.organizationId && p.workflowId === id
  );
  if (!payload.isActive && explicitProjects.length > 0) {
    throw new ApiClientError({
      message: `Cannot deactivate workflow while ${explicitProjects.length} project(s) still reference it. Reassign those projects first.`,
      statusCode: 409,
      code: "WORKFLOW_IN_USE",
    });
  }

  if (payload.isDefault && !payload.isActive) {
    throw new ApiClientError({
      message: "An organization's default workflow must be active.",
      statusCode: 422,
      code: "INVALID_DEFAULT_WORKFLOW",
    });
  }

  if (payload.isDefault) {
    workflowsStore = workflowsStore.map((w) =>
      w.organizationId === existing.organizationId
        ? { ...w, isDefault: w.id === id }
        : w
    );
  }

  const today = new Date().toISOString().slice(0, 10);
  const actorName = actor.fullName ?? "Organization Admin";
  const updated: Workflow = {
    ...existing,
    name: payload.name.trim(),
    description: payload.description.trim(),
    version: existing.version + 1,
    isActive: payload.isActive,
    isDefault: payload.isDefault,
    stages: payload.stages.map((s, idx) => ({ ...s, order: idx + 1 })),
    transitions: payload.transitions.map((t) => ({
      ...t,
      allowedRoles: [...t.allowedRoles],
      requiredFields: [...t.requiredFields],
    })),
    updatedAt: today,
    activities: [
      {
        id: `wact-${Date.now()}`,
        actorName,
        action: `Updated workflow v${existing.version + 1}`,
        detail: `Saved ${payload.stages.length} stages and ${payload.transitions.length} transition rules.`,
        timestamp: "Just now",
      },
      ...existing.activities,
    ],
  };

  workflowsStore = workflowsStore.map((w) => (w.id === id ? updated : w));
  recordAuditEvent(
    {
      organizationId: updated.organizationId,
      organizationName: updated.organizationName,
      action: "CONFIGURATION_CHANGED",
      category: "WORKFLOW",
      entityType: "WORKFLOW",
      entityId: updated.id,
      entityDisplayName: updated.name,
      description: `Updated workflow "${updated.name}" to v${updated.version}.`,
      severity: "MEDIUM",
      source: "USER_ACTION",
      changes: [
        { field: "version", before: existing.version, after: updated.version },
      ],
      metadata: { workflowId: updated.id },
    },
    {
      userId: actor.userId,
      role: actor.role,
      organizationId: actor.organizationId,
      fullName: actorName,
    }
  );
  return cloneWorkflow(updated);
}

export function mockSetWorkflowActive(
  id: number,
  isActive: boolean,
  actor: WorkflowActorContext
): Workflow {
  const existing = getWorkflowOrThrow(id);
  if (
    !canManageWorkflows(actor.role) ||
    actor.organizationId !== existing.organizationId
  ) {
    throw new ApiClientError({
      message: "You do not have permission to modify workflow status.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  if (!isActive) {
    if (existing.isDefault) {
      throw new ApiClientError({
        message:
          "Cannot deactivate the organization default workflow. Set a different default workflow first.",
        statusCode: 409,
        code: "WORKFLOW_IN_USE",
      });
    }
    const explicitProjects = getMockProjectsSnapshot().filter(
      (p) =>
        p.organizationId === existing.organizationId && p.workflowId === id
    );
    if (explicitProjects.length > 0) {
      throw new ApiClientError({
        message: `Cannot deactivate "${existing.name}" because ${explicitProjects.map((p) => p.key).join(", ")} still assign it. Reassign those projects first.`,
        statusCode: 409,
        code: "WORKFLOW_IN_USE",
      });
    }
  }

  const today = new Date().toISOString().slice(0, 10);
  const updated: Workflow = {
    ...existing,
    isActive,
    updatedAt: today,
    activities: [
      {
        id: `wact-${Date.now()}`,
        actorName: actor.fullName ?? "Organization Admin",
        action: isActive ? "Activated workflow" : "Deactivated workflow",
        detail: `"${existing.name}" marked ${isActive ? "Active" : "Inactive"}.`,
        timestamp: "Just now",
      },
      ...existing.activities,
    ],
  };

  workflowsStore = workflowsStore.map((w) => (w.id === id ? updated : w));
  recordAuditEvent(
    {
      organizationId: updated.organizationId,
      organizationName: updated.organizationName,
      action: "STATUS_CHANGED",
      category: "WORKFLOW",
      entityType: "WORKFLOW",
      entityId: updated.id,
      entityDisplayName: updated.name,
      description: `${isActive ? "Activated" : "Deactivated"} workflow "${updated.name}".`,
      severity: "MEDIUM",
      source: "USER_ACTION",
      changes: [{ field: "isActive", before: existing.isActive, after: isActive }],
      metadata: { workflowId: updated.id },
    },
    {
      userId: actor.userId,
      role: actor.role,
      organizationId: actor.organizationId,
      fullName: actor.fullName ?? "Organization Admin",
    }
  );
  return cloneWorkflow(updated);
}

export function mockSetDefaultWorkflow(
  id: number,
  actor: WorkflowActorContext
): Workflow {
  const existing = getWorkflowOrThrow(id);
  if (
    !canManageWorkflows(actor.role) ||
    actor.organizationId !== existing.organizationId
  ) {
    throw new ApiClientError({
      message: "Only Organization Admins can set the organization default workflow.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }
  if (!existing.isActive) {
    throw new ApiClientError({
      message: "Activate this workflow before setting it as organization default.",
      statusCode: 400,
      code: "INACTIVE_WORKFLOW",
    });
  }

  const today = new Date().toISOString().slice(0, 10);
  workflowsStore = workflowsStore.map((w) => {
    if (w.organizationId !== existing.organizationId) return w;
    if (w.id === id) {
      return {
        ...w,
        isDefault: true,
        updatedAt: today,
        activities: [
          {
            id: `wact-${Date.now()}`,
            actorName: actor.fullName ?? "Organization Admin",
            action: "Set as organization default",
            detail: "Projects without an explicit workflow override now inherit this workflow.",
            timestamp: "Just now",
          },
          ...w.activities,
        ],
      };
    }
    return { ...w, isDefault: false };
  });

  return cloneWorkflow(getWorkflowOrThrow(id));
}

export function mockAssignProjectWorkflow(
  projectId: number,
  workflowId: number | null,
  actor: WorkflowActorContext
): EffectiveWorkflowResult {
  const project = getMockProjectsSnapshot().find((p) => p.id === projectId);
  if (!project) {
    throw new ApiClientError({
      message: "Project not found.",
      statusCode: 404,
      code: "PROJECT_NOT_FOUND",
    });
  }
  if (!canAssignWorkflowToProject(project, actor)) {
    throw new ApiClientError({
      message:
        "You do not have permission to assign workflows for this project.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  if (workflowId !== null) {
    const workflow = getWorkflowOrThrow(workflowId);
    if (workflow.organizationId !== project.organizationId) {
      throw new ApiClientError({
        message:
          "Cannot assign a workflow from another organization to this project.",
        statusCode: 400,
        code: "CROSS_ORG_WORKFLOW",
      });
    }
    if (!workflow.isActive) {
      throw new ApiClientError({
        message:
          "Only active workflows can be newly assigned to a project.",
        statusCode: 400,
        code: "INACTIVE_WORKFLOW",
      });
    }
  }

  // Note: Existing task statuses remain untouched when workflow changes.
  updateMockProjectWorkflowRef(projectId, workflowId);
  const result = mockGetEffectiveProjectWorkflow(projectId, actor);
  recordAuditEvent(
    {
      organizationId: project.organizationId,
      organizationName: project.organizationName,
      action: "CONFIGURATION_CHANGED",
      category: "WORKFLOW",
      entityType: "PROJECT",
      entityId: project.id,
      entityDisplayName: `${project.key} · ${project.name}`,
      description: workflowId
        ? `Assigned workflow "${result.workflow.name}" to project ${project.key}.`
        : `Reset project ${project.key} to organization default workflow.`,
      severity: "LOW",
      source: "USER_ACTION",
      metadata: {
        projectId: project.id,
        teamId: project.teamId,
        workflowId: result.workflow.id,
      },
    },
    {
      userId: actor.userId,
      role: actor.role,
      organizationId: actor.organizationId,
      fullName: actor.fullName ?? "Workspace Lead",
    }
  );
  return result;
}

export function mockGetEffectiveProjectWorkflow(
  projectId: number,
  actor?: WorkflowActorContext
): EffectiveWorkflowResult {
  const project = getMockProjectsSnapshot().find((p) => p.id === projectId);
  if (!project) {
    throw new ApiClientError({
      message: "Project not found.",
      statusCode: 404,
      code: "PROJECT_NOT_FOUND",
    });
  }
  if (
    actor &&
    actor.role !== ROLES.SUPER_ADMIN &&
    (actor.organizationId === null ||
      project.organizationId !== actor.organizationId)
  ) {
    throw new ApiClientError({
      message: "Project workflow is outside your organization scope.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  if (project.workflowId) {
    const explicit = workflowsStore.find(
      (w) =>
        w.id === project.workflowId &&
        w.organizationId === project.organizationId
    );
    if (explicit) {
      return { workflow: cloneWorkflow(explicit), source: "project" };
    }
  }

  const orgDefault =
    workflowsStore.find(
      (w) =>
        w.organizationId === project.organizationId &&
        w.isDefault &&
        w.isActive
    ) ??
    workflowsStore.find((w) => w.organizationId === project.organizationId);

  if (!orgDefault) {
    throw new ApiClientError({
      message: "No workflow configured for this project's organization.",
      statusCode: 404,
      code: "WORKFLOW_NOT_FOUND",
    });
  }

  return {
    workflow: cloneWorkflow(orgDefault),
    source: "organization_default",
  };
}

function getMissingTaskFields(
  task: Pick<Task, "assigneeId" | "dueDate" | "estimatedHours" | "description">,
  requiredFields: WorkflowRequiredField[]
): WorkflowRequiredField[] {
  const missing: WorkflowRequiredField[] = [];
  for (const field of requiredFields) {
    if (field === "assigneeId" && task.assigneeId === null) {
      missing.push(field);
    } else if (field === "dueDate" && !task.dueDate.trim()) {
      missing.push(field);
    } else if (field === "estimatedHours" && task.estimatedHours <= 0) {
      missing.push(field);
    } else if (field === "description" && !task.description.trim()) {
      missing.push(field);
    }
  }
  return missing;
}

export function mockValidateTaskTransition(
  task: Task,
  targetStatus: TaskStatus,
  actor: WorkflowActorContext
): TransitionValidationResult {
  const { workflow } = mockGetEffectiveProjectWorkflow(task.projectId);
  const fromStage = workflow.stages.find((s) => s.taskStatus === task.status);
  const toStage = workflow.stages.find((s) => s.taskStatus === targetStatus);

  if (task.status === targetStatus) {
    return {
      allowed: true,
      code: "SAME_STAGE",
      requireConfirmation: false,
      requiredFields: [],
      missingFields: [],
      workflow,
      fromStage,
      toStage,
    };
  }

  if (!fromStage || !toStage) {
    return {
      allowed: false,
      code: "STAGE_NOT_MAPPED",
      reason: `Task status "${targetStatus}" is not mapped in workflow "${workflow.name}".`,
      requireConfirmation: false,
      requiredFields: [],
      missingFields: [],
      workflow,
      fromStage,
      toStage,
    };
  }

  const transition = workflow.transitions.find(
    (t) => t.fromStageId === fromStage.id && t.toStageId === toStage.id
  );

  if (!transition) {
    return {
      allowed: false,
      code: "TRANSITION_NOT_ALLOWED",
      reason: `Invalid status transition: "${fromStage.name}" (${task.status}) → "${toStage.name}" (${targetStatus}) is not permitted in workflow "${workflow.name}".`,
      requireConfirmation: false,
      requiredFields: [],
      missingFields: [],
      workflow,
      fromStage,
      toStage,
    };
  }

  if (!actor.role || !transition.allowedRoles.includes(actor.role)) {
    return {
      allowed: false,
      code: "WORKFLOW_ROLE_FORBIDDEN",
      reason: `Role ${actor.role ?? "UNKNOWN"} is not authorized to move tasks from "${fromStage.name}" to "${toStage.name}" in workflow "${workflow.name}".`,
      requireConfirmation: transition.requireConfirmation,
      requiredFields: transition.requiredFields,
      missingFields: [],
      workflow,
      fromStage,
      toStage,
      transition,
    };
  }

  const missingFields = getMissingTaskFields(task, transition.requiredFields);
  if (missingFields.length > 0) {
    const labels = missingFields.map((f) => WORKFLOW_REQUIRED_FIELD_LABELS[f]);
    return {
      allowed: false,
      code: "WORKFLOW_REQUIRED_FIELD_MISSING",
      reason: `Cannot move to "${toStage.name}". Missing required task field(s): ${labels.join(", ")}.`,
      requireConfirmation: transition.requireConfirmation,
      requiredFields: transition.requiredFields,
      missingFields,
      workflow,
      fromStage,
      toStage,
      transition,
    };
  }

  return {
    allowed: true,
    requireConfirmation: transition.requireConfirmation,
    requiredFields: transition.requiredFields,
    missingFields: [],
    workflow,
    fromStage,
    toStage,
    transition,
  };
}
