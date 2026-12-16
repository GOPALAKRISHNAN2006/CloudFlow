import {
  ArrowLeft,
  Calendar,
  CheckSquare,
  Clock,
  FolderKanban,
  GitBranch,
  Pencil,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  EmptyState,
  LoadingIndicator,
  Select,
} from "@/components/common";
import { PageHeader } from "@/components/layout";
import { EntityAuditTimeline } from "@/components/audit/EntityAuditTimeline";
import { EntityAttachmentsSection } from "@/components/files/EntityAttachmentsSection";
import { TaskAssignee } from "@/components/tasks/TaskAssignee";
import { TaskCommentsSection } from "@/components/tasks/TaskCommentsSection";
import { TaskPriorityBadge } from "@/components/tasks/TaskPriorityBadge";
import { TaskStatusBadge } from "@/components/tasks/TaskStatusBadge";
import { TaskSubtasksSection } from "@/components/tasks/TaskSubtasksSection";
import { TaskTypeBadge } from "@/components/tasks/TaskTypeBadge";
import {
  useDeleteTask,
  useTaskActor,
  useTaskCommentMutations,
  useTaskDetails,
  useTaskSubtaskMutations,
  useUpdateTaskStatus,
} from "@/hooks/useTasks";
import {
  useEffectiveProjectWorkflow,
  useWorkflowActor,
} from "@/hooks/useWorkflows";
import { useToast } from "@/hooks/useToast";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import {
  canContributeToTask,
  canDeleteTask,
  canEditTask,
  canUpdateTaskStatus,
} from "@/mocks/taskMock";
import { TASK_DATA_MODE } from "@/services/task.service";
import { workflowService } from "@/services/workflow.service";
import {
  TASK_ALLOWED_TRANSITIONS,
  TASK_STATUS_LABELS,
  type TaskStatus,
} from "@/types/task.types";
import type { TransitionValidationResult } from "@/types/workflow.types";
import { cn } from "@/utils/cn";

type TaskDetailTab =
  | "overview"
  | "subtasks"
  | "comments"
  | "activity"
  | "attachments";

const TAB_ITEMS: Array<{ id: TaskDetailTab; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "subtasks", label: "Subtasks" },
  { id: "comments", label: "Comments" },
  { id: "activity", label: "Activity" },
  { id: "attachments", label: "Attachments" },
];

