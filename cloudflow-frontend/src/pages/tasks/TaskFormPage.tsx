import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";

import { Button, Card, LoadingIndicator } from "@/components/common";
import { PageHeader } from "@/components/layout";
import { TaskForm } from "@/components/tasks/TaskForm";
import { useAuth } from "@/hooks/useAuth";
import { useProjectActor, useProjectsList } from "@/hooks/useProjects";
import {
  useCreateTask,
  useTaskActor,
  useTaskDetails,
  useUpdateTask,
} from "@/hooks/useTasks";
import { useToast } from "@/hooks/useToast";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { canEditProject } from "@/mocks/projectMock";
import { canCreateTask, canEditTask } from "@/mocks/taskMock";
import type { TaskFormValues } from "@/schemas/task.schema";
import { teamService } from "@/services/team.service";
import { userService } from "@/services/user.service";

export function TaskFormPage() {
  const { taskId } = useParams();
  const [searchParams] = useSearchParams();
  const isEdit = Boolean(taskId);
  const numericId = Number(taskId);
  const navigate = useNavigate();
  const { role, organization } = useAuth();
  const actor = useTaskActor();
  const projectActor = useProjectActor();
  const { showToast } = useToast();

  const existingQuery = useTaskDetails(isEdit ? numericId : 0);
  const createMutation = useCreateTask();
  const updateMutation = useUpdateTask(numericId);

  const projectsQuery = useProjectsList({ pageSize: 50 });
  const targetOrgId = isEdit
    ? existingQuery.data?.organizationId ?? organization.id
    : organization.id;

  const teamsQuery = useQuery({
    queryKey: ["teams", "task-form", targetOrgId, role],
    queryFn: () =>
      teamService.listTeams(
        { organizationId: targetOrgId ?? "all", pageSize: 50 },
        { role, organizationId: targetOrgId }
      ),
    enabled: targetOrgId !== null,
  });

  const usersQuery = useQuery({
    queryKey: ["users", "task-form", targetOrgId, role],
    queryFn: () =>
      userService.listUsers(
        { organizationId: targetOrgId ?? "all", pageSize: 50 },
        { role, organizationId: targetOrgId }
      ),
    enabled: targetOrgId !== null,
  });

  const allProjects = projectsQuery.data?.items ?? [];
  const editableProjects = isEdit
    ? allProjects
    : allProjects.filter((p) => canEditProject(p, projectActor));

  const queryProjectId = Number(searchParams.get("projectId"));
  const defaultProjectId =
    Number.isFinite(queryProjectId) &&
    editableProjects.some((p) => p.id === queryProjectId)
      ? queryProjectId
      : editableProjects[0]?.id;

  const forbiddenOnCreate = !isEdit && !canCreateTask(actor);
  const forbiddenOnEdit =
    isEdit && existingQuery.data && !canEditTask(existingQuery.data, actor);

  const handleSubmit = async (values: TaskFormValues) => {
    if (isEdit) {
      const updated = await updateMutation.mutateAsync({
        title: values.title,
        description: values.description,
        assigneeId: values.assigneeId,
        reporterId: values.reporterId,
        teamId: values.teamId,
        priority: values.priority,
        taskType: values.taskType,
        status: values.status,
        startDate: values.startDate,
        dueDate: values.dueDate,
        estimatedHours: values.estimatedHours,
      });
      showToast({
        title: "Task updated",
        description: `${updated.key} · ${updated.title} saved (local mock state).`,
        variant: "success",
      });
      navigate(`/tasks/${updated.id}`);
      return;
    }

    const created = await createMutation.mutateAsync({
      title: values.title,
      key: values.key,
      description: values.description,
      projectId: values.projectId,
      assigneeId: values.assigneeId,
      reporterId: values.reporterId,
      teamId: values.teamId,
      priority: values.priority,
      taskType: values.taskType,
      status: values.status,
      startDate: values.startDate,
      dueDate: values.dueDate,
      estimatedHours: values.estimatedHours,
    });
    showToast({
      title: "Task created",
      description: `${created.key} · ${created.title} added (local mock state).`,
      variant: "success",
    });
    navigate(`/tasks/${created.id}`);
  };

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: "Tasks", href: "/tasks" },
        {
          label: isEdit ? existingQuery.data?.key ?? "Edit Task" : "New Task",
        },
      ]}
    >
      <div className="space-y-6">
        <PageHeader
          title={isEdit ? "Edit Task" : "Create Task"}
          description={
            isEdit
              ? "Update task assignment, schedule, effort, priority, or status."
              : "Create a scoped task linked to an accessible project, team, and project member."
          }
          actions={
            <Button
              variant="outline"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              onClick={() =>
                navigate(isEdit ? `/tasks/${numericId}` : "/tasks")
              }
            >
              Back
            </Button>
          }
        />

        {isEdit && existingQuery.isLoading ? (
          <LoadingIndicator label="Loading task..." fullHeight />
        ) : isEdit && (existingQuery.isError || !existingQuery.data) ? (
          <Card className="p-8 text-center">
            <h2 className="text-base font-semibold text-ink-primary">
              Task not found
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              {existingQuery.error instanceof Error
                ? existingQuery.error.message
                : "This task is unavailable or outside your organization scope."}
            </p>
            <Button
              className="mt-4"
              variant="outline"
              onClick={() => navigate("/tasks")}
            >
              Back to Tasks
            </Button>
          </Card>
        ) : forbiddenOnCreate || forbiddenOnEdit ? (
          <Card className="p-8 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-status-danger-bg text-status-danger-text">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-3 text-base font-semibold text-ink-primary">
              HTTP 403 · Access Denied
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              You do not have permission to{" "}
              {isEdit ? "edit this task" : "create tasks"}.
            </p>
            <Button
              className="mt-4"
              variant="outline"
              onClick={() => navigate("/tasks")}
            >
              Return to Tasks
            </Button>
          </Card>
        ) : (
          <TaskForm
            mode={isEdit ? "edit" : "create"}
            initialTask={existingQuery.data}
            defaultProjectId={defaultProjectId}
            defaultReporterId={actor.userId ?? undefined}
            projects={editableProjects}
            teams={teamsQuery.data?.items ?? []}
            organizationUsers={usersQuery.data?.items ?? []}
            submitting={createMutation.isPending || updateMutation.isPending}
            onSubmit={handleSubmit}
            onCancel={() =>
              navigate(isEdit ? `/tasks/${numericId}` : "/tasks")
            }
          />
        )}
      </div>
    </DashboardLayout>
  );
}
