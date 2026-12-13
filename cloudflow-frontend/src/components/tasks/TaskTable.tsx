import { Eye, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";

import {
  Dropdown,
  Table,
  type DropdownItem,
  type TableColumn,
} from "@/components/common";
import { TaskAssignee } from "@/components/tasks/TaskAssignee";
import { TaskPriorityBadge } from "@/components/tasks/TaskPriorityBadge";
import { TaskStatusBadge } from "@/components/tasks/TaskStatusBadge";
import { TaskTypeBadge } from "@/components/tasks/TaskTypeBadge";
import type { Task } from "@/types/task.types";

export interface TaskTableProps {
  tasks: Task[];
  loading?: boolean;
  canEditTask: (task: Task) => boolean;
  canDeleteTask: (task: Task) => boolean;
  onRequestDelete: (task: Task) => void;
}

export function TaskTable({
  tasks,
  loading = false,
  canEditTask,
  canDeleteTask,
  onRequestDelete,
}: TaskTableProps) {
  const navigate = useNavigate();

  const columns: TableColumn<Task>[] = [
    {
      key: "task",
      header: "Task",
      render: (task) => (
        <div className="min-w-[220px] max-w-xs">
          <div className="flex items-center gap-2">
            <span className="rounded bg-brand-50 px-1.5 py-0.5 font-mono text-xs font-semibold text-brand-700">
              {task.key}
            </span>
            <span className="truncate font-medium text-ink-primary">
              {task.title}
            </span>
          </div>
          <p className="mt-0.5 truncate text-xs text-ink-muted">
            {task.description}
          </p>
        </div>
      ),
    },
    {
      key: "project",
      header: "Project & Team",
      render: (task) => (
        <div className="min-w-[140px]">
          <p className="text-xs font-medium text-ink-primary">
            {task.projectKey} · {task.projectName}
          </p>
          <p className="text-2xs text-ink-muted">{task.teamName}</p>
        </div>
      ),
    },
    {
      key: "people",
      header: "Assignee & Reporter",
      render: (task) => (
        <div className="space-y-1 min-w-[150px]">
          <TaskAssignee name={task.assigneeName} />
          <p className="text-2xs text-ink-muted">
            Reporter: {task.reporterName}
          </p>
        </div>
      ),
    },
    {
      key: "classification",
      header: "Status & Type",
      render: (task) => (
        <div className="flex flex-col items-start gap-1">
          <TaskStatusBadge status={task.status} />
          <div className="flex items-center gap-1">
            <TaskPriorityBadge priority={task.priority} />
            <TaskTypeBadge taskType={task.taskType} />
          </div>
        </div>
      ),
    },
    {
      key: "dates",
      header: "Schedule",
      render: (task) => (
        <div className="text-xs tabular-nums whitespace-nowrap">
          <p className="text-ink-primary">
            {task.startDate} → {task.dueDate}
          </p>
          <p className="text-2xs text-ink-muted">
            Created {task.createdAt} · {task.estimatedHours}h
          </p>
        </div>
      ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      render: (task) => {
        const items: DropdownItem[] = [
          {
            id: "view",
            label: "View task details",
            icon: <Eye className="h-4 w-4" />,
            onClick: () => navigate(`/tasks/${task.id}`),
          },
        ];
        if (canEditTask(task)) {
          items.push({
            id: "edit",
            label: "Edit task",
            icon: <Pencil className="h-4 w-4" />,
            onClick: () => navigate(`/tasks/${task.id}/edit`),
          });
        }
        if (canDeleteTask(task)) {
          items.push({
            id: "delete",
            label: "Delete task",
            icon: <Trash2 className="h-4 w-4" />,
            danger: true,
            dividerBefore: true,
            onClick: () => onRequestDelete(task),
          });
        }

        return (
          <div onClick={(e) => e.stopPropagation()}>
            <Dropdown
              label={`Actions for ${task.key}`}
              align="right"
              trigger={
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-muted hover:bg-surface-subtle hover:text-ink-primary">
                  <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                </span>
              }
              items={items}
            />
          </div>
        );
      },
    },
  ];

  return (
    <Table
      columns={columns}
      data={tasks}
      rowKey={(row) => String(row.id)}
      loading={loading}
      skeletonRows={5}
      onRowClick={(row) => navigate(`/tasks/${row.id}`)}
    />
  );
}
