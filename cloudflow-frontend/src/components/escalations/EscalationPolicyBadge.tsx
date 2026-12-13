import { CheckCircle2, PauseCircle } from "lucide-react";

import { Badge } from "@/components/common";
import type { EscalationPolicyStatus } from "@/types/escalation.types";

export function EscalationPolicyBadge({
  status,
  size = "sm",
}: {
  status: EscalationPolicyStatus;
  size?: "sm" | "md";
}) {
  return (
    <Badge
      variant={status === "ACTIVE" ? "success" : "neutral"}
      size={size}
    >
      {status === "ACTIVE" ? (
        <CheckCircle2 className="mr-1 h-3 w-3" aria-hidden="true" />
      ) : (
        <PauseCircle className="mr-1 h-3 w-3" aria-hidden="true" />
      )}
      {status === "ACTIVE" ? "Active" : "Inactive"}
    </Badge>
  );
}
