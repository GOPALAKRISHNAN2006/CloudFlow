import { apiClient, parseApiError } from "@/api/client";
import {
  mockAddIncidentComment,
  mockAssignIncident,
  mockCreateIncident,
  mockGetIncidentActivity,
  mockGetIncidentById,
  mockGetIncidentComments,
  mockGetIncidentMetrics,
  mockListIncidents,
  mockReopenIncident,
  mockUpdateIncident,
  mockUpdateIncidentStatus,
} from "@/mocks/incidentMock";
import type { APIResponse } from "@/types/api";
import type {
  AssignIncidentPayload,
  CreateIncidentPayload,
  Incident,
  IncidentActivity,
  IncidentActorContext,
  IncidentComment,
  IncidentListParams,
  IncidentMetrics,
  UpdateIncidentPayload,
  UpdateIncidentStatusPayload,
} from "@/types/incident.types";
import type { PaginatedResult } from "@/types/organization.types";

// FastAPI currently exposes only /api/v1/health/live; keep mock mode explicit.
export const INCIDENT_DATA_MODE: "mock" | "api" = "mock";

export const INCIDENT_ENDPOINTS = {
  list: "/incidents",
  detail: (id: number) => `/incidents/${id}`,
  assign: (id: number) => `/incidents/${id}/assign`,
  status: (id: number) => `/incidents/${id}/status`,
  reopen: (id: number) => `/incidents/${id}/reopen`,
  comments: (id: number) => `/incidents/${id}/comments`,
  activity: (id: number) => `/incidents/${id}/activity`,
  metrics: "/incidents/metrics",
} as const;

export const incidentService = {
  async listIncidents(
    params: IncidentListParams,
    actor: IncidentActorContext
  ): Promise<PaginatedResult<Incident>> {
    if (INCIDENT_DATA_MODE === "mock") {
      return mockListIncidents(params, actor);
    }
    try {
      const response = await apiClient.get<
        APIResponse<PaginatedResult<Incident>>
      >(INCIDENT_ENDPOINTS.list, { params });
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async getIncidentById(
    id: number,
    actor: IncidentActorContext
  ): Promise<Incident> {
    if (INCIDENT_DATA_MODE === "mock") {
      return mockGetIncidentById(id, actor);
    }
    try {
      const response = await apiClient.get<APIResponse<Incident>>(
        INCIDENT_ENDPOINTS.detail(id)
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async createIncident(
    payload: CreateIncidentPayload,
    actor: IncidentActorContext
  ): Promise<Incident> {
    if (INCIDENT_DATA_MODE === "mock") {
      return mockCreateIncident(payload, actor);
    }
    try {
      const response = await apiClient.post<APIResponse<Incident>>(
        INCIDENT_ENDPOINTS.list,
        payload
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async updateIncident(
    id: number,
    payload: UpdateIncidentPayload,
    actor: IncidentActorContext
  ): Promise<Incident> {
    if (INCIDENT_DATA_MODE === "mock") {
      return mockUpdateIncident(id, payload, actor);
    }
    try {
      const response = await apiClient.patch<APIResponse<Incident>>(
        INCIDENT_ENDPOINTS.detail(id),
        payload
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async assignIncident(
    id: number,
    payload: AssignIncidentPayload,
    actor: IncidentActorContext
  ): Promise<Incident> {
    if (INCIDENT_DATA_MODE === "mock") {
      return mockAssignIncident(id, payload, actor);
    }
    try {
      const response = await apiClient.put<APIResponse<Incident>>(
        INCIDENT_ENDPOINTS.assign(id),
        payload
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async updateIncidentStatus(
    id: number,
    payload: UpdateIncidentStatusPayload,
    actor: IncidentActorContext
  ): Promise<Incident> {
    if (INCIDENT_DATA_MODE === "mock") {
      return mockUpdateIncidentStatus(id, payload, actor);
    }
    try {
      const response = await apiClient.patch<APIResponse<Incident>>(
        INCIDENT_ENDPOINTS.status(id),
        payload
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async reopenIncident(
    id: number,
    actor: IncidentActorContext
  ): Promise<Incident> {
    if (INCIDENT_DATA_MODE === "mock") {
      return mockReopenIncident(id, actor);
    }
    try {
      const response = await apiClient.post<APIResponse<Incident>>(
        INCIDENT_ENDPOINTS.reopen(id)
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async getIncidentComments(
    incidentId: number,
    actor: IncidentActorContext
  ): Promise<IncidentComment[]> {
    if (INCIDENT_DATA_MODE === "mock") {
      return mockGetIncidentComments(incidentId, actor);
    }
    try {
      const response = await apiClient.get<APIResponse<IncidentComment[]>>(
        INCIDENT_ENDPOINTS.comments(incidentId)
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async addIncidentComment(
    incidentId: number,
    content: string,
    actor: IncidentActorContext
  ): Promise<IncidentComment> {
    if (INCIDENT_DATA_MODE === "mock") {
      return mockAddIncidentComment(incidentId, content, actor);
    }
    try {
      const response = await apiClient.post<APIResponse<IncidentComment>>(
        INCIDENT_ENDPOINTS.comments(incidentId),
        { content }
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async getIncidentActivity(
    incidentId: number,
    actor: IncidentActorContext
  ): Promise<IncidentActivity[]> {
    if (INCIDENT_DATA_MODE === "mock") {
      return mockGetIncidentActivity(incidentId, actor);
    }
    try {
      const response = await apiClient.get<APIResponse<IncidentActivity[]>>(
        INCIDENT_ENDPOINTS.activity(incidentId)
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async getIncidentMetrics(
    actor: IncidentActorContext
  ): Promise<IncidentMetrics> {
    if (INCIDENT_DATA_MODE === "mock") {
      return mockGetIncidentMetrics(actor);
    }
    try {
      const response = await apiClient.get<APIResponse<IncidentMetrics>>(
        INCIDENT_ENDPOINTS.metrics
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },
};
