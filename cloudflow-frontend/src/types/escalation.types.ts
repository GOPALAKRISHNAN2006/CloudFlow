import type { UserRole } from "@/types/roles";

export type EscalationPolicyStatus = "ACTIVE" | "INACTIVE";

export type EscalationTriggerCondition =
  | "RESPONSE_APPROACHING"
  | "RESPONSE_BREACHED"
  | "RESOLUTION_APPROACHING"
  | "RESOLUTION_BREACHED";

export type EscalationTargetType =
  | "ASSIGNEE"
  | "TEAM_LEAD"
  | "MANAGER"
  | "ORG_ADMIN";

export interface EscalationLevel {
  id: string;
  levelNumber: number;
  triggerCondition: EscalationTriggerCondition;
  /** 1..100 for approaching triggers, 100 for breached triggers */
  triggerThresholdPercentage: number;
  targetType: EscalationTargetType;
  targetUserId: number | null;
  targetTeamId: number | null;
  notificationDescription: string;
}

export interface EscalationPolicy {
  id: number;
  organizationId: number;
  organizationName: string;
  name: string;
  description: string;
  status: EscalationPolicyStatus;
  levels: EscalationLevel[];
  createdBy: number;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface EscalationEvent {
  id: string;
  incidentId: number;
  incidentNumber: string;
  incidentTitle: string;
  organizationId: number;
  slaPolicyId: number | null;
  escalationPolicyId: number;
  escalationPolicyName: string;
  levelId: string;
  levelNumber: number;
  triggerCondition: EscalationTriggerCondition;
  targetType: EscalationTargetType;
  targetLabel: string;
  notificationDescription: string;
  triggeredAt: string;
  isSimulated: true;
}

export interface EscalationPolicyListParams {
  search?: string;
  status?: EscalationPolicyStatus | "all";
  page?: number;
  pageSize?: number;
}

export interface CreateEscalationPolicyPayload {
  name: string;
  description: string;
  status: EscalationPolicyStatus;
  levels: EscalationLevel[];
}

export type UpdateEscalationPolicyPayload = CreateEscalationPolicyPayload;

export interface EscalationActorContext {
  userId: number | null;
  role: UserRole | null;
  organizationId: number | null;
  fullName?: string | null;
}

export const ESCALATION_TRIGGER_LABELS: Record<
  EscalationTriggerCondition,
  string
> = {
  RESPONSE_APPROACHING: "Response SLA approaching breach",
  RESPONSE_BREACHED: "Response SLA breached",
  RESOLUTION_APPROACHING: "Resolution SLA approaching breach",
  RESOLUTION_BREACHED: "Resolution SLA breached",
};

export const ESCALATION_TARGET_LABELS: Record<EscalationTargetType, string> = {
  ASSIGNEE: "Incident Assignee",
  TEAM_LEAD: "Team Lead",
  MANAGER: "Manager",
  ORG_ADMIN: "Organization Administrator",
};
