import { apiClient, parseApiError } from "@/api/client";
import {
  mockAssignIncidentSlaPolicy,
  mockAssignProjectSlaPolicy,
  mockCreateSlaPolicy,
  mockEvaluateIncidentSla,
  mockGetEffectiveProjectSlaPolicy,
  mockGetSlaMetrics,
  mockGetSlaPolicy,
  mockGetSlaPolicyActivity,
  mockListIncidentsBySlaStatus,
  mockListSlaPolicies,
  mockToggleSlaPolicyStatus,
  mockUpdateSlaPolicy,
} from "@/mocks/slaMock";
import type { APIResponse } from "@/types/api";
import type { Incident } from "@/types/incident.types";
import type { PaginatedResult } from "@/types/organization.types";
import type {
  CreateSlaPolicyPayload,
  SlaActorContext,
  SlaEvaluation,
  SlaMetrics,
  SlaPolicy,
  SlaPolicyActivity,
  SlaPolicyListParams,
  SlaPolicyStatus,
  SlaStatus,
  UpdateSlaPolicyPayload,
} from "@/types/sla.types";

export const SLA_DATA_MODE: "mock" | "api" = "mock";

export const SLA_ENDPOINTS = {
  list: "/sla-policies",
  detail: (id: number) => `/sla-policies/${id}`,
  status: (id: number) => `/sla-policies/${id}/status`,
  activity: (id: number) => `/sla-policies/${id}/activity`,
  projectAssign: (projectId: number) => `/projects/${projectId}/sla-policy`,
  incidentEvaluate: (incidentId: number) => `/incidents/${incidentId}/sla`,
  incidentAssign: (incidentId: number) => `/incidents/${incidentId}/sla-policy`,
  incidentsByStatus: "/sla/incidents",
  metrics: "/sla/metrics",
} as const;

export const slaService = {
  async listSlaPolicies(
    params: SlaPolicyListParams,
    actor: SlaActorContext
  ): Promise<PaginatedResult<SlaPolicy>> {
    if (SLA_DATA_MODE === "mock") {
      return mockListSlaPolicies(params, actor);
    }
    try {
      const response = await apiClient.get<APIResponse<PaginatedResult<SlaPolicy>>>(
        SLA_ENDPOINTS.list,
        { params }
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async getSlaPolicy(id: number, actor: SlaActorContext): Promise<SlaPolicy> {
    if (SLA_DATA_MODE === "mock") {
      return mockGetSlaPolicy(id, actor);
    }
    try {
      const response = await apiClient.get<APIResponse<SlaPolicy>>(
        SLA_ENDPOINTS.detail(id)
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async getSlaPolicyActivity(
    id: number,
    actor: SlaActorContext
  ): Promise<SlaPolicyActivity[]> {
    if (SLA_DATA_MODE === "mock") {
      return mockGetSlaPolicyActivity(id, actor);
    }
    try {
      const response = await apiClient.get<APIResponse<SlaPolicyActivity[]>>(
        SLA_ENDPOINTS.activity(id)
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async createSlaPolicy(
    payload: CreateSlaPolicyPayload,
    actor: SlaActorContext
  ): Promise<SlaPolicy> {
    if (SLA_DATA_MODE === "mock") {
      return mockCreateSlaPolicy(payload, actor);
    }
    try {
      const response = await apiClient.post<APIResponse<SlaPolicy>>(
        SLA_ENDPOINTS.list,
        payload
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async updateSlaPolicy(
    id: number,
    payload: UpdateSlaPolicyPayload,
    actor: SlaActorContext
  ): Promise<SlaPolicy> {
    if (SLA_DATA_MODE === "mock") {
      return mockUpdateSlaPolicy(id, payload, actor);
    }
    try {
      const response = await apiClient.put<APIResponse<SlaPolicy>>(
        SLA_ENDPOINTS.detail(id),
        payload
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async toggleSlaPolicyStatus(
    id: number,
    status: SlaPolicyStatus,
    actor: SlaActorContext
  ): Promise<SlaPolicy> {
    if (SLA_DATA_MODE === "mock") {
      return mockToggleSlaPolicyStatus(id, status, actor);
    }
    try {
      const response = await apiClient.patch<APIResponse<SlaPolicy>>(
        SLA_ENDPOINTS.status(id),
        { status }
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async getEffectiveProjectSlaPolicy(
    projectId: number,
    actor: SlaActorContext
  ): Promise<{
    policy: SlaPolicy | null;
    source: "project" | "org_default" | "fallback";
  }> {
    if (SLA_DATA_MODE === "mock") {
      return mockGetEffectiveProjectSlaPolicy(projectId, actor);
    }
    try {
      const response = await apiClient.get<
        APIResponse<{
          policy: SlaPolicy | null;
          source: "project" | "org_default" | "fallback";
        }>
      >(SLA_ENDPOINTS.projectAssign(projectId));
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async assignProjectSlaPolicy(
    projectId: number,
    slaPolicyId: number | null,
    actor: SlaActorContext
  ): Promise<{
    projectId: number;
    policy: SlaPolicy | null;
    source: "project" | "org_default" | "fallback";
  }> {
    if (SLA_DATA_MODE === "mock") {
      return mockAssignProjectSlaPolicy(projectId, slaPolicyId, actor);
    }
    try {
      const response = await apiClient.put<
        APIResponse<{
          projectId: number;
          policy: SlaPolicy | null;
          source: "project" | "org_default" | "fallback";
        }>
      >(SLA_ENDPOINTS.projectAssign(projectId), { sla_policy_id: slaPolicyId });
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async assignIncidentSlaPolicy(
    incidentId: number,
    slaPolicyId: number | null,
    actor: SlaActorContext
  ): Promise<SlaEvaluation> {
    if (SLA_DATA_MODE === "mock") {
      return mockAssignIncidentSlaPolicy(incidentId, slaPolicyId, actor);
    }
    try {
      const response = await apiClient.put<APIResponse<SlaEvaluation>>(
        SLA_ENDPOINTS.incidentAssign(incidentId),
        { sla_policy_id: slaPolicyId }
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async evaluateIncidentSla(
    incidentId: number,
    actor: SlaActorContext,
    referenceNowMs?: number
  ): Promise<SlaEvaluation> {
    if (SLA_DATA_MODE === "mock") {
      return mockEvaluateIncidentSla(incidentId, actor, referenceNowMs);
    }
    try {
      const response = await apiClient.get<APIResponse<SlaEvaluation>>(
        SLA_ENDPOINTS.incidentEvaluate(incidentId)
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async listIncidentsBySlaStatus(
    statusFilter: SlaStatus | "all",
    actor: SlaActorContext,
    referenceNowMs?: number
  ): Promise<Array<{ incident: Incident; evaluation: SlaEvaluation }>> {
    if (SLA_DATA_MODE === "mock") {
      return mockListIncidentsBySlaStatus(statusFilter, actor, referenceNowMs);
    }
    try {
      const response = await apiClient.get<
        APIResponse<Array<{ incident: Incident; evaluation: SlaEvaluation }>>
      >(SLA_ENDPOINTS.incidentsByStatus, { params: { status: statusFilter } });
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async getSlaMetrics(
    actor: SlaActorContext,
    referenceNowMs?: number
  ): Promise<SlaMetrics> {
    if (SLA_DATA_MODE === "mock") {
      return mockGetSlaMetrics(actor, referenceNowMs);
    }
    try {
      const response = await apiClient.get<APIResponse<SlaMetrics>>(
        SLA_ENDPOINTS.metrics
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },
};
