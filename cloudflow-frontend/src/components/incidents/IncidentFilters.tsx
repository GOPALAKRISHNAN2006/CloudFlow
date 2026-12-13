import { ArrowUpDown, LayoutGrid, List, RotateCcw, Search } from "lucide-react";

import { Button, Card, Input, Select } from "@/components/common";
import {
  INCIDENT_CATEGORIES,
  INCIDENT_PRIORITY_LABELS,
  INCIDENT_SEVERITY_LABELS,
  INCIDENT_STATUS_LABELS,
  type IncidentCategory,
  type IncidentPriority,
  type IncidentSeverity,
  type IncidentSortField,
  type IncidentStatus,
  type SortDirection,
} from "@/types/incident.types";
import type { Project } from "@/types/project.types";
import type { ManagedUser } from "@/types/user.types";

export interface IncidentFiltersProps {
  search: string;
  onSearchChange: (val: string) => void;
  severity: IncidentSeverity | "all";
  onSeverityChange: (val: IncidentSeverity | "all") => void;
  priority: IncidentPriority | "all";
  onPriorityChange: (val: IncidentPriority | "all") => void;
  status: IncidentStatus | "all";
  onStatusChange: (val: IncidentStatus | "all") => void;
  category: IncidentCategory | "all";
  onCategoryChange: (val: IncidentCategory | "all") => void;
  assigneeId: number | "all" | "unassigned";
  onAssigneeChange: (val: number | "all" | "unassigned") => void;
  projectId: number | "all";
  onProjectChange: (val: number | "all") => void;
  sortBy: IncidentSortField;
  onSortByChange: (val: IncidentSortField) => void;
  sortOrder: SortDirection;
  onSortOrderToggle: () => void;
  viewMode: "table" | "grid";
  onViewModeChange: (mode: "table" | "grid") => void;
  projects: Project[];
  users: ManagedUser[];
  hasActiveFilters: boolean;
  onReset: () => void;
}

export function IncidentFilters({
  search,
  onSearchChange,
  severity,
  onSeverityChange,
  priority,
  onPriorityChange,
  status,
  onStatusChange,
  category,
  onCategoryChange,
  assigneeId,
  onAssigneeChange,
  projectId,
  onProjectChange,
  sortBy,
  onSortByChange,
  sortOrder,
  onSortOrderToggle,
  viewMode,
  onViewModeChange,
  projects,
  users,
  hasActiveFilters,
  onReset,
}: IncidentFiltersProps) {
  const severityOptions = [
    { value: "all", label: "All severities" },
    ...(["SEV1", "SEV2", "SEV3", "SEV4"] as const).map((s) => ({
      value: s,
      label: INCIDENT_SEVERITY_LABELS[s],
    })),
  ];

  const priorityOptions = [
    { value: "all", label: "All priorities" },
    ...(["P1", "P2", "P3", "P4"] as const).map((p) => ({
      value: p,
      label: INCIDENT_PRIORITY_LABELS[p],
    })),
  ];

  const statusOptions = [
    { value: "all", label: "All statuses" },
    ...(
      [
        "OPEN",
        "ACKNOWLEDGED",
        "INVESTIGATING",
        "MITIGATED",
        "RESOLVED",
        "CLOSED",
      ] as const
    ).map((st) => ({
      value: st,
      label: INCIDENT_STATUS_LABELS[st],
    })),
  ];

  const categoryOptions = [
    { value: "all", label: "All categories" },
    ...INCIDENT_CATEGORIES.map((c) => ({ value: c, label: c })),
  ];

  const assigneeOptions = [
    { value: "all", label: "All assignees" },
    { value: "unassigned", label: "Unassigned only" },
    ...users.map((u) => ({ value: String(u.id), label: u.fullName })),
  ];

  const projectOptions = [
    { value: "all", label: "All projects" },
    ...projects.map((p) => ({ value: String(p.id), label: `${p.key} · ${p.name}` })),
  ];

  const sortOptions = [
    { value: "createdAt", label: "Sort: Reported date" },
    { value: "updatedAt", label: "Sort: Last updated" },
    { value: "severity", label: "Sort: Severity" },
    { value: "priority", label: "Sort: Priority" },
    { value: "status", label: "Sort: Status" },
  ];

  return (
    <Card className="p-4">
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
        <Input
          aria-label="Search incidents"
          placeholder="Search by incident number or title..."
          leftIcon={<Search className="h-4 w-4" />}
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />

        <Select
          aria-label="Filter incidents by severity"
          value={severity}
          options={severityOptions}
          onChange={(e) =>
            onSeverityChange(e.target.value as IncidentSeverity | "all")
          }
        />

        <Select
          aria-label="Filter incidents by priority"
          value={priority}
          options={priorityOptions}
          onChange={(e) =>
            onPriorityChange(e.target.value as IncidentPriority | "all")
          }
        />

        <Select
          aria-label="Filter incidents by status"
          value={status}
          options={statusOptions}
          onChange={(e) =>
            onStatusChange(e.target.value as IncidentStatus | "all")
          }
        />

        <Select
          aria-label="Filter incidents by category"
          value={category}
          options={categoryOptions}
          onChange={(e) =>
            onCategoryChange(e.target.value as IncidentCategory | "all")
          }
        />

        <Select
          aria-label="Filter incidents by assignee"
          value={
            assigneeId === "all" || assigneeId === "unassigned"
              ? assigneeId
              : String(assigneeId)
          }
          options={assigneeOptions}
          onChange={(e) => {
            const val = e.target.value;
            onAssigneeChange(
              val === "all" || val === "unassigned" ? val : Number(val)
            );
          }}
        />

        <Select
          aria-label="Filter incidents by project"
          value={projectId === "all" ? "all" : String(projectId)}
          options={projectOptions}
          onChange={(e) =>
            onProjectChange(
              e.target.value === "all" ? "all" : Number(e.target.value)
            )
          }
        />

        <div className="flex items-center gap-2">
          <Select
            aria-label="Sort incidents by"
            value={sortBy}
            options={sortOptions}
            onChange={(e) =>
              onSortByChange(e.target.value as IncidentSortField)
            }
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label={`Toggle sort direction (${sortOrder})`}
            onClick={onSortOrderToggle}
            className="h-9 shrink-0 px-2.5"
          >
            <ArrowUpDown className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-surface-border pt-3">
        <div>
          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              onClick={onReset}
            >
              Reset filters
            </Button>
          )}
        </div>

        <div
          className="inline-flex items-center rounded-md border border-surface-border bg-surface-subtle/60 p-0.5"
          role="group"
          aria-label="Incident layout view"
        >
          <Button
            type="button"
            variant={viewMode === "table" ? "secondary" : "ghost"}
            size="sm"
            aria-label="Table view"
            onClick={() => onViewModeChange("table")}
            leftIcon={<List className="h-3.5 w-3.5" />}
          >
            Table
          </Button>
          <Button
            type="button"
            variant={viewMode === "grid" ? "secondary" : "ghost"}
            size="sm"
            aria-label="Card view"
            onClick={() => onViewModeChange("grid")}
            leftIcon={<LayoutGrid className="h-3.5 w-3.5" />}
          >
            Cards
          </Button>
        </div>
      </div>
    </Card>
  );
}
