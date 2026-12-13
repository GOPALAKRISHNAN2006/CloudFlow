import type {
  Incident,
  IncidentSeverity,
  IncidentSlaEvaluation,
  IncidentSlaStatus,
} from "@/types/incident.types";

/**
 * Simulated SLA target durations (minutes) keyed by incident severity.
 * Real SLA timers and EventBridge/SQS breach alerts are not wired in frontend mock mode.
 */
export const INCIDENT_SLA_TARGETS_MINUTES: Record<
  IncidentSeverity,
  { acknowledgement: number; resolution: number }
> = {
  SEV1: { acknowledgement: 15, resolution: 240 },
  SEV2: { acknowledgement: 30, resolution: 480 },
  SEV3: { acknowledgement: 120, resolution: 1440 },
  SEV4: { acknowledgement: 240, resolution: 4320 },
};

function parseTimestampMs(value: string | null | undefined, fallbackMs: number): number {
  if (!value) return fallbackMs;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? fallbackMs : parsed;
}

export function evaluateIncidentSla(
  incident: Pick<
    Incident,
    "severity" | "status" | "createdAt" | "acknowledgedAt" | "resolvedAt" | "closedAt"
  >,
  referenceNowMs: number = Date.now()
): IncidentSlaEvaluation {
  const targets = INCIDENT_SLA_TARGETS_MINUTES[incident.severity];
  const createdMs = parseTimestampMs(incident.createdAt, referenceNowMs);

  const ackEndMs = incident.acknowledgedAt
    ? parseTimestampMs(incident.acknowledgedAt, referenceNowMs)
    : incident.resolvedAt
      ? parseTimestampMs(incident.resolvedAt, referenceNowMs)
      : referenceNowMs;

  const resEndMs = incident.resolvedAt
    ? parseTimestampMs(incident.resolvedAt, referenceNowMs)
    : incident.closedAt
      ? parseTimestampMs(incident.closedAt, referenceNowMs)
      : referenceNowMs;

  const ackMinutes = Math.max(0, Math.round((ackEndMs - createdMs) / 60000));
  const resMinutes = Math.max(0, Math.round((resEndMs - createdMs) / 60000));

  const acknowledgementWithinTarget = ackMinutes <= targets.acknowledgement;
  const resolutionWithinTarget = resMinutes <= targets.resolution;

  let slaStatus: IncidentSlaStatus = "WITHIN_TARGET";
  if (!acknowledgementWithinTarget || !resolutionWithinTarget) {
    slaStatus = "BREACHED";
  } else if (
    incident.status !== "RESOLVED" &&
    incident.status !== "CLOSED" &&
    (resMinutes >= targets.resolution * 0.75 ||
      (!incident.acknowledgedAt && ackMinutes >= targets.acknowledgement * 0.75))
  ) {
    slaStatus = "AT_RISK";
  }

  return {
    acknowledgementTargetMinutes: targets.acknowledgement,
    resolutionTargetMinutes: targets.resolution,
    acknowledgementDurationMinutes: ackMinutes,
    resolutionDurationMinutes: resMinutes,
    acknowledgementWithinTarget,
    resolutionWithinTarget,
    slaStatus,
    isSimulated: true,
  };
}

export function formatDurationMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours < 24) return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
}
