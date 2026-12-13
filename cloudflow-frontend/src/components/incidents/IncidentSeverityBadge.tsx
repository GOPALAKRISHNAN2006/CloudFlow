import { Badge } from "@/components/common";
import type { SemanticVariant } from "@/types/design";
import {
  INCIDENT_SEVERITY_LABELS,
  type IncidentSeverity,
} from "@/types/incident.types";

const SEVERITY_VARIANT: Record<IncidentSeverity, SemanticVariant> = {
  SEV1: "danger",
  SEV2: "warning",
  SEV3: "info",
  SEV4: "neutral",
};

export function IncidentSeverityBadge({
  severity,
  size = "sm",
  showFullLabel = false,
}: {
  severity: IncidentSeverity;
  size?: "sm" | "md";
  showFullLabel?: boolean;
}) {
  return (
    <Badge variant={SEVERITY_VARIANT[severity]} dot size={size}>
      {showFullLabel ? INCIDENT_SEVERITY_LABELS[severity] : severity}
    </Badge>
  );
}
