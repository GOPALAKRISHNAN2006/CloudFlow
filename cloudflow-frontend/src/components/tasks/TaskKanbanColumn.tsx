import { useState } from "react";

import { Badge } from "@/components/common";
import { TaskKanbanCard } from "@/components/tasks/TaskKanbanCard";
import type { UserRole } from "@/types/roles";
import {
  TASK_STATUS_LABELS,
  type Task,
  type TaskStatus,
} from "@/types/task.types";
import type { Workflow } from "@/types/workflow.types";
import { cn } from "@/utils/cn";

export interface TaskKanbanColumnProps {
  status: TaskStatus;
  stageDisplayName?: string;
  tasks: Task[];
  actorRole?: UserRole | null;
  getWorkflowForProject?: (projectId: number) => Workflow | undefined;
  canMoveTask: (task: Task) => boolean;
  onDragStart: (taskId: number) => void;
  onDropTask: (targetStatus: TaskStatus, droppedTaskId?: number) => void;
  onStatusChange: (taskId: number, nextStatus: TaskStatus) => void;
}

export function TaskKanbanColumn({
  status,
  stageDisplayName,
  tasks,
  actorRole,
  getWorkflowForProject,
  canMoveTask,
  onDragStart,
  onDropTask,
  onStatusChange,
}: TaskKanbanColumnProps) {
  const [dragOver, setDragOver] = useState(false);

  return (
    <section
      aria-label={`${TASK_STATUS_LABELS[status]} column`}
      data-status-column={status}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        const raw = e.dataTransfer?.getData("text/plain");
        const parsed = raw ? Number(raw) : undefined;
        onDropTask(
          status,
          parsed && Number.isFinite(parsed) ? parsed : undefined
        );
      }}
      className={cn(
        "flex min-h-[360px] flex-col rounded-xl border p-3 transition-colors",
        dragOver
          ? "border-brand-500 bg-brand-50/40"
          : "border-surface-border bg-surface-subtle/50"
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-2 px-1">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-primary">
          {stageDisplayName ?? TASK_STATUS_LABELS[status]}
        </h2>
        <Badge variant="neutral" size="sm">
          {tasks.length}
        </Badge>
      </div>

      <div className="flex flex-1 flex-col gap-3">
        {tasks.length === 0 ? (
          <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-surface-border-strong p-4 text-center text-xs text-ink-muted">
            No tasks in {stageDisplayName ?? TASK_STATUS_LABELS[status]}
          </div>
        ) : (
          tasks.map((task) => (
            <TaskKanbanCard
              key={task.id}
              task={task}
              canMove={canMoveTask(task)}
              actorRole={actorRole}
              workflow={getWorkflowForProject?.(task.projectId)}
              onDragStart={onDragStart}
              onStatusChange={onStatusChange}
            />
          ))
        )}
      </div>
    </section>
  );
}
