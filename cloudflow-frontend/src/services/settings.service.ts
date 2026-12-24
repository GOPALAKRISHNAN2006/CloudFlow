import { apiClient, parseApiError } from "@/api/client";
import {
  mockGetFileManagementSettings,
  mockGetOrganizationSettings,
  mockGetProfileSettings,
  mockGetSecuritySettings,
  mockGetSlaConfigurationSettings,
  mockGetSystemPreferences,
  mockGetWorkflowDefaultSettings,
  mockUpdateFileManagementSettings,
  mockUpdateOrganizationSettings,
  mockUpdateProfileSettings,
  mockUpdateSecurityPreferences,
  mockUpdateSlaConfigurationSettings,
  mockUpdateSystemPreferences,
  mockUpdateWorkflowDefaultSettings,
} from "@/services/mock/settingsMock";
import type { APIResponse } from "@/types/api";
import type {
  FileManagementSettings,
  OrganizationSettings,
  SecuritySettings,
  SettingsActorContext,
  SLAConfigurationSettings,
  SystemPreferences,
  UpdateFileManagementSettingsPayload,
  UpdateOrganizationSettingsPayload,
  UpdateSecurityPreferencesPayload,
  UpdateSLAConfigurationPayload,
  UpdateSystemPreferencesPayload,
  UpdateUserProfilePayload,
  UpdateWorkflowDefaultPayload,
  UserProfileSettings,
  WorkflowDefaultSettings,
} from "@/types/settings.types";

// FastAPI currently exposes only /api/v1/health/live; keep mock mode explicit.
export const SETTINGS_DATA_MODE: "mock" | "api" = "mock";

export const SETTINGS_ENDPOINTS = {
  profile: "/settings/profile",
  organization: "/settings/organization",
  security: "/settings/security",
  workflows: "/settings/workflows",
  sla: "/settings/sla",
  files: "/settings/files",
  system: "/settings/system",
} as const;

