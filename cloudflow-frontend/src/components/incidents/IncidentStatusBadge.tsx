import { Badge } from "@/components/common";
import type { SemanticVariant } from "@/types/design";
import {
  INCIDENT_STATUS_LABELS,
  type IncidentStatus,
} from "@/types/incident.types";

const STATUS_VARIANT: Record<IncidentStatus, SemanticVariant> = {
  OPEN: "danger",
  ACKNOWLEDGED: "warning",
  INVESTIGATING: "info",
  MITIGATED: "brand",
  RESOLVED: "success",
  CLOSED: "neutral",
};

export function IncidentStatusBadge({
  status,
  size = "sm",
}: {
  status: IncidentStatus;
  size?: "sm" | "md";
}) {
  return (
    <Badge variant={STATUS_VARIANT[status]} dot size={size}>
      {INCIDENT_STATUS_LABELS[status]}
    </Badge>
  );
}
