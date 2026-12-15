import { Calendar } from "lucide-react";

import { Input, Select } from "@/components/common";
import {
  DATE_RANGE_PRESET_LABELS,
  type AnalyticsDateRange,
  type AnalyticsDateRangePreset,
} from "@/types/analytics.types";
import { resolveDateRangeWindow } from "@/utils/analyticsDates";

export interface AnalyticsDateRangeFilterProps {
  value: AnalyticsDateRange;
  onChange: (next: AnalyticsDateRange) => void;
  referenceDate?: string;
}

const PRESET_OPTIONS = (
  Object.entries(DATE_RANGE_PRESET_LABELS) as Array<
    [AnalyticsDateRangePreset, string]
  >
).map(([preset, label]) => ({
  value: preset,
  label,
}));

export function AnalyticsDateRangeFilter({
  value,
  onChange,
  referenceDate,
}: AnalyticsDateRangeFilterProps) {
  const dateError =
    value.startDate > value.endDate
      ? "Start date must be on or before end date."
      : undefined;

  const handlePresetChange = (preset: AnalyticsDateRangePreset) => {
    if (preset === "CUSTOM") {
      onChange({
        preset: "CUSTOM",
        startDate: value.startDate,
        endDate: value.endDate,
      });
      return;
    }
    onChange(
      resolveDateRangeWindow(preset, {
        customStartDate: value.startDate,
        customEndDate: value.endDate,
        referenceDate,
      })
    );
  };

  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="w-full sm:w-48">
        <Select
          label="Date Range"
          aria-label="Date Range"
          options={PRESET_OPTIONS}
          value={value.preset}
          onChange={(e) =>
            handlePresetChange(e.target.value as AnalyticsDateRangePreset)
          }
        />
      </div>

      {value.preset === "CUSTOM" ? (
        <>
          <div className="w-full sm:w-40">
            <Input
              label="Start Date"
              type="date"
              value={value.startDate}
              error={dateError}
              onChange={(e) =>
                onChange({
                  preset: "CUSTOM",
                  startDate: e.target.value,
                  endDate: value.endDate,
                })
              }
            />
          </div>
          <div className="w-full sm:w-40">
            <Input
              label="End Date"
              type="date"
              value={value.endDate}
              onChange={(e) =>
                onChange({
                  preset: "CUSTOM",
                  startDate: value.startDate,
                  endDate: e.target.value,
                })
              }
            />
          </div>
        </>
      ) : (
        <div className="flex h-9 items-center gap-1.5 rounded-md border border-surface-border bg-surface-subtle px-3 text-xs text-ink-secondary">
          <Calendar className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
          <span className="font-mono">
            {value.startDate} → {value.endDate}
          </span>
        </div>
      )}
    </div>
  );
}
