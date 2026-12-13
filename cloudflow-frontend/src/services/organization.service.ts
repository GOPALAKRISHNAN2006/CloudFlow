import { apiClient, parseApiError } from "@/api/client";
import {
  mockCreateOrganization,
  mockGetOrganizationById,
  mockListOrganizations,
  mockUpdateOrganization,
  mockUpdateOrganizationStatus,
} from "@/mocks/organizationMock";
import type { APIResponse } from "@/types/api";
import type {
  CreateOrganizationPayload,
  Organization,
  OrganizationListParams,
  OrganizationStatus,
  PaginatedResult,
  UpdateOrganizationPayload,
} from "@/types/organization.types";

export type ServiceDataMode = "mock" | "api";

// FastAPI currently exposes only /api/v1/health/live; keep mock mode explicit.
export const ORGANIZATION_DATA_MODE: ServiceDataMode = "mock";

export const ORGANIZATION_ENDPOINTS = {
  list: "/organizations",
  detail: (id: number) => `/organizations/${id}`,
  status: (id: number) => `/organizations/${id}/status`,
} as const;

export const organizationService = {
  async listOrganizations(
    params: OrganizationListParams = {}
  ): Promise<PaginatedResult<Organization>> {
    if (ORGANIZATION_DATA_MODE === "mock") {
      return mockListOrganizations(params);
    }

    try {
      const response = await apiClient.get<
        APIResponse<PaginatedResult<Organization>>
      >(ORGANIZATION_ENDPOINTS.list, { params });
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async getOrganization(id: number): Promise<Organization> {
    if (ORGANIZATION_DATA_MODE === "mock") {
      return mockGetOrganizationById(id);
    }

    try {
      const response = await apiClient.get<APIResponse<Organization>>(
        ORGANIZATION_ENDPOINTS.detail(id)
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async createOrganization(
    payload: CreateOrganizationPayload
  ): Promise<Organization> {
    if (ORGANIZATION_DATA_MODE === "mock") {
      return mockCreateOrganization(payload);
    }

    try {
      const response = await apiClient.post<APIResponse<Organization>>(
        ORGANIZATION_ENDPOINTS.list,
        payload
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async updateOrganization(
    id: number,
    payload: UpdateOrganizationPayload
  ): Promise<Organization> {
    if (ORGANIZATION_DATA_MODE === "mock") {
      return mockUpdateOrganization(id, payload);
    }

    try {
      const response = await apiClient.patch<APIResponse<Organization>>(
        ORGANIZATION_ENDPOINTS.detail(id),
        payload
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async updateOrganizationStatus(
    id: number,
    status: OrganizationStatus
  ): Promise<Organization> {
    if (ORGANIZATION_DATA_MODE === "mock") {
      return mockUpdateOrganizationStatus(id, status);
    }

    try {
      const response = await apiClient.patch<APIResponse<Organization>>(
        ORGANIZATION_ENDPOINTS.status(id),
        { status }
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async deleteOrganization(id: number): Promise<void> {
    if (ORGANIZATION_DATA_MODE === "mock") {
      mockUpdateOrganizationStatus(id, "Suspended");
      return;
    }

    try {
      await apiClient.delete(ORGANIZATION_ENDPOINTS.detail(id));
    } catch (error) {
      throw parseApiError(error);
    }
  },
};
