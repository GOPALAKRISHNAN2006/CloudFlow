import { apiClient, parseApiError } from "@/api/client";
import {
  mockExportAuditLogs,
  mockGetAuditLogById,
  mockGetAuditLogsByActor,
  mockGetAuditLogsByEntity,
  mockGetAuditMetrics,
  mockListAuditLogs,
} from "@/mocks/auditMock";
import type { APIResponse } from "@/types/api";
import type {
  AuditActorContext,
  AuditEntityType,
  AuditListParams,
  AuditLog,
  AuditMetrics,
} from "@/types/audit.types";
import type { PaginatedResult } from "@/types/organization.types";

// FastAPI currently exposes only /api/v1/health/live; keep mock mode explicit.
export const AUDIT_DATA_MODE: "mock" | "api" = "mock";

export const AUDIT_ENDPOINTS = {
  list: "/audit-logs",
  detail: (id: string) => `/audit-logs/${id}`,
  entity: (entityType: AuditEntityType, entityId: string | number) =>
    `/audit-logs/entity/${entityType}/${entityId}`,
  actor: (userId: number) => `/audit-logs/actor/${userId}`,
  metrics: "/audit-logs/metrics",
  export: "/audit-logs/export",
} as const;

export const auditService = {
  async listAuditLogs(
    params: AuditListParams,
    actor: AuditActorContext
  ): Promise<PaginatedResult<AuditLog>> {
    if (AUDIT_DATA_MODE === "mock") {
      return mockListAuditLogs(params, actor);
    }
    try {
      const response = await apiClient.get<APIResponse<PaginatedResult<AuditLog>>>(
        AUDIT_ENDPOINTS.list,
        { params }
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async searchAuditLogs(
    search: string,
    params: AuditListParams,
    actor: AuditActorContext
  ): Promise<PaginatedResult<AuditLog>> {
    return this.listAuditLogs({ ...params, search }, actor);
  },

  async getAuditLogById(
    id: string,
    actor: AuditActorContext
  ): Promise<AuditLog> {
    if (AUDIT_DATA_MODE === "mock") {
      return mockGetAuditLogById(id, actor);
    }
    try {
      const response = await apiClient.get<APIResponse<AuditLog>>(
        AUDIT_ENDPOINTS.detail(id)
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async getAuditLogsByEntity(
    entityType: AuditEntityType,
    entityId: string | number,
    actor: AuditActorContext
  ): Promise<AuditLog[]> {
    if (AUDIT_DATA_MODE === "mock") {
      return mockGetAuditLogsByEntity(entityType, entityId, actor);
    }
    try {
      const response = await apiClient.get<APIResponse<AuditLog[]>>(
        AUDIT_ENDPOINTS.entity(entityType, entityId)
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async getAuditLogsByActor(
    userId: number,
    actor: AuditActorContext
  ): Promise<AuditLog[]> {
    if (AUDIT_DATA_MODE === "mock") {
      return mockGetAuditLogsByActor(userId, actor);
    }
    try {
      const response = await apiClient.get<APIResponse<AuditLog[]>>(
        AUDIT_ENDPOINTS.actor(userId)
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async getAuditMetrics(actor: AuditActorContext): Promise<AuditMetrics> {
    if (AUDIT_DATA_MODE === "mock") {
      return mockGetAuditMetrics(actor);
    }
    try {
      const response = await apiClient.get<APIResponse<AuditMetrics>>(
        AUDIT_ENDPOINTS.metrics
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async exportAuditLogs(
    params: AuditListParams,
    actor: AuditActorContext
  ): Promise<{ filename: string; rowCount: number; csvContent: string; title: string }> {
    if (AUDIT_DATA_MODE === "mock") {
      return mockExportAuditLogs(params, actor);
    }
    try {
      const response = await apiClient.get<
        APIResponse<{
          filename: string;
          rowCount: number;
          csvContent: string;
          title: string;
        }>
      >(AUDIT_ENDPOINTS.export, { params });
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },
};