export const settingsService = {
  async getProfileSettings(
    actor: SettingsActorContext
  ): Promise<UserProfileSettings> {
    if (SETTINGS_DATA_MODE === "mock") {
      return mockGetProfileSettings(actor);
    }
    try {
      const response = await apiClient.get<APIResponse<UserProfileSettings>>(
        SETTINGS_ENDPOINTS.profile
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async updateProfileSettings(
    payload: UpdateUserProfilePayload,
    actor: SettingsActorContext
  ): Promise<UserProfileSettings> {
    if (SETTINGS_DATA_MODE === "mock") {
      return mockUpdateProfileSettings(payload, actor);
    }
    try {
      const response = await apiClient.put<APIResponse<UserProfileSettings>>(
        SETTINGS_ENDPOINTS.profile,
        payload
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async getOrganizationSettings(
    actor: SettingsActorContext,
    organizationId?: number
  ): Promise<OrganizationSettings> {
    if (SETTINGS_DATA_MODE === "mock") {
      return mockGetOrganizationSettings(actor, organizationId);
    }
    try {
      const response = await apiClient.get<APIResponse<OrganizationSettings>>(
        SETTINGS_ENDPOINTS.organization,
        { params: organizationId ? { organization_id: organizationId } : undefined }
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async updateOrganizationSettings(
    payload: UpdateOrganizationSettingsPayload,
    actor: SettingsActorContext,
    organizationId?: number
  ): Promise<OrganizationSettings> {
    if (SETTINGS_DATA_MODE === "mock") {
      return mockUpdateOrganizationSettings(payload, actor, organizationId);
    }
    try {
      const response = await apiClient.put<APIResponse<OrganizationSettings>>(
        SETTINGS_ENDPOINTS.organization,
        payload,
        { params: organizationId ? { organization_id: organizationId } : undefined }
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async getSecuritySettings(
    actor: SettingsActorContext
  ): Promise<SecuritySettings> {
    if (SETTINGS_DATA_MODE === "mock") {
      return mockGetSecuritySettings(actor);
    }
    try {
      const response = await apiClient.get<APIResponse<SecuritySettings>>(
        SETTINGS_ENDPOINTS.security
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async updateSecurityPreferences(
    payload: UpdateSecurityPreferencesPayload,
    actor: SettingsActorContext
  ): Promise<SecuritySettings> {
    if (SETTINGS_DATA_MODE === "mock") {
      return mockUpdateSecurityPreferences(payload, actor);
    }
    try {
      const response = await apiClient.put<APIResponse<SecuritySettings>>(
        SETTINGS_ENDPOINTS.security,
        payload
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async getWorkflowDefaultSettings(
    actor: SettingsActorContext,
    organizationId?: number
  ): Promise<WorkflowDefaultSettings> {
    if (SETTINGS_DATA_MODE === "mock") {
      return mockGetWorkflowDefaultSettings(actor, organizationId);
    }
    try {
      const response = await apiClient.get<APIResponse<WorkflowDefaultSettings>>(
        SETTINGS_ENDPOINTS.workflows,
        { params: organizationId ? { organization_id: organizationId } : undefined }
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async updateWorkflowDefault(
    payload: UpdateWorkflowDefaultPayload,
    actor: SettingsActorContext
  ): Promise<WorkflowDefaultSettings> {
    if (SETTINGS_DATA_MODE === "mock") {
      return mockUpdateWorkflowDefaultSettings(payload, actor);
    }
    try {
      const response = await apiClient.put<APIResponse<WorkflowDefaultSettings>>(
        SETTINGS_ENDPOINTS.workflows,
        payload
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async getSlaConfigurationSettings(
    actor: SettingsActorContext,
    organizationId?: number
  ): Promise<SLAConfigurationSettings> {
    if (SETTINGS_DATA_MODE === "mock") {
      return mockGetSlaConfigurationSettings(actor, organizationId);
    }
    try {
      const response = await apiClient.get<APIResponse<SLAConfigurationSettings>>(
        SETTINGS_ENDPOINTS.sla,
        { params: organizationId ? { organization_id: organizationId } : undefined }
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async updateSlaConfiguration(
    payload: UpdateSLAConfigurationPayload,
    actor: SettingsActorContext
  ): Promise<SLAConfigurationSettings> {
    if (SETTINGS_DATA_MODE === "mock") {
      return mockUpdateSlaConfigurationSettings(payload, actor);
    }
    try {
      const response = await apiClient.put<APIResponse<SLAConfigurationSettings>>(
        SETTINGS_ENDPOINTS.sla,
        payload
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async getFileManagementSettings(
    actor: SettingsActorContext,
    organizationId?: number
  ): Promise<FileManagementSettings> {
    if (SETTINGS_DATA_MODE === "mock") {
      return mockGetFileManagementSettings(actor, organizationId);
    }
    try {
      const response = await apiClient.get<APIResponse<FileManagementSettings>>(
        SETTINGS_ENDPOINTS.files,
        { params: organizationId ? { organization_id: organizationId } : undefined }
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async updateFileManagementSettings(
    payload: UpdateFileManagementSettingsPayload,
    actor: SettingsActorContext,
    organizationId?: number
  ): Promise<FileManagementSettings> {
    if (SETTINGS_DATA_MODE === "mock") {
      return mockUpdateFileManagementSettings(payload, actor, organizationId);
    }
    try {
      const response = await apiClient.put<APIResponse<FileManagementSettings>>(
        SETTINGS_ENDPOINTS.files,
        payload,
        { params: organizationId ? { organization_id: organizationId } : undefined }
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async getSystemPreferences(
    actor: SettingsActorContext
  ): Promise<SystemPreferences> {
    if (SETTINGS_DATA_MODE === "mock") {
      return mockGetSystemPreferences(actor);
    }
    try {
      const response = await apiClient.get<APIResponse<SystemPreferences>>(
        SETTINGS_ENDPOINTS.system
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async updateSystemPreferences(
    payload: UpdateSystemPreferencesPayload,
    actor: SettingsActorContext
  ): Promise<SystemPreferences> {
    if (SETTINGS_DATA_MODE === "mock") {
      return mockUpdateSystemPreferences(payload, actor);
    }
    try {
      const response = await apiClient.put<APIResponse<SystemPreferences>>(
        SETTINGS_ENDPOINTS.system,
        payload
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },
};
