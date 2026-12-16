import { ApiClientError } from "@/api/client";
import { recordAuditEvent } from "@/mocks/auditEvents";
import { emitNotificationEvent } from "@/mocks/notificationEvents";
import { getMockUsersSnapshot } from "@/mocks/userMock";
import type {
  CreateNotificationPayload,
  Notification,
  NotificationActorContext,
  NotificationCategory,
  NotificationListParams,
  NotificationMetrics,
  NotificationPreferences,
  NotificationPriority,
} from "@/types/notification.types";
import type { PaginatedResult } from "@/types/organization.types";
import { ROLES } from "@/types/roles";

const ALL_CATEGORIES: NotificationCategory[] = [
  "TASK",
  "PROJECT",
  "WORKFLOW",
  "INCIDENT",
  "SLA",
  "ESCALATION",
  "SYSTEM",
];

function createDefaultPreferences(
  userId: number,
  organizationId: number | null
): NotificationPreferences {
  return {
    userId,
    organizationId,
    inAppEnabled: true,
    categories: {
      TASK: true,
      PROJECT: true,
      WORKFLOW: true,
      INCIDENT: true,
      SLA: true,
      ESCALATION: true,
      SYSTEM: true,
    },
    highPriorityOnly: false,
    dailySummaryEnabled: true,
    emailNotificationsPlanned: false,
    smsNotificationsPlanned: false,
    updatedAt: "2026-06-15T08:00:00Z",
  };
}

