import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/hooks/useTheme";
import { settingsService } from "@/services/settings.service";
import type {
  SettingsActorContext,
  SettingsCategory,
  UpdateFileManagementSettingsPayload,
  UpdateOrganizationSettingsPayload,
  UpdateSecurityPreferencesPayload,
  UpdateSLAConfigurationPayload,
  UpdateSystemPreferencesPayload,
  UpdateUserProfilePayload,
  UpdateWorkflowDefaultPayload,
} from "@/types/settings.types";

export function buildSettingsActorScope(actor: SettingsActorContext) {
  return {
    role: actor.role ?? "anonymous",
    organizationId: actor.organizationId ?? "none",
    userId: actor.userId ?? "none",
  } as const;
}

export const settingsKeys = {
  all: ["settings"] as const,
  category: (
    actor: SettingsActorContext,
    category: SettingsCategory,
    targetOrgId?: number
  ) =>
    [
      ...settingsKeys.all,
      category,
      buildSettingsActorScope(actor),
      targetOrgId ?? "default",
    ] as const,
};

export function useSettingsActor(): SettingsActorContext {
  const { user, role, organization } = useAuth();
  return useMemo(
    () => ({
      userId: user?.id ?? null,
      role,
      organizationId: organization.id,
      fullName: user?.full_name ?? null,
      email: user?.email ?? null,
      organizationName: organization.name,
    }),
    [user?.id, user?.full_name, user?.email, role, organization.id, organization.name]
  );
}

export function useProfileSettings() {
  const actor = useSettingsActor();
  return useQuery({
    queryKey: settingsKeys.category(actor, "profile"),
    queryFn: () => settingsService.getProfileSettings(actor),
    enabled: actor.role !== null && actor.userId !== null,
  });
}

export function useUpdateProfileSettings() {
  const actor = useSettingsActor();
  const queryClient = useQueryClient();
  const { setTheme } = useTheme();
  const { updateUserDisplayName } = useAuth();

  return useMutation({
    mutationFn: (payload: UpdateUserProfilePayload) =>
      settingsService.updateProfileSettings(payload, actor),
    onSuccess: (updated) => {
      setTheme(updated.theme);
      updateUserDisplayName(updated.displayName);
      void queryClient.invalidateQueries({
        queryKey: settingsKeys.category(actor, "profile"),
      });
      void queryClient.invalidateQueries({ queryKey: ["audit-logs"] });
    },
  });
}

export function useOrganizationSettings(organizationId?: number) {
  const actor = useSettingsActor();
  return useQuery({
    queryKey: settingsKeys.category(actor, "organization", organizationId),
    queryFn: () => settingsService.getOrganizationSettings(actor, organizationId),
    enabled: actor.role !== null && actor.userId !== null,
  });
}

export function useUpdateOrganizationSettings(organizationId?: number) {
  const actor = useSettingsActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateOrganizationSettingsPayload) =>
      settingsService.updateOrganizationSettings(payload, actor, organizationId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: settingsKeys.all });
      void queryClient.invalidateQueries({ queryKey: ["organizations"] });
      void queryClient.invalidateQueries({ queryKey: ["audit-logs"] });
    },
  });
}

export function useSecuritySettings() {
  const actor = useSettingsActor();
  return useQuery({
    queryKey: settingsKeys.category(actor, "security"),
    queryFn: () => settingsService.getSecuritySettings(actor),
    enabled: actor.role !== null && actor.userId !== null,
  });
}

export function useUpdateSecurityPreferences() {
  const actor = useSettingsActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateSecurityPreferencesPayload) =>
      settingsService.updateSecurityPreferences(payload, actor),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: settingsKeys.category(actor, "security"),
      });
      void queryClient.invalidateQueries({ queryKey: ["audit-logs"] });
    },
  });
}

export function useWorkflowDefaultSettings(organizationId?: number) {
  const actor = useSettingsActor();
  return useQuery({
    queryKey: settingsKeys.category(actor, "workflows", organizationId),
    queryFn: () =>
      settingsService.getWorkflowDefaultSettings(actor, organizationId),
    enabled: actor.role !== null && actor.userId !== null,
  });
}

export function useUpdateWorkflowDefault() {
  const actor = useSettingsActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateWorkflowDefaultPayload) =>
      settingsService.updateWorkflowDefault(payload, actor),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: settingsKeys.all });
      void queryClient.invalidateQueries({ queryKey: ["workflows"] });
      void queryClient.invalidateQueries({ queryKey: ["audit-logs"] });
    },
  });
}

export function useSlaConfigurationSettings(organizationId?: number) {
  const actor = useSettingsActor();
  return useQuery({
    queryKey: settingsKeys.category(actor, "sla", organizationId),
    queryFn: () =>
      settingsService.getSlaConfigurationSettings(actor, organizationId),
    enabled: actor.role !== null && actor.userId !== null,
  });
}

export function useUpdateSlaConfiguration() {
  const actor = useSettingsActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateSLAConfigurationPayload) =>
      settingsService.updateSlaConfiguration(payload, actor),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: settingsKeys.all });
      void queryClient.invalidateQueries({ queryKey: ["sla"] });
      void queryClient.invalidateQueries({ queryKey: ["audit-logs"] });
    },
  });
}

export function useFileManagementSettings(organizationId?: number) {
  const actor = useSettingsActor();
  return useQuery({
    queryKey: settingsKeys.category(actor, "files", organizationId),
    queryFn: () =>
      settingsService.getFileManagementSettings(actor, organizationId),
    enabled: actor.role !== null && actor.userId !== null,
  });
}

export function useUpdateFileManagementSettings(organizationId?: number) {
  const actor = useSettingsActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateFileManagementSettingsPayload) =>
      settingsService.updateFileManagementSettings(payload, actor, organizationId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: settingsKeys.all });
      void queryClient.invalidateQueries({ queryKey: ["files"] });
      void queryClient.invalidateQueries({ queryKey: ["audit-logs"] });
    },
  });
}

export function useSystemPreferences() {
  const actor = useSettingsActor();
  return useQuery({
    queryKey: settingsKeys.category(actor, "system"),
    queryFn: () => settingsService.getSystemPreferences(actor),
    enabled: actor.role !== null && actor.userId !== null,
  });
}

export function useUpdateSystemPreferences() {
  const actor = useSettingsActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateSystemPreferencesPayload) =>
      settingsService.updateSystemPreferences(payload, actor),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: settingsKeys.category(actor, "system"),
      });
      void queryClient.invalidateQueries({ queryKey: ["audit-logs"] });
    },
  });
}
