import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckSquare,
  Kanban,
  Plus,
  RefreshCw,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Pagination,
  Skeleton,
} from "@/components/common";
import { PageHeader } from "@/components/layout";
import { TaskCard } from "@/components/tasks/TaskCard";
import { TaskFilters } from "@/components/tasks/TaskFilters";
import { TaskTable } from "@/components/tasks/TaskTable";
import { useAuth } from "@/hooks/useAuth";
import { useProjectsList } from "@/hooks/useProjects";
import {
  useDeleteTask,
  useTaskActor,
  useTasksList,
} from "@/hooks/useTasks";
import { useToast } from "@/hooks/useToast";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import {
  canCreateTask,
  canDeleteTask,
  canEditTask,
} from "@/mocks/taskMock";
import { TASK_DATA_MODE } from "@/services/task.service";
import { userService } from "@/services/user.service";
import { ROLES } from "@/types/roles";
import type {
  SortDirection,
  Task,
  TaskPriority,
  TaskSortField,
  TaskStatus,
  TaskType,
} from "@/types/task.types";

const PAGE_SIZE = 5;

export function TasksPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { role, organization, user } = useAuth();
  const actor = useTaskActor();
  const { showToast } = useToast();

  const canCreate = canCreateTask(actor);
  const initialViewMine = searchParams.get("view") === "mine";

  useEffect(() => {
    if (searchParams.get("create") === "true" && canCreate) {
      navigate("/tasks/new", { replace: true });
    }
  }, [canCreate, navigate, searchParams]);

  const [search, setSearch] = useState("");
  const [projectId, setProjectId] = useState<number | "all">("all");
  const [status, setStatus] = useState<TaskStatus | "all">("all");
  const [priority, setPriority] = useState<TaskPriority | "all">("all");
  const [taskType, setTaskType] = useState<TaskType | "all">("all");
  const [assigneeId, setAssigneeId] = useState<number | "all">(
    initialViewMine && user?.id ? user.id : "all"
  );
  const [dueBefore, setDueBefore] = useState("");
  const [sortBy, setSortBy] = useState<TaskSortField>("createdAt");
  const [sortOrder, setSortOrder] = useState<SortDirection>("desc");
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);

  const tasksQuery = useTasksList({
    search,
    projectId,
    status,
    priority,
    taskType,
    assigneeId,
    dueBefore,
    sortBy,
    sortOrder,
    page,
    pageSize: PAGE_SIZE,
  });

  const projectsQuery = useProjectsList({ pageSize: 50 });

  const usersQuery = useQuery({
    queryKey: ["users", "task-filters", role, organization.id],
    queryFn: () =>
      userService.listUsers(
        { pageSize: 50 },
        { role, organizationId: organization.id }
      ),
  });

  const deleteMutation = useDeleteTask();

  const hasActiveFilters =
    search.trim().length > 0 ||
    projectId !== "all" ||
    status !== "all" ||
    priority !== "all" ||
    taskType !== "all" ||
    assigneeId !== "all" ||
    dueBefore.length > 0;

  const resetFilters = () => {
    setSearch("");
    setProjectId("all");
    setStatus("all");
    setPriority("all");
    setTaskType("all");
    setAssigneeId("all");
    setDueBefore("");
    setSortBy("createdAt");
    setSortOrder("desc");
    setPage(1);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      showToast({
        title: "Task deleted",
        description: `${deleteTarget.key} removed (local mock state).`,
        variant: "info",
      });
      setDeleteTarget(null);
    } catch (error) {
      showToast({
        title: "Delete failed",
        description:
          error instanceof Error ? error.message : "Could not delete task.",
        variant: "danger",
      });
      setDeleteTarget(null);
    }
  };

  const items = tasksQuery.data?.items ?? [];

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: "Dashboard", href: "/dashboard" },
        { label: "Tasks" },
      ]}
    >
      <div className="space-y-6">
        <PageHeader
          title="Tasks"
          description={
            role === ROLES.SUPER_ADMIN
              ? "Read-only platform visibility across project tasks."
              : role === ROLES.EMPLOYEE
                ? "Tasks assigned to you or inside your authorized projects."
                : "Track, prioritize, assign, and transition engineering tasks."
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
                leftIcon={<Kanban className="h-4 w-4" />}
                onClick={() => navigate("/tasks/board")}
              >
                Kanban Board
              </Button>
              {canCreate && (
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

        <TaskFilters
          search={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          projectId={projectId}
          onProjectChange={(val) => {
            setProjectId(val);
            setPage(1);
          }}
          status={status}
          onStatusChange={(val) => {
            setStatus(val);
            setPage(1);
          }}
          priority={priority}
          onPriorityChange={(val) => {
            setPriority(val);
            setPage(1);
          }}
          taskType={taskType}
          onTaskTypeChange={(val) => {
            setTaskType(val);
            setPage(1);
          }}
          assigneeId={assigneeId}
          onAssigneeChange={(val) => {
            setAssigneeId(val);
            setPage(1);
          }}
          dueBefore={dueBefore}
          onDueBeforeChange={(val) => {
            setDueBefore(val);
            setPage(1);
          }}
          sortBy={sortBy}
          onSortByChange={(val) => {
            setSortBy(val);
            setPage(1);
          }}
          sortOrder={sortOrder}
          onSortOrderToggle={() => {
            setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
            setPage(1);
          }}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          projects={projectsQuery.data?.items ?? []}
          users={usersQuery.data?.items ?? []}
          hasActiveFilters={hasActiveFilters}
          onReset={resetFilters}
        />

        {tasksQuery.isError ? (
          <Card className="p-8 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-status-danger-bg text-status-danger-text">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-3 text-base font-semibold text-ink-primary">
              Failed to load tasks
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              {tasksQuery.error instanceof Error
                ? tasksQuery.error.message
                : "An unexpected error occurred while fetching tasks."}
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
        ) : viewMode === "grid" && tasksQuery.isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <Card key={`task-skel-${idx}`} className="p-5 space-y-3">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-12 w-full" />
              </Card>
            ))}
          </div>
        ) : !tasksQuery.isLoading && items.length === 0 ? (
          <EmptyState
            icon={<CheckSquare className="h-6 w-6" />}
            title={hasActiveFilters ? "No matching tasks" : "No tasks found"}
            description={
              hasActiveFilters
                ? "Try adjusting or resetting your task filters."
                : canCreate
                  ? "Create your first task inside an authorized project."
                  : "No tasks are currently assigned in your authorized scope."
            }
            actionLabel={
              hasActiveFilters
                ? "Reset filters"
                : canCreate
                  ? "Create task"
                  : undefined
            }
            onAction={
              hasActiveFilters ? resetFilters : () => navigate("/tasks/new")
            }
          />
        ) : viewMode === "table" ? (
          <TaskTable
            tasks={items}
            loading={tasksQuery.isLoading}
            canEditTask={(task) => canEditTask(task, actor)}
            canDeleteTask={(task) => canDeleteTask(task, actor)}
            onRequestDelete={setDeleteTarget}
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {items.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                canEdit={canEditTask(task, actor)}
              />
            ))}
          </div>
        )}

        {tasksQuery.data && tasksQuery.data.total > 0 && (
          <Pagination
            currentPage={tasksQuery.data.page}
            totalPages={tasksQuery.data.totalPages}
            totalItems={tasksQuery.data.total}
            pageSize={tasksQuery.data.pageSize}
            onPageChange={setPage}
          />
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        loading={deleteMutation.isPending}
        variant="danger"
        title="Delete task?"
        description={
          deleteTarget
            ? `Delete ${deleteTarget.key} (${deleteTarget.title}) from local mock state?`
            : ""
        }
        confirmLabel="Delete task"
        onConfirm={() => void handleConfirmDelete()}
      />
    </DashboardLayout>
  );
}
