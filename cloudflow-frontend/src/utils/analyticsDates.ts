import type {
  AnalyticsDateRange,
  AnalyticsDateRangePreset,
} from "@/types/analytics.types";

const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})/;

/**
 * Formats a Date into UTC YYYY-MM-DD without local timezone shift.
 */
export function toUtcDateString(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Parses a YYYY-MM-DD or ISO timestamp string into UTC YYYY-MM-DD.
 * Returns null if input is empty or invalid.
 */
export function extractUtcDateOnly(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const [yStr, mStr, dStr] = trimmed.split("-");
    const y = Number(yStr);
    const m = Number(mStr);
    const d = Number(dStr);
    const check = new Date(Date.UTC(y, m - 1, d));
    if (
      check.getUTCFullYear() === y &&
      check.getUTCMonth() === m - 1 &&
      check.getUTCDate() === d
    ) {
      return trimmed;
    }
    return null;
  }

  const parsedMs = Date.parse(trimmed);
  if (!Number.isNaN(parsedMs)) {
    return new Date(parsedMs).toISOString().slice(0, 10);
  }

  const prefixMatch = trimmed.match(DATE_ONLY_REGEX);
  if (prefixMatch) {
    return `${prefixMatch[1]}-${prefixMatch[2]}-${prefixMatch[3]}`;
  }
  return null;
}

/**
 * Adds a signed integer number of calendar days to a UTC YYYY-MM-DD date string.
 */
export function addUtcDays(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const utc = Date.UTC(y ?? 2026, (m ?? 1) - 1, (d ?? 1) + deltaDays);
  return new Date(utc).toISOString().slice(0, 10);
}

/**
 * Resolves a concrete inclusive [startDate, endDate] UTC YYYY-MM-DD window for a preset.
 */
export function resolveDateRangeWindow(
  preset: AnalyticsDateRangePreset,
  options?: {
    customStartDate?: string;
    customEndDate?: string;
    referenceDate?: string;
  }
): AnalyticsDateRange {
  const ref =
    extractUtcDateOnly(options?.referenceDate) ?? toUtcDateString(new Date());
  const [refYear, refMonth] = ref.split("-").map(Number);

  switch (preset) {
    case "LAST_7_DAYS":
      return {
        preset,
        startDate: addUtcDays(ref, -6),
        endDate: ref,
      };
    case "LAST_30_DAYS":
      return {
        preset,
        startDate: addUtcDays(ref, -29),
        endDate: ref,
      };
    case "LAST_90_DAYS":
      return {
        preset,
        startDate: addUtcDays(ref, -89),
        endDate: ref,
      };
    case "THIS_MONTH": {
      const start = `${String(refYear).padStart(4, "0")}-${String(refMonth).padStart(2, "0")}-01`;
      return {
        preset,
        startDate: start,
        endDate: ref,
      };
    }
    case "LAST_MONTH": {
      const firstOfThisMonth = Date.UTC(refYear ?? 2026, (refMonth ?? 1) - 1, 1);
      const lastDayPrevMonth = new Date(firstOfThisMonth - 86400000);
      const prevYear = lastDayPrevMonth.getUTCFullYear();
      const prevMonth = lastDayPrevMonth.getUTCMonth() + 1;
      const start = `${String(prevYear).padStart(4, "0")}-${String(prevMonth).padStart(2, "0")}-01`;
      const end = lastDayPrevMonth.toISOString().slice(0, 10);
      return {
        preset,
        startDate: start,
        endDate: end,
      };
    }
    case "ALL_TIME": {
      return {
        preset,
        startDate: "2020-01-01",
        endDate: ref,
      };
    }
    case "CUSTOM":
    default: {
      const start =
        extractUtcDateOnly(options?.customStartDate) ?? addUtcDays(ref, -29);
      const end = extractUtcDateOnly(options?.customEndDate) ?? ref;
      return start <= end
        ? { preset: "CUSTOM", startDate: start, endDate: end }
        : { preset: "CUSTOM", startDate: end, endDate: start };
    }
  }
}

/**
 * Checks whether a date or ISO timestamp falls within an inclusive [startDate, endDate] range.
 */
export function isDateInRange(
  timestampOrDate: string | null | undefined,
  range: Pick<AnalyticsDateRange, "startDate" | "endDate">
): boolean {
  const dateOnly = extractUtcDateOnly(timestampOrDate);
  if (!dateOnly) return false;
  return dateOnly >= range.startDate && dateOnly <= range.endDate;
}

/**
 * Returns the YYYY-MM month key for a UTC date or ISO timestamp, or null.
 */
export function getUtcMonthKey(timestampOrDate: string | null | undefined): string | null {
  const dateOnly = extractUtcDateOnly(timestampOrDate);
  return dateOnly ? dateOnly.slice(0, 7) : null;
}

const MONTH_SHORT_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

/**
 * Formats YYYY-MM cleanly as "Jun 2026" without browser-timezone shifts.
 */
export function formatMonthPeriodLabel(monthKey: string): string {
  const [yStr, mStr] = monthKey.split("-");
  const m = Number(mStr);
  const name = MONTH_SHORT_NAMES[m - 1];
  return name && yStr ? `${name} ${yStr}` : monthKey;
}

/**
 * Enumerates all YYYY-MM buckets covered by [startDate, endDate] up to maxMonths.
 */
export function listMonthsBetween(
  startDate: string,
  endDate: string,
  maxMonths = 24
): string[] {
  const startMonth = getUtcMonthKey(startDate);
  const endMonth = getUtcMonthKey(endDate);
  if (!startMonth || !endMonth || startMonth > endMonth) return [];

  const [sy, sm] = startMonth.split("-").map(Number);
  let y = sy ?? 2026;
  let m = sm ?? 1;
  const result: string[] = [];

  while (result.length < maxMonths) {
    const key = `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}`;
    result.push(key);
    if (key >= endMonth) break;
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return result;
}