const SEED_NOTIFICATIONS: Notification[] = [
  {
    id: "notif-1",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    recipientUserId: 1,
    actorUserId: 3,
    actorName: "Rohan Kapoor",
    title: "Escalation triggered on INC-2026-0001",
    message:
      "Level 3 escalation alerted Aarav Mehta after SEV1 resolution SLA was breached on Checkout API read-replica lag spike.",
    type: "ESCALATION_TRIGGERED",
    category: "ESCALATION",
    priority: "URGENT",
    status: "UNREAD",
    relatedEntityType: "INCIDENT",
    relatedEntityId: 1,
    actionUrl: "/incidents/1",
    dedupeKey: "seed-esc-1",
    createdAt: "2026-06-15T12:16:00Z",
    readAt: null,
    archivedAt: null,
  },
  {
    id: "notif-2",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    recipientUserId: 1,
    actorUserId: 2,
    actorName: "Priya Nair",
    title: "Project workflow updated on CORE-API",
    message:
      "Core API Gateway v3 workflow transition rules were reviewed and aligned with Q3 release governance.",
    type: "WORKFLOW_TRANSITION",
    category: "WORKFLOW",
    priority: "NORMAL",
    status: "UNREAD",
    relatedEntityType: "PROJECT",
    relatedEntityId: 1,
    actionUrl: "/projects/1",
    createdAt: "2026-06-15T11:30:00Z",
    readAt: null,
    archivedAt: null,
  },
  {
    id: "notif-3",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    recipientUserId: 1,
    actorUserId: null,
    actorName: "CloudFlow Platform",
    title: "Scheduled Aurora RDS maintenance notice",
    message:
      "Planned minor engine security patching is scheduled for Sunday 02:00 UTC across sandbox clusters.",
    type: "SYSTEM_ANNOUNCEMENT",
    category: "SYSTEM",
    priority: "LOW",
    status: "UNREAD",
    relatedEntityType: "SYSTEM",
    relatedEntityId: "sys-maint-2026-06",
    actionUrl: "/sla",
    createdAt: "2026-06-15T09:00:00Z",
    readAt: null,
    archivedAt: null,
  },
  {
    id: "notif-4",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    recipientUserId: 1,
    actorUserId: 2,
    actorName: "Priya Nair",
    title: "Incident INC-2026-0004 acknowledged",
    message:
      "Priya Nair acknowledged Suspicious IAM role assumption attempt from legacy CI key.",
    type: "INCIDENT_STATUS_CHANGED",
    category: "INCIDENT",
    priority: "HIGH",
    status: "READ",
    relatedEntityType: "INCIDENT",
    relatedEntityId: 4,
    actionUrl: "/incidents/4",
    createdAt: "2026-06-15T07:12:00Z",
    readAt: "2026-06-15T07:25:00Z",
    archivedAt: null,
  },
  {
    id: "notif-5",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    recipientUserId: 1,
    actorUserId: 5,
    actorName: "Sneha Verma",
    title: "SLA approaching breach on INC-2026-0003",
    message:
      "Unassigned webhook retry dead-letter backlog crossed 75% of SEV2 response SLA target.",
    type: "SLA_AT_RISK",
    category: "SLA",
    priority: "HIGH",
    status: "UNREAD",
    relatedEntityType: "INCIDENT",
    relatedEntityId: 3,
    actionUrl: "/incidents/3",
    createdAt: "2026-06-15T10:34:00Z",
    readAt: null,
    archivedAt: null,
  },
  {
    id: "notif-6",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    recipientUserId: 1,
    actorUserId: 4,
    actorName: "Riya Sharma",
    title: "Task CORE-142 status moved to In Review",
    message:
      "Riya Sharma submitted Rotate RDS IAM authentication policy for manager review.",
    type: "TASK_STATUS_CHANGED",
    category: "TASK",
    priority: "NORMAL",
    status: "READ",
    relatedEntityType: "TASK",
    relatedEntityId: 1,
    actionUrl: "/tasks/1",
    createdAt: "2026-06-14T16:10:00Z",
    readAt: "2026-06-14T17:00:00Z",
    archivedAt: null,
  },
  {
    id: "notif-7",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    recipientUserId: 1,
    actorUserId: 3,
    actorName: "Rohan Kapoor",
    title: "Project PAY-FAIL milestone updated",
    message:
      "Checkout Failover Engine completion reached 72% following regional failover drill.",
    type: "PROJECT_UPDATED",
    category: "PROJECT",
    priority: "LOW",
    status: "ARCHIVED",
    relatedEntityType: "PROJECT",
    relatedEntityId: 2,
    actionUrl: "/projects/2",
    createdAt: "2026-06-12T15:00:00Z",
    readAt: "2026-06-12T15:40:00Z",
    archivedAt: "2026-06-13T09:00:00Z",
  },
  {
    id: "notif-8",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    recipientUserId: 2,
    actorUserId: 1,
    actorName: "Aarav Mehta",
    title: "Assigned incident INC-2026-0004 to Priya Nair",
    message:
      "Security Ops SEV1 incident INC-2026-0004 was assigned to you for immediate investigation.",
    type: "INCIDENT_ASSIGNED",
    category: "INCIDENT",
    priority: "URGENT",
    status: "UNREAD",
    relatedEntityType: "INCIDENT",
    relatedEntityId: 4,
    actionUrl: "/incidents/4",
    createdAt: "2026-06-15T07:05:00Z",
    readAt: null,
    archivedAt: null,
  },
  {
    id: "notif-9",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    recipientUserId: 2,
    actorUserId: 4,
    actorName: "Riya Sharma",
    title: "Comment added on task CORE-142",
    message:
      "Riya Sharma commented: Staging IAM token refresh probes passed across all three AZs.",
    type: "TASK_COMMENTED",
    category: "TASK",
    priority: "NORMAL",
    status: "UNREAD",
    relatedEntityType: "TASK",
    relatedEntityId: 1,
    actionUrl: "/tasks/1",
    createdAt: "2026-06-15T08:40:00Z",
    readAt: null,
    archivedAt: null,
  },
  {
    id: "notif-10",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    recipientUserId: 2,
    actorUserId: 1,
    actorName: "Aarav Mehta",
    title: "Core Business-Hours SLA assigned to CORE-API",
    message:
      "CORE-API now inherits Mon–Fri 09:00–17:00 America/New_York SLA commitments.",
    type: "PROJECT_UPDATED",
    category: "PROJECT",
    priority: "NORMAL",
    status: "READ",
    relatedEntityType: "PROJECT",
    relatedEntityId: 1,
    actionUrl: "/projects/1",
    createdAt: "2026-06-13T11:20:00Z",
    readAt: "2026-06-13T12:00:00Z",
    archivedAt: null,
  },
  {
    id: "notif-11",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    recipientUserId: 3,
    actorUserId: 1,
    actorName: "Aarav Mehta",
    title: "Response SLA breached on INC-2026-0001",
    message:
      "Checkout API read-replica lag spike exceeded SEV1 resolution target of 4h.",
    type: "SLA_BREACHED",
    category: "SLA",
    priority: "URGENT",
    status: "UNREAD",
    relatedEntityType: "INCIDENT",
    relatedEntityId: 1,
    actionUrl: "/incidents/1",
    createdAt: "2026-06-15T12:15:00Z",
    readAt: null,
    archivedAt: null,
  },
  {
    id: "notif-12",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    recipientUserId: 3,
    actorUserId: 5,
    actorName: "Sneha Verma",
    title: "New SEV2 incident reported: INC-2026-0003",
    message:
      "Sneha Verma logged Unassigned webhook retry dead-letter backlog for Checkout SRE.",
    type: "INCIDENT_CREATED",
    category: "INCIDENT",
    priority: "HIGH",
    status: "UNREAD",
    relatedEntityType: "INCIDENT",
    relatedEntityId: 3,
    actionUrl: "/incidents/3",
    createdAt: "2026-06-15T10:11:00Z",
    readAt: null,
    archivedAt: null,
  },
  {
    id: "notif-13",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    recipientUserId: 4,
    actorUserId: 2,
    actorName: "Priya Nair",
    title: "Task assigned: CORE-142",
    message:
      "Priya Nair assigned Rotate RDS IAM authentication policy to you under Core API Gateway v3.",
    type: "TASK_ASSIGNED",
    category: "TASK",
    priority: "HIGH",
    status: "UNREAD",
    relatedEntityType: "TASK",
    relatedEntityId: 1,
    actionUrl: "/tasks/1",
    createdAt: "2026-06-15T09:15:00Z",
    readAt: null,
    archivedAt: null,
  },
  {
    id: "notif-14",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    recipientUserId: 4,
    actorUserId: 2,
    actorName: "Priya Nair",
    title: "Incident INC-2026-0002 mitigated",
    message:
      "Elevated JWT verification latency in EU cluster status transitioned to Mitigated.",
    type: "INCIDENT_STATUS_CHANGED",
    category: "INCIDENT",
    priority: "NORMAL",
    status: "READ",
    relatedEntityType: "INCIDENT",
    relatedEntityId: 2,
    actionUrl: "/incidents/2",
    createdAt: "2026-06-14T16:40:00Z",
    readAt: "2026-06-14T16:55:00Z",
    archivedAt: null,
  },
  {
    id: "notif-15",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    recipientUserId: 4,
    actorUserId: 2,
    actorName: "Priya Nair",
    title: "Incident INC-2026-0005 resolved",
    message:
      "ECS Fargate container rolling deployment health-check timeout was marked Resolved.",
    type: "INCIDENT_RESOLVED",
    category: "INCIDENT",
    priority: "NORMAL",
    status: "ARCHIVED",
    relatedEntityType: "INCIDENT",
    relatedEntityId: 5,
    actionUrl: "/incidents/5",
    createdAt: "2026-06-12T13:22:00Z",
    readAt: "2026-06-12T14:00:00Z",
    archivedAt: "2026-06-13T10:00:00Z",
  },
  {
    id: "notif-16",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    recipientUserId: 4,
    actorUserId: null,
    actorName: "CloudFlow Platform",
    title: "Quarterly security awareness refresher",
    message:
      "Please review Acme Cloud Corp credential rotation guidelines before June 30.",
    type: "SYSTEM_ANNOUNCEMENT",
    category: "SYSTEM",
    priority: "LOW",
    status: "UNREAD",
    relatedEntityType: "SYSTEM",
    relatedEntityId: "sys-sec-q2",
    actionUrl: "/dashboard",
    createdAt: "2026-06-14T08:00:00Z",
    readAt: null,
    archivedAt: null,
  },
  {
    id: "notif-17",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    recipientUserId: 5,
    actorUserId: 3,
    actorName: "Rohan Kapoor",
    title: "Task assigned: PAY-087",
    message:
      "Rohan Kapoor assigned Dead-letter queue replay worker hardening to you.",
    type: "TASK_ASSIGNED",
    category: "TASK",
    priority: "HIGH",
    status: "UNREAD",
    relatedEntityType: "TASK",
    relatedEntityId: 3,
    actionUrl: "/tasks/3",
    createdAt: "2026-06-15T10:05:00Z",
    readAt: null,
    archivedAt: null,
  },
  {
    id: "notif-18",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    recipientUserId: 5,
    actorUserId: 3,
    actorName: "Rohan Kapoor",
    title: "Escalation Level 1 triggered on INC-2026-0003",
    message:
      "Primary responder escalation fired at 75% of SEV2 acknowledgement window.",
    type: "ESCALATION_TRIGGERED",
    category: "ESCALATION",
    priority: "HIGH",
    status: "READ",
    relatedEntityType: "INCIDENT",
    relatedEntityId: 3,
    actionUrl: "/incidents/3",
    createdAt: "2026-06-15T10:35:00Z",
    readAt: "2026-06-15T10:42:00Z",
    archivedAt: null,
  },
  {
    id: "notif-19",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    recipientUserId: 6,
    actorUserId: 2,
    actorName: "Priya Nair",
    title: "Task assigned: IAM-091",
    message:
      "Audit role matrix export generator scheduled for Q3 compliance cycle.",
    type: "TASK_ASSIGNED",
    category: "TASK",
    priority: "LOW",
    status: "UNREAD",
    relatedEntityType: "TASK",
    relatedEntityId: 6,
    actionUrl: "/tasks/6",
    createdAt: "2026-06-11T14:20:00Z",
    readAt: null,
    archivedAt: null,
  },
  {
    id: "notif-20",
    organizationId: 2,
    organizationName: "Northstar Systems",
    recipientUserId: 7,
    actorUserId: 8,
    actorName: "Marcus Cole",
    title: "Northstar Kafka partition consumer rebalance stall",
    message:
      "SEV1 incident INC-2026-0009 was logged against Edge Telemetry Collector.",
    type: "INCIDENT_CREATED",
    category: "INCIDENT",
    priority: "URGENT",
    status: "UNREAD",
    relatedEntityType: "INCIDENT",
    relatedEntityId: 9,
    actionUrl: "/incidents/9",
    createdAt: "2026-06-15T06:05:00Z",
    readAt: null,
    archivedAt: null,
  },
  {
    id: "notif-21",
    organizationId: 2,
    organizationName: "Northstar Systems",
    recipientUserId: 7,
    actorUserId: null,
    actorName: "SLA Simulation Engine",
    title: "Response SLA breached on INC-2026-0009",
    message:
      "Northstar Telemetry 24/7 SLA acknowledgement window (15m) exceeded on INC-2026-0009.",
    type: "SLA_BREACHED",
    category: "SLA",
    priority: "URGENT",
    status: "UNREAD",
    relatedEntityType: "INCIDENT",
    relatedEntityId: 9,
    actionUrl: "/incidents/9",
    createdAt: "2026-06-15T06:20:00Z",
    readAt: null,
    archivedAt: null,
  },
  {
    id: "notif-22",
    organizationId: 2,
    organizationName: "Northstar Systems",
    recipientUserId: 8,
    actorUserId: 7,
    actorName: "Elena Vance",
    title: "Escalation Level 1 assigned to Marcus Cole",
    message:
      "Core Telemetry escalation chain notified Marcus Cole for INC-2026-0009.",
    type: "ESCALATION_TRIGGERED",
    category: "ESCALATION",
    priority: "HIGH",
    status: "READ",
    relatedEntityType: "INCIDENT",
    relatedEntityId: 9,
    actionUrl: "/incidents/9",
    createdAt: "2026-06-15T06:21:00Z",
    readAt: "2026-06-15T06:30:00Z",
    archivedAt: null,
  },
  {
    id: "notif-23",
    organizationId: 2,
    organizationName: "Northstar Systems",
    recipientUserId: 8,
    actorUserId: 7,
    actorName: "Elena Vance",
    title: "Task NS-412 updated",
    message:
      "Optimize Edge Collector batch compression priority raised to High.",
    type: "TASK_STATUS_CHANGED",
    category: "TASK",
    priority: "NORMAL",
    status: "UNREAD",
    relatedEntityType: "TASK",
    relatedEntityId: 7,
    actionUrl: "/tasks/7",
    createdAt: "2026-06-13T10:15:00Z",
    readAt: null,
    archivedAt: null,
  },
  {
    id: "notif-24",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    recipientUserId: 100,
    actorUserId: null,
    actorName: "CloudFlow Platform",
    title: "Multi-tenant platform health summary",
    message:
      "All active tenant mock stores synchronized cleanly across Acme Cloud Corp and Northstar Systems.",
    type: "SYSTEM_ANNOUNCEMENT",
    category: "SYSTEM",
    priority: "NORMAL",
    status: "UNREAD",
    relatedEntityType: "SYSTEM",
    relatedEntityId: "sys-platform-digest",
    actionUrl: "/organizations",
    createdAt: "2026-06-15T08:00:00Z",
    readAt: null,
    archivedAt: null,
  },
];

