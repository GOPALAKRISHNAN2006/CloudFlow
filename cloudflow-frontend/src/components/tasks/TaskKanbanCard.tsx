import { Calendar, GripVertical } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { Card } from "@/components/common";
import { TaskAssignee } from "@/components/tasks/TaskAssignee";
import { TaskPriorityBadge } from "@/components/tasks/TaskPriorityBadge";
import { TaskTypeBadge } from "@/components/tasks/TaskTypeBadge";
import type { UserRole } from "@/types/roles";
import {
  KANBAN_STATUSES,
  TASK_ALLOWED_TRANSITIONS,
  TASK_STATUS_LABELS,
  type Task,
  type TaskStatus,
} from "@/types/task.types";
import type { Workflow } from "@/types/workflow.types";
import { cn } from "@/utils/cn";

export interface TaskKanbanCardProps {
  task: Task;
  canMove: boolean;
  actorRole?: UserRole | null;
  workflow?: Workflow;
  onDragStart: (taskId: number) => void;
  onStatusChange: (taskId: number, nextStatus: TaskStatus) => void;
}

export function TaskKanbanCard({
  task,
  canMove,
  actorRole,
  workflow,
  onDragStart,
  onStatusChange,
}: TaskKanbanCardProps) {
  const navigate = useNavigate();

  const allowedTargets: TaskStatus[] = (() => {
    if (!workflow) {
      return TASK_ALLOWED_TRANSITIONS[task.status].filter((s) =>
        KANBAN_STATUSES.includes(s)
      );
    }
    const fromStage = workflow.stages.find((s) => s.taskStatus === task.status);
    if (!fromStage) return [];
    const targets: TaskStatus[] = [];
    for (const tr of workflow.transitions) {
      if (tr.fromStageId !== fromStage.id) continue;
      if (actorRole && !tr.allowedRoles.includes(actorRole)) continue;
      const toStage = workflow.stages.find((s) => s.id === tr.toStageId);
      if (toStage && KANBAN_STATUSES.includes(toStage.taskStatus)) {
        targets.push(toStage.taskStatus);
      }
    }
    return Array.from(new Set(targets));
  })();

  const getStageLabel = (status: TaskStatus) => {
    const matched = workflow?.stages.find((s) => s.taskStatus === status);
    return matched ? matched.name : TASK_STATUS_LABELS[status];
  };

  return (
    <Card
      draggable={canMove}
      onDragStart={(e) => {
        if (!canMove) return;
        if (e.dataTransfer) {
          e.dataTransfer.setData("text/plain", String(task.id));
          e.dataTransfer.effectAllowed = "move";
        }
        onDragStart(task.id);
      }}
      onClick={() => navigate(`/tasks/${task.id}`)}
      className={cn(
        "cursor-pointer space-y-3 p-3.5 transition-shadow hover:shadow-cf-md",
        canMove && "active:opacity-75"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <span className="rounded bg-brand-50 px-1.5 py-0.5 font-mono text-2xs font-semibold text-brand-700">
            {task.key}
          </span>
          <span className="rounded bg-surface-subtle px-1.5 py-0.5 text-2xs font-medium text-ink-secondary">
            {task.projectKey}
          </span>
        </div>
        {canMove && (
          <GripVertical
            className="h-4 w-4 shrink-0 text-ink-muted"
            aria-hidden="true"
          />
        )}
      </div>

      <p className="text-sm font-medium leading-snug text-ink-primary">
        {task.title}
      </p>

      <div className="flex flex-wrap items-center gap-1.5">
        <TaskPriorityBadge priority={task.priority} />
        <TaskTypeBadge taskType={task.taskType} />
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-surface-border pt-2.5 text-xs">
        <TaskAssignee name={task.assigneeName} />
        <span className="inline-flex shrink-0 items-center gap-1 text-2xs tabular-nums text-ink-muted">
          <Calendar className="h-3 w-3" aria-hidden="true" />
          {task.dueDate}
        </span>
      </div>

      {canMove && allowedTargets.length > 0 && (
        <div
          className="pt-1"
          onClick={(e) => e.stopPropagation()}
        >
          <label className="sr-only" htmlFor={`kanban-move-${task.id}`}>
            Move {task.key} status
          </label>
          <select
            id={`kanban-move-${task.id}`}
            aria-label={`Move ${task.key} status`}
            value={task.status}
            onChange={(e) =>
              onStatusChange(task.id, e.target.value as TaskStatus)
            }
            className="h-7 w-full rounded border border-surface-border bg-surface-subtle px-2 text-2xs font-medium text-ink-secondary focus:border-brand-500 focus:outline-none"
          >
            <option value={task.status}>
              Move: {getStageLabel(task.status)}
            </option>
            {allowedTargets.map((target) => (
              <option key={target} value={target}>
                → {getStageLabel(target)}
              </option>
            ))}
          </select>
        </div>
      )}
    </Card>
  );
}
