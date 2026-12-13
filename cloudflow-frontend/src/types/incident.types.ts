import type { UserRole } from "@/types/roles";

export type IncidentSeverity = "SEV1" | "SEV2" | "SEV3" | "SEV4";

export type IncidentPriority = "P1" | "P2" | "P3" | "P4";

export type IncidentStatus =
  | "OPEN"
  | "ACKNOWLEDGED"
  | "INVESTIGATING"
  | "MITIGATED"
  | "RESOLVED"
  | "CLOSED";

export type IncidentCategory =
  | "Infrastructure"
  | "Application"
  | "Security"
  | "Database"
  | "Network"
  | "Deployment"
  | "Other";

export type IncidentSortField =
  | "createdAt"
  | "updatedAt"
  | "severity"
  | "priority"
  | "status";

export type SortDirection = "asc" | "desc";

export interface IncidentAttachmentMetadata {
  id: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  uploadedBy: string;
  uploadedAt: string;
}

export interface IncidentComment {
  id: string;
  incidentId: number;
  authorId: number;
  authorName: string;
  authorRole: UserRole;
  content: string;
  createdAt: string;
  updatedAt?: string;
}

export interface IncidentActivity {
  id: string;
  incidentId: number;
  actorId: number | null;
  actorName: string;
  actionType:
    | "CREATED"
    | "ASSIGNED"
    | "STATUS_CHANGED"
    | "UPDATED"
    | "COMMENTED"
    | "RESOLVED"
    | "REOPENED";
  description: string;
  timestamp: string;
}

export interface Incident {
  id: number;
  incidentNumber: string;
  organizationId: number;
  organizationName: string;
  title: string;
  description: string;
  severity: IncidentSeverity;
  priority: IncidentPriority;
  status: IncidentStatus;
  category: IncidentCategory;
  reporterId: number;
  reporterName: string;
  assigneeId: number | null;
  assigneeName: string | null;
  assigneeEmail: string | null;
  teamId: number;
  teamName: string;
  projectId: number | null;
  projectKey: string | null;
  projectName: string | null;
  relatedTaskId: number | null;
  relatedTaskKey: string | null;
  slaPolicyId?: number | null;
  createdAt: string;
  updatedAt: string;
  acknowledgedAt: string | null;
  resolvedAt: string | null;
  closedAt: string | null;
  dueAt: string | null;
  resolutionSummary: string | null;
  attachments?: IncidentAttachmentMetadata[];
}

export interface IncidentFiltersState {
  search?: string;
  severity?: IncidentSeverity | "all";
  priority?: IncidentPriority | "all";
  status?: IncidentStatus | "all";
  category?: IncidentCategory | "all";
  assigneeId?: number | "all" | "unassigned";
  projectId?: number | "all";
}

export interface IncidentListParams extends IncidentFiltersState {
  sortBy?: IncidentSortField;
  sortOrder?: SortDirection;
  page?: number;
  pageSize?: number;
}

export interface CreateIncidentPayload {
  title: string;
  description: string;
  severity: IncidentSeverity;
  priority: IncidentPriority;
  category: IncidentCategory;
  assigneeId: number | null;
  teamId: number;
  projectId: number | null;
  relatedTaskId: number | null;
}

export interface UpdateIncidentPayload {
  title: string;
  description: string;
  severity: IncidentSeverity;
  priority: IncidentPriority;
  category: IncidentCategory;
  assigneeId: number | null;
  teamId: number;
  projectId: number | null;
  relatedTaskId: number | null;
}

export interface AssignIncidentPayload {
  assigneeId: number | null;
  teamId: number;
}

export interface UpdateIncidentStatusPayload {
  status: IncidentStatus;
  resolutionSummary?: string;
}

export interface IncidentActorContext {
  userId: number | null;
  role: UserRole | null;
  organizationId: number | null;
  fullName?: string | null;
}

export type IncidentSlaStatus = "WITHIN_TARGET" | "AT_RISK" | "BREACHED";

export interface IncidentSlaEvaluation {
  acknowledgementTargetMinutes: number;
  resolutionTargetMinutes: number;
  acknowledgementDurationMinutes: number;
  resolutionDurationMinutes: number;
  acknowledgementWithinTarget: boolean;
  resolutionWithinTarget: boolean;
  slaStatus: IncidentSlaStatus;
  isSimulated: true;
}

export interface IncidentMetricBucket {
  label: string;
  count: number;
  key: string;
}

export interface IncidentTrendPoint {
  period: string;
  reported: number;
  resolved: number;
}

export interface IncidentMetrics {
  total: number;
  open: number;
  critical: number;
  investigating: number;
  resolved: number;
  unassigned: number;
  bySeverity: IncidentMetricBucket[];
  byStatus: IncidentMetricBucket[];
  byCategory: IncidentMetricBucket[];
  trends: IncidentTrendPoint[];
}

export const INCIDENT_SEVERITY_LABELS: Record<IncidentSeverity, string> = {
  SEV1: "SEV1 – Critical",
  SEV2: "SEV2 – High",
  SEV3: "SEV3 – Medium",
  SEV4: "SEV4 – Low",
};

export const INCIDENT_PRIORITY_LABELS: Record<IncidentPriority, string> = {
  P1: "P1 · Immediate",
  P2: "P2 · High",
  P3: "P3 · Normal",
  P4: "P4 · Low",
};

export const INCIDENT_STATUS_LABELS: Record<IncidentStatus, string> = {
  OPEN: "Open",
  ACKNOWLEDGED: "Acknowledged",
  INVESTIGATING: "Investigating",
  MITIGATED: "Mitigated",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
};

export const INCIDENT_CATEGORIES: readonly IncidentCategory[] = [
  "Infrastructure",
  "Application",
  "Security",
  "Database",
  "Network",
  "Deployment",
  "Other",
];

export const INCIDENT_ALLOWED_TRANSITIONS: Record<
  IncidentStatus,
  readonly IncidentStatus[]
> = {
  OPEN: ["ACKNOWLEDGED", "INVESTIGATING"],
  ACKNOWLEDGED: ["INVESTIGATING", "MITIGATED", "OPEN"],
  INVESTIGATING: ["MITIGATED", "RESOLVED", "ACKNOWLEDGED"],
  MITIGATED: ["RESOLVED", "INVESTIGATING"],
  RESOLVED: ["CLOSED", "INVESTIGATING"],
  CLOSED: ["INVESTIGATING"],
};
