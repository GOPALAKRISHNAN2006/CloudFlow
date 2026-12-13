import { AlertTriangle, CheckCircle2, Clock, ShieldX, Timer } from "lucide-react";

import { Badge } from "@/components/common";
import { SLA_STATUS_LABELS, type SlaStatus } from "@/types/sla.types";

const SLA_VARIANT_MAP: Record<
  SlaStatus,
  "neutral" | "success" | "warning" | "danger" | "brand"
> = {
  NOT_STARTED: "neutral",
  WITHIN_TARGET: "brand",
  AT_RISK: "warning",
  BREACHED: "danger",
  MET: "success",
};

const SLA_ICON_MAP: Record<SlaStatus, typeof Timer> = {
  NOT_STARTED: Clock,
  WITHIN_TARGET: Timer,
  AT_RISK: AlertTriangle,
  BREACHED: ShieldX,
  MET: CheckCircle2,
};

export function SlaStatusBadge({
  status,
  size = "sm",
  simulated = false,
}: {
  status: SlaStatus;
  size?: "sm" | "md";
  simulated?: boolean;
}) {
  const Icon = SLA_ICON_MAP[status];
  return (
    <Badge variant={SLA_VARIANT_MAP[status]} size={size}>
      <Icon className="mr-1 h-3 w-3" aria-hidden="true" />
      {SLA_STATUS_LABELS[status]}
      {simulated ? " (Simulated)" : ""}
    </Badge>
  );
}
