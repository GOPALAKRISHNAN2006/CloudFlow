import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/hooks/useAuth";
import { projectKeys } from "@/hooks/useProjects";
import { incidentService } from "@/services/incident.service";
import type {
  AssignIncidentPayload,
  CreateIncidentPayload,
  IncidentActorContext,
  IncidentListParams,
  UpdateIncidentPayload,
  UpdateIncidentStatusPayload,
} from "@/types/incident.types";

export const incidentKeys = {
  all: ["incidents"] as const,
  list: (actor: IncidentActorContext, params: IncidentListParams) =>
    [
      "incidents",
      "list",
      actor.role,
      actor.organizationId,
      actor.userId,
      params,
    ] as const,
  detail: (incidentId: number, actor: IncidentActorContext) =>
    [
      "incidents",
      "detail",
      incidentId,
      actor.role,
      actor.organizationId,
      actor.userId,
    ] as const,
  comments: (incidentId: number, actor: IncidentActorContext) =>
    [
      "incidents",
      "comments",
      incidentId,
      actor.role,
      actor.organizationId,
      actor.userId,
    ] as const,
  activity: (incidentId: number, actor: IncidentActorContext) =>
    [
      "incidents",
      "activity",
      incidentId,
      actor.role,
      actor.organizationId,
      actor.userId,
    ] as const,
  metrics: (actor: IncidentActorContext) =>
    [
      "incidents",
      "metrics",
      actor.role,
      actor.organizationId,
      actor.userId,
    ] as const,
};

export function useIncidentActor(): IncidentActorContext {
  const { user, role, organization } = useAuth();
  return {
    userId: user?.id ?? null,
    role,
    organizationId: organization.id,
    fullName: user?.full_name ?? null,
  };
}

export function useIncidentsList(params: IncidentListParams) {
  const actor = useIncidentActor();
  return useQuery({
    queryKey: incidentKeys.list(actor, params),
    queryFn: () => incidentService.listIncidents(params, actor),
  });
}

export function useIncidentDetails(incidentId: number) {
  const actor = useIncidentActor();
  return useQuery({
    queryKey: incidentKeys.detail(incidentId, actor),
    queryFn: () => incidentService.getIncidentById(incidentId, actor),
    enabled: Number.isFinite(incidentId) && incidentId > 0,
  });
}

export function useIncidentComments(incidentId: number) {
  const actor = useIncidentActor();
  return useQuery({
    queryKey: incidentKeys.comments(incidentId, actor),
    queryFn: () => incidentService.getIncidentComments(incidentId, actor),
    enabled: Number.isFinite(incidentId) && incidentId > 0,
  });
}

export function useIncidentActivity(incidentId: number) {
  const actor = useIncidentActor();
  return useQuery({
    queryKey: incidentKeys.activity(incidentId, actor),
    queryFn: () => incidentService.getIncidentActivity(incidentId, actor),
    enabled: Number.isFinite(incidentId) && incidentId > 0,
  });
}

export function useIncidentMetrics() {
  const actor = useIncidentActor();
  return useQuery({
    queryKey: incidentKeys.metrics(actor),
    queryFn: () => incidentService.getIncidentMetrics(actor),
  });
}

export function useCreateIncident() {
  const actor = useIncidentActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateIncidentPayload) =>
      incidentService.createIncident(payload, actor),
    onSuccess: (created) => {
      queryClient.setQueryData(incidentKeys.detail(created.id, actor), created);
      void queryClient.invalidateQueries({ queryKey: incidentKeys.all });
      void queryClient.invalidateQueries({ queryKey: projectKeys.all });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useUpdateIncident(incidentId: number) {
  const actor = useIncidentActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateIncidentPayload) =>
      incidentService.updateIncident(incidentId, payload, actor),
    onSuccess: (updated) => {
      queryClient.setQueryData(incidentKeys.detail(incidentId, actor), updated);
      void queryClient.invalidateQueries({ queryKey: incidentKeys.all });
      void queryClient.invalidateQueries({ queryKey: projectKeys.all });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useAssignIncident(incidentId: number) {
  const actor = useIncidentActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: AssignIncidentPayload) =>
      incidentService.assignIncident(incidentId, payload, actor),
    onSuccess: (updated) => {
      queryClient.setQueryData(incidentKeys.detail(incidentId, actor), updated);
      void queryClient.invalidateQueries({ queryKey: incidentKeys.all });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useUpdateIncidentStatus(incidentId: number) {
  const actor = useIncidentActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateIncidentStatusPayload) =>
      incidentService.updateIncidentStatus(incidentId, payload, actor),
    onSuccess: (updated) => {
      queryClient.setQueryData(incidentKeys.detail(incidentId, actor), updated);
      void queryClient.invalidateQueries({ queryKey: incidentKeys.all });
      void queryClient.invalidateQueries({ queryKey: projectKeys.all });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useReopenIncident(incidentId: number) {
  const actor = useIncidentActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => incidentService.reopenIncident(incidentId, actor),
    onSuccess: (updated) => {
      queryClient.setQueryData(incidentKeys.detail(incidentId, actor), updated);
      void queryClient.invalidateQueries({ queryKey: incidentKeys.all });
      void queryClient.invalidateQueries({ queryKey: projectKeys.all });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useAddIncidentComment(incidentId: number) {
  const actor = useIncidentActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (content: string) =>
      incidentService.addIncidentComment(incidentId, content, actor),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: incidentKeys.comments(incidentId, actor),
      });
      void queryClient.invalidateQueries({
        queryKey: incidentKeys.activity(incidentId, actor),
      });
    },
  });
}
