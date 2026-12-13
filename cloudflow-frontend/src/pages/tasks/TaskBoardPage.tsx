import { AlertCircle, List, Plus, RefreshCw, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  Input,
  Select,
  Skeleton,
} from "@/components/common";
import { PageHeader } from "@/components/layout";
import { TaskKanbanBoard } from "@/components/tasks/TaskKanbanBoard";
import { useProjectsList } from "@/hooks/useProjects";
import {
  useTaskActor,
  useTasksList,
  useUpdateTaskStatus,
} from "@/hooks/useTasks";
import { useToast } from "@/hooks/useToast";
import {
  useEffectiveProjectWorkflow,
  useWorkflowActor,
  useWorkflowsList,
} from "@/hooks/useWorkflows";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { canCreateTask, canUpdateTaskStatus } from "@/mocks/taskMock";
import { TASK_DATA_MODE } from "@/services/task.service";
import { workflowService } from "@/services/workflow.service";
import {
  TASK_STATUS_LABELS,
  type Task,
  type TaskStatus,
} from "@/types/task.types";
import type { TransitionValidationResult } from "@/types/workflow.types";

export function TaskBoardPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const actor = useTaskActor();
  const workflowActor = useWorkflowActor();
  const { showToast } = useToast();

  const initialProj = Number(searchParams.get("projectId"));
  const [projectId, setProjectId] = useState<number | "all">(
    Number.isFinite(initialProj) && initialProj > 0 ? initialProj : "all"
  );
  const [search, setSearch] = useState("");
  const [pendingConfirmation, setPendingConfirmation] = useState<{
    task: Task;
    nextStatus: TaskStatus;
    validation: TransitionValidationResult;
  } | null>(null);

  const tasksQuery = useTasksList({
    search,
    projectId,
    pageSize: 100,
  });
  const projectsQuery = useProjectsList({ pageSize: 50 });
  const workflowsQuery = useWorkflowsList({ pageSize: 50 });
  const selectedProjectWorkflowQuery = useEffectiveProjectWorkflow(
    projectId === "all" ? 0 : projectId
  );
  const statusMutation = useUpdateTaskStatus();

  const projectWorkflowLookup = useMemo(() => {
    const projects = projectsQuery.data?.items ?? [];
    const workflows = workflowsQuery.data?.items ?? [];
    const map = new Map<number, (typeof workflows)[number]>();

    for (const proj of projects) {
      const explicit = proj.workflowId
        ? workflows.find(
            (w) =>
              w.id === proj.workflowId &&
              w.organizationId === proj.organizationId
          )
        : undefined;
      const orgDefault = workflows.find(
        (w) =>
          w.organizationId === proj.organizationId && w.isDefault && w.isActive
      );
      const resolved = explicit ?? orgDefault;
      if (resolved) {
        map.set(proj.id, resolved);
      }
    }
    return map;
  }, [projectsQuery.data?.items, workflowsQuery.data?.items]);

  const executeStatusMutation = async (
    taskId: number,
    nextStatus: TaskStatus
  ) => {
    try {
      const updated = await statusMutation.mutateAsync({
        id: taskId,
        status: nextStatus,
      });
      showToast({
        title: `Moved ${updated.key} to ${TASK_STATUS_LABELS[updated.status]}`,
        description: `${updated.title} updated (local mock state).`,
        variant: "success",
      });
    } catch (error) {
      showToast({
        title: "Status transition blocked",
        description:
          error instanceof Error
            ? error.message
            : "This status transition is not permitted.",
        variant: "danger",
      });
    }
  };

  const handleMoveStatus = async (taskId: number, nextStatus: TaskStatus) => {
    const task = (tasksQuery.data?.items ?? []).find((t) => t.id === taskId);
    if (!task) return;

    const validation = await workflowService.validateTransition(
      task,
      nextStatus,
      workflowActor
    );
    if (!validation.allowed) {
      showToast({
        title: "Workflow rule blocked transition",
        description:
          validation.reason ??
          "This transition is not permitted by the project workflow.",
        variant: "danger",
      });
      return;
    }

    if (validation.requireConfirmation) {
      setPendingConfirmation({ task, nextStatus, validation });
      return;
    }

    await executeStatusMutation(taskId, nextStatus);
  };

  const projectOptions = [
    { value: "all", label: "All projects" },
    ...(projectsQuery.data?.items ?? []).map((p) => ({
      value: String(p.id),
      label: `${p.key} · ${p.name}`,
    })),
  ];

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: "Tasks", href: "/tasks" },
        { label: "Kanban Board" },
      ]}
    >
      <div className="space-y-6">
        <PageHeader
          title="Task Kanban Board"
          description={
            selectedProjectWorkflowQuery.data
              ? `Enforcing workflow "${selectedProjectWorkflowQuery.data.workflow.name}" (v${selectedProjectWorkflowQuery.data.workflow.version}).`
              : "Drag and drop cards across columns or use the accessible card status selector governed by each project's workflow."
          }
          badge={
            <Badge
              variant={TASK_DATA_MODE === "mock" ? "warning" : "success"}
              dot
            >
              {TASK_DATA_MODE === "mock" ? "Mock data" : "Live data"}
            </Badge>
          }
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                leftIcon={<List className="h-4 w-4" />}
                onClick={() => navigate("/tasks")}
              >
                List View
              </Button>
              {canCreateTask(actor) && (
                <Button
                  variant="primary"
                  leftIcon={<Plus className="h-4 w-4" />}
                  onClick={() => navigate("/tasks/new")}
                >
                  Create Task
                </Button>
              )}
            </div>
          }
        />

        <Card className="p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Input
              aria-label="Filter board tasks"
              placeholder="Search board by key or title..."
              leftIcon={<Search className="h-4 w-4" />}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Select
              aria-label="Filter board by project"
              value={projectId === "all" ? "all" : String(projectId)}
              options={projectOptions}
              onChange={(e) =>
                setProjectId(
                  e.target.value === "all" ? "all" : Number(e.target.value)
                )
              }
            />
          </div>
        </Card>

        {tasksQuery.isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            {Array.from({ length: 5 }).map((_, idx) => (
              <Card key={`kanban-skel-${idx}`} className="p-4 space-y-3">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
              </Card>
            ))}
          </div>
        ) : tasksQuery.isError ? (
          <Card className="p-8 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-status-danger-bg text-status-danger-text">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-3 text-base font-semibold text-ink-primary">
              Failed to load Kanban board
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              {tasksQuery.error instanceof Error
                ? tasksQuery.error.message
                : "Could not load board tasks."}
            </p>
            <Button
              className="mt-4"
              variant="outline"
              leftIcon={<RefreshCw className="h-4 w-4" />}
              onClick={() => void tasksQuery.refetch()}
            >
              Retry
            </Button>
          </Card>
        ) : (
          <TaskKanbanBoard
            tasks={tasksQuery.data?.items ?? []}
            actorRole={actor.role}
            activeWorkflow={selectedProjectWorkflowQuery.data?.workflow}
            getWorkflowForProject={(pid) => projectWorkflowLookup.get(pid)}
            canMoveTask={(task) => canUpdateTaskStatus(task, actor)}
            onMoveStatus={(taskId, nextStatus) =>
              void handleMoveStatus(taskId, nextStatus)
            }
          />
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingConfirmation)}
        onClose={() => setPendingConfirmation(null)}
        loading={statusMutation.isPending}
        variant="warning"
        title="Confirm workflow transition"
        description={
          pendingConfirmation
            ? `Workflow "${pendingConfirmation.validation.workflow.name}" requires confirmation to move ${pendingConfirmation.task.key} from "${pendingConfirmation.validation.fromStage?.name ?? pendingConfirmation.task.status}" to "${pendingConfirmation.validation.toStage?.name ?? pendingConfirmation.nextStatus}".`
            : ""
        }
        confirmLabel="Confirm transition"
        onConfirm={() => {
          if (!pendingConfirmation) return;
          const { task, nextStatus } = pendingConfirmation;
          setPendingConfirmation(null);
          void executeStatusMutation(task.id, nextStatus);
        }}
      />
    </DashboardLayout>
  );
}
