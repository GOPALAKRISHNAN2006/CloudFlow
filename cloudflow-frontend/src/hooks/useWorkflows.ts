import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/hooks/useAuth";
import { projectKeys } from "@/hooks/useProjects";
import { taskKeys } from "@/hooks/useTasks";
import { workflowService } from "@/services/workflow.service";
import type {
  AssignProjectWorkflowPayload,
  CreateWorkflowPayload,
  UpdateWorkflowPayload,
  WorkflowActorContext,
  WorkflowListParams,
} from "@/types/workflow.types";

export const workflowKeys = {
  all: ["workflows"] as const,
  list: (actor: WorkflowActorContext, params: WorkflowListParams) =>
    [
      "workflows",
      "list",
      actor.role,
      actor.organizationId,
      actor.userId,
      params,
    ] as const,
  detail: (workflowId: number, actor: WorkflowActorContext) =>
    [
      "workflows",
      "detail",
      workflowId,
      actor.role,
      actor.organizationId,
      actor.userId,
    ] as const,
  effectiveProject: (projectId: number, actor: WorkflowActorContext) =>
    [
      "workflows",
      "project-effective",
      projectId,
      actor.role,
      actor.organizationId,
      actor.userId,
    ] as const,
};

export function useWorkflowActor(): WorkflowActorContext {
  const { user, role, organization } = useAuth();
  return {
    userId: user?.id ?? null,
    role,
    organizationId: organization.id,
    fullName: user?.full_name ?? null,
  };
}

export function useWorkflowsList(params: WorkflowListParams) {
  const actor = useWorkflowActor();
  return useQuery({
    queryKey: workflowKeys.list(actor, params),
    queryFn: () => workflowService.listWorkflows(params, actor),
  });
}

export function useWorkflowDetails(workflowId: number) {
  const actor = useWorkflowActor();
  return useQuery({
    queryKey: workflowKeys.detail(workflowId, actor),
    queryFn: () => workflowService.getWorkflow(workflowId, actor),
    enabled: Number.isFinite(workflowId) && workflowId > 0,
  });
}

export function useEffectiveProjectWorkflow(projectId: number) {
  const actor = useWorkflowActor();
  return useQuery({
    queryKey: workflowKeys.effectiveProject(projectId, actor),
    queryFn: () => workflowService.getEffectiveProjectWorkflow(projectId, actor),
    enabled: Number.isFinite(projectId) && projectId > 0,
  });
}

export function useCreateWorkflow() {
  const actor = useWorkflowActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateWorkflowPayload) =>
      workflowService.createWorkflow(payload, actor),
    onSuccess: (created) => {
      queryClient.setQueryData(workflowKeys.detail(created.id, actor), created);
      void queryClient.invalidateQueries({ queryKey: workflowKeys.all });
    },
  });
}

export function useUpdateWorkflow(workflowId: number) {
  const actor = useWorkflowActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateWorkflowPayload) =>
      workflowService.updateWorkflow(workflowId, payload, actor),
    onSuccess: (updated) => {
      queryClient.setQueryData(workflowKeys.detail(workflowId, actor), updated);
      void queryClient.invalidateQueries({ queryKey: workflowKeys.all });
      void queryClient.invalidateQueries({ queryKey: projectKeys.all });
      void queryClient.invalidateQueries({ queryKey: taskKeys.all });
    },
  });
}

export function useSetWorkflowActive() {
  const actor = useWorkflowActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) =>
      workflowService.setWorkflowActive(id, isActive, actor),
    onSuccess: (updated) => {
      queryClient.setQueryData(workflowKeys.detail(updated.id, actor), updated);
      void queryClient.invalidateQueries({ queryKey: workflowKeys.all });
      void queryClient.invalidateQueries({ queryKey: projectKeys.all });
    },
  });
}

export function useSetDefaultWorkflow() {
  const actor = useWorkflowActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => workflowService.setDefaultWorkflow(id, actor),
    onSuccess: (updated) => {
      queryClient.setQueryData(workflowKeys.detail(updated.id, actor), updated);
      void queryClient.invalidateQueries({ queryKey: workflowKeys.all });
      void queryClient.invalidateQueries({ queryKey: projectKeys.all });
      void queryClient.invalidateQueries({ queryKey: taskKeys.all });
    },
  });
}

export function useAssignProjectWorkflow() {
  const actor = useWorkflowActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: AssignProjectWorkflowPayload) =>
      workflowService.assignProjectWorkflow(payload, actor),
    onSuccess: (result, variables) => {
      queryClient.setQueryData(
        workflowKeys.effectiveProject(variables.projectId, actor),
        result
      );
      void queryClient.invalidateQueries({ queryKey: workflowKeys.all });
      void queryClient.invalidateQueries({ queryKey: projectKeys.all });
      void queryClient.invalidateQueries({ queryKey: taskKeys.all });
    },
  });
}
