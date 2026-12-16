import type { UserRole } from "@/types/roles";

export type AuditAction =
  | "CREATED"
  | "UPDATED"
  | "DELETED"
  | "VIEWED"
  | "ASSIGNED"
  | "STATUS_CHANGED"
  | "LOGIN"
  | "LOGOUT"
  | "LOGIN_FAILED"
  | "ROLE_CHANGED"
  | "INVITED"
  | "UPLOADED"
  | "DOWNLOADED"
  | "ARCHIVED"
  | "ESCALATED"
  | "CONFIGURATION_CHANGED";

export type AuditCategory =
  | "AUTHENTICATION"
  | "ORGANIZATION"
  | "USER_MANAGEMENT"
  | "TEAM_MANAGEMENT"
  | "PROJECT"
  | "TASK"
  | "WORKFLOW"
  | "INCIDENT"
  | "SLA"
  | "ESCALATION"
  | "FILE"
  | "NOTIFICATION"
  | "SYSTEM";

export type AuditSeverity = "INFO" | "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export type AuditEntityType =
  | "AUTH_SESSION"
  | "ORGANIZATION"
  | "USER"
  | "TEAM"
  | "PROJECT"
  | "TASK"
  | "WORKFLOW"
  | "INCIDENT"
  | "SLA_POLICY"
  | "ESCALATION_POLICY"
  | "FILE"
  | "NOTIFICATION_PREFERENCES"
  | "SYSTEM";

export type AuditSource = "USER_ACTION" | "SYSTEM";

export interface AuditActor {
  userId: number | null;
  displayName: string;
  role: UserRole | "ANONYMOUS" | "SYSTEM";
}

export interface AuditChange {
  field: string;
  before: string | number | boolean | null;
  after: string | number | boolean | null;
}

export type AuditMetadata = Record<string, string | number | boolean | null>;

export interface AuditLog {
  id: string;
  organizationId: number | null;
  organizationName: string | null;
  actor: AuditActor;
  action: AuditAction;
  category: AuditCategory;
  entityType: AuditEntityType;
  entityId: string;
  entityDisplayName: string;
  description: string;
  timestamp: string;
  severity: AuditSeverity;
  source: AuditSource;
  changes: AuditChange[];
  correlationId?: string;
  metadata: AuditMetadata;
  isMock: true;
}

export interface AuditFilters {
  search?: string;
  organizationId?: number | "all";
  category?: AuditCategory | "all";
  action?: AuditAction | "all";
  severity?: AuditSeverity | "all";
  actorUserId?: number | "all";
  entityType?: AuditEntityType | "all";
  source?: AuditSource | "all";
  startDate?: string;
  endDate?: string;
}

export interface AuditListParams extends AuditFilters {
  sortBy?: "timestamp" | "severity";
  sortOrder?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

export interface AuditActorContext {
  userId: number | null;
  role: UserRole | null;
  organizationId: number | null;
  fullName?: string | null;
}

export interface AuditMetrics {
  totalEvents: number;
  eventsToday: number;
  highSeverityEvents: number;
  failedAuthAttempts: number;
  byCategory: Array<{ category: AuditCategory; label: string; count: number }>;
  bySeverity: Array<{ severity: AuditSeverity; label: string; count: number }>;
  byDay: Array<{ date: string; label: string; count: number }>;
  recentAdminEvents: AuditLog[];
  isSimulated: true;
}

export type AuditReportType = "AUDIT_LOG_CSV";

export interface RecordAuditEventPayload {
  organizationId?: number | null;
  organizationName?: string | null;
  action: AuditAction;
  category: AuditCategory;
  entityType: AuditEntityType;
  entityId: string | number;
  entityDisplayName: string;
  description: string;
  severity?: AuditSeverity;
  source?: AuditSource;
  changes?: AuditChange[];
  correlationId?: string;
  metadata?: Record<string, unknown>;
  /** Optional idempotency key to prevent duplicate events on retry */
  dedupeKey?: string;
  /** Optional explicit non-user actor display name (e.g., failed anonymous sign-in attempt or system job) */
  systemActorName?: string;
  timestamp?: string;
}

export const AUDIT_CATEGORY_LABELS: Record<AuditCategory, string> = {
  AUTHENTICATION: "Authentication",
  ORGANIZATION: "Organization",
  USER_MANAGEMENT: "User Management",
  TEAM_MANAGEMENT: "Team Management",
  PROJECT: "Project",
  TASK: "Task",
  WORKFLOW: "Workflow",
  INCIDENT: "Incident",
  SLA: "SLA",
  ESCALATION: "Escalation",
  FILE: "File",
  NOTIFICATION: "Notification",
  SYSTEM: "System",
};

export const AUDIT_ACTION_LABELS: Record<AuditAction, string> = {
  CREATED: "Created",
  UPDATED: "Updated",
  DELETED: "Deleted",
  VIEWED: "Viewed",
  ASSIGNED: "Assigned",
  STATUS_CHANGED: "Status Changed",
  LOGIN: "Login",
  LOGOUT: "Logout",
  LOGIN_FAILED: "Login Failed",
  ROLE_CHANGED: "Role Changed",
  INVITED: "Invited",
  UPLOADED: "Uploaded",
  DOWNLOADED: "Downloaded",
  ARCHIVED: "Entity Archived",
  ESCALATED: "Escalated",
  CONFIGURATION_CHANGED: "Config Changed",
};

export const AUDIT_SEVERITY_LABELS: Record<AuditSeverity, string> = {
  INFO: "Info",
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  CRITICAL: "Critical",
};

export const AUDIT_ENTITY_TYPE_LABELS: Record<AuditEntityType, string> = {
  AUTH_SESSION: "Auth Session",
  ORGANIZATION: "Organization",
  USER: "User",
  TEAM: "Team",
  PROJECT: "Project",
  TASK: "Task",
  WORKFLOW: "Workflow",
  INCIDENT: "Incident",
  SLA_POLICY: "SLA Policy",
  ESCALATION_POLICY: "Escalation Policy",
  FILE: "File",
  NOTIFICATION_PREFERENCES: "Notification Preferences",
  SYSTEM: "System",
};
