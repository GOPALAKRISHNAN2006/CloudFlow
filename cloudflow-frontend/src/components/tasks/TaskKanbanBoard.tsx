import { useRef } from "react";

import { TaskKanbanColumn } from "@/components/tasks/TaskKanbanColumn";
import type { UserRole } from "@/types/roles";
import { KANBAN_STATUSES, type Task, type TaskStatus } from "@/types/task.types";
import type { Workflow } from "@/types/workflow.types";

export interface TaskKanbanBoardProps {
  tasks: Task[];
  actorRole?: UserRole | null;
  activeWorkflow?: Workflow;
  getWorkflowForProject?: (projectId: number) => Workflow | undefined;
  canMoveTask: (task: Task) => boolean;
  onMoveStatus: (taskId: number, nextStatus: TaskStatus) => void;
}

export function TaskKanbanBoard({
  tasks,
  actorRole,
  activeWorkflow,
  getWorkflowForProject,
  canMoveTask,
  onMoveStatus,
}: TaskKanbanBoardProps) {
  const draggingTaskIdRef = useRef<number | null>(null);

  const handleDropTask = (targetStatus: TaskStatus, droppedTaskId?: number) => {
    const taskId = droppedTaskId ?? draggingTaskIdRef.current;
    draggingTaskIdRef.current = null;
    if (!taskId) return;
    const task = tasks.find((t) => t.id === taskId);
    if (!task || task.status === targetStatus) return;
    onMoveStatus(taskId, targetStatus);
  };

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
      {KANBAN_STATUSES.map((status) => {
        const matchedStage = activeWorkflow?.stages.find(
          (s) => s.taskStatus === status
        );
        return (
          <TaskKanbanColumn
            key={status}
            status={status}
            stageDisplayName={matchedStage?.name}
            tasks={tasks.filter((t) => t.status === status)}
            actorRole={actorRole}
            getWorkflowForProject={getWorkflowForProject}
            canMoveTask={canMoveTask}
            onDragStart={(id) => {
              draggingTaskIdRef.current = id;
            }}
            onDropTask={handleDropTask}
            onStatusChange={onMoveStatus}
          />
        );
      })}
    </div>
  );
}
