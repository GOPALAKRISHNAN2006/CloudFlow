import { apiClient, parseApiError } from "@/api/client";
import {
  mockAddProjectMember,
  mockCreateProject,
  mockGetProjectById,
  mockListProjects,
  mockRemoveProjectMember,
  mockUpdateProject,
  mockUpdateProjectStatus,
} from "@/mocks/projectMock";
import type { APIResponse } from "@/types/api";
import type { PaginatedResult } from "@/types/organization.types";
import type {
  AddProjectMemberPayload,
  CreateProjectPayload,
  Project,
  ProjectActorContext,
  ProjectListParams,
  ProjectStatus,
  UpdateProjectPayload,
} from "@/types/project.types";

// FastAPI currently exposes only /api/v1/health/live; keep mock mode explicit.
export const PROJECT_DATA_MODE: "mock" | "api" = "mock";

export const PROJECT_ENDPOINTS = {
  list: "/projects",
  detail: (id: number) => `/projects/${id}`,
  status: (id: number) => `/projects/${id}/status`,
  members: (id: number) => `/projects/${id}/members`,
  member: (projectId: number, userId: number) =>
    `/projects/${projectId}/members/${userId}`,
} as const;

export const projectService = {
  async listProjects(
    params: ProjectListParams,
    actor: ProjectActorContext
  ): Promise<PaginatedResult<Project>> {
    if (PROJECT_DATA_MODE === "mock") {
      return mockListProjects(params, actor);
    }

    try {
      const response = await apiClient.get<
        APIResponse<PaginatedResult<Project>>
      >(PROJECT_ENDPOINTS.list, { params });
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async getProject(id: number, actor: ProjectActorContext): Promise<Project> {
    if (PROJECT_DATA_MODE === "mock") {
      return mockGetProjectById(id, actor);
    }

    try {
      const response = await apiClient.get<APIResponse<Project>>(
        PROJECT_ENDPOINTS.detail(id)
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async createProject(
    payload: CreateProjectPayload,
    actor: ProjectActorContext
  ): Promise<Project> {
    if (PROJECT_DATA_MODE === "mock") {
      return mockCreateProject(payload, actor);
    }

    try {
      const response = await apiClient.post<APIResponse<Project>>(
        PROJECT_ENDPOINTS.list,
        payload
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async updateProject(
    id: number,
    payload: UpdateProjectPayload,
    actor: ProjectActorContext
  ): Promise<Project> {
    if (PROJECT_DATA_MODE === "mock") {
      return mockUpdateProject(id, payload, actor);
    }

    try {
      const response = await apiClient.patch<APIResponse<Project>>(
        PROJECT_ENDPOINTS.detail(id),
        payload
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async updateProjectStatus(
    id: number,
    status: ProjectStatus,
    actor: ProjectActorContext
  ): Promise<Project> {
    if (PROJECT_DATA_MODE === "mock") {
      return mockUpdateProjectStatus(id, status, actor);
    }

    try {
      const response = await apiClient.patch<APIResponse<Project>>(
        PROJECT_ENDPOINTS.status(id),
        { status }
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async addProjectMember(
    projectId: number,
    payload: AddProjectMemberPayload,
    actor: ProjectActorContext
  ): Promise<Project> {
    if (PROJECT_DATA_MODE === "mock") {
      return mockAddProjectMember(projectId, payload, actor);
    }

    try {
      const response = await apiClient.post<APIResponse<Project>>(
        PROJECT_ENDPOINTS.members(projectId),
        payload
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async removeProjectMember(
    projectId: number,
    userId: number,
    actor: ProjectActorContext
  ): Promise<Project> {
    if (PROJECT_DATA_MODE === "mock") {
      return mockRemoveProjectMember(projectId, userId, actor);
    }

    try {
      const response = await apiClient.delete<APIResponse<Project>>(
        PROJECT_ENDPOINTS.member(projectId, userId)
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },
};
