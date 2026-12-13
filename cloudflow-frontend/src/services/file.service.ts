import { apiClient, parseApiError } from "@/api/client";
import {
  mockChangeFileVisibility,
  mockDeleteFile,
  mockGetFileById,
  mockGetStorageMetrics,
  mockListFiles,
  mockRenameFile,
  mockUpdateFile,
  mockUploadFileMetadata,
} from "@/mocks/fileMock";
import type { APIResponse } from "@/types/api";
import type {
  FileActorContext,
  FileListParams,
  FileMetrics,
  FileUpdatePayload,
  FileUploadPayload,
  FileVisibility,
  ManagedFile,
} from "@/types/file.types";
import type { PaginatedResult } from "@/types/organization.types";

export const FILE_DATA_MODE: "mock" | "api" = "mock";

export const FILE_ENDPOINTS = {
  list: "/files",
  detail: (id: string) => `/files/${id}`,
  rename: (id: string) => `/files/${id}/rename`,
  visibility: (id: string) => `/files/${id}/visibility`,
  metrics: "/files/metrics",
  byProject: (projectId: number) => `/projects/${projectId}/files`,
  byTask: (taskId: number) => `/tasks/${taskId}/files`,
  byIncident: (incidentId: number) => `/incidents/${incidentId}/files`,
} as const;

export const fileService = {
  async listFiles(
    params: FileListParams,
    actor: FileActorContext
  ): Promise<PaginatedResult<ManagedFile>> {
    if (FILE_DATA_MODE === "mock") {
      return mockListFiles(params, actor);
    }
    try {
      const response = await apiClient.get<
        APIResponse<PaginatedResult<ManagedFile>>
      >(FILE_ENDPOINTS.list, { params });
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async getFileById(
    id: string,
    actor: FileActorContext
  ): Promise<ManagedFile> {
    if (FILE_DATA_MODE === "mock") {
      return mockGetFileById(id, actor);
    }
    try {
      const response = await apiClient.get<APIResponse<ManagedFile>>(
        FILE_ENDPOINTS.detail(id)
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async uploadFileMetadata(
    payload: FileUploadPayload,
    actor: FileActorContext
  ): Promise<ManagedFile> {
    if (FILE_DATA_MODE === "mock") {
      return mockUploadFileMetadata(payload, actor);
    }
    try {
      const response = await apiClient.post<APIResponse<ManagedFile>>(
        FILE_ENDPOINTS.list,
        payload
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async renameFile(
    id: string,
    displayName: string,
    actor: FileActorContext
  ): Promise<ManagedFile> {
    if (FILE_DATA_MODE === "mock") {
      return mockRenameFile(id, displayName, actor);
    }
    try {
      const response = await apiClient.patch<APIResponse<ManagedFile>>(
        FILE_ENDPOINTS.rename(id),
        { display_name: displayName }
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async updateFile(
    id: string,
    payload: FileUpdatePayload,
    actor: FileActorContext
  ): Promise<ManagedFile> {
    if (FILE_DATA_MODE === "mock") {
      return mockUpdateFile(id, payload, actor);
    }
    try {
      const response = await apiClient.patch<APIResponse<ManagedFile>>(
        FILE_ENDPOINTS.detail(id),
        payload
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async changeVisibility(
    id: string,
    visibility: FileVisibility,
    actor: FileActorContext
  ): Promise<ManagedFile> {
    if (FILE_DATA_MODE === "mock") {
      return mockChangeFileVisibility(id, visibility, actor);
    }
    try {
      const response = await apiClient.patch<APIResponse<ManagedFile>>(
        FILE_ENDPOINTS.visibility(id),
        { visibility }
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async deleteFile(
    id: string,
    actor: FileActorContext
  ): Promise<{ deletedId: string }> {
    if (FILE_DATA_MODE === "mock") {
      return mockDeleteFile(id, actor);
    }
    try {
      const response = await apiClient.delete<APIResponse<{ deletedId: string }>>(
        FILE_ENDPOINTS.detail(id)
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async getStorageMetrics(actor: FileActorContext): Promise<FileMetrics> {
    if (FILE_DATA_MODE === "mock") {
      return mockGetStorageMetrics(actor);
    }
    try {
      const response = await apiClient.get<APIResponse<FileMetrics>>(
        FILE_ENDPOINTS.metrics
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async getFilesByProject(
    projectId: number,
    actor: FileActorContext
  ): Promise<ManagedFile[]> {
    if (FILE_DATA_MODE === "mock") {
      return mockListFiles(
        { entityType: "PROJECT", entityId: projectId, pageSize: 50 },
        actor
      ).items;
    }
    try {
      const response = await apiClient.get<APIResponse<ManagedFile[]>>(
        FILE_ENDPOINTS.byProject(projectId)
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async getFilesByTask(
    taskId: number,
    actor: FileActorContext
  ): Promise<ManagedFile[]> {
    if (FILE_DATA_MODE === "mock") {
      return mockListFiles(
        { entityType: "TASK", entityId: taskId, pageSize: 50 },
        actor
      ).items;
    }
    try {
      const response = await apiClient.get<APIResponse<ManagedFile[]>>(
        FILE_ENDPOINTS.byTask(taskId)
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async getFilesByIncident(
    incidentId: number,
    actor: FileActorContext
  ): Promise<ManagedFile[]> {
    if (FILE_DATA_MODE === "mock") {
      return mockListFiles(
        { entityType: "INCIDENT", entityId: incidentId, pageSize: 50 },
        actor
      ).items;
    }
    try {
      const response = await apiClient.get<APIResponse<ManagedFile[]>>(
        FILE_ENDPOINTS.byIncident(incidentId)
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },
};
