import { Badge } from "@/components/common";
import {
  AUDIT_ACTION_LABELS,
  AUDIT_CATEGORY_LABELS,
  AUDIT_SEVERITY_LABELS,
  type AuditAction,
  type AuditCategory,
  type AuditSeverity,
} from "@/types/audit.types";
import type { SemanticVariant } from "@/types/design";

const SEVERITY_VARIANTS: Record<AuditSeverity, SemanticVariant> = {
  INFO: "neutral",
  LOW: "info",
  MEDIUM: "warning",
  HIGH: "danger",
  CRITICAL: "danger",
};

const CATEGORY_VARIANTS: Record<AuditCategory, SemanticVariant> = {
  AUTHENTICATION: "brand",
  ORGANIZATION: "info",
  USER_MANAGEMENT: "info",
  TEAM_MANAGEMENT: "neutral",
  PROJECT: "brand",
  TASK: "neutral",
  WORKFLOW: "info",
  INCIDENT: "warning",
  SLA: "warning",
  ESCALATION: "danger",
  FILE: "neutral",
  NOTIFICATION: "neutral",
  SYSTEM: "neutral",
};

export function AuditSeverityBadge({ severity }: { severity: AuditSeverity }) {
  return (
    <Badge variant={SEVERITY_VARIANTS[severity]} size="sm" dot>
      {AUDIT_SEVERITY_LABELS[severity]}
    </Badge>
  );
}

export function AuditCategoryBadge({ category }: { category: AuditCategory }) {
  return (
    <Badge variant={CATEGORY_VARIANTS[category]} size="sm">
      {AUDIT_CATEGORY_LABELS[category]}
    </Badge>
  );
}

export function AuditActionBadge({ action }: { action: AuditAction }) {
  return (
    <Badge
      variant={action === "LOGIN_FAILED" || action === "DELETED" ? "danger" : "neutral"}
      size="sm"
    >
      {AUDIT_ACTION_LABELS[action]}
    </Badge>
  );
}
