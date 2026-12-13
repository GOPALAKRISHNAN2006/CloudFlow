import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/hooks/useAuth";
import { projectKeys } from "@/hooks/useProjects";
import { taskService } from "@/services/task.service";
import type {
  CreateTaskPayload,
  TaskActorContext,
  TaskListParams,
  TaskStatus,
  UpdateTaskPayload,
} from "@/types/task.types";

export const taskKeys = {
  all: ["tasks"] as const,
  list: (actor: TaskActorContext, params: TaskListParams) =>
    [
      "tasks",
      "list",
      actor.role,
      actor.organizationId,
      actor.userId,
      params,
    ] as const,
  detail: (taskId: number, actor: TaskActorContext) =>
    [
      "tasks",
      "detail",
      taskId,
      actor.role,
      actor.organizationId,
      actor.userId,
    ] as const,
};

export function useTaskActor(): TaskActorContext {
  const { user, role, organization } = useAuth();
  return {
    userId: user?.id ?? null,
    role,
    organizationId: organization.id,
    fullName: user?.full_name ?? null,
  };
}

export function useTasksList(params: TaskListParams) {
  const actor = useTaskActor();
  return useQuery({
    queryKey: taskKeys.list(actor, params),
    queryFn: () => taskService.listTasks(params, actor),
  });
}

export function useTaskDetails(taskId: number) {
  const actor = useTaskActor();
  return useQuery({
    queryKey: taskKeys.detail(taskId, actor),
    queryFn: () => taskService.getTask(taskId, actor),
    enabled: Number.isFinite(taskId) && taskId > 0,
  });
}

export function useCreateTask() {
  const actor = useTaskActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateTaskPayload) =>
      taskService.createTask(payload, actor),
    onSuccess: (created) => {
      queryClient.setQueryData(taskKeys.detail(created.id, actor), created);
      void queryClient.invalidateQueries({ queryKey: taskKeys.all });
      void queryClient.invalidateQueries({ queryKey: projectKeys.all });
    },
  });
}

export function useUpdateTask(taskId: number) {
  const actor = useTaskActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateTaskPayload) =>
      taskService.updateTask(taskId, payload, actor),
    onSuccess: (updated) => {
      queryClient.setQueryData(taskKeys.detail(taskId, actor), updated);
      void queryClient.invalidateQueries({ queryKey: taskKeys.all });
      void queryClient.invalidateQueries({ queryKey: projectKeys.all });
    },
  });
}

export function useUpdateTaskStatus(taskId?: number) {
  const actor = useTaskActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: TaskStatus }) =>
      taskService.updateTaskStatus(id, status, actor),
    onSuccess: (updated) => {
      queryClient.setQueryData(
        taskKeys.detail(taskId ?? updated.id, actor),
        updated
      );
      void queryClient.invalidateQueries({ queryKey: taskKeys.all });
      void queryClient.invalidateQueries({ queryKey: projectKeys.all });
    },
  });
}

export function useDeleteTask() {
  const actor = useTaskActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => taskService.deleteTask(id, actor),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: taskKeys.all });
      void queryClient.invalidateQueries({ queryKey: projectKeys.all });
    },
  });
}

export function useTaskSubtaskMutations(taskId: number) {
  const actor = useTaskActor();
  const queryClient = useQueryClient();
  const sync = (updated: Awaited<ReturnType<typeof taskService.getTask>>) => {
    queryClient.setQueryData(taskKeys.detail(taskId, actor), updated);
    void queryClient.invalidateQueries({ queryKey: taskKeys.all });
    void queryClient.invalidateQueries({ queryKey: projectKeys.all });
  };

  const addSubtask = useMutation({
    mutationFn: (title: string) => taskService.addSubtask(taskId, title, actor),
    onSuccess: sync,
  });

  const updateSubtask = useMutation({
    mutationFn: ({
      subtaskId,
      patch,
    }: {
      subtaskId: number;
      patch: { title?: string; completed?: boolean };
    }) => taskService.updateSubtask(taskId, subtaskId, patch, actor),
    onSuccess: sync,
  });

  const deleteSubtask = useMutation({
    mutationFn: (subtaskId: number) =>
      taskService.deleteSubtask(taskId, subtaskId, actor),
    onSuccess: sync,
  });

  const addChecklistItem = useMutation({
    mutationFn: (label: string) =>
      taskService.addChecklistItem(taskId, label, actor),
    onSuccess: sync,
  });

  const toggleChecklistItem = useMutation({
    mutationFn: (itemId: string) =>
      taskService.toggleChecklistItem(taskId, itemId, actor),
    onSuccess: sync,
  });

  return {
    addSubtask,
    updateSubtask,
    deleteSubtask,
    addChecklistItem,
    toggleChecklistItem,
  };
}

export function useTaskCommentMutations(taskId: number) {
  const actor = useTaskActor();
  const queryClient = useQueryClient();
  const sync = (updated: Awaited<ReturnType<typeof taskService.getTask>>) => {
    queryClient.setQueryData(taskKeys.detail(taskId, actor), updated);
    void queryClient.invalidateQueries({ queryKey: taskKeys.all });
  };

  const addComment = useMutation({
    mutationFn: (content: string) =>
      taskService.addComment(taskId, content, actor),
    onSuccess: sync,
  });

  const updateComment = useMutation({
    mutationFn: ({ commentId, content }: { commentId: string; content: string }) =>
      taskService.updateComment(taskId, commentId, content, actor),
    onSuccess: sync,
  });

  const deleteComment = useMutation({
    mutationFn: (commentId: string) =>
      taskService.deleteComment(taskId, commentId, actor),
    onSuccess: sync,
  });

  return { addComment, updateComment, deleteComment };
}
