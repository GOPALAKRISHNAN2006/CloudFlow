import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/hooks/useAuth";
import { incidentKeys } from "@/hooks/useIncidents";
import { projectKeys } from "@/hooks/useProjects";
import { slaService } from "@/services/sla.service";
import type {
  CreateSlaPolicyPayload,
  SlaActorContext,
  SlaPolicyListParams,
  SlaPolicyStatus,
  SlaStatus,
  UpdateSlaPolicyPayload,
} from "@/types/sla.types";

export const slaKeys = {
  all: ["sla"] as const,
  list: (actor: SlaActorContext, params: SlaPolicyListParams) =>
    [
      "sla",
      "list",
      actor.role,
      actor.organizationId,
      actor.userId,
      params,
    ] as const,
  detail: (policyId: number, actor: SlaActorContext) =>
    [
      "sla",
      "detail",
      policyId,
      actor.role,
      actor.organizationId,
      actor.userId,
    ] as const,
  activity: (policyId: number, actor: SlaActorContext) =>
    [
      "sla",
      "activity",
      policyId,
      actor.role,
      actor.organizationId,
      actor.userId,
    ] as const,
  projectEffective: (projectId: number, actor: SlaActorContext) =>
    [
      "sla",
      "project",
      projectId,
      actor.role,
      actor.organizationId,
      actor.userId,
    ] as const,
  incidentEval: (incidentId: number, actor: SlaActorContext) =>
    [
      "sla",
      "incident",
      incidentId,
      actor.role,
      actor.organizationId,
      actor.userId,
    ] as const,
  incidentsByStatus: (actor: SlaActorContext, status: SlaStatus | "all") =>
    [
      "sla",
      "incidents",
      actor.role,
      actor.organizationId,
      actor.userId,
      status,
    ] as const,
  metrics: (actor: SlaActorContext) =>
    [
      "sla",
      "metrics",
      actor.role,
      actor.organizationId,
      actor.userId,
    ] as const,
};

export function useSlaActor(): SlaActorContext {
  const { user, role, organization } = useAuth();
  return {
    userId: user?.id ?? null,
    role,
    organizationId: organization.id,
    fullName: user?.full_name ?? null,
  };
}

export function useSlaPolicies(params: SlaPolicyListParams = {}) {
  const actor = useSlaActor();
  return useQuery({
    queryKey: slaKeys.list(actor, params),
    queryFn: () => slaService.listSlaPolicies(params, actor),
    enabled: actor.role !== null,
  });
}

export function useSlaPolicy(policyId: number) {
  const actor = useSlaActor();
  return useQuery({
    queryKey: slaKeys.detail(policyId, actor),
    queryFn: () => slaService.getSlaPolicy(policyId, actor),
    enabled: actor.role !== null && Number.isFinite(policyId) && policyId > 0,
  });
}

export function useSlaPolicyActivity(policyId: number) {
  const actor = useSlaActor();
  return useQuery({
    queryKey: slaKeys.activity(policyId, actor),
    queryFn: () => slaService.getSlaPolicyActivity(policyId, actor),
    enabled: actor.role !== null && Number.isFinite(policyId) && policyId > 0,
  });
}

export function useEffectiveProjectSlaPolicy(projectId: number) {
  const actor = useSlaActor();
  return useQuery({
    queryKey: slaKeys.projectEffective(projectId, actor),
    queryFn: () => slaService.getEffectiveProjectSlaPolicy(projectId, actor),
    enabled: actor.role !== null && Number.isFinite(projectId) && projectId > 0,
  });
}

export function useIncidentSla(incidentId: number, referenceNowMs?: number) {
  const actor = useSlaActor();
  return useQuery({
    queryKey: slaKeys.incidentEval(incidentId, actor),
    queryFn: () =>
      slaService.evaluateIncidentSla(incidentId, actor, referenceNowMs),
    enabled:
      actor.role !== null && Number.isFinite(incidentId) && incidentId > 0,
  });
}

export function useIncidentsBySlaStatus(statusFilter: SlaStatus | "all" = "all") {
  const actor = useSlaActor();
  return useQuery({
    queryKey: slaKeys.incidentsByStatus(actor, statusFilter),
    queryFn: () => slaService.listIncidentsBySlaStatus(statusFilter, actor),
    enabled: actor.role !== null,
  });
}

export function useSlaMetrics() {
  const actor = useSlaActor();
  return useQuery({
    queryKey: slaKeys.metrics(actor),
    queryFn: () => slaService.getSlaMetrics(actor),
    enabled: actor.role !== null,
  });
}

export function useCreateSlaPolicy() {
  const queryClient = useQueryClient();
  const actor = useSlaActor();
  return useMutation({
    mutationFn: (payload: CreateSlaPolicyPayload) =>
      slaService.createSlaPolicy(payload, actor),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: slaKeys.all });
      await queryClient.invalidateQueries({ queryKey: projectKeys.all });
      await queryClient.invalidateQueries({ queryKey: incidentKeys.all });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useUpdateSlaPolicy(policyId: number) {
  const queryClient = useQueryClient();
  const actor = useSlaActor();
  return useMutation({
    mutationFn: (payload: UpdateSlaPolicyPayload) =>
      slaService.updateSlaPolicy(policyId, payload, actor),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: slaKeys.all });
      await queryClient.invalidateQueries({ queryKey: projectKeys.all });
      await queryClient.invalidateQueries({ queryKey: incidentKeys.all });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useToggleSlaPolicyStatus() {
  const queryClient = useQueryClient();
  const actor = useSlaActor();
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: SlaPolicyStatus }) =>
      slaService.toggleSlaPolicyStatus(id, status, actor),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: slaKeys.all });
      await queryClient.invalidateQueries({ queryKey: projectKeys.all });
      await queryClient.invalidateQueries({ queryKey: incidentKeys.all });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useAssignProjectSlaPolicy() {
  const queryClient = useQueryClient();
  const actor = useSlaActor();
  return useMutation({
    mutationFn: ({
      projectId,
      slaPolicyId,
    }: {
      projectId: number;
      slaPolicyId: number | null;
    }) => slaService.assignProjectSlaPolicy(projectId, slaPolicyId, actor),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: slaKeys.all });
      await queryClient.invalidateQueries({ queryKey: projectKeys.all });
      await queryClient.invalidateQueries({ queryKey: incidentKeys.all });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useAssignIncidentSlaPolicy(incidentId: number) {
  const queryClient = useQueryClient();
  const actor = useSlaActor();
  return useMutation({
    mutationFn: (slaPolicyId: number | null) =>
      slaService.assignIncidentSlaPolicy(incidentId, slaPolicyId, actor),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: slaKeys.all });
      await queryClient.invalidateQueries({ queryKey: incidentKeys.all });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
