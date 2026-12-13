import type { Incident, IncidentSeverity } from "@/types/incident.types";
import type {
  BusinessHoursConfig,
  SlaEvaluation,
  SlaPolicy,
  SlaStatus,
  SlaTarget,
} from "@/types/sla.types";

export const DEFAULT_FALLBACK_TARGETS: Record<IncidentSeverity, SlaTarget> = {
  SEV1: { severity: "SEV1", responseTargetMinutes: 15, resolutionTargetMinutes: 240, enabled: true },
  SEV2: { severity: "SEV2", responseTargetMinutes: 30, resolutionTargetMinutes: 480, enabled: true },
  SEV3: { severity: "SEV3", responseTargetMinutes: 120, resolutionTargetMinutes: 1440, enabled: true },
  SEV4: { severity: "SEV4", responseTargetMinutes: 240, resolutionTargetMinutes: 4320, enabled: true },
};

export const DEFAULT_24X7_BUSINESS_HOURS: BusinessHoursConfig = {
  timezone: "UTC",
  workingDays: [0, 1, 2, 3, 4, 5, 6],
  startTime: "00:00",
  endTime: "23:59",
  holidayDates: [],
  is24x7: true,
};

interface TzDateParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  dateStr: string;
  weekday: number;
}

const formatterCache = new Map<string, Intl.DateTimeFormat>();

function getTzFormatter(timeZone: string): Intl.DateTimeFormat {
  let fmt = formatterCache.get(timeZone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
    formatterCache.set(timeZone, fmt);
  }
  return fmt;
}

function getTzParts(utcMs: number, timeZone: string): TzDateParts {
  const fmt = getTzFormatter(timeZone);
  const parts = fmt.formatToParts(new Date(utcMs));
  const lookup: Record<string, number> = {};
  for (const part of parts) {
    if (
      part.type === "year" ||
      part.type === "month" ||
      part.type === "day" ||
      part.type === "hour" ||
      part.type === "minute" ||
      part.type === "second"
    ) {
      lookup[part.type] = Number(part.value);
    }
  }
  const year = lookup.year ?? 1970;
  const month = lookup.month ?? 1;
  const day = lookup.day ?? 1;
  const hour = (lookup.hour ?? 0) % 24;
  const minute = lookup.minute ?? 0;
  const second = lookup.second ?? 0;
  const dateStr = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return { year, month, day, hour, minute, second, dateStr, weekday };
}

function localWallToUtcMs(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  timeZone: string
): number {
  let guess = Date.UTC(year, month - 1, day, hour, minute, 0, 0);
  const targetAsUtc = guess;
  for (let i = 0; i < 3; i += 1) {
    const actual = getTzParts(guess, timeZone);
    const actualAsUtc = Date.UTC(
      actual.year,
      actual.month - 1,
      actual.day,
      actual.hour,
      actual.minute,
      actual.second,
      0
    );
    const diff = targetAsUtc - actualAsUtc;
    if (diff === 0) break;
    guess += diff;
  }
  return guess;
}

function parseTimeString(hhmm: string): { hour: number; minute: number } {
  const [hRaw, mRaw] = hhmm.split(":");
  const hour = Math.min(23, Math.max(0, Number(hRaw) || 0));
  const minute = Math.min(59, Math.max(0, Number(mRaw) || 0));
  return { hour, minute };
}

