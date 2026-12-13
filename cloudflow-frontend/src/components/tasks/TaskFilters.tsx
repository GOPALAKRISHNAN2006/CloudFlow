import { ArrowUpDown, LayoutGrid, List, RotateCcw, Search } from "lucide-react";

import { Button, Card, Input, Select } from "@/components/common";
import type { Project } from "@/types/project.types";
import {
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
  TASK_TYPE_LABELS,
  type SortDirection,
  type TaskPriority,
  type TaskSortField,
  type TaskStatus,
  type TaskType,
} from "@/types/task.types";
import type { ManagedUser } from "@/types/user.types";

export interface TaskFiltersProps {
  search: string;
  onSearchChange: (val: string) => void;
  projectId: number | "all";
  onProjectChange: (val: number | "all") => void;
  status: TaskStatus | "all";
  onStatusChange: (val: TaskStatus | "all") => void;
  priority: TaskPriority | "all";
  onPriorityChange: (val: TaskPriority | "all") => void;
  taskType: TaskType | "all";
  onTaskTypeChange: (val: TaskType | "all") => void;
  assigneeId: number | "all";
  onAssigneeChange: (val: number | "all") => void;
  dueBefore: string;
  onDueBeforeChange: (val: string) => void;
  sortBy: TaskSortField;
  onSortByChange: (val: TaskSortField) => void;
  sortOrder: SortDirection;
  onSortOrderToggle: () => void;
  viewMode: "table" | "grid";
  onViewModeChange: (mode: "table" | "grid") => void;
  projects: Project[];
  users: ManagedUser[];
  hasActiveFilters: boolean;
  onReset: () => void;
}

export function TaskFilters({
  search,
  onSearchChange,
  projectId,
  onProjectChange,
  status,
  onStatusChange,
  priority,
  onPriorityChange,
  taskType,
  onTaskTypeChange,
  assigneeId,
  onAssigneeChange,
  dueBefore,
  onDueBeforeChange,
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
}: TaskFiltersProps) {
  const projectOptions = [
    { value: "all", label: "All projects" },
    ...projects.map((p) => ({
      value: String(p.id),
      label: `${p.key} · ${p.name}`,
    })),
  ];

  const statusOptions = [
    { value: "all", label: "All statuses" },
    ...(
      [
        "TODO",
        "IN_PROGRESS",
        "IN_REVIEW",
        "BLOCKED",
        "DONE",
        "CANCELLED",
      ] as const
    ).map((s) => ({
      value: s,
      label: TASK_STATUS_LABELS[s],
    })),
  ];

  const priorityOptions = [
    { value: "all", label: "All priorities" },
    ...(["CRITICAL", "HIGH", "MEDIUM", "LOW"] as const).map((p) => ({
      value: p,
      label: TASK_PRIORITY_LABELS[p],
    })),
  ];

  const typeOptions = [
    { value: "all", label: "All types" },
    ...(
      ["FEATURE", "BUG", "IMPROVEMENT", "MAINTENANCE", "SUPPORT"] as const
    ).map((t) => ({
      value: t,
      label: TASK_TYPE_LABELS[t],
    })),
  ];

  const assigneeOptions = [
    { value: "all", label: "All assignees" },
    ...users.map((u) => ({
      value: String(u.id),
      label: u.fullName,
    })),
  ];

  const sortOptions = [
    { value: "createdAt", label: "Sort: Created date" },
    { value: "dueDate", label: "Sort: Due date" },
    { value: "priority", label: "Sort: Priority" },
    { value: "title", label: "Sort: Title" },
  ];

  return (
    <Card className="p-4">
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
        <Input
          aria-label="Search tasks"
          placeholder="Search by title or key..."
          leftIcon={<Search className="h-4 w-4" />}
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />

        <Select
          aria-label="Filter tasks by project"
          value={projectId === "all" ? "all" : String(projectId)}
          options={projectOptions}
          onChange={(e) =>
            onProjectChange(
              e.target.value === "all" ? "all" : Number(e.target.value)
            )
          }
        />

        <Select
          aria-label="Filter tasks by status"
          value={status}
          options={statusOptions}
          onChange={(e) => onStatusChange(e.target.value as TaskStatus | "all")}
        />

        <Select
          aria-label="Filter tasks by priority"
          value={priority}
          options={priorityOptions}
          onChange={(e) =>
            onPriorityChange(e.target.value as TaskPriority | "all")
          }
        />

        <Select
          aria-label="Filter tasks by type"
          value={taskType}
          options={typeOptions}
          onChange={(e) =>
            onTaskTypeChange(e.target.value as TaskType | "all")
          }
        />

        <Select
          aria-label="Filter tasks by assignee"
          value={assigneeId === "all" ? "all" : String(assigneeId)}
          options={assigneeOptions}
          onChange={(e) =>
            onAssigneeChange(
              e.target.value === "all" ? "all" : Number(e.target.value)
            )
          }
        />

        <Input
          aria-label="Filter tasks due before"
          type="date"
          title="Due on or before date"
          value={dueBefore}
          onChange={(e) => onDueBeforeChange(e.target.value)}
        />

        <div className="flex items-center gap-2">
          <Select
            aria-label="Sort tasks by"
            value={sortBy}
            options={sortOptions}
            onChange={(e) => onSortByChange(e.target.value as TaskSortField)}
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
          aria-label="Task layout view"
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
