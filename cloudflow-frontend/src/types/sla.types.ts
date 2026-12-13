import type { IncidentSeverity } from "@/types/incident.types";
import type { UserRole } from "@/types/roles";

export type SlaPolicyStatus = "ACTIVE" | "INACTIVE";

export type SlaStatus =
  | "NOT_STARTED"
  | "WITHIN_TARGET"
  | "AT_RISK"
  | "BREACHED"
  | "MET";

export type SlaSortField = "name" | "updatedAt" | "status" | "responseTarget";

export type SortDirection = "asc" | "desc";

export interface SlaTarget {
  severity: IncidentSeverity;
  responseTargetMinutes: number;
  resolutionTargetMinutes: number;
  enabled: boolean;
}

export interface BusinessHoursConfig {
  timezone: string;
  /** 0 = Sunday .. 6 = Saturday */
  workingDays: number[];
  /** HH:mm in policy timezone */
  startTime: string;
  /** HH:mm in policy timezone */
  endTime: string;
  /** YYYY-MM-DD dates in policy timezone */
  holidayDates: string[];
  is24x7: boolean;
}

export interface SlaPolicy {
  id: number;
  organizationId: number;
  organizationName: string;
  name: string;
  description: string;
  status: SlaPolicyStatus;
  isDefault: boolean;
  applicableSeverities: IncidentSeverity[];
  targets: Record<IncidentSeverity, SlaTarget>;
  businessHours: BusinessHoursConfig;
  applicableProjectIds: number[];
  escalationPolicyId: number | null;
  escalationPolicyName: string | null;
  createdBy: number;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface SlaEvaluation {
  incidentId: number;
  policyId: number | null;
  policyName: string;
  resolutionSource: "incident" | "project" | "org_default" | "fallback";
  responseDeadline: string | null;
  resolutionDeadline: string | null;
  responseElapsedMinutes: number;
  resolutionElapsedMinutes: number;
  responseTargetMinutes: number;
  resolutionTargetMinutes: number;
  responseRemainingMinutes: number;
  resolutionRemainingMinutes: number;
  responseStatus: SlaStatus;
  resolutionStatus: SlaStatus;
  overallStatus: SlaStatus;
  lastEvaluatedAt: string;
  isSimulated: true;
}

export interface SlaPolicyActivity {
  id: string;
  policyId: number;
  actorId: number | null;
  actorName: string;
  action: string;
  description: string;
  timestamp: string;
}

export interface SlaPolicyListParams {
  search?: string;
  status?: SlaPolicyStatus | "all";
  sortBy?: SlaSortField;
  sortOrder?: SortDirection;
  page?: number;
  pageSize?: number;
}

export interface CreateSlaPolicyPayload {
  name: string;
  description: string;
  status: SlaPolicyStatus;
  isDefault?: boolean;
  applicableSeverities: IncidentSeverity[];
  targets: Record<IncidentSeverity, SlaTarget>;
  businessHours: BusinessHoursConfig;
  applicableProjectIds: number[];
  escalationPolicyId: number | null;
}

export type UpdateSlaPolicyPayload = CreateSlaPolicyPayload;

export interface SlaActorContext {
  userId: number | null;
  role: UserRole | null;
  organizationId: number | null;
  fullName?: string | null;
}

export interface SlaSeverityMetric {
  severity: IncidentSeverity;
  total: number;
  metOrWithin: number;
  atRisk: number;
  breached: number;
  compliancePercentage: number;
}

export interface SlaTrendPoint {
  period: string;
  breached: number;
  atRisk: number;
  met: number;
}

export interface SlaMetrics {
  totalEvaluated: number;
  met: number;
  withinTarget: number;
  atRisk: number;
  breached: number;
  notStarted: number;
  responseCompliancePercentage: number;
  resolutionCompliancePercentage: number;
  escalationCount: number;
  bySeverity: SlaSeverityMetric[];
  breachTrends: SlaTrendPoint[];
  isSimulated: true;
}

export const SLA_STATUS_LABELS: Record<SlaStatus, string> = {
  NOT_STARTED: "Not Started",
  WITHIN_TARGET: "Within Target",
  AT_RISK: "At Risk",
  BREACHED: "Breached",
  MET: "Met",
};

export const WEEKDAY_LABELS: Record<number, string> = {
  0: "Sun",
  1: "Mon",
  2: "Tue",
  3: "Wed",
  4: "Thu",
  5: "Fri",
  6: "Sat",
};
