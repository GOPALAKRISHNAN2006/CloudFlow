import { apiClient, parseApiError } from "@/api/client";
import {
  mockCreateEscalationPolicy,
  mockGetEscalationPolicy,
  mockListEscalationHistory,
  mockListEscalationPolicies,
  mockToggleEscalationPolicyStatus,
  mockUpdateEscalationPolicy,
} from "@/mocks/escalationMock";
import { mockEvaluateAndRecordIncidentEscalations } from "@/mocks/slaMock";
import type { APIResponse } from "@/types/api";
import type {
  CreateEscalationPolicyPayload,
  EscalationActorContext,
  EscalationEvent,
  EscalationPolicy,
  EscalationPolicyListParams,
  EscalationPolicyStatus,
  UpdateEscalationPolicyPayload,
} from "@/types/escalation.types";
import type { PaginatedResult } from "@/types/organization.types";
import type { SlaEvaluation } from "@/types/sla.types";

export const ESCALATION_DATA_MODE: "mock" | "api" = "mock";

export const ESCALATION_ENDPOINTS = {
  list: "/escalation-policies",
  detail: (id: number) => `/escalation-policies/${id}`,
  status: (id: number) => `/escalation-policies/${id}/status`,
  history: "/escalation-policies/history",
  evaluateIncident: (incidentId: number) => `/incidents/${incidentId}/escalations/evaluate`,
} as const;

export const escalationService = {
  async listEscalationPolicies(
    params: EscalationPolicyListParams,
    actor: EscalationActorContext
  ): Promise<PaginatedResult<EscalationPolicy>> {
    if (ESCALATION_DATA_MODE === "mock") {
      return mockListEscalationPolicies(params, actor);
    }
    try {
      const response = await apiClient.get<
        APIResponse<PaginatedResult<EscalationPolicy>>
      >(ESCALATION_ENDPOINTS.list, { params });
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async getEscalationPolicy(
    id: number,
    actor: EscalationActorContext
  ): Promise<EscalationPolicy> {
    if (ESCALATION_DATA_MODE === "mock") {
      return mockGetEscalationPolicy(id, actor);
    }
    try {
      const response = await apiClient.get<APIResponse<EscalationPolicy>>(
        ESCALATION_ENDPOINTS.detail(id)
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async createEscalationPolicy(
    payload: CreateEscalationPolicyPayload,
    actor: EscalationActorContext
  ): Promise<EscalationPolicy> {
    if (ESCALATION_DATA_MODE === "mock") {
      return mockCreateEscalationPolicy(payload, actor);
    }
    try {
      const response = await apiClient.post<APIResponse<EscalationPolicy>>(
        ESCALATION_ENDPOINTS.list,
        payload
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async updateEscalationPolicy(
    id: number,
    payload: UpdateEscalationPolicyPayload,
    actor: EscalationActorContext
  ): Promise<EscalationPolicy> {
    if (ESCALATION_DATA_MODE === "mock") {
      return mockUpdateEscalationPolicy(id, payload, actor);
    }
    try {
      const response = await apiClient.put<APIResponse<EscalationPolicy>>(
        ESCALATION_ENDPOINTS.detail(id),
        payload
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async toggleEscalationPolicyStatus(
    id: number,
    status: EscalationPolicyStatus,
    actor: EscalationActorContext
  ): Promise<EscalationPolicy> {
    if (ESCALATION_DATA_MODE === "mock") {
      return mockToggleEscalationPolicyStatus(id, status, actor);
    }
    try {
      const response = await apiClient.patch<APIResponse<EscalationPolicy>>(
        ESCALATION_ENDPOINTS.status(id),
        { status }
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async listEscalationHistory(
    params: { incidentId?: number; policyId?: number },
    actor: EscalationActorContext
  ): Promise<EscalationEvent[]> {
    if (ESCALATION_DATA_MODE === "mock") {
      return mockListEscalationHistory(params, actor);
    }
    try {
      const response = await apiClient.get<APIResponse<EscalationEvent[]>>(
        ESCALATION_ENDPOINTS.history,
        { params }
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async evaluateIncidentEscalations(
    incidentId: number,
    actor: EscalationActorContext,
    referenceNowMs?: number
  ): Promise<{ evaluation: SlaEvaluation; triggeredEvents: EscalationEvent[] }> {
    if (ESCALATION_DATA_MODE === "mock") {
      return mockEvaluateAndRecordIncidentEscalations(
        incidentId,
        actor,
        referenceNowMs
      );
    }
    try {
      const response = await apiClient.post<
        APIResponse<{ evaluation: SlaEvaluation; triggeredEvents: EscalationEvent[] }>
      >(ESCALATION_ENDPOINTS.evaluateIncident(incidentId));
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },
};
