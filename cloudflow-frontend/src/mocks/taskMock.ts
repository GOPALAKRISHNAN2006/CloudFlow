import { ApiClientError } from "@/api/client";
import { recordAuditEvent } from "@/mocks/auditEvents";
import { generateMockNotification } from "@/mocks/notificationMock";
import {
  canEditProject,
  canViewProject,
  getMockProjectsSnapshot,
} from "@/mocks/projectMock";
import { getMockTeamsSnapshot } from "@/mocks/teamMock";
import { getMockUsersSnapshot } from "@/mocks/userMock";
import { mockValidateTaskTransition } from "@/mocks/workflowMock";
import type { PaginatedResult } from "@/types/organization.types";
import type { Project } from "@/types/project.types";
import { ROLES } from "@/types/roles";
import {
  TASK_ALLOWED_TRANSITIONS,
  type ChecklistItem,
  type CreateTaskPayload,
  type Subtask,
  type Task,
  type TaskActorContext,
  type TaskComment,
  type TaskListParams,
  type TaskPriority,
  type TaskStatus,
  type UpdateTaskPayload,
} from "@/types/task.types";

const PRIORITY_RANK: Record<TaskPriority, number> = {
  CRITICAL: 4,
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

const SEED_TASKS: Task[] = [
  {
    id: 1,
    title: "Rotate RDS IAM authentication policy",
    key: "CORE-142",
    description:
      "Replace static database credentials with short-lived IAM auth tokens across Core API Gateway FastAPI workers.",
    organizationId: 1,
    projectId: 1,
    projectKey: "CORE-API",
    projectName: "Core API Gateway v3",
    assigneeId: 4,
    assigneeName: "Riya Sharma",
    assigneeEmail: "riya.sharma@acmecloud.io",
    reporterId: 2,
    reporterName: "Priya Nair",
    teamId: 1,
    teamName: "Platform Engineering",
    status: "IN_PROGRESS",
    priority: "HIGH",
    taskType: "MAINTENANCE",
    startDate: "2026-06-01",
    dueDate: "2026-06-22",
    estimatedHours: 8,
    createdAt: "2026-06-01",
    updatedAt: "2026-06-14",
    subtasks: [
      {
        id: 101,
        parentTaskId: 1,
        title: "Generate IAM RDS policy JSON",
        completed: true,
        assigneeId: 4,
        assigneeName: "Riya Sharma",
        createdAt: "2026-06-02",
      },
      {
        id: 102,
        parentTaskId: 1,
        title: "Verify connection pool token refresh",
        completed: false,
        assigneeId: 4,
        assigneeName: "Riya Sharma",
        createdAt: "2026-06-05",
      },
    ],
    checklist: [
      { id: "chk-1", label: "Staging ECS rollout verified", completed: true },
      { id: "chk-2", label: "CloudWatch auth metrics green", completed: false },
    ],
    comments: [
      {
        id: "cmt-1",
        taskId: 1,
        authorId: 2,
        authorName: "Priya Nair",
        authorRole: ROLES.MANAGER,
        content: "Keep fallback read-only user active until staging soak test finishes.",
        createdAt: "2026-06-12 10:30",
      },
      {
        id: "cmt-2",
        taskId: 1,
        authorId: 4,
        authorName: "Riya Sharma",
        authorRole: ROLES.EMPLOYEE,
        content: "Policy verified in staging; testing pool refresh under spike load next.",
        createdAt: "2026-06-14 09:15",
      },
    ],
    activities: [
      {
        id: "tact-1",
        actorName: "Priya Nair",
        action: "Created task",
        detail: "Initialized CORE-142 under Core API Gateway v3.",
        timestamp: "2026-06-01",
      },
      {
        id: "tact-2",
        actorName: "Riya Sharma",
        action: "Status changed",
        detail: "Transitioned CORE-142 from TODO to IN_PROGRESS.",
        timestamp: "2026-06-04",
      },
    ],
  },
  {
    id: 2,
    title: "Enforce organization JWT tenant header check",
    key: "CORE-145",
    description:
      "Ensure every protected API middleware checks authenticated token organization claims against resource scope.",
    organizationId: 1,
    projectId: 1,
    projectKey: "CORE-API",
    projectName: "Core API Gateway v3",
    assigneeId: 2,
    assigneeName: "Priya Nair",
    assigneeEmail: "priya.nair@acmecloud.io",
    reporterId: 1,
    reporterName: "Aarav Mehta",
    teamId: 1,
    teamName: "Platform Engineering",
    status: "IN_REVIEW",
    priority: "CRITICAL",
    taskType: "FEATURE",
    startDate: "2026-06-05",
    dueDate: "2026-06-18",
    estimatedHours: 12,
    createdAt: "2026-06-05",
    updatedAt: "2026-06-15",
    subtasks: [],
    checklist: [
      { id: "chk-3", label: "Negative tenant boundary tests added", completed: true },
    ],
    comments: [],
    activities: [
      {
        id: "tact-3",
        actorName: "Aarav Mehta",
        action: "Created task",
        detail: "Assigned CORE-145 to Priya Nair.",
        timestamp: "2026-06-05",
      },
    ],
  },
  {
    id: 3,
    title: "Validate payment failover runbook",
    key: "PAY-087",
    description:
      "Simulate SQS dead-letter queue replay and verify idempotent checkout webhook processing.",
    organizationId: 1,
    projectId: 2,
    projectKey: "PAY-FAIL",
    projectName: "Checkout Failover Engine",
    assigneeId: 5,
    assigneeName: "Sneha Verma",
    assigneeEmail: "sneha.verma@acmecloud.io",
    reporterId: 3,
    reporterName: "Rohan Kapoor",
    teamId: 2,
    teamName: "Checkout SRE",
    status: "TODO",
    priority: "CRITICAL",
    taskType: "BUG",
    startDate: "2026-06-10",
    dueDate: "2026-06-25",
    estimatedHours: 6,
    createdAt: "2026-06-10",
    updatedAt: "2026-06-10",
    subtasks: [],
    checklist: [
      { id: "chk-4", label: "Capture DLQ replay metrics", completed: false },
    ],
    comments: [],
    activities: [
      {
        id: "tact-4",
        actorName: "Rohan Kapoor",
        action: "Created task",
        detail: "Created PAY-087 for Checkout Failover Engine.",
        timestamp: "2026-06-10",
      },
    ],
  },
  {
    id: 4,
    title: "Unblock EventBridge alarm quota approval",
    key: "OBS-318",
    description:
      "Coordinate AWS Service Quotas increase for CloudWatch metric streams powering SLA pipeline.",
    organizationId: 1,
    projectId: 4,
    projectKey: "OBS-SLA",
    projectName: "CloudWatch SLA Pipeline",
    assigneeId: 4,
    assigneeName: "Riya Sharma",
    assigneeEmail: "riya.sharma@acmecloud.io",
    reporterId: 1,
    reporterName: "Aarav Mehta",
    teamId: 1,
    teamName: "Platform Engineering",
    status: "BLOCKED",
    priority: "MEDIUM",
    taskType: "SUPPORT",
    startDate: "2026-05-25",
    dueDate: "2026-06-30",
    estimatedHours: 4,
    createdAt: "2026-05-25",
    updatedAt: "2026-06-08",
    subtasks: [],
    checklist: [],
    comments: [],
    activities: [
      {
        id: "tact-5",
        actorName: "Aarav Mehta",
        action: "Status changed",
        detail: "Marked OBS-318 as BLOCKED pending quota ticket.",
        timestamp: "2026-06-08",
      },
    ],
  },
  {
    id: 5,
    title: "Complete Aurora MySQL partition cutover",
    key: "RDS-204",
    description:
      "Verify automated monthly partition creation and read-replica lag stability post-migration.",
    organizationId: 1,
    projectId: 5,
    projectKey: "RDS-MIG",
    projectName: "Aurora MySQL Partitioning",
    assigneeId: 4,
    assigneeName: "Riya Sharma",
    assigneeEmail: "riya.sharma@acmecloud.io",
    reporterId: 2,
    reporterName: "Priya Nair",
    teamId: 1,
    teamName: "Platform Engineering",
    status: "DONE",
    priority: "HIGH",
    taskType: "IMPROVEMENT",
    startDate: "2026-04-10",
    dueDate: "2026-04-28",
    estimatedHours: 10,
    createdAt: "2026-04-10",
    updatedAt: "2026-04-29",
    subtasks: [
      {
        id: 103,
        parentTaskId: 5,
        title: "Validate query execution plans",
        completed: true,
        assigneeId: 4,
        assigneeName: "Riya Sharma",
        createdAt: "2026-04-15",
      },
    ],
    checklist: [
      { id: "chk-5", label: "Zero dropped audit rows", completed: true },
    ],
    comments: [],
    activities: [
      {
        id: "tact-6",
        actorName: "Riya Sharma",
        action: "Status changed",
        detail: "Completed RDS-204 and closed verification checklist.",
        timestamp: "2026-04-29",
      },
    ],
  },
  {
    id: 6,
    title: "Audit role matrix export generator",
    key: "IAM-091",
    description:
      "Add deterministic CSV export of workspace permissions for quarterly SOC2 reviews.",
    organizationId: 1,
    projectId: 3,
    projectKey: "IAM-ZERO",
    projectName: "Zero-Trust RBAC Rollout",
    assigneeId: 2,
    assigneeName: "Priya Nair",
    assigneeEmail: "priya.nair@acmecloud.io",
    reporterId: 2,
    reporterName: "Priya Nair",
    teamId: 3,
    teamName: "Security Ops",
    status: "TODO",
    priority: "LOW",
    taskType: "FEATURE",
    startDate: "2026-06-22",
    dueDate: "2026-07-12",
    estimatedHours: 5,
    createdAt: "2026-06-11",
    updatedAt: "2026-06-11",
    subtasks: [],
    checklist: [],
    comments: [],
    activities: [
      {
        id: "tact-7",
        actorName: "Priya Nair",
        action: "Created task",
        detail: "Added IAM-091 to Zero-Trust RBAC Rollout.",
        timestamp: "2026-06-11",
      },
    ],
  },
  {
    id: 7,
    title: "Optimize Edge Collector batch compression",
    key: "NS-412",
    description:
      "Enable zstd batching on edge telemetry ingestion workers to reduce S3 egress costs.",
    organizationId: 2,
    projectId: 7,
    projectKey: "NS-TELEM",
    projectName: "Edge Telemetry Collector",
    assigneeId: 8,
    assigneeName: "Marcus Cole",
    assigneeEmail: "marcus@northstar.dev",
    reporterId: 7,
    reporterName: "Elena Vance",
    teamId: 4,
    teamName: "Core Telemetry",
    status: "IN_PROGRESS",
    priority: "HIGH",
    taskType: "IMPROVEMENT",
    startDate: "2026-06-03",
    dueDate: "2026-06-28",
    estimatedHours: 14,
    createdAt: "2026-06-03",
    updatedAt: "2026-06-13",
    subtasks: [],
    checklist: [],
    comments: [],
    activities: [
      {
        id: "tact-8",
        actorName: "Elena Vance",
        action: "Created task",
        detail: "Created NS-412 under Edge Telemetry Collector.",
        timestamp: "2026-06-03",
      },
    ],
  },
];

function cloneTask(task: Task): Task {
  return {
    ...task,
    subtasks: task.subtasks.map((s) => ({ ...s })),
    checklist: task.checklist.map((c) => ({ ...c })),
    comments: task.comments.map((c) => ({ ...c })),
    activities: task.activities.map((a) => ({ ...a })),
  };
}

let tasksStore: Task[] = SEED_TASKS.map(cloneTask);
let nextTaskId = 8;
let nextSubtaskId = 200;

export function resetTaskMocks(): void {
  tasksStore = SEED_TASKS.map(cloneTask);
  nextTaskId = 8;
  nextSubtaskId = 200;
}

export function getMockTasksSnapshot(): Task[] {
  return tasksStore.map(cloneTask);
}

function getProjectOrThrow(projectId: number): Project {
  const project = getMockProjectsSnapshot().find((p) => p.id === projectId);
  if (!project) {
    throw new ApiClientError({
      message: "Parent project not found.",
      statusCode: 404,
      code: "PROJECT_NOT_FOUND",
    });
  }
  return project;
}

function toProjectActor(actor: TaskActorContext) {
  return {
    userId: actor.userId,
    role: actor.role,
    organizationId: actor.organizationId,
  };
}

export function canCreateTask(actor: TaskActorContext): boolean {
  return actor.role === ROLES.ORG_ADMIN || actor.role === ROLES.MANAGER;
}

export function canViewTask(task: Task, actor: TaskActorContext): boolean {
  if (actor.role === ROLES.SUPER_ADMIN) {
    return true;
  }
  if (
    actor.organizationId === null ||
    task.organizationId !== actor.organizationId
  ) {
    return false;
  }
  if (actor.role === ROLES.ORG_ADMIN) {
    return true;
  }
  const project = getMockProjectsSnapshot().find((p) => p.id === task.projectId);
  if (!project) return false;
  if (actor.role === ROLES.MANAGER) {
    return canViewProject(project, toProjectActor(actor));
  }
  if (actor.role === ROLES.EMPLOYEE) {
    const isAssignee =
      actor.userId !== null && task.assigneeId === actor.userId;
    return isAssignee || canViewProject(project, toProjectActor(actor));
  }
  return false;
}

export function canEditTask(task: Task, actor: TaskActorContext): boolean {
  if (actor.role === ROLES.SUPER_ADMIN || actor.role === ROLES.EMPLOYEE) {
    return false;
  }
  if (
    actor.organizationId === null ||
    task.organizationId !== actor.organizationId
  ) {
    return false;
  }
  if (actor.role === ROLES.ORG_ADMIN) {
    return true;
  }
  const project = getMockProjectsSnapshot().find((p) => p.id === task.projectId);
  if (!project) return false;
  return canEditProject(project, toProjectActor(actor));
}

export function canDeleteTask(task: Task, actor: TaskActorContext): boolean {
  return canEditTask(task, actor);
}

export function canUpdateTaskStatus(
  task: Task,
  actor: TaskActorContext
): boolean {
  if (canEditTask(task, actor)) return true;
  if (
    actor.role === ROLES.EMPLOYEE &&
    actor.organizationId === task.organizationId &&
    actor.userId !== null &&
    (task.assigneeId === actor.userId || canViewTask(task, actor))
  ) {
    return true;
  }
  return false;
}

export function canContributeToTask(
  task: Task,
  actor: TaskActorContext
): boolean {
  if (canEditTask(task, actor)) return true;
  return (
    actor.role === ROLES.EMPLOYEE &&
    actor.organizationId === task.organizationId &&
    actor.userId !== null &&
    canViewTask(task, actor)
  );
}

export function canModifyComment(
  task: Task,
  comment: TaskComment,
  actor: TaskActorContext
): boolean {
  if (actor.role === ROLES.SUPER_ADMIN) return false;
  if (actor.organizationId !== task.organizationId) return false;
  if (actor.role === ROLES.ORG_ADMIN) return true;
  return actor.userId !== null && comment.authorId === actor.userId;
}

export function assertValidStatusTransition(
  currentStatus: TaskStatus,
  nextStatus: TaskStatus
): void {
  if (currentStatus === nextStatus) return;
  const allowed = TASK_ALLOWED_TRANSITIONS[currentStatus] ?? [];
  if (!allowed.includes(nextStatus)) {
    throw new ApiClientError({
      message: `Invalid status transition from ${currentStatus} to ${nextStatus}.`,
      statusCode: 422,
      code: "INVALID_STATUS_TRANSITION",
    });
  }
}

export function assertWorkflowTaskTransition(
  task: Task,
  nextStatus: TaskStatus,
  actor: TaskActorContext
): void {
  if (task.status === nextStatus) return;
  const validation = mockValidateTaskTransition(task, nextStatus, {
    userId: actor.userId,
    role: actor.role,
    organizationId: actor.organizationId,
    fullName: actor.fullName,
  });
  if (!validation.allowed) {
    throw new ApiClientError({
      message:
        validation.reason ??
        `Invalid status transition from ${task.status} to ${nextStatus}.`,
      statusCode: validation.code === "WORKFLOW_ROLE_FORBIDDEN" ? 403 : 422,
      code:
        validation.code === "TRANSITION_NOT_ALLOWED" ||
        validation.code === "STAGE_NOT_MAPPED"
          ? "INVALID_STATUS_TRANSITION"
          : validation.code ?? "INVALID_STATUS_TRANSITION",
    });
  }
}

export function assertNoSubtaskCycle(
  taskId: number,
  candidateParentId: number,
  subtasks: Subtask[] = tasksStore.find((t) => t.id === taskId)?.subtasks ?? []
): void {
  if (candidateParentId === taskId) return;
  const visited = new Set<number>([taskId]);
  let cursor: number | undefined = candidateParentId;
  while (cursor !== undefined) {
    if (visited.has(cursor)) {
      throw new ApiClientError({
        message: "Circular parent-child subtask relationship is not permitted.",
        statusCode: 422,
        code: "CIRCULAR_SUBTASK_RELATION",
      });
    }
    visited.add(cursor);
    const parentSub = subtasks.find((s) => s.id === cursor);
    cursor = parentSub?.parentTaskId;
  }
}

function getTaskOrThrow(id: number): Task {
  const found = tasksStore.find((t) => t.id === id);
  if (!found) {
    throw new ApiClientError({
      message: "Task not found.",
      statusCode: 404,
      code: "TASK_NOT_FOUND",
    });
  }
  return found;
}

function assertViewScope(task: Task, actor: TaskActorContext): void {
  if (!canViewTask(task, actor)) {
    throw new ApiClientError({
      message: "Task not found or outside your authorized workspace scope.",
      statusCode: 404,
      code: "TASK_NOT_FOUND",
    });
  }
}

function validateTaskRelations(
  project: Project,
  assigneeId: number | null,
  reporterId: number,
  teamId: number
) {
  const users = getMockUsersSnapshot();
  const teams = getMockTeamsSnapshot();

  const team = teams.find(
    (t) => t.id === teamId && t.organizationId === project.organizationId
  );
  if (!team) {
    throw new ApiClientError({
      message:
        "Assigned team must belong to the same organization as the project.",
      statusCode: 400,
      code: "INVALID_TASK_TEAM",
    });
  }

  const reporter = users.find(
    (u) => u.id === reporterId && u.organizationId === project.organizationId
  );
  if (!reporter) {
    throw new ApiClientError({
      message: "Reporter must belong to the project's organization.",
      statusCode: 400,
      code: "INVALID_REPORTER",
    });
  }

  let assignee: (typeof users)[number] | null = null;
  if (assigneeId !== null) {
    const foundUser = users.find((u) => u.id === assigneeId);
    if (!foundUser || foundUser.organizationId !== project.organizationId) {
      throw new ApiClientError({
        message: "Assignee must belong to the project's organization.",
        statusCode: 400,
        code: "CROSS_ORG_ASSIGNEE",
      });
    }
    const isProjectMember = project.members.some(
      (m) => m.userId === foundUser.id
    );
    if (!isProjectMember) {
      throw new ApiClientError({
        message: `Assignee ${foundUser.fullName} must be assigned as a member of ${project.key} before receiving tasks.`,
        statusCode: 400,
        code: "ASSIGNEE_NOT_PROJECT_MEMBER",
      });
    }
    assignee = foundUser;
  }

  return { team, reporter, assignee };
}

export function mockListTasks(
  params: TaskListParams,
  actor: TaskActorContext
): PaginatedResult<Task> {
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
  const projectFilter = params.projectId ?? "all";
  const statusFilter = params.status ?? "all";
  const priorityFilter = params.priority ?? "all";
  const typeFilter = params.taskType ?? "all";
  const assigneeFilter = params.assigneeId ?? "all";
  const dueBefore = (params.dueBefore ?? "").trim();
  const sortBy = params.sortBy ?? "createdAt";
  const sortOrder = params.sortOrder ?? "desc";
  const pageSize = Math.max(1, params.pageSize ?? 6);

  const filtered = tasksStore.filter((task) => {
    if (!canViewTask(task, actor)) return false;
    if (projectFilter !== "all" && task.projectId !== projectFilter)
      return false;
    if (statusFilter !== "all" && task.status !== statusFilter) return false;
    if (priorityFilter !== "all" && task.priority !== priorityFilter)
      return false;
    if (typeFilter !== "all" && task.taskType !== typeFilter) return false;
    if (assigneeFilter !== "all" && task.assigneeId !== assigneeFilter)
      return false;
    if (dueBefore && task.dueDate > dueBefore) return false;

    if (search) {
      const match =
        task.title.toLowerCase().includes(search) ||
        task.key.toLowerCase().includes(search) ||
        task.projectKey.toLowerCase().includes(search);
      if (!match) return false;
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    let cmp = 0;
    switch (sortBy) {
      case "title":
        cmp = a.title.localeCompare(b.title);
        break;
      case "dueDate":
        cmp = a.dueDate.localeCompare(b.dueDate);
        break;
      case "priority":
        cmp = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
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
    items: sorted.slice(start, start + pageSize).map(cloneTask),
    total,
    page,
    pageSize,
    totalPages,
  };
}

export function mockGetTaskById(id: number, actor: TaskActorContext): Task {
  const found = getTaskOrThrow(id);
  assertViewScope(found, actor);
  return cloneTask(found);
}

export function mockCreateTask(
  payload: CreateTaskPayload,
  actor: TaskActorContext
): Task {
  if (!canCreateTask(actor)) {
    throw new ApiClientError({
      message: "Your role does not allow creating tasks.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  const project = getProjectOrThrow(payload.projectId);
  if (!canViewProject(project, toProjectActor(actor))) {
    throw new ApiClientError({
      message: "You cannot create tasks for a project outside your scope.",
      statusCode: 403,
      code: "CROSS_ORG_FORBIDDEN",
    });
  }
  if (
    actor.role === ROLES.MANAGER &&
    !canEditProject(project, toProjectActor(actor))
  ) {
    throw new ApiClientError({
      message: "Managers can only create tasks in projects they lead or own.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  if (payload.dueDate < payload.startDate) {
    throw new ApiClientError({
      message: "Due date cannot be earlier than start date.",
      statusCode: 422,
      code: "INVALID_DATE_RANGE",
    });
  }
  if (payload.estimatedHours <= 0) {
    throw new ApiClientError({
      message: "Estimated effort must be a positive number of hours.",
      statusCode: 422,
      code: "INVALID_EFFORT",
    });
  }

  const normalizedKey = payload.key.trim().toUpperCase();
  const duplicateKey = tasksStore.some(
    (t) =>
      t.projectId === project.id && t.key.toUpperCase() === normalizedKey
  );
  if (duplicateKey) {
    throw new ApiClientError({
      message: `Task key "${normalizedKey}" already exists in project ${project.key}.`,
      statusCode: 409,
      code: "DUPLICATE_TASK_KEY",
    });
  }

  const { team, reporter, assignee } = validateTaskRelations(
    project,
    payload.assigneeId,
    payload.reporterId,
    payload.teamId
  );

  const today = new Date().toISOString().slice(0, 10);
  const created: Task = {
    id: nextTaskId++,
    title: payload.title.trim(),
    key: normalizedKey,
    description: payload.description.trim(),
    organizationId: project.organizationId,
    projectId: project.id,
    projectKey: project.key,
    projectName: project.name,
    assigneeId: assignee?.id ?? null,
    assigneeName: assignee?.fullName ?? null,
    assigneeEmail: assignee?.email ?? null,
    reporterId: reporter.id,
    reporterName: reporter.fullName,
    teamId: team.id,
    teamName: team.name,
    status: payload.status,
    priority: payload.priority,
    taskType: payload.taskType,
    startDate: payload.startDate,
    dueDate: payload.dueDate,
    estimatedHours: payload.estimatedHours,
    createdAt: today,
    updatedAt: today,
    subtasks: [],
    checklist: [],
    comments: [],
    activities: [
      {
        id: `tact-${Date.now()}`,
        actorName: actor.fullName ?? reporter.fullName,
        action: "Task created",
        detail: `Created ${normalizedKey} under ${project.key}.`,
        timestamp: "Just now",
      },
    ],
  };

  tasksStore = [created, ...tasksStore];
  recordAuditEvent(
    {
      organizationId: created.organizationId,
      action: "CREATED",
      category: "TASK",
      entityType: "TASK",
      entityId: created.id,
      entityDisplayName: `${created.key} · ${created.title}`,
      description: `Created task ${created.key} under ${created.projectKey}.`,
      severity: "INFO",
      source: "USER_ACTION",
      changes: [{ field: "status", before: null, after: created.status }],
      metadata: {
        projectId: created.projectId,
        teamId: created.teamId,
        assigneeId: created.assigneeId,
      },
    },
    {
      userId: actor.userId,
      role: actor.role,
      organizationId: actor.organizationId,
      fullName: actor.fullName ?? reporter.fullName,
    }
  );
  if (created.assigneeId !== null) {
    generateMockNotification({
      organizationId: created.organizationId,
      recipientUserId: created.assigneeId,
      actorUserId: actor.userId,
      actorName: actor.fullName ?? reporter.fullName,
      title: `Task assigned: ${created.key}`,
      message: `You were assigned "${created.title}" under ${created.projectKey}.`,
      type: "TASK_ASSIGNED",
      category: "TASK",
      priority: created.priority === "CRITICAL" ? "URGENT" : created.priority === "HIGH" ? "HIGH" : "NORMAL",
      relatedEntityType: "TASK",
      relatedEntityId: created.id,
      actionUrl: `/tasks/${created.id}`,
      dedupeKey: `task-assigned-${created.id}-${created.assigneeId}`,
    });
  }
  return cloneTask(created);
}

export function mockUpdateTask(
  id: number,
  payload: UpdateTaskPayload,
  actor: TaskActorContext
): Task {
  const existing = getTaskOrThrow(id);
  assertViewScope(existing, actor);
  if (!canEditTask(existing, actor)) {
    throw new ApiClientError({
      message: "You do not have permission to edit this task.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  if (payload.dueDate < payload.startDate) {
    throw new ApiClientError({
      message: "Due date cannot be earlier than start date.",
      statusCode: 422,
      code: "INVALID_DATE_RANGE",
    });
  }
  if (payload.estimatedHours <= 0) {
    throw new ApiClientError({
      message: "Estimated effort must be a positive number of hours.",
      statusCode: 422,
      code: "INVALID_EFFORT",
    });
  }

  const project = getProjectOrThrow(existing.projectId);
  const { team, reporter, assignee } = validateTaskRelations(
    project,
    payload.assigneeId,
    payload.reporterId,
    payload.teamId
  );

  assertWorkflowTaskTransition(
    {
      ...existing,
      assigneeId: assignee?.id ?? null,
      dueDate: payload.dueDate,
      estimatedHours: payload.estimatedHours,
      description: payload.description.trim(),
    },
    payload.status,
    actor
  );

  const actorLabel = actor.fullName ?? "Workspace Lead";
  const newActivities = [...existing.activities];

  if (existing.assigneeId !== (assignee?.id ?? null)) {
    newActivities.unshift({
      id: `tact-${Date.now()}-assignee`,
      actorName: actorLabel,
      action: "Assignee changed",
      detail: `Assigned to ${assignee?.fullName ?? "Unassigned"}.`,
      timestamp: "Just now",
    });
  }
  if (existing.priority !== payload.priority) {
    newActivities.unshift({
      id: `tact-${Date.now()}-priority`,
      actorName: actorLabel,
      action: "Priority changed",
      detail: `Priority changed from ${existing.priority} to ${payload.priority}.`,
      timestamp: "Just now",
    });
  }
  if (existing.dueDate !== payload.dueDate) {
    newActivities.unshift({
      id: `tact-${Date.now()}-due`,
      actorName: actorLabel,
      action: "Due date changed",
      detail: `Due date updated from ${existing.dueDate} to ${payload.dueDate}.`,
      timestamp: "Just now",
    });
  }
  if (existing.status !== payload.status) {
    newActivities.unshift({
      id: `tact-${Date.now()}-status`,
      actorName: actorLabel,
      action: "Status changed",
      detail: `Transitioned ${existing.key} from ${existing.status} to ${payload.status}.`,
      timestamp: "Just now",
    });
  }

  const today = new Date().toISOString().slice(0, 10);
  const updated: Task = {
    ...existing,
    title: payload.title.trim(),
    description: payload.description.trim(),
    assigneeId: assignee?.id ?? null,
    assigneeName: assignee?.fullName ?? null,
    assigneeEmail: assignee?.email ?? null,
    reporterId: reporter.id,
    reporterName: reporter.fullName,
    teamId: team.id,
    teamName: team.name,
    priority: payload.priority,
    taskType: payload.taskType,
    status: payload.status,
    startDate: payload.startDate,
    dueDate: payload.dueDate,
    estimatedHours: payload.estimatedHours,
    updatedAt: today,
    activities: newActivities,
  };

  tasksStore = tasksStore.map((t) => (t.id === id ? updated : t));
  recordAuditEvent(
    {
      organizationId: updated.organizationId,
      action:
        updated.assigneeId !== existing.assigneeId
          ? "ASSIGNED"
          : updated.status !== existing.status
            ? "STATUS_CHANGED"
            : "UPDATED",
      category: "TASK",
      entityType: "TASK",
      entityId: updated.id,
      entityDisplayName: `${updated.key} · ${updated.title}`,
      description: `Updated task ${updated.key} (${updated.status}, ${updated.priority}).`,
      severity: "INFO",
      source: "USER_ACTION",
      changes: [
        ...(existing.status !== updated.status
          ? [{ field: "status", before: existing.status, after: updated.status }]
          : []),
        ...(existing.assigneeName !== updated.assigneeName
          ? [
              {
                field: "assigneeName",
                before: existing.assigneeName,
                after: updated.assigneeName,
              },
            ]
          : []),
      ],
      metadata: {
        projectId: updated.projectId,
        teamId: updated.teamId,
        assigneeId: updated.assigneeId,
      },
    },
    {
      userId: actor.userId,
      role: actor.role,
      organizationId: actor.organizationId,
      fullName: actorLabel,
    }
  );
  if (updated.assigneeId !== null && updated.assigneeId !== existing.assigneeId) {
    generateMockNotification({
      organizationId: updated.organizationId,
      recipientUserId: updated.assigneeId,
      actorUserId: actor.userId,
      actorName: actorLabel,
      title: `Task assigned: ${updated.key}`,
      message: `You were assigned "${updated.title}" (${updated.projectKey}).`,
      type: "TASK_ASSIGNED",
      category: "TASK",
      priority: updated.priority === "CRITICAL" ? "URGENT" : "HIGH",
      relatedEntityType: "TASK",
      relatedEntityId: updated.id,
      actionUrl: `/tasks/${updated.id}`,
    });
  }
  if (updated.status !== existing.status) {
    const targetRecipient = updated.assigneeId ?? updated.reporterId;
    generateMockNotification({
      organizationId: updated.organizationId,
      recipientUserId: targetRecipient,
      actorUserId: actor.userId,
      actorName: actorLabel,
      title: `Task ${updated.key} moved to ${updated.status}`,
      message: `"${updated.title}" transitioned from ${existing.status} to ${updated.status}.`,
      type: "TASK_STATUS_CHANGED",
      category: "TASK",
      priority: "NORMAL",
      relatedEntityType: "TASK",
      relatedEntityId: updated.id,
      actionUrl: `/tasks/${updated.id}`,
    });
  }
  return cloneTask(updated);
}

export function mockUpdateTaskStatus(
  id: number,
  nextStatus: TaskStatus,
  actor: TaskActorContext
): Task {
  const existing = getTaskOrThrow(id);
  assertViewScope(existing, actor);
  if (!canUpdateTaskStatus(existing, actor)) {
    throw new ApiClientError({
      message: "You do not have permission to update this task status.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  assertWorkflowTaskTransition(existing, nextStatus, actor);

  const today = new Date().toISOString().slice(0, 10);
  const updated: Task = {
    ...existing,
    status: nextStatus,
    updatedAt: today,
    activities:
      existing.status === nextStatus
        ? existing.activities
        : [
            {
              id: `tact-${Date.now()}`,
              actorName: actor.fullName ?? "Workspace Member",
              action: "Status changed",
              detail: `Moved ${existing.key} from ${existing.status} to ${nextStatus}.`,
              timestamp: "Just now",
            },
            ...existing.activities,
          ],
  };

  tasksStore = tasksStore.map((t) => (t.id === id ? updated : t));
  if (existing.status !== nextStatus) {
    recordAuditEvent(
      {
        organizationId: updated.organizationId,
        action: "STATUS_CHANGED",
        category: "TASK",
        entityType: "TASK",
        entityId: updated.id,
        entityDisplayName: `${updated.key} · ${updated.title}`,
        description: `Transitioned task ${updated.key} from ${existing.status} to ${nextStatus}.`,
        severity: "INFO",
        source: "USER_ACTION",
        changes: [
          { field: "status", before: existing.status, after: nextStatus },
        ],
        metadata: {
          projectId: updated.projectId,
          teamId: updated.teamId,
          assigneeId: updated.assigneeId,
        },
      },
      {
        userId: actor.userId,
        role: actor.role,
        organizationId: actor.organizationId,
        fullName: actor.fullName ?? "Workspace Member",
      }
    );
    const recipients = new Set<number>([updated.reporterId]);
    if (updated.assigneeId !== null) recipients.add(updated.assigneeId);
    const isWorkflowStage = nextStatus === "IN_REVIEW" || nextStatus === "DONE";
    recipients.forEach((recipientUserId) => {
      generateMockNotification({
        organizationId: updated.organizationId,
        recipientUserId,
        actorUserId: actor.userId,
        actorName: actor.fullName ?? "Workspace Member",
        title: `Task ${updated.key} moved to ${nextStatus}`,
        message: `${updated.title} transitioned from ${existing.status} to ${nextStatus}.`,
        type: isWorkflowStage ? "WORKFLOW_TRANSITION" : "TASK_STATUS_CHANGED",
        category: isWorkflowStage ? "WORKFLOW" : "TASK",
        priority: "NORMAL",
        relatedEntityType: "TASK",
        relatedEntityId: updated.id,
        actionUrl: `/tasks/${updated.id}`,
      });
    });
  }
  return cloneTask(updated);
}

export function mockDeleteTask(id: number, actor: TaskActorContext): void {
  const existing = getTaskOrThrow(id);
  assertViewScope(existing, actor);
  if (!canDeleteTask(existing, actor)) {
    throw new ApiClientError({
      message: "You do not have permission to delete this task.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }
  tasksStore = tasksStore.filter((t) => t.id !== id);
  recordAuditEvent(
    {
      organizationId: existing.organizationId,
      action: "DELETED",
      category: "TASK",
      entityType: "TASK",
      entityId: existing.id,
      entityDisplayName: `${existing.key} · ${existing.title}`,
      description: `Deleted task ${existing.key} from ${existing.projectKey}.`,
      severity: "MEDIUM",
      source: "USER_ACTION",
      metadata: {
        projectId: existing.projectId,
        teamId: existing.teamId,
      },
    },
    {
      userId: actor.userId,
      role: actor.role,
      organizationId: actor.organizationId,
      fullName: actor.fullName ?? "Workspace Lead",
    }
  );
}

export function mockAddSubtask(
  taskId: number,
  title: string,
  actor: TaskActorContext,
  parentTaskId: number = taskId
): Task {
  const existing = getTaskOrThrow(taskId);
  assertViewScope(existing, actor);
  if (!canContributeToTask(existing, actor)) {
    throw new ApiClientError({
      message: "You are not authorized to modify subtasks on this task.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }
  assertNoSubtaskCycle(taskId, parentTaskId, existing.subtasks);

  const today = new Date().toISOString().slice(0, 10);
  const subtask: Subtask = {
    id: nextSubtaskId++,
    parentTaskId: taskId,
    title: title.trim(),
    completed: false,
    assigneeId: existing.assigneeId,
    assigneeName: existing.assigneeName,
    createdAt: today,
  };

  const updated: Task = {
    ...existing,
    updatedAt: today,
    subtasks: [...existing.subtasks, subtask],
    activities: [
      {
        id: `tact-${Date.now()}`,
        actorName: actor.fullName ?? "Workspace Member",
        action: "Subtask added",
        detail: `Added subtask "${subtask.title}".`,
        timestamp: "Just now",
      },
      ...existing.activities,
    ],
  };
  tasksStore = tasksStore.map((t) => (t.id === taskId ? updated : t));
  return cloneTask(updated);
}

export function mockUpdateSubtask(
  taskId: number,
  subtaskId: number,
  patch: { title?: string; completed?: boolean },
  actor: TaskActorContext
): Task {
  const existing = getTaskOrThrow(taskId);
  assertViewScope(existing, actor);
  if (!canContributeToTask(existing, actor)) {
    throw new ApiClientError({
      message: "You are not authorized to update subtasks on this task.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  const target = existing.subtasks.find((s) => s.id === subtaskId);
  if (!target) {
    throw new ApiClientError({
      message: "Subtask not found.",
      statusCode: 404,
      code: "SUBTASK_NOT_FOUND",
    });
  }

  const nextCompleted = patch.completed ?? target.completed;
  const nextTitle = patch.title !== undefined ? patch.title.trim() : target.title;
  const today = new Date().toISOString().slice(0, 10);

  const activities = [...existing.activities];
  if (!target.completed && nextCompleted) {
    activities.unshift({
      id: `tact-${Date.now()}`,
      actorName: actor.fullName ?? "Workspace Member",
      action: "Subtask completed",
      detail: `Completed subtask "${nextTitle}".`,
      timestamp: "Just now",
    });
  }

  const updated: Task = {
    ...existing,
    updatedAt: today,
    subtasks: existing.subtasks.map((s) =>
      s.id === subtaskId
        ? { ...s, title: nextTitle, completed: nextCompleted }
        : s
    ),
    activities,
  };
  tasksStore = tasksStore.map((t) => (t.id === taskId ? updated : t));
  return cloneTask(updated);
}

export function mockDeleteSubtask(
  taskId: number,
  subtaskId: number,
  actor: TaskActorContext
): Task {
  const existing = getTaskOrThrow(taskId);
  assertViewScope(existing, actor);
  if (!canContributeToTask(existing, actor)) {
    throw new ApiClientError({
      message: "You are not authorized to remove subtasks on this task.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  const updated: Task = {
    ...existing,
    updatedAt: new Date().toISOString().slice(0, 10),
    subtasks: existing.subtasks.filter((s) => s.id !== subtaskId),
  };
  tasksStore = tasksStore.map((t) => (t.id === taskId ? updated : t));
  return cloneTask(updated);
}

export function mockAddChecklistItem(
  taskId: number,
  label: string,
  actor: TaskActorContext
): Task {
  const existing = getTaskOrThrow(taskId);
  assertViewScope(existing, actor);
  if (!canContributeToTask(existing, actor)) {
    throw new ApiClientError({
      message: "You are not authorized to add checklist items on this task.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  const item: ChecklistItem = {
    id: `chk-${Date.now()}`,
    label: label.trim(),
    completed: false,
  };

  const updated: Task = {
    ...existing,
    updatedAt: new Date().toISOString().slice(0, 10),
    checklist: [...existing.checklist, item],
  };
  tasksStore = tasksStore.map((t) => (t.id === taskId ? updated : t));
  return cloneTask(updated);
}

export function mockToggleChecklistItem(
  taskId: number,
  itemId: string,
  actor: TaskActorContext
): Task {
  const existing = getTaskOrThrow(taskId);
  assertViewScope(existing, actor);
  if (!canContributeToTask(existing, actor)) {
    throw new ApiClientError({
      message: "You are not authorized to update checklist items on this task.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  const updated: Task = {
    ...existing,
    updatedAt: new Date().toISOString().slice(0, 10),
    checklist: existing.checklist.map((item) =>
      item.id === itemId ? { ...item, completed: !item.completed } : item
    ),
  };
  tasksStore = tasksStore.map((t) => (t.id === taskId ? updated : t));
  return cloneTask(updated);
}

export function mockAddTaskComment(
  taskId: number,
  content: string,
  actor: TaskActorContext
): Task {
  const existing = getTaskOrThrow(taskId);
  assertViewScope(existing, actor);
  if (!canContributeToTask(existing, actor) || actor.userId === null || !actor.role) {
    throw new ApiClientError({
      message: "You are not authorized to comment on this task.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  const comment: TaskComment = {
    id: `cmt-${Date.now()}`,
    taskId,
    authorId: actor.userId,
    authorName: actor.fullName ?? "Workspace Member",
    authorRole: actor.role,
    content: content.trim(),
    createdAt: "Just now",
  };

  const updated: Task = {
    ...existing,
    comments: [...existing.comments, comment],
    activities: [
      {
        id: `tact-${Date.now()}`,
        actorName: comment.authorName,
        action: "Comment added",
        detail: `Commented on ${existing.key}.`,
        timestamp: "Just now",
      },
      ...existing.activities,
    ],
  };
  tasksStore = tasksStore.map((t) => (t.id === taskId ? updated : t));
  const commentRecipients = new Set<number>([existing.reporterId]);
  if (existing.assigneeId !== null) commentRecipients.add(existing.assigneeId);
  commentRecipients.forEach((recipientUserId) => {
    generateMockNotification({
      organizationId: existing.organizationId,
      recipientUserId,
      actorUserId: actor.userId,
      actorName: comment.authorName,
      title: `New comment on ${existing.key}`,
      message: `${comment.authorName} commented on "${existing.title}": ${comment.content.slice(0, 120)}`,
      type: "TASK_COMMENTED",
      category: "TASK",
      priority: "NORMAL",
      relatedEntityType: "TASK",
      relatedEntityId: existing.id,
      actionUrl: `/tasks/${existing.id}`,
    });
  });
  return cloneTask(updated);
}

export function mockUpdateTaskComment(
  taskId: number,
  commentId: string,
  content: string,
  actor: TaskActorContext
): Task {
  const existing = getTaskOrThrow(taskId);
  assertViewScope(existing, actor);
  const comment = existing.comments.find((c) => c.id === commentId);
  if (!comment) {
    throw new ApiClientError({
      message: "Comment not found.",
      statusCode: 404,
      code: "COMMENT_NOT_FOUND",
    });
  }
  if (!canModifyComment(existing, comment, actor)) {
    throw new ApiClientError({
      message: "You can only edit your own comments.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  const updated: Task = {
    ...existing,
    comments: existing.comments.map((c) =>
      c.id === commentId
        ? { ...c, content: content.trim(), updatedAt: "Edited just now" }
        : c
    ),
  };
  tasksStore = tasksStore.map((t) => (t.id === taskId ? updated : t));
  return cloneTask(updated);
}

export function mockDeleteTaskComment(
  taskId: number,
  commentId: string,
  actor: TaskActorContext
): Task {
  const existing = getTaskOrThrow(taskId);
  assertViewScope(existing, actor);
  const comment = existing.comments.find((c) => c.id === commentId);
  if (!comment) {
    throw new ApiClientError({
      message: "Comment not found.",
      statusCode: 404,
      code: "COMMENT_NOT_FOUND",
    });
  }
  if (!canModifyComment(existing, comment, actor)) {
    throw new ApiClientError({
      message: "You can only delete your own comments.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  const updated: Task = {
    ...existing,
    comments: existing.comments.filter((c) => c.id !== commentId),
  };
  tasksStore = tasksStore.map((t) => (t.id === taskId ? updated : t));
  return cloneTask(updated);
}