function cloneNotification(n: Notification): Notification {
  return {
    ...n,
    metadata: n.metadata ? { ...n.metadata } : undefined,
  };
}

function clonePreferences(p: NotificationPreferences): NotificationPreferences {
  return {
    ...p,
    categories: { ...p.categories },
  };
}

let notificationsStore: Notification[] = SEED_NOTIFICATIONS.map(cloneNotification);
let preferencesStore = new Map<number, NotificationPreferences>();
let nextNotificationSeq = 25;

export function resetNotificationMocks(): void {
  notificationsStore = SEED_NOTIFICATIONS.map(cloneNotification);
  preferencesStore = new Map<number, NotificationPreferences>();
  nextNotificationSeq = 25;
}

export function getMockNotificationsSnapshot(): Notification[] {
  return notificationsStore.map(cloneNotification);
}

function getOrInitPreferences(
  userId: number,
  organizationId: number | null
): NotificationPreferences {
  const existing = preferencesStore.get(userId);
  if (existing) {
    return clonePreferences(existing);
  }
  const initial = createDefaultPreferences(userId, organizationId);
  preferencesStore.set(userId, initial);
  return clonePreferences(initial);
}

function assertAuthenticatedActor(actor: NotificationActorContext): number {
  if (actor.userId === null || actor.role === null) {
    throw new ApiClientError({
      message: "Authentication is required to access notifications.",
      statusCode: 401,
      code: "UNAUTHORIZED",
    });
  }
  return actor.userId;
}

