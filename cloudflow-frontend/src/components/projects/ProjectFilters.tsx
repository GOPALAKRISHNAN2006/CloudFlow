import { ArrowUpDown, LayoutGrid, List, RotateCcw, Search } from "lucide-react";

import { Button, Card, Input, Select } from "@/components/common";
import {
  PROJECT_PRIORITY_LABELS,
  PROJECT_STATUS_LABELS,
  type ProjectPriority,
  type ProjectSortField,
  type ProjectStatus,
  type SortDirection,
} from "@/types/project.types";
import type { Team } from "@/types/team.types";

export interface ProjectFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  status: ProjectStatus | "all";
  onStatusChange: (value: ProjectStatus | "all") => void;
  priority: ProjectPriority | "all";
  onPriorityChange: (value: ProjectPriority | "all") => void;
  teamId: number | "all";
  onTeamChange: (value: number | "all") => void;
  teams: Team[];
  sortBy: ProjectSortField;
  onSortByChange: (value: ProjectSortField) => void;
  sortOrder: SortDirection;
  onSortOrderToggle: () => void;
  viewMode: "table" | "grid";
  onViewModeChange: (mode: "table" | "grid") => void;
  onReset: () => void;
  hasActiveFilters: boolean;
}

export function ProjectFilters({
  search,
  onSearchChange,
  status,
  onStatusChange,
  priority,
  onPriorityChange,
  teamId,
  onTeamChange,
  teams,
  sortBy,
  onSortByChange,
  sortOrder,
  onSortOrderToggle,
  viewMode,
  onViewModeChange,
  onReset,
  hasActiveFilters,
}: ProjectFiltersProps) {
  const statusOptions = [
    { value: "all", label: "All statuses" },
    ...(["PLANNING", "ACTIVE", "ON_HOLD", "COMPLETED", "ARCHIVED"] as const).map(
      (value) => ({
        value,
        label: PROJECT_STATUS_LABELS[value],
      })
    ),
  ];

  const priorityOptions = [
    { value: "all", label: "All priorities" },
    ...(["CRITICAL", "HIGH", "MEDIUM", "LOW"] as const).map((value) => ({
      value,
      label: PROJECT_PRIORITY_LABELS[value],
    })),
  ];

  const teamOptions = [
    { value: "all", label: "All teams" },
    ...teams.map((t) => ({
      value: String(t.id),
      label: t.name,
    })),
  ];

  const sortOptions = [
    { value: "createdAt", label: "Sort: Created date" },
    { value: "dueDate", label: "Sort: Due date" },
    { value: "name", label: "Sort: Name" },
    { value: "priority", label: "Sort: Priority" },
    { value: "status", label: "Sort: Status" },
  ];

  return (
    <Card className="p-4">
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-6">
        <div className="lg:col-span-2">
          <Input
            aria-label="Search projects"
            placeholder="Search by project name or key..."
            leftIcon={<Search className="h-4 w-4" />}
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>

        <Select
          aria-label="Filter projects by status"
          value={status}
          options={statusOptions}
          onChange={(e) =>
            onStatusChange(e.target.value as ProjectStatus | "all")
          }
        />

        <Select
          aria-label="Filter projects by priority"
          value={priority}
          options={priorityOptions}
          onChange={(e) =>
            onPriorityChange(e.target.value as ProjectPriority | "all")
          }
        />

        <Select
          aria-label="Filter projects by team"
          value={teamId === "all" ? "all" : String(teamId)}
          options={teamOptions}
          onChange={(e) =>
            onTeamChange(
              e.target.value === "all" ? "all" : Number(e.target.value)
            )
          }
        />

        <div className="flex items-center gap-2">
          <Select
            aria-label="Sort projects by"
            value={sortBy}
            options={sortOptions}
            onChange={(e) =>
              onSortByChange(e.target.value as ProjectSortField)
            }
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label={`Toggle sort direction (${sortOrder})`}
            title={`Direction: ${sortOrder.toUpperCase()}`}
            onClick={onSortOrderToggle}
            className="h-9 shrink-0 px-2.5"
          >
            <ArrowUpDown className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-surface-border pt-3">
        <div className="flex items-center gap-2">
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
          aria-label="Project layout view"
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
