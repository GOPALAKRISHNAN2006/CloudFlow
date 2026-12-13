import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/hooks/useAuth";
import { escalationService } from "@/services/escalation.service";
import type {
  CreateEscalationPolicyPayload,
  EscalationActorContext,
  EscalationPolicyListParams,
  EscalationPolicyStatus,
  UpdateEscalationPolicyPayload,
} from "@/types/escalation.types";

export const escalationKeys = {
  all: ["escalations"] as const,
  list: (actor: EscalationActorContext, params: EscalationPolicyListParams) =>
    [
      "escalations",
      "list",
      actor.role,
      actor.organizationId,
      actor.userId,
      params,
    ] as const,
  detail: (policyId: number, actor: EscalationActorContext) =>
    [
      "escalations",
      "detail",
      policyId,
      actor.role,
      actor.organizationId,
      actor.userId,
    ] as const,
  history: (
    actor: EscalationActorContext,
    params: { incidentId?: number; policyId?: number }
  ) =>
    [
      "escalations",
      "history",
      actor.role,
      actor.organizationId,
      actor.userId,
      params,
    ] as const,
};

export function useEscalationActor(): EscalationActorContext {
  const { user, role, organization } = useAuth();
  return {
    userId: user?.id ?? null,
    role,
    organizationId: organization.id,
    fullName: user?.full_name ?? null,
  };
}

export function useEscalationPolicies(params: EscalationPolicyListParams = {}) {
  const actor = useEscalationActor();
  return useQuery({
    queryKey: escalationKeys.list(actor, params),
    queryFn: () => escalationService.listEscalationPolicies(params, actor),
    enabled: actor.role !== null,
  });
}

export function useEscalationPolicy(policyId: number) {
  const actor = useEscalationActor();
  return useQuery({
    queryKey: escalationKeys.detail(policyId, actor),
    queryFn: () => escalationService.getEscalationPolicy(policyId, actor),
    enabled: actor.role !== null && Number.isFinite(policyId) && policyId > 0,
  });
}

export function useEscalationHistory(params: {
  incidentId?: number;
  policyId?: number;
} = {}) {
  const actor = useEscalationActor();
  return useQuery({
    queryKey: escalationKeys.history(actor, params),
    queryFn: () => escalationService.listEscalationHistory(params, actor),
    enabled: actor.role !== null,
  });
}

export function useCreateEscalationPolicy() {
  const queryClient = useQueryClient();
  const actor = useEscalationActor();
  return useMutation({
    mutationFn: (payload: CreateEscalationPolicyPayload) =>
      escalationService.createEscalationPolicy(payload, actor),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: escalationKeys.all });
      await queryClient.invalidateQueries({ queryKey: ["sla"] });
    },
  });
}

export function useUpdateEscalationPolicy(policyId: number) {
  const queryClient = useQueryClient();
  const actor = useEscalationActor();
  return useMutation({
    mutationFn: (payload: UpdateEscalationPolicyPayload) =>
      escalationService.updateEscalationPolicy(policyId, payload, actor),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: escalationKeys.all });
      await queryClient.invalidateQueries({ queryKey: ["sla"] });
    },
  });
}

export function useToggleEscalationPolicyStatus() {
  const queryClient = useQueryClient();
  const actor = useEscalationActor();
  return useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: number;
      status: EscalationPolicyStatus;
    }) => escalationService.toggleEscalationPolicyStatus(id, status, actor),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: escalationKeys.all });
      await queryClient.invalidateQueries({ queryKey: ["sla"] });
    },
  });
}

export function useEvaluateIncidentEscalations(incidentId: number) {
  const queryClient = useQueryClient();
  const actor = useEscalationActor();
  return useMutation({
    mutationFn: (referenceNowMs?: number) =>
      escalationService.evaluateIncidentEscalations(
        incidentId,
        actor,
        referenceNowMs
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: escalationKeys.all });
      await queryClient.invalidateQueries({ queryKey: ["sla"] });
      await queryClient.invalidateQueries({ queryKey: ["incidents"] });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
