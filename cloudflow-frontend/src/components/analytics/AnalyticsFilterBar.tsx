import { RotateCcw } from "lucide-react";

import { AnalyticsDateRangeFilter } from "@/components/analytics/AnalyticsDateRangeFilter";
import { Button, Card, CardContent, Select } from "@/components/common";
import type {
  AnalyticsDateRange,
  AnalyticsFilterOptions,
  AnalyticsFilters,
} from "@/types/analytics.types";
import type { IncidentSeverity, IncidentStatus } from "@/types/incident.types";
import type { TaskPriority, TaskStatus } from "@/types/task.types";

export interface AnalyticsFilterBarProps {
  dateRange: AnalyticsDateRange;
  filters: AnalyticsFilters;
  filterOptions: AnalyticsFilterOptions;
  isPersonalOnly: boolean;
  onDateRangeChange: (next: AnalyticsDateRange) => void;
  onFiltersChange: (next: AnalyticsFilters) => void;
  onReset: () => void;
  referenceDate?: string;
}

const TASK_STATUS_OPTIONS = [
  { value: "all", label: "All task statuses" },
  { value: "TODO", label: "To Do" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "IN_REVIEW", label: "In Review" },
  { value: "BLOCKED", label: "Blocked" },
  { value: "DONE", label: "Done" },
  { value: "CANCELLED", label: "Cancelled" },
];

const TASK_PRIORITY_OPTIONS = [
  { value: "all", label: "All priorities" },
  { value: "CRITICAL", label: "Critical" },
  { value: "HIGH", label: "High" },
  { value: "MEDIUM", label: "Medium" },
  { value: "LOW", label: "Low" },
];

const INCIDENT_SEVERITY_OPTIONS = [
  { value: "all", label: "All severities" },
  { value: "SEV1", label: "SEV1 – Critical" },
  { value: "SEV2", label: "SEV2 – High" },
  { value: "SEV3", label: "SEV3 – Medium" },
  { value: "SEV4", label: "SEV4 – Low" },
];

const INCIDENT_STATUS_OPTIONS = [
  { value: "all", label: "All incident statuses" },
  { value: "OPEN", label: "Open" },
  { value: "ACKNOWLEDGED", label: "Acknowledged" },
  { value: "INVESTIGATING", label: "Investigating" },
  { value: "MITIGATED", label: "Mitigated" },
  { value: "RESOLVED", label: "Resolved" },
  { value: "CLOSED", label: "Closed" },
];

export function AnalyticsFilterBar({
  dateRange,
  filters,
  filterOptions,
  isPersonalOnly,
  onDateRangeChange,
  onFiltersChange,
  onReset,
  referenceDate,
}: AnalyticsFilterBarProps) {
  const organizationOptions = [
    { value: "all", label: "All organizations" },
    ...filterOptions.organizations.map((org) => ({
      value: String(org.id),
      label: org.name,
    })),
  ];

  const projectOptions = [
    { value: "all", label: "All projects" },
    ...filterOptions.projects.map((p) => ({
      value: String(p.id),
      label: `${p.key} · ${p.name}`,
    })),
  ];

  const teamOptions = [
    { value: "all", label: "All teams" },
    ...filterOptions.teams.map((t) => ({
      value: String(t.id),
      label: t.name,
    })),
  ];

  return (
    <Card>
      <CardContent className="space-y-4 p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <AnalyticsDateRangeFilter
            value={dateRange}
            onChange={onDateRangeChange}
            referenceDate={referenceDate}
          />
          <Button
            variant="outline"
            size="sm"
            leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            onClick={onReset}
          >
            Reset Filters
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
          {filterOptions.organizations.length > 0 && (
            <Select
              label="Organization"
              aria-label="Filter by organization"
              options={organizationOptions}
              value={String(filters.organizationId)}
              onChange={(e) => {
                const raw = e.target.value;
                onFiltersChange({
                  ...filters,
                  organizationId: raw === "all" ? "all" : Number(raw),
                  projectId: "all",
                  teamId: "all",
                });
              }}
            />
          )}

          <Select
            label="Project"
            aria-label="Filter by project"
            options={projectOptions}
            value={String(filters.projectId)}
            onChange={(e) => {
              const raw = e.target.value;
              onFiltersChange({
                ...filters,
                projectId: raw === "all" ? "all" : Number(raw),
              });
            }}
          />

          {!isPersonalOnly && (
            <Select
              label="Team"
              aria-label="Filter by team"
              options={teamOptions}
              value={String(filters.teamId)}
              onChange={(e) => {
                const raw = e.target.value;
                onFiltersChange({
                  ...filters,
                  teamId: raw === "all" ? "all" : Number(raw),
                });
              }}
            />
          )}

          <Select
            label="Task Status"
            aria-label="Filter by task status"
            options={TASK_STATUS_OPTIONS}
            value={filters.taskStatus}
            onChange={(e) =>
              onFiltersChange({
                ...filters,
                taskStatus: e.target.value as TaskStatus | "all",
              })
            }
          />

          <Select
            label="Task Priority"
            aria-label="Filter by task priority"
            options={TASK_PRIORITY_OPTIONS}
            value={filters.taskPriority}
            onChange={(e) =>
              onFiltersChange({
                ...filters,
                taskPriority: e.target.value as TaskPriority | "all",
              })
            }
          />

          {!isPersonalOnly && (
            <>
              <Select
                label="Incident Severity"
                aria-label="Filter by incident severity"
                options={INCIDENT_SEVERITY_OPTIONS}
                value={filters.incidentSeverity}
                onChange={(e) =>
                  onFiltersChange({
                    ...filters,
                    incidentSeverity: e.target.value as IncidentSeverity | "all",
                  })
                }
              />

              <Select
                label="Incident Status"
                aria-label="Filter by incident status"
                options={INCIDENT_STATUS_OPTIONS}
                value={filters.incidentStatus}
                onChange={(e) =>
                  onFiltersChange({
                    ...filters,
                    incidentStatus: e.target.value as IncidentStatus | "all",
                  })
                }
              />
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
