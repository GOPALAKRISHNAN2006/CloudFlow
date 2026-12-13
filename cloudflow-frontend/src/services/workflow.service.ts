import { apiClient, parseApiError } from "@/api/client";
import {
  mockAssignProjectWorkflow,
  mockCreateWorkflow,
  mockGetEffectiveProjectWorkflow,
  mockGetWorkflowById,
  mockListWorkflows,
  mockSetDefaultWorkflow,
  mockSetWorkflowActive,
  mockUpdateWorkflow,
  mockValidateTaskTransition,
} from "@/mocks/workflowMock";
import type { APIResponse } from "@/types/api";
import type { PaginatedResult } from "@/types/organization.types";
import type { Task, TaskStatus } from "@/types/task.types";
import type {
  AssignProjectWorkflowPayload,
  CreateWorkflowPayload,
  EffectiveWorkflowResult,
  TransitionValidationResult,
  UpdateWorkflowPayload,
  Workflow,
  WorkflowActorContext,
  WorkflowListParams,
} from "@/types/workflow.types";

// FastAPI currently exposes only /api/v1/health/live; keep mock mode explicit.
export const WORKFLOW_DATA_MODE: "mock" | "api" = "mock";

export const WORKFLOW_ENDPOINTS = {
  list: "/workflows",
  detail: (id: number) => `/workflows/${id}`,
  status: (id: number) => `/workflows/${id}/status`,
  setDefault: (id: number) => `/workflows/${id}/default`,
  projectWorkflow: (projectId: number) => `/projects/${projectId}/workflow`,
  validateTransition: (taskId: number) =>
    `/tasks/${taskId}/validate-transition`,
} as const;

export const workflowService = {
  async listWorkflows(
    params: WorkflowListParams,
    actor: WorkflowActorContext
  ): Promise<PaginatedResult<Workflow>> {
    if (WORKFLOW_DATA_MODE === "mock") {
      return mockListWorkflows(params, actor);
    }
    try {
      const response = await apiClient.get<
        APIResponse<PaginatedResult<Workflow>>
      >(WORKFLOW_ENDPOINTS.list, { params });
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async getWorkflow(
    id: number,
    actor: WorkflowActorContext
  ): Promise<Workflow> {
    if (WORKFLOW_DATA_MODE === "mock") {
      return mockGetWorkflowById(id, actor);
    }
    try {
      const response = await apiClient.get<APIResponse<Workflow>>(
        WORKFLOW_ENDPOINTS.detail(id)
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async createWorkflow(
    payload: CreateWorkflowPayload,
    actor: WorkflowActorContext
  ): Promise<Workflow> {
    if (WORKFLOW_DATA_MODE === "mock") {
      return mockCreateWorkflow(payload, actor);
    }
    try {
      const response = await apiClient.post<APIResponse<Workflow>>(
        WORKFLOW_ENDPOINTS.list,
        payload
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async updateWorkflow(
    id: number,
    payload: UpdateWorkflowPayload,
    actor: WorkflowActorContext
  ): Promise<Workflow> {
    if (WORKFLOW_DATA_MODE === "mock") {
      return mockUpdateWorkflow(id, payload, actor);
    }
    try {
      const response = await apiClient.patch<APIResponse<Workflow>>(
        WORKFLOW_ENDPOINTS.detail(id),
        payload
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async setWorkflowActive(
    id: number,
    isActive: boolean,
    actor: WorkflowActorContext
  ): Promise<Workflow> {
    if (WORKFLOW_DATA_MODE === "mock") {
      return mockSetWorkflowActive(id, isActive, actor);
    }
    try {
      const response = await apiClient.patch<APIResponse<Workflow>>(
        WORKFLOW_ENDPOINTS.status(id),
        { is_active: isActive }
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async setDefaultWorkflow(
    id: number,
    actor: WorkflowActorContext
  ): Promise<Workflow> {
    if (WORKFLOW_DATA_MODE === "mock") {
      return mockSetDefaultWorkflow(id, actor);
    }
    try {
      const response = await apiClient.post<APIResponse<Workflow>>(
        WORKFLOW_ENDPOINTS.setDefault(id)
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async assignProjectWorkflow(
    payload: AssignProjectWorkflowPayload,
    actor: WorkflowActorContext
  ): Promise<EffectiveWorkflowResult> {
    if (WORKFLOW_DATA_MODE === "mock") {
      return mockAssignProjectWorkflow(
        payload.projectId,
        payload.workflowId,
        actor
      );
    }
    try {
      const response = await apiClient.put<APIResponse<EffectiveWorkflowResult>>(
        WORKFLOW_ENDPOINTS.projectWorkflow(payload.projectId),
        { workflow_id: payload.workflowId }
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async getEffectiveProjectWorkflow(
    projectId: number,
    actor: WorkflowActorContext
  ): Promise<EffectiveWorkflowResult> {
    if (WORKFLOW_DATA_MODE === "mock") {
      return mockGetEffectiveProjectWorkflow(projectId, actor);
    }
    try {
      const response = await apiClient.get<APIResponse<EffectiveWorkflowResult>>(
        WORKFLOW_ENDPOINTS.projectWorkflow(projectId)
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async validateTransition(
    task: Task,
    targetStatus: TaskStatus,
    actor: WorkflowActorContext
  ): Promise<TransitionValidationResult> {
    if (WORKFLOW_DATA_MODE === "mock") {
      return mockValidateTaskTransition(task, targetStatus, actor);
    }
    try {
      const response = await apiClient.post<
        APIResponse<TransitionValidationResult>
      >(WORKFLOW_ENDPOINTS.validateTransition(task.id), {
        target_status: targetStatus,
      });
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },
};
