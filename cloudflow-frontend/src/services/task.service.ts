import { apiClient, parseApiError } from "@/api/client";
import {
  mockAddChecklistItem,
  mockAddSubtask,
  mockAddTaskComment,
  mockCreateTask,
  mockDeleteSubtask,
  mockDeleteTask,
  mockDeleteTaskComment,
  mockGetTaskById,
  mockListTasks,
  mockToggleChecklistItem,
  mockUpdateSubtask,
  mockUpdateTask,
  mockUpdateTaskComment,
  mockUpdateTaskStatus,
} from "@/mocks/taskMock";
import type { APIResponse } from "@/types/api";
import type { PaginatedResult } from "@/types/organization.types";
import type {
  CreateTaskPayload,
  Task,
  TaskActorContext,
  TaskListParams,
  TaskStatus,
  UpdateTaskPayload,
} from "@/types/task.types";

// FastAPI currently exposes only /api/v1/health/live; keep mock mode explicit.
export const TASK_DATA_MODE: "mock" | "api" = "mock";

export const TASK_ENDPOINTS = {
  list: "/tasks",
  detail: (id: number) => `/tasks/${id}`,
  status: (id: number) => `/tasks/${id}/status`,
  subtasks: (taskId: number) => `/tasks/${taskId}/subtasks`,
  subtask: (taskId: number, subtaskId: number) =>
    `/tasks/${taskId}/subtasks/${subtaskId}`,
  checklist: (taskId: number) => `/tasks/${taskId}/checklist`,
  checklistItem: (taskId: number, itemId: string) =>
    `/tasks/${taskId}/checklist/${itemId}`,
  comments: (taskId: number) => `/tasks/${taskId}/comments`,
  comment: (taskId: number, commentId: string) =>
    `/tasks/${taskId}/comments/${commentId}`,
} as const;

export const taskService = {
  async listTasks(
    params: TaskListParams,
    actor: TaskActorContext
  ): Promise<PaginatedResult<Task>> {
    if (TASK_DATA_MODE === "mock") {
      return mockListTasks(params, actor);
    }
    try {
      const response = await apiClient.get<APIResponse<PaginatedResult<Task>>>(
        TASK_ENDPOINTS.list,
        { params }
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async getTask(id: number, actor: TaskActorContext): Promise<Task> {
    if (TASK_DATA_MODE === "mock") {
      return mockGetTaskById(id, actor);
    }
    try {
      const response = await apiClient.get<APIResponse<Task>>(
        TASK_ENDPOINTS.detail(id)
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async createTask(
    payload: CreateTaskPayload,
    actor: TaskActorContext
  ): Promise<Task> {
    if (TASK_DATA_MODE === "mock") {
      return mockCreateTask(payload, actor);
    }
    try {
      const response = await apiClient.post<APIResponse<Task>>(
        TASK_ENDPOINTS.list,
        payload
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async updateTask(
    id: number,
    payload: UpdateTaskPayload,
    actor: TaskActorContext
  ): Promise<Task> {
    if (TASK_DATA_MODE === "mock") {
      return mockUpdateTask(id, payload, actor);
    }
    try {
      const response = await apiClient.patch<APIResponse<Task>>(
        TASK_ENDPOINTS.detail(id),
        payload
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async updateTaskStatus(
    id: number,
    status: TaskStatus,
    actor: TaskActorContext
  ): Promise<Task> {
    if (TASK_DATA_MODE === "mock") {
      return mockUpdateTaskStatus(id, status, actor);
    }
    try {
      const response = await apiClient.patch<APIResponse<Task>>(
        TASK_ENDPOINTS.status(id),
        { status }
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async deleteTask(id: number, actor: TaskActorContext): Promise<void> {
    if (TASK_DATA_MODE === "mock") {
      mockDeleteTask(id, actor);
      return;
    }
    try {
      await apiClient.delete(TASK_ENDPOINTS.detail(id));
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async addSubtask(
    taskId: number,
    title: string,
    actor: TaskActorContext,
    parentTaskId?: number
  ): Promise<Task> {
    if (TASK_DATA_MODE === "mock") {
      return mockAddSubtask(taskId, title, actor, parentTaskId);
    }
    try {
      const response = await apiClient.post<APIResponse<Task>>(
        TASK_ENDPOINTS.subtasks(taskId),
        { title, parent_task_id: parentTaskId ?? taskId }
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async updateSubtask(
    taskId: number,
    subtaskId: number,
    patch: { title?: string; completed?: boolean },
    actor: TaskActorContext
  ): Promise<Task> {
    if (TASK_DATA_MODE === "mock") {
      return mockUpdateSubtask(taskId, subtaskId, patch, actor);
    }
    try {
      const response = await apiClient.patch<APIResponse<Task>>(
        TASK_ENDPOINTS.subtask(taskId, subtaskId),
        patch
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async deleteSubtask(
    taskId: number,
    subtaskId: number,
    actor: TaskActorContext
  ): Promise<Task> {
    if (TASK_DATA_MODE === "mock") {
      return mockDeleteSubtask(taskId, subtaskId, actor);
    }
    try {
      const response = await apiClient.delete<APIResponse<Task>>(
        TASK_ENDPOINTS.subtask(taskId, subtaskId)
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async addChecklistItem(
    taskId: number,
    label: string,
    actor: TaskActorContext
  ): Promise<Task> {
    if (TASK_DATA_MODE === "mock") {
      return mockAddChecklistItem(taskId, label, actor);
    }
    try {
      const response = await apiClient.post<APIResponse<Task>>(
        TASK_ENDPOINTS.checklist(taskId),
        { label }
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async toggleChecklistItem(
    taskId: number,
    itemId: string,
    actor: TaskActorContext
  ): Promise<Task> {
    if (TASK_DATA_MODE === "mock") {
      return mockToggleChecklistItem(taskId, itemId, actor);
    }
    try {
      const response = await apiClient.patch<APIResponse<Task>>(
        TASK_ENDPOINTS.checklistItem(taskId, itemId)
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async addComment(
    taskId: number,
    content: string,
    actor: TaskActorContext
  ): Promise<Task> {
    if (TASK_DATA_MODE === "mock") {
      return mockAddTaskComment(taskId, content, actor);
    }
    try {
      const response = await apiClient.post<APIResponse<Task>>(
        TASK_ENDPOINTS.comments(taskId),
        { content }
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async updateComment(
    taskId: number,
    commentId: string,
    content: string,
    actor: TaskActorContext
  ): Promise<Task> {
    if (TASK_DATA_MODE === "mock") {
      return mockUpdateTaskComment(taskId, commentId, content, actor);
    }
    try {
      const response = await apiClient.patch<APIResponse<Task>>(
        TASK_ENDPOINTS.comment(taskId, commentId),
        { content }
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async deleteComment(
    taskId: number,
    commentId: string,
    actor: TaskActorContext
  ): Promise<Task> {
    if (TASK_DATA_MODE === "mock") {
      return mockDeleteTaskComment(taskId, commentId, actor);
    }
    try {
      const response = await apiClient.delete<APIResponse<Task>>(
        TASK_ENDPOINTS.comment(taskId, commentId)
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },
};
