import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/hooks/useAuth";
import { projectService } from "@/services/project.service";
import type {
  AddProjectMemberPayload,
  CreateProjectPayload,
  ProjectActorContext,
  ProjectListParams,
  ProjectStatus,
  UpdateProjectPayload,
} from "@/types/project.types";

export const projectKeys = {
  all: ["projects"] as const,
  lists: (actor: ProjectActorContext) =>
    [
      "projects",
      "list",
      actor.role,
      actor.organizationId,
      actor.userId,
    ] as const,
  list: (actor: ProjectActorContext, params: ProjectListParams) =>
    [
      "projects",
      "list",
      actor.role,
      actor.organizationId,
      actor.userId,
      params,
    ] as const,
  detail: (projectId: number, actor: ProjectActorContext) =>
    [
      "projects",
      "detail",
      projectId,
      actor.role,
      actor.organizationId,
      actor.userId,
    ] as const,
};

export function useProjectActor(): ProjectActorContext {
  const { user, role, organization } = useAuth();
  return {
    userId: user?.id ?? null,
    role,
    organizationId: organization.id,
  };
}

export function useProjectsList(params: ProjectListParams) {
  const actor = useProjectActor();
  return useQuery({
    queryKey: projectKeys.list(actor, params),
    queryFn: () => projectService.listProjects(params, actor),
  });
}

export function useProjectDetails(projectId: number) {
  const actor = useProjectActor();
  return useQuery({
    queryKey: projectKeys.detail(projectId, actor),
    queryFn: () => projectService.getProject(projectId, actor),
    enabled: Number.isFinite(projectId) && projectId > 0,
  });
}

export function useCreateProject() {
  const actor = useProjectActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateProjectPayload) =>
      projectService.createProject(payload, actor),
    onSuccess: (created) => {
      queryClient.setQueryData(projectKeys.detail(created.id, actor), created);
      void queryClient.invalidateQueries({ queryKey: projectKeys.all });
    },
  });
}

export function useUpdateProject(projectId: number) {
  const actor = useProjectActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateProjectPayload) =>
      projectService.updateProject(projectId, payload, actor),
    onSuccess: (updated) => {
      queryClient.setQueryData(projectKeys.detail(projectId, actor), updated);
      void queryClient.invalidateQueries({ queryKey: projectKeys.all });
    },
  });
}

export function useUpdateProjectStatus(projectId?: number) {
  const actor = useProjectActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: ProjectStatus }) =>
      projectService.updateProjectStatus(id, status, actor),
    onSuccess: (updated) => {
      const targetId = projectId ?? updated.id;
      queryClient.setQueryData(projectKeys.detail(targetId, actor), updated);
      void queryClient.invalidateQueries({ queryKey: projectKeys.all });
    },
  });
}

export function useAddProjectMember(projectId: number) {
  const actor = useProjectActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: AddProjectMemberPayload) =>
      projectService.addProjectMember(projectId, payload, actor),
    onSuccess: (updated) => {
      queryClient.setQueryData(projectKeys.detail(projectId, actor), updated);
      void queryClient.invalidateQueries({ queryKey: projectKeys.all });
    },
  });
}

export function useRemoveProjectMember(projectId: number) {
  const actor = useProjectActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: number) =>
      projectService.removeProjectMember(projectId, userId, actor),
    onSuccess: (updated) => {
      queryClient.setQueryData(projectKeys.detail(projectId, actor), updated);
      void queryClient.invalidateQueries({ queryKey: projectKeys.all });
    },
  });
}
