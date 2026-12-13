import { Badge } from "@/components/common";
import type { SemanticVariant } from "@/types/design";
import type { IncidentPriority } from "@/types/incident.types";

const PRIORITY_VARIANT: Record<IncidentPriority, SemanticVariant> = {
  P1: "danger",
  P2: "warning",
  P3: "info",
  P4: "neutral",
};

export function IncidentPriorityBadge({
  priority,
  size = "sm",
}: {
  priority: IncidentPriority;
  size?: "sm" | "md";
}) {
  return (
    <Badge variant={PRIORITY_VARIANT[priority]} size={size}>
      {priority}
    </Badge>
  );
}