export function TaskDetailsPage() {
  const { taskId } = useParams();
  const numericId = Number(taskId);
  const navigate = useNavigate();
  const actor = useTaskActor();
  const workflowActor = useWorkflowActor();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<TaskDetailTab>("overview");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pendingTransition, setPendingTransition] = useState<{
    nextStatus: TaskStatus;
    validation: TransitionValidationResult;
  } | null>(null);

  const taskQuery = useTaskDetails(numericId);
  const task = taskQuery.data;
  const effectiveWorkflowQuery = useEffectiveProjectWorkflow(
    task?.projectId ?? 0
  );
  const effectiveWorkflow = effectiveWorkflowQuery.data?.workflow;

  const statusMutation = useUpdateTaskStatus(numericId);
  const deleteMutation = useDeleteTask();
  const subtaskMutations = useTaskSubtaskMutations(numericId);
  const commentMutations = useTaskCommentMutations(numericId);

  const canEdit = task ? canEditTask(task, actor) : false;
  const canDelete = task ? canDeleteTask(task, actor) : false;
  const canStatus = task ? canUpdateTaskStatus(task, actor) : false;
  const canContribute = task ? canContributeToTask(task, actor) : false;

  const executeStatusMutation = async (nextStatus: TaskStatus) => {
    if (!task) return;
    try {
      const updated = await statusMutation.mutateAsync({
        id: task.id,
        status: nextStatus,
      });
      showToast({
        title: `Status updated to ${TASK_STATUS_LABELS[updated.status]}`,
        description: `${updated.key} transitioned (local mock state).`,
        variant: "success",
      });
    } catch (error) {
      showToast({
        title: "Invalid transition",
        description:
          error instanceof Error ? error.message : "Status update rejected.",
        variant: "danger",
      });
    }
  };

  const handleStatusSelect = async (nextStatus: TaskStatus) => {
    if (!task || nextStatus === task.status) return;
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
          "This transition is not permitted by the active workflow.",
        variant: "danger",
      });
      return;
    }
    if (validation.requireConfirmation) {
      setPendingTransition({ nextStatus, validation });
      return;
    }
    await executeStatusMutation(nextStatus);
  };

  const handleDelete = async () => {
    if (!task) return;
    await deleteMutation.mutateAsync(task.id);
    showToast({
      title: "Task deleted",
      description: `${task.key} deleted from local mock state.`,
      variant: "info",
    });
    navigate("/tasks");
  };

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: "Tasks", href: "/tasks" },
        ...(task
          ? [
              {
                label: `${task.projectKey}`,
                href: `/projects/${task.projectId}`,
              },
              { label: task.key },
            ]
          : [{ label: "Task Details" }]),
      ]}
    >
      {taskQuery.isLoading ? (
        <LoadingIndicator label="Loading task details..." fullHeight />
      ) : taskQuery.isError || !task ? (
        <Card className="p-8 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-status-danger-bg text-status-danger-text">
            <CheckSquare className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-3 text-base font-semibold text-ink-primary">
            Task unavailable
          </h2>
          <p className="mt-1 text-sm text-ink-secondary">
            {taskQuery.error instanceof Error
              ? taskQuery.error.message
              : "Task not found or outside your authorized workspace."}
          </p>
          <Button
            className="mt-4"
            variant="outline"
            onClick={() => navigate("/tasks")}
          >
            Back to Tasks
          </Button>
        </Card>
      ) : (
        <div className="space-y-6">
          <PageHeader
            title={task.title}
            description={`${task.key} · ${task.projectKey} (${task.projectName}) · ${task.teamName}`}
            badge={
              <div className="flex flex-wrap items-center gap-2">
                <TaskStatusBadge status={task.status} size="md" />
                <TaskPriorityBadge priority={task.priority} size="md" />
                <TaskTypeBadge taskType={task.taskType} size="md" />
                <Badge
                  variant={TASK_DATA_MODE === "mock" ? "warning" : "success"}
                  dot
                >
                  {TASK_DATA_MODE === "mock" ? "Mock data" : "Live data"}
                </Badge>
              </div>
            }
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  leftIcon={<ArrowLeft className="h-4 w-4" />}
                  onClick={() => navigate("/tasks")}
                >
                  All Tasks
                </Button>
                {canStatus && (
                  <div className="w-48">
                    <Select
                      aria-label="Update task status"
                      value={task.status}
                      disabled={statusMutation.isPending}
                      options={(() => {
                        if (!effectiveWorkflow) {
                          return [
                            {
                              value: task.status,
                              label: TASK_STATUS_LABELS[task.status],
                            },
                            ...TASK_ALLOWED_TRANSITIONS[task.status].map((s) => ({
                              value: s,
                              label: `→ ${TASK_STATUS_LABELS[s]}`,
                            })),
                          ];
                        }
                        const currentStage = effectiveWorkflow.stages.find(
                          (s) => s.taskStatus === task.status
                        );
                        const nextOpts = effectiveWorkflow.transitions
                          .filter(
                            (tr) =>
                              tr.fromStageId === currentStage?.id &&
                              (!actor.role ||
                                tr.allowedRoles.includes(actor.role))
                          )
                          .map((tr) =>
                            effectiveWorkflow.stages.find(
                              (s) => s.id === tr.toStageId
                            )
                          )
                          .filter(
                            (s): s is NonNullable<typeof s> => Boolean(s)
                          );

                        return [
                          {
                            value: task.status,
                            label:
                              currentStage?.name ??
                              TASK_STATUS_LABELS[task.status],
                          },
                          ...nextOpts.map((stage) => ({
                            value: stage.taskStatus,
                            label: `→ ${stage.name}`,
                          })),
                        ];
                      })()}
                      onChange={(e) =>
                        void handleStatusSelect(e.target.value as TaskStatus)
                      }
                    />
                  </div>
                )}
                {canEdit && (
                  <Button
                    variant="outline"
                    leftIcon={<Pencil className="h-4 w-4" />}
                    onClick={() => navigate(`/tasks/${task.id}/edit`)}
                  >
                    Edit Task
                  </Button>
                )}
                {canDelete && (
                  <Button
                    variant="danger"
                    leftIcon={<Trash2 className="h-4 w-4" />}
                    onClick={() => setConfirmDelete(true)}
                  >
                    Delete
                  </Button>
                )}
              </div>
            }
          />

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                Parent Project
              </p>
              <Link
                to={`/projects/${task.projectId}`}
                className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:underline"
              >
                <FolderKanban className="h-4 w-4" aria-hidden="true" />
                {task.projectKey} · {task.projectName}
              </Link>
              <p className="mt-0.5 text-xs text-ink-muted">{task.teamName}</p>
              {effectiveWorkflow && (
                <p className="mt-1 inline-flex items-center gap-1 text-2xs text-ink-secondary">
                  <GitBranch className="h-3 w-3 text-brand-500" />
                  {effectiveWorkflow.name}
                </p>
              )}
            </Card>

            <Card className="p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                Assignee & Reporter
              </p>
              <div className="mt-2">
                <TaskAssignee
                  name={task.assigneeName}
                  email={task.assigneeEmail}
                />
              </div>
              <p className="mt-1.5 text-xs text-ink-muted">
                Reporter: {task.reporterName}
              </p>
            </Card>

            <Card className="p-4">
              <p className="flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-ink-muted">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                Schedule
              </p>
              <p className="mt-2 text-sm font-semibold tabular-nums text-ink-primary">
                {task.startDate} → {task.dueDate}
              </p>
              <p className="mt-0.5 text-xs tabular-nums text-ink-muted">
                Created {task.createdAt}
              </p>
            </Card>

            <Card className="p-4">
              <p className="flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-ink-muted">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                Effort & Scope
              </p>
              <p className="mt-2 text-sm font-semibold tabular-nums text-ink-primary">
                {task.estimatedHours} hours estimated
              </p>
              <p className="mt-0.5 text-xs tabular-nums text-ink-muted">
                {task.subtasks.filter((s) => s.completed).length}/
                {task.subtasks.length} subtasks · {task.comments.length} comments
              </p>
            </Card>
          </div>

          <div
            role="tablist"
            aria-label="Task detail sections"
            className="flex flex-wrap gap-2 border-b border-surface-border pb-2"
          >
            {TAB_ITEMS.map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                    selected
                      ? "border border-brand-200 bg-brand-50 text-brand-700"
                      : "text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary"
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {activeTab === "overview" && (
            <Card>
              <CardHeader>
                <CardTitle>Task Description</CardTitle>
                <CardDescription>
                  Scope and acceptance requirements for {task.key}.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm leading-relaxed text-ink-secondary">
                  {task.description}
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setActiveTab("subtasks")}
                  >
                    View Subtasks ({task.subtasks.length}) & Checklist (
                    {task.checklist.length})
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setActiveTab("comments")}
                  >
                    Open Comments ({task.comments.length})
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === "subtasks" && (
            <TaskSubtasksSection
              task={task}
              canContribute={canContribute}
              onAddSubtask={async (title) => {
                await subtaskMutations.addSubtask.mutateAsync(title);
                showToast({
                  title: "Subtask added",
                  description: `Added subtask to ${task.key} (local mock state).`,
                  variant: "success",
                });
              }}
              onToggleSubtask={async (subtaskId, completed) => {
                await subtaskMutations.updateSubtask.mutateAsync({
                  subtaskId,
                  patch: { completed },
                });
              }}
              onEditSubtask={async (subtaskId, title) => {
                await subtaskMutations.updateSubtask.mutateAsync({
                  subtaskId,
                  patch: { title },
                });
              }}
              onDeleteSubtask={async (subtaskId) => {
                await subtaskMutations.deleteSubtask.mutateAsync(subtaskId);
              }}
              onAddChecklistItem={async (label) => {
                await subtaskMutations.addChecklistItem.mutateAsync(label);
              }}
              onToggleChecklistItem={async (itemId) => {
                await subtaskMutations.toggleChecklistItem.mutateAsync(itemId);
              }}
            />
          )}

          {activeTab === "comments" && (
            <TaskCommentsSection
              task={task}
              actor={actor}
              canComment={canContribute}
              onAddComment={async (content) => {
                await commentMutations.addComment.mutateAsync(content);
              }}
              onUpdateComment={async (commentId, content) => {
                await commentMutations.updateComment.mutateAsync({
                  commentId,
                  content,
                });
              }}
              onDeleteComment={async (commentId) => {
                await commentMutations.deleteComment.mutateAsync(commentId);
              }}
            />
          )}

          {activeTab === "activity" && (
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Activity Timeline</CardTitle>
                  <CardDescription>
                    Chronological mock activity audit for {task.key}.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {task.activities.length === 0 ? (
                    <EmptyState
                      icon={<Clock className="h-5 w-5" />}
                      title="No activity recorded"
                      description="Status updates, assignee changes, and comments appear here."
                    />
                  ) : (
                    <ol className="space-y-4">
                      {task.activities.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-start justify-between gap-4 border-b border-surface-border pb-3 last:border-b-0 last:pb-0"
                        >
                          <div>
                            <p className="text-sm font-medium text-ink-primary">
                              {item.action} ·{" "}
                              <span className="font-normal text-ink-secondary">
                                {item.actorName}
                              </span>
                            </p>
                            <p className="mt-0.5 text-xs text-ink-secondary">
                              {item.detail}
                            </p>
                          </div>
                          <span className="shrink-0 text-xs text-ink-muted">
                            {item.timestamp}
                          </span>
                        </li>
                      ))}
                    </ol>
                  )}
                </CardContent>
              </Card>

              <EntityAuditTimeline
                entityType="TASK"
                entityId={task.id}
                title={`Audit Trail · ${task.key}`}
                description="Role-scoped task creation, assignment, and workflow transition events."
              />
            </div>
          )}

          {activeTab === "attachments" && (
            <EntityAttachmentsSection
              entityType="TASK"
              entityId={task.id}
              entityLabel={task.key}
            />
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        loading={deleteMutation.isPending}
        variant="danger"
        title="Delete task?"
        description={
          task
            ? `Remove ${task.key} (${task.title}) from local mock state?`
            : ""
        }
        confirmLabel="Delete task"
        onConfirm={() => void handleDelete()}
      />

      <ConfirmDialog
        open={Boolean(pendingTransition)}
        onClose={() => setPendingTransition(null)}
        loading={statusMutation.isPending}
        variant="warning"
        title="Confirm workflow transition"
        description={
          task && pendingTransition
            ? `Workflow "${pendingTransition.validation.workflow.name}" requires confirmation to move ${task.key} from "${pendingTransition.validation.fromStage?.name ?? task.status}" to "${pendingTransition.validation.toStage?.name ?? pendingTransition.nextStatus}".`
            : ""
        }
        confirmLabel="Confirm transition"
        onConfirm={() => {
          if (!pendingTransition) return;
          const { nextStatus } = pendingTransition;
          setPendingTransition(null);
          void executeStatusMutation(nextStatus);
        }}
      />
    </DashboardLayout>
  );
}
