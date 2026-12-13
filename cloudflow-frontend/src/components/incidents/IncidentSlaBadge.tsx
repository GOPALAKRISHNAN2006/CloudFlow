import { Timer } from "lucide-react";

import { Badge } from "@/components/common";
import { SlaStatusBadge } from "@/components/sla/SlaStatusBadge";
import type { Incident, IncidentSlaStatus } from "@/types/incident.types";
import type { SlaEvaluation } from "@/types/sla.types";
import {
  evaluateIncidentSla,
  formatDurationMinutes,
} from "@/utils/incidentSla";

const SLA_VARIANT: Record<IncidentSlaStatus, "success" | "warning" | "danger"> = {
  WITHIN_TARGET: "success",
  AT_RISK: "warning",
  BREACHED: "danger",
};

const SLA_LABELS: Record<IncidentSlaStatus, string> = {
  WITHIN_TARGET: "Within SLA",
  AT_RISK: "SLA At Risk",
  BREACHED: "SLA Breached",
};

export function IncidentSlaBadge({
  incident,
  evaluation,
  referenceNowMs,
}: {
  incident: Incident;
  evaluation?: SlaEvaluation;
  referenceNowMs?: number;
}) {
  if (evaluation) {
    return (
      <div className="inline-flex flex-wrap items-center gap-1.5">
        <SlaStatusBadge status={evaluation.overallStatus} simulated />
        <span className="text-2xs tabular-nums text-ink-muted">
          Resp {formatDurationMinutes(evaluation.responseElapsedMinutes)} /{" "}
          {formatDurationMinutes(evaluation.responseTargetMinutes)} · Res{" "}
          {formatDurationMinutes(evaluation.resolutionElapsedMinutes)} /{" "}
          {formatDurationMinutes(evaluation.resolutionTargetMinutes)}
        </span>
      </div>
    );
  }

  const sla = evaluateIncidentSla(incident, referenceNowMs);

  return (
    <div className="inline-flex flex-wrap items-center gap-1.5">
      <Badge variant={SLA_VARIANT[sla.slaStatus]} size="sm">
        <Timer className="mr-1 h-3 w-3" aria-hidden="true" />
        {SLA_LABELS[sla.slaStatus]} (Simulated)
      </Badge>
      <span className="text-2xs tabular-nums text-ink-muted">
        Ack {formatDurationMinutes(sla.acknowledgementDurationMinutes)} /{" "}
        {formatDurationMinutes(sla.acknowledgementTargetMinutes)} · Res{" "}
        {formatDurationMinutes(sla.resolutionDurationMinutes)} /{" "}
        {formatDurationMinutes(sla.resolutionTargetMinutes)}
      </span>
    </div>
  );
}
