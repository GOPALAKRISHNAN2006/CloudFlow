import { Calendar, Eye, Pencil } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { Button, Card, CardContent } from "@/components/common";
import { TaskAssignee } from "@/components/tasks/TaskAssignee";
import { TaskPriorityBadge } from "@/components/tasks/TaskPriorityBadge";
import { TaskStatusBadge } from "@/components/tasks/TaskStatusBadge";
import { TaskTypeBadge } from "@/components/tasks/TaskTypeBadge";
import type { Task } from "@/types/task.types";

export function TaskCard({
  task,
  canEdit,
}: {
  task: Task;
  canEdit: boolean;
}) {
  const navigate = useNavigate();

  return (
    <Card className="flex h-full flex-col justify-between transition-shadow hover:shadow-cf-md">
      <CardContent className="space-y-3 pt-5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded bg-brand-50 px-2 py-0.5 font-mono text-xs font-semibold text-brand-700">
                {task.key}
              </span>
              <TaskStatusBadge status={task.status} />
              <TaskTypeBadge taskType={task.taskType} />
            </div>
            <h3 className="mt-2 truncate text-base font-semibold text-ink-primary">
              {task.title}
            </h3>
          </div>
          <TaskPriorityBadge priority={task.priority} />
        </div>

        <p className="line-clamp-2 text-sm text-ink-secondary">
          {task.description}
        </p>

        <div className="grid grid-cols-2 gap-3 rounded-lg border border-surface-border bg-surface-subtle/50 p-3 text-xs">
          <div>
            <p className="text-ink-muted">Assignee</p>
            <div className="mt-1">
              <TaskAssignee name={task.assigneeName} />
            </div>
          </div>
          <div>
            <p className="text-ink-muted">Project / Team</p>
            <p className="mt-1 truncate font-medium text-ink-primary">
              {task.projectKey} · {task.teamName}
            </p>
          </div>
          <div>
            <p className="flex items-center gap-1 text-ink-muted">
              <Calendar className="h-3 w-3" aria-hidden="true" />
              Due Date
            </p>
            <p className="mt-1 tabular-nums text-ink-primary">{task.dueDate}</p>
          </div>
          <div>
            <p className="text-ink-muted">Reporter</p>
            <p className="mt-1 truncate text-ink-primary">
              {task.reporterName}
            </p>
          </div>
        </div>
      </CardContent>

      <div className="flex items-center justify-between gap-2 border-t border-surface-border px-5 py-3">
        <Button
          variant="ghost"
          size="sm"
          leftIcon={<Eye className="h-3.5 w-3.5" />}
          onClick={() => navigate(`/tasks/${task.id}`)}
        >
          View Task
        </Button>
        {canEdit && (
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Pencil className="h-3.5 w-3.5" />}
            onClick={() => navigate(`/tasks/${task.id}/edit`)}
          >
            Edit
          </Button>
        )}
      </div>
    </Card>
  );
}