export function parseIsoOrMs(value: string | number): number {
  if (typeof value === "number") return value;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function resolvePolicyTarget(
  policy: Pick<SlaPolicy, "targets"> | null | undefined,
  severity: IncidentSeverity
): SlaTarget {
  const candidate = policy?.targets?.[severity];
  if (candidate && candidate.enabled) {
    return candidate;
  }
  return candidate ?? DEFAULT_FALLBACK_TARGETS[severity];
}

export function calculateBusinessMinutes(
  startInput: string | number,
  endInput: string | number,
  businessHours: BusinessHoursConfig
): number {
  const startMs = parseIsoOrMs(startInput);
  const endMs = parseIsoOrMs(endInput);
  if (endMs <= startMs) return 0;

  if (businessHours.is24x7) {
    return Math.round((endMs - startMs) / 60000);
  }

  const tz = businessHours.timezone || "UTC";
  const workingSet = new Set(businessHours.workingDays);
  const holidaySet = new Set(businessHours.holidayDates);
  const { hour: startH, minute: startM } = parseTimeString(businessHours.startTime);
  const { hour: endH, minute: endM } = parseTimeString(businessHours.endTime);

  if (endH * 60 + endM <= startH * 60 + startM || workingSet.size === 0) {
    return 0;
  }

  const startLocal = getTzParts(startMs, tz);
  const endLocal = getTzParts(endMs, tz);

  let cursor = new Date(Date.UTC(startLocal.year, startLocal.month - 1, startLocal.day));
  const endCalendar = Date.UTC(endLocal.year, endLocal.month - 1, endLocal.day);

  let overlapMs = 0;
  let guard = 0;

  while (cursor.getTime() <= endCalendar && guard < 3650) {
    guard += 1;
    const y = cursor.getUTCFullYear();
    const m = cursor.getUTCMonth() + 1;
    const d = cursor.getUTCDate();
    const weekday = cursor.getUTCDay();
    const dateStr = `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

    if (workingSet.has(weekday) && !holidaySet.has(dateStr)) {
      const winStart = localWallToUtcMs(y, m, d, startH, startM, tz);
      const winEnd = localWallToUtcMs(y, m, d, endH, endM, tz);
      const boundedStart = Math.max(startMs, winStart);
      const boundedEnd = Math.min(endMs, winEnd);
      if (boundedEnd > boundedStart) {
        overlapMs += boundedEnd - boundedStart;
      }
    }

    cursor = new Date(Date.UTC(y, m - 1, d + 1));
  }

  return Math.round(overlapMs / 60000);
}

export function calculateDeadline(
  startInput: string | number,
  targetMinutes: number,
  businessHours: BusinessHoursConfig
): string {
  const startMs = parseIsoOrMs(startInput);
  if (targetMinutes <= 0) {
    return new Date(startMs).toISOString();
  }

  if (businessHours.is24x7) {
    return new Date(startMs + targetMinutes * 60000).toISOString();
  }

  const tz = businessHours.timezone || "UTC";
  const workingSet = new Set(businessHours.workingDays);
  const holidaySet = new Set(businessHours.holidayDates);
  const { hour: startH, minute: startM } = parseTimeString(businessHours.startTime);
  const { hour: endH, minute: endM } = parseTimeString(businessHours.endTime);

  if (endH * 60 + endM <= startH * 60 + startM || workingSet.size === 0) {
    return new Date(startMs + targetMinutes * 60000).toISOString();
  }

  const startLocal = getTzParts(startMs, tz);
  let cursor = new Date(Date.UTC(startLocal.year, startLocal.month - 1, startLocal.day));
  let remainingMs = targetMinutes * 60000;
  let guard = 0;

  while (guard < 3650) {
    guard += 1;
    const y = cursor.getUTCFullYear();
    const m = cursor.getUTCMonth() + 1;
    const d = cursor.getUTCDate();
    const weekday = cursor.getUTCDay();
    const dateStr = `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

    if (workingSet.has(weekday) && !holidaySet.has(dateStr)) {
      const winStart = localWallToUtcMs(y, m, d, startH, startM, tz);
      const winEnd = localWallToUtcMs(y, m, d, endH, endM, tz);
      const effStart = Math.max(startMs, winStart);
      if (winEnd > effStart) {
        const availMs = winEnd - effStart;
        if (remainingMs <= availMs) {
          return new Date(effStart + remainingMs).toISOString();
        }
        remainingMs -= availMs;
      }
    }

    cursor = new Date(Date.UTC(y, m - 1, d + 1));
  }

  return new Date(startMs + targetMinutes * 60000).toISOString();
}

export function getSlaRemainingMinutes(
  targetMinutes: number,
  elapsedMinutes: number
): number {
  return Math.max(0, targetMinutes - elapsedMinutes);
}

export function getSlaStatus(
  elapsedMinutes: number,
  targetMinutes: number,
  isCompleted: boolean,
  hasStarted = true
): SlaStatus {
  if (!hasStarted) return "NOT_STARTED";
  if (isCompleted) {
    return elapsedMinutes <= targetMinutes ? "MET" : "BREACHED";
  }
  if (elapsedMinutes > targetMinutes) return "BREACHED";
  if (targetMinutes > 0 && elapsedMinutes >= Math.ceil(targetMinutes * 0.75)) {
    return "AT_RISK";
  }
  return "WITHIN_TARGET";
}

export function evaluateResponseSla(
  incident: Pick<
    Incident,
    "severity" | "status" | "createdAt" | "acknowledgedAt" | "resolvedAt" | "closedAt"
  >,
  policy: Pick<SlaPolicy, "targets" | "businessHours"> | null | undefined,
  referenceNowMs: number = Date.now()
): {
  targetMinutes: number;
  elapsedMinutes: number;
  remainingMinutes: number;
  deadline: string;
  status: SlaStatus;
} {
  const target = resolvePolicyTarget(policy, incident.severity);
  const bh = policy?.businessHours ?? DEFAULT_24X7_BUSINESS_HOURS;
  const createdMs = parseIsoOrMs(incident.createdAt);
  const hasStarted = referenceNowMs >= createdMs;

  const isCompleted = Boolean(
    incident.acknowledgedAt ||
      incident.resolvedAt ||
      incident.closedAt ||
      incident.status === "RESOLVED" ||
      incident.status === "CLOSED"
  );

  const endMs = incident.acknowledgedAt
    ? parseIsoOrMs(incident.acknowledgedAt)
    : incident.resolvedAt
      ? parseIsoOrMs(incident.resolvedAt)
      : incident.closedAt
        ? parseIsoOrMs(incident.closedAt)
        : referenceNowMs;

  const elapsedMinutes = hasStarted
    ? calculateBusinessMinutes(createdMs, Math.max(createdMs, endMs), bh)
    : 0;
  const deadline = calculateDeadline(createdMs, target.responseTargetMinutes, bh);
  const status = getSlaStatus(
    elapsedMinutes,
    target.responseTargetMinutes,
    isCompleted,
    hasStarted
  );

  return {
    targetMinutes: target.responseTargetMinutes,
    elapsedMinutes,
    remainingMinutes: getSlaRemainingMinutes(
      target.responseTargetMinutes,
      elapsedMinutes
    ),
    deadline,
    status,
  };
}

export function evaluateResolutionSla(
  incident: Pick<
    Incident,
    "severity" | "status" | "createdAt" | "resolvedAt" | "closedAt"
  >,
  policy: Pick<SlaPolicy, "targets" | "businessHours"> | null | undefined,
  referenceNowMs: number = Date.now()
): {
  targetMinutes: number;
  elapsedMinutes: number;
  remainingMinutes: number;
  deadline: string;
  status: SlaStatus;
} {
  const target = resolvePolicyTarget(policy, incident.severity);
  const bh = policy?.businessHours ?? DEFAULT_24X7_BUSINESS_HOURS;
  const createdMs = parseIsoOrMs(incident.createdAt);
  const hasStarted = referenceNowMs >= createdMs;

  const isCompleted = Boolean(
    incident.resolvedAt ||
      incident.closedAt ||
      incident.status === "RESOLVED" ||
      incident.status === "CLOSED"
  );

  const endMs = incident.resolvedAt
    ? parseIsoOrMs(incident.resolvedAt)
    : incident.closedAt
      ? parseIsoOrMs(incident.closedAt)
      : referenceNowMs;

  const elapsedMinutes = hasStarted
    ? calculateBusinessMinutes(createdMs, Math.max(createdMs, endMs), bh)
    : 0;
  const deadline = calculateDeadline(createdMs, target.resolutionTargetMinutes, bh);
  const status = getSlaStatus(
    elapsedMinutes,
    target.resolutionTargetMinutes,
    isCompleted,
    hasStarted
  );

  return {
    targetMinutes: target.resolutionTargetMinutes,
    elapsedMinutes,
    remainingMinutes: getSlaRemainingMinutes(
      target.resolutionTargetMinutes,
      elapsedMinutes
    ),
    deadline,
    status,
  };
}

export function evaluateOverallSla(
  incident: Pick<
    Incident,
    | "id"
    | "severity"
    | "status"
    | "createdAt"
    | "acknowledgedAt"
    | "resolvedAt"
    | "closedAt"
  >,
  policy: SlaPolicy | null | undefined,
  referenceNowMs: number = Date.now(),
  resolutionSource: SlaEvaluation["resolutionSource"] = policy ? "org_default" : "fallback"
): SlaEvaluation {
  const resp = evaluateResponseSla(incident, policy, referenceNowMs);
  const res = evaluateResolutionSla(incident, policy, referenceNowMs);

  let overallStatus: SlaStatus = "WITHIN_TARGET";
  if (resp.status === "NOT_STARTED" && res.status === "NOT_STARTED") {
    overallStatus = "NOT_STARTED";
  } else if (resp.status === "BREACHED" || res.status === "BREACHED") {
    overallStatus = "BREACHED";
  } else if (res.status === "MET") {
    overallStatus = "MET";
  } else if (resp.status === "AT_RISK" || res.status === "AT_RISK") {
    overallStatus = "AT_RISK";
  } else {
    overallStatus = "WITHIN_TARGET";
  }

  return {
    incidentId: incident.id,
    policyId: policy?.id ?? null,
    policyName: policy?.name ?? "Default Fallback SLA Targets",
    resolutionSource,
    responseDeadline: resp.deadline,
    resolutionDeadline: res.deadline,
    responseElapsedMinutes: resp.elapsedMinutes,
    resolutionElapsedMinutes: res.elapsedMinutes,
    responseTargetMinutes: resp.targetMinutes,
    resolutionTargetMinutes: res.targetMinutes,
    responseRemainingMinutes: resp.remainingMinutes,
    resolutionRemainingMinutes: res.remainingMinutes,
    responseStatus: resp.status,
    resolutionStatus: res.status,
    overallStatus,
    lastEvaluatedAt: new Date(referenceNowMs).toISOString(),
    isSimulated: true,
  };
}

export function formatDurationMinutes(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  if (safe < 60) return `${safe}m`;
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hours < 24) return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
}