function getOwnedNotificationOrThrow(
  id: string,
  actor: NotificationActorContext
): Notification {
  const userId = assertAuthenticatedActor(actor);
  const found = notificationsStore.find((n) => n.id === id);
  if (!found) {
    throw new ApiClientError({
      message: "Notification not found.",
      statusCode: 404,
      code: "NOTIFICATION_NOT_FOUND",
    });
  }
  if (found.recipientUserId !== userId) {
    throw new ApiClientError({
      message: "You do not have permission to access another user's notification.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }
  if (
    actor.organizationId !== null &&
    found.organizationId !== actor.organizationId
  ) {
    throw new ApiClientError({
      message: "Notification belongs to another organization.",
      statusCode: 403,
      code: "CROSS_ORG_NOTIFICATION",
    });
  }
  return found;
}

function filterOwnedNotifications(actor: NotificationActorContext): Notification[] {
  if (actor.userId === null || actor.role === null) return [];
  return notificationsStore.filter((n) => {
    if (n.recipientUserId !== actor.userId) return false;
    if (
      actor.organizationId !== null &&
      n.organizationId !== actor.organizationId
    ) {
      return false;
    }
    return true;
  });
}

/**
 * Shared generator invoked by Tasks, Projects, Workflows, Incidents, SLA & Escalations.
 * Respects self-notification guard, tenant isolation, user preferences, and dedupe keys.
 */
export function generateMockNotification(
  payload: CreateNotificationPayload
): Notification | null {
  if (
    !payload.allowSelfNotify &&
    payload.actorUserId !== undefined &&
    payload.actorUserId !== null &&
    payload.recipientUserId === payload.actorUserId
  ) {
    return null;
  }

  const users = getMockUsersSnapshot();
  const recipient = users.find((u) => u.id === payload.recipientUserId);
  if (recipient && recipient.organizationId !== payload.organizationId) {
    return null;
  }

  const prefs = getOrInitPreferences(
    payload.recipientUserId,
    recipient?.organizationId ?? payload.organizationId
  );
  if (!prefs.inAppEnabled) return null;
  if (!prefs.categories[payload.category]) return null;
  if (
    prefs.highPriorityOnly &&
    payload.priority !== "HIGH" &&
    payload.priority !== "URGENT"
  ) {
    return null;
  }

  if (payload.dedupeKey) {
    const duplicate = notificationsStore.some(
      (n) =>
        n.recipientUserId === payload.recipientUserId &&
        n.dedupeKey === payload.dedupeKey
    );
    if (duplicate) return null;
  }

  const nowIso = new Date().toISOString();
  const orgName =
    payload.organizationName ??
    recipient?.organizationName ??
    (payload.organizationId === 2 ? "Northstar Systems" : "Acme Cloud Corp");

  const created: Notification = {
    id: `notif-${nextNotificationSeq++}`,
    organizationId: payload.organizationId,
    organizationName: orgName,
    recipientUserId: payload.recipientUserId,
    actorUserId: payload.actorUserId ?? null,
    actorName: payload.actorName ?? "CloudFlow Workspace",
    title: payload.title.trim(),
    message: payload.message.trim(),
    type: payload.type,
    category: payload.category,
    priority: payload.priority,
    status: "UNREAD",
    relatedEntityType: payload.relatedEntityType,
    relatedEntityId: payload.relatedEntityId,
    actionUrl: payload.actionUrl,
    dedupeKey: payload.dedupeKey,
    createdAt: nowIso,
    readAt: null,
    archivedAt: null,
    metadata: payload.metadata ? { ...payload.metadata } : undefined,
  };

  notificationsStore = [created, ...notificationsStore];
  emitNotificationEvent({
    type: "NOTIFICATION_CREATED",
    recipientUserId: created.recipientUserId,
    notificationId: created.id,
    timestamp: nowIso,
  });

  return cloneNotification(created);
}

export function mockListNotifications(
  params: NotificationListParams,
  actor: NotificationActorContext
): PaginatedResult<Notification> {
  const owned = filterOwnedNotifications(actor);
  const search = (params.search ?? "").trim().toLowerCase();
  const category = params.category ?? "all";
  const priority = params.priority ?? "all";
  const status = params.status ?? "all";
  const sortOrder = params.sortOrder ?? "desc";
  const pageSize = Math.max(1, params.pageSize ?? 8);

  const filtered = owned.filter((n) => {
    if (status === "all") {
      // Exclude archived from default "all" active inbox unless explicitly filtered
      if (n.status === "ARCHIVED") return false;
    } else if (n.status !== status) {
      return false;
    }
    if (category !== "all" && n.category !== category) return false;
    if (priority !== "all" && n.priority !== priority) return false;
    if (
      search &&
      !n.title.toLowerCase().includes(search) &&
      !n.message.toLowerCase().includes(search) &&
      !(n.actorName ?? "").toLowerCase().includes(search)
    ) {
      return false;
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    const cmp = a.createdAt.localeCompare(b.createdAt);
    return sortOrder === "asc" ? cmp : -cmp;
  });

  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, params.page ?? 1), totalPages);
  const start = (page - 1) * pageSize;

  return {
    items: sorted.slice(start, start + pageSize).map(cloneNotification),
    total,
    page,
    pageSize,
    totalPages,
  };
}

export function mockGetNotificationById(
  id: string,
  actor: NotificationActorContext
): Notification {
  const found = getOwnedNotificationOrThrow(id, actor);
  return cloneNotification(found);
}

export function mockCreateNotification(
  payload: CreateNotificationPayload,
  actor: NotificationActorContext
): Notification {
  assertAuthenticatedActor(actor);

  if (
    actor.role !== ROLES.SUPER_ADMIN &&
    actor.organizationId !== payload.organizationId
  ) {
    throw new ApiClientError({
      message: "Cannot create notifications outside your organization.",
      statusCode: 403,
      code: "CROSS_ORG_NOTIFICATION",
    });
  }

  const users = getMockUsersSnapshot();
  const recipient = users.find((u) => u.id === payload.recipientUserId);
  if (recipient && recipient.organizationId !== payload.organizationId) {
    throw new ApiClientError({
      message: "Notification recipient must belong to the same organization.",
      statusCode: 400,
      code: "CROSS_ORG_NOTIFICATION",
    });
  }

  const created = generateMockNotification({
    ...payload,
    allowSelfNotify: payload.allowSelfNotify ?? true,
  });

  if (!created) {
    throw new ApiClientError({
      message: "Notification suppressed by user preferences or duplicate key.",
      statusCode: 422,
      code: "NOTIFICATION_SUPPRESSED",
    });
  }
  return created;
}

export function mockMarkNotificationAsRead(
  id: string,
  actor: NotificationActorContext
): Notification {
  const found = getOwnedNotificationOrThrow(id, actor);
  if (found.status === "READ") return cloneNotification(found);

  const nowIso = new Date().toISOString();
  const updated: Notification = {
    ...found,
    status: "READ",
    readAt: found.readAt ?? nowIso,
  };
  notificationsStore = notificationsStore.map((n) => (n.id === id ? updated : n));
  emitNotificationEvent({
    type: "NOTIFICATION_UPDATED",
    recipientUserId: updated.recipientUserId,
    notificationId: updated.id,
    timestamp: nowIso,
  });
  return cloneNotification(updated);
}

export function mockMarkNotificationAsUnread(
  id: string,
  actor: NotificationActorContext
): Notification {
  const found = getOwnedNotificationOrThrow(id, actor);
  const nowIso = new Date().toISOString();
  const updated: Notification = {
    ...found,
    status: "UNREAD",
    readAt: null,
    archivedAt: null,
  };
  notificationsStore = notificationsStore.map((n) => (n.id === id ? updated : n));
  emitNotificationEvent({
    type: "NOTIFICATION_UPDATED",
    recipientUserId: updated.recipientUserId,
    notificationId: updated.id,
    timestamp: nowIso,
  });
  return cloneNotification(updated);
}

export function mockMarkAllNotificationsAsRead(
  actor: NotificationActorContext
): { updatedCount: number } {
  const userId = assertAuthenticatedActor(actor);
  const nowIso = new Date().toISOString();
  let updatedCount = 0;

  notificationsStore = notificationsStore.map((n) => {
    const matchesOrg =
      actor.organizationId === null || n.organizationId === actor.organizationId;
    if (n.recipientUserId === userId && matchesOrg && n.status === "UNREAD") {
      updatedCount += 1;
      return { ...n, status: "READ", readAt: nowIso };
    }
    return n;
  });

  if (updatedCount > 0) {
    emitNotificationEvent({
      type: "NOTIFICATION_UPDATED",
      recipientUserId: userId,
      timestamp: nowIso,
    });
  }
  return { updatedCount };
}

export function mockArchiveNotification(
  id: string,
  actor: NotificationActorContext
): Notification {
  const found = getOwnedNotificationOrThrow(id, actor);
  const nowIso = new Date().toISOString();
  const updated: Notification = {
    ...found,
    status: "ARCHIVED",
    readAt: found.readAt ?? nowIso,
    archivedAt: nowIso,
  };
  notificationsStore = notificationsStore.map((n) => (n.id === id ? updated : n));
  emitNotificationEvent({
    type: "NOTIFICATION_UPDATED",
    recipientUserId: updated.recipientUserId,
    notificationId: updated.id,
    timestamp: nowIso,
  });
  return cloneNotification(updated);
}

export function mockArchiveAllReadNotifications(
  actor: NotificationActorContext
): { archivedCount: number } {
  const userId = assertAuthenticatedActor(actor);
  const nowIso = new Date().toISOString();
  let archivedCount = 0;

  notificationsStore = notificationsStore.map((n) => {
    const matchesOrg =
      actor.organizationId === null || n.organizationId === actor.organizationId;
    if (n.recipientUserId === userId && matchesOrg && n.status === "READ") {
      archivedCount += 1;
      return { ...n, status: "ARCHIVED", archivedAt: nowIso };
    }
    return n;
  });

  if (archivedCount > 0) {
    emitNotificationEvent({
      type: "NOTIFICATION_UPDATED",
      recipientUserId: userId,
      timestamp: nowIso,
    });
  }
  return { archivedCount };
}

export function mockDeleteNotification(
  id: string,
  actor: NotificationActorContext
): { deletedId: string } {
  const found = getOwnedNotificationOrThrow(id, actor);
  notificationsStore = notificationsStore.filter((n) => n.id !== id);
  emitNotificationEvent({
    type: "NOTIFICATION_UPDATED",
    recipientUserId: found.recipientUserId,
    notificationId: id,
    timestamp: new Date().toISOString(),
  });
  return { deletedId: id };
}

export function mockClearNotificationHistory(
  actor: NotificationActorContext
): { clearedCount: number } {
  const userId = assertAuthenticatedActor(actor);
  let clearedCount = 0;

  notificationsStore = notificationsStore.filter((n) => {
    const matchesOrg =
      actor.organizationId === null || n.organizationId === actor.organizationId;
    if (
      n.recipientUserId === userId &&
      matchesOrg &&
      (n.status === "READ" || n.status === "ARCHIVED")
    ) {
      clearedCount += 1;
      return false;
    }
    return true;
  });

  if (clearedCount > 0) {
    emitNotificationEvent({
      type: "NOTIFICATION_CLEARED",
      recipientUserId: userId,
      timestamp: new Date().toISOString(),
    });
  }
  return { clearedCount };
}

export function mockGetUnreadNotificationCount(
  actor: NotificationActorContext
): number {
  return filterOwnedNotifications(actor).filter((n) => n.status === "UNREAD")
    .length;
}

export function mockGetNotificationMetrics(
  actor: NotificationActorContext
): NotificationMetrics {
  const owned = filterOwnedNotifications(actor);
  const unread = owned.filter((n) => n.status === "UNREAD").length;
  const read = owned.filter((n) => n.status === "READ").length;
  const archived = owned.filter((n) => n.status === "ARCHIVED").length;
  const highPriority = owned.filter(
    (n) =>
      n.status !== "ARCHIVED" &&
      (n.priority === "HIGH" || n.priority === "URGENT")
  ).length;

  return {
    total: owned.length,
    unread,
    read,
    archived,
    highPriority,
    byCategory: ALL_CATEGORIES.map((category) => ({
      category,
      count: owned.filter((n) => n.category === category).length,
    })),
    isSimulated: true,
  };
}

export function mockGetNotificationPreferences(
  actor: NotificationActorContext,
  targetUserId?: number
): NotificationPreferences {
  const userId = assertAuthenticatedActor(actor);
  if (targetUserId !== undefined && targetUserId !== userId) {
    throw new ApiClientError({
      message: "You cannot view another user's notification preferences.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }
  return getOrInitPreferences(userId, actor.organizationId);
}

export function mockUpdateNotificationPreferences(
  updates: {
    inAppEnabled: boolean;
    categories: Record<NotificationCategory, boolean>;
    highPriorityOnly: boolean;
    dailySummaryEnabled: boolean;
  },
  actor: NotificationActorContext,
  targetUserId?: number
): NotificationPreferences {
  const userId = assertAuthenticatedActor(actor);
  if (targetUserId !== undefined && targetUserId !== userId) {
    throw new ApiClientError({
      message: "You cannot modify another user's notification preferences.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  const nowIso = new Date().toISOString();
  const next: NotificationPreferences = {
    userId,
    organizationId: actor.organizationId,
    inAppEnabled: updates.inAppEnabled,
    categories: { ...updates.categories },
    highPriorityOnly: updates.highPriorityOnly,
    dailySummaryEnabled: updates.dailySummaryEnabled,
    emailNotificationsPlanned: false,
    smsNotificationsPlanned: false,
    updatedAt: nowIso,
  };
  preferencesStore.set(userId, next);
  emitNotificationEvent({
    type: "PREFERENCES_UPDATED",
    recipientUserId: userId,
    timestamp: nowIso,
  });
  recordAuditEvent(
    {
      organizationId: actor.organizationId,
      action: "CONFIGURATION_CHANGED",
      category: "NOTIFICATION",
      entityType: "NOTIFICATION_PREFERENCES",
      entityId: userId,
      entityDisplayName: `${actor.fullName ?? `User #${userId}`} Notification Preferences`,
      description: "Updated in-app notification preferences.",
      severity: "INFO",
      source: "USER_ACTION",
      changes: [
        {
          field: "inAppEnabled",
          before: null,
          after: updates.inAppEnabled,
        },
        {
          field: "highPriorityOnly",
          before: null,
          after: updates.highPriorityOnly,
        },
      ],
    },
    {
      userId: actor.userId,
      role: actor.role,
      organizationId: actor.organizationId,
      fullName: actor.fullName,
    }
  );
  return clonePreferences(next);
}

export function mockResetNotificationPreferences(
  actor: NotificationActorContext
): NotificationPreferences {
  const userId = assertAuthenticatedActor(actor);
  const nowIso = new Date().toISOString();
  const defaults = {
    ...createDefaultPreferences(userId, actor.organizationId),
    updatedAt: nowIso,
  };
  preferencesStore.set(userId, defaults);
  emitNotificationEvent({
    type: "PREFERENCES_UPDATED",
    recipientUserId: userId,
    timestamp: nowIso,
  });
  return clonePreferences(defaults);
}

export function getNotificationPriorityWeight(priority: NotificationPriority): number {
  switch (priority) {
    case "URGENT":
      return 4;
    case "HIGH":
      return 3;
    case "NORMAL":
      return 2;
    case "LOW":
    default:
      return 1;
  }
}
