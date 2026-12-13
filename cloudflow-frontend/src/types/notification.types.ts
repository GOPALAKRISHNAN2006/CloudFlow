import type { UserRole } from "@/types/roles";

export type NotificationType =
  | "TASK_ASSIGNED"
  | "TASK_STATUS_CHANGED"
  | "TASK_COMMENTED"
  | "PROJECT_UPDATED"
  | "WORKFLOW_TRANSITION"
  | "INCIDENT_CREATED"
  | "INCIDENT_ASSIGNED"
  | "INCIDENT_STATUS_CHANGED"
  | "INCIDENT_RESOLVED"
  | "SLA_AT_RISK"
  | "SLA_BREACHED"
  | "ESCALATION_TRIGGERED"
  | "SYSTEM_ANNOUNCEMENT";

export type NotificationCategory =
  | "TASK"
  | "PROJECT"
  | "WORKFLOW"
  | "INCIDENT"
  | "SLA"
  | "ESCALATION"
  | "SYSTEM";

export type NotificationPriority = "LOW" | "NORMAL" | "HIGH" | "URGENT";

export type NotificationStatus = "UNREAD" | "READ" | "ARCHIVED";

export type NotificationRelatedEntityType =
  | "TASK"
  | "PROJECT"
  | "WORKFLOW"
  | "INCIDENT"
  | "SLA"
  | "ESCALATION"
  | "SYSTEM";

export type NotificationSortOrder = "asc" | "desc";

export interface Notification {
  id: string;
  organizationId: number;
  organizationName: string;
  recipientUserId: number;
  actorUserId?: number | null;
  actorName?: string | null;
  title: string;
  message: string;
  type: NotificationType;
  category: NotificationCategory;
  priority: NotificationPriority;
  status: NotificationStatus;
  relatedEntityType: NotificationRelatedEntityType;
  relatedEntityId: number | string | null;
  actionUrl?: string;
  dedupeKey?: string;
  createdAt: string;
  readAt?: string | null;
  archivedAt?: string | null;
  metadata?: Record<string, string | number | boolean | null>;
}

export interface NotificationListParams {
  search?: string;
  category?: NotificationCategory | "all";
  priority?: NotificationPriority | "all";
  status?: NotificationStatus | "all";
  sortOrder?: NotificationSortOrder;
  page?: number;
  pageSize?: number;
}

export type NotificationPreferenceCategory = NotificationCategory;

export interface NotificationPreferences {
  userId: number;
  organizationId: number | null;
  inAppEnabled: boolean;
  categories: Record<NotificationPreferenceCategory, boolean>;
  highPriorityOnly: boolean;
  dailySummaryEnabled: boolean;
  /** Future delivery channels (explicitly non-functional in frontend mock mode). */
  emailNotificationsPlanned: boolean;
  smsNotificationsPlanned: boolean;
  updatedAt: string;
}

export interface NotificationMetrics {
  total: number;
  unread: number;
  read: number;
  archived: number;
  highPriority: number;
  byCategory: Array<{ category: NotificationCategory; count: number }>;
  isSimulated: true;
}

export interface CreateNotificationPayload {
  organizationId: number;
  organizationName?: string;
  recipientUserId: number;
  actorUserId?: number | null;
  actorName?: string | null;
  title: string;
  message: string;
  type: NotificationType;
  category: NotificationCategory;
  priority: NotificationPriority;
  relatedEntityType: NotificationRelatedEntityType;
  relatedEntityId: number | string | null;
  actionUrl?: string;
  dedupeKey?: string;
  allowSelfNotify?: boolean;
  metadata?: Record<string, string | number | boolean | null>;
}

export interface UpdateNotificationPayload {
  status?: NotificationStatus;
  readAt?: string | null;
  archivedAt?: string | null;
}

export interface NotificationActorContext {
  userId: number | null;
  role: UserRole | null;
  organizationId: number | null;
  fullName?: string | null;
}

export const NOTIFICATION_CATEGORY_LABELS: Record<NotificationCategory, string> = {
  TASK: "Tasks",
  PROJECT: "Projects",
  WORKFLOW: "Workflows",
  INCIDENT: "Incidents",
  SLA: "SLA Tracking",
  ESCALATION: "Escalations",
  SYSTEM: "System Announcements",
};

export const NOTIFICATION_PRIORITY_LABELS: Record<NotificationPriority, string> = {
  LOW: "Low",
  NORMAL: "Normal",
  HIGH: "High",
  URGENT: "Urgent",
};

export const NOTIFICATION_STATUS_LABELS: Record<NotificationStatus, string> = {
  UNREAD: "Unread",
  READ: "Read",
  ARCHIVED: "Archived",
};
