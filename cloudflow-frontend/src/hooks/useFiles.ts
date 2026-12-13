import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/hooks/useAuth";
import { fileService } from "@/services/file.service";
import type {
  FileActorContext,
  FileListParams,
  FileUpdatePayload,
  FileUploadPayload,
  FileVisibility,
} from "@/types/file.types";

export const fileKeys = {
  all: ["files"] as const,
  list: (actor: FileActorContext, params: FileListParams) =>
    [
      "files",
      "list",
      actor.role,
      actor.organizationId,
      actor.userId,
      params,
    ] as const,
  detail: (fileId: string, actor: FileActorContext) =>
    [
      "files",
      "detail",
      fileId,
      actor.role,
      actor.organizationId,
      actor.userId,
    ] as const,
  metrics: (actor: FileActorContext) =>
    [
      "files",
      "metrics",
      actor.role,
      actor.organizationId,
      actor.userId,
    ] as const,
  byProject: (projectId: number, actor: FileActorContext) =>
    [
      "files",
      "entity",
      "PROJECT",
      projectId,
      actor.role,
      actor.organizationId,
      actor.userId,
    ] as const,
  byTask: (taskId: number, actor: FileActorContext) =>
    [
      "files",
      "entity",
      "TASK",
      taskId,
      actor.role,
      actor.organizationId,
      actor.userId,
    ] as const,
  byIncident: (incidentId: number, actor: FileActorContext) =>
    [
      "files",
      "entity",
      "INCIDENT",
      incidentId,
      actor.role,
      actor.organizationId,
      actor.userId,
    ] as const,
};

export function useFileActor(): FileActorContext {
  const { user, role, organization } = useAuth();
  return {
    userId: user?.id ?? null,
    role,
    organizationId: organization.id,
    fullName: user?.full_name ?? null,
    email: user?.email ?? null,
  };
}

export function useFilesList(params: FileListParams = {}) {
  const actor = useFileActor();
  return useQuery({
    queryKey: fileKeys.list(actor, params),
    queryFn: () => fileService.listFiles(params, actor),
    enabled: actor.role !== null,
  });
}

export function useFileDetails(fileId: string) {
  const actor = useFileActor();
  return useQuery({
    queryKey: fileKeys.detail(fileId, actor),
    queryFn: () => fileService.getFileById(fileId, actor),
    enabled: actor.role !== null && Boolean(fileId),
  });
}

export function useFileMetrics() {
  const actor = useFileActor();
  return useQuery({
    queryKey: fileKeys.metrics(actor),
    queryFn: () => fileService.getStorageMetrics(actor),
    enabled: actor.role !== null,
  });
}

export function useProjectFiles(projectId: number) {
  const actor = useFileActor();
  return useQuery({
    queryKey: fileKeys.byProject(projectId, actor),
    queryFn: () => fileService.getFilesByProject(projectId, actor),
    enabled: actor.role !== null && Number.isFinite(projectId) && projectId > 0,
  });
}

export function useTaskFiles(taskId: number) {
  const actor = useFileActor();
  return useQuery({
    queryKey: fileKeys.byTask(taskId, actor),
    queryFn: () => fileService.getFilesByTask(taskId, actor),
    enabled: actor.role !== null && Number.isFinite(taskId) && taskId > 0,
  });
}

export function useIncidentFiles(incidentId: number) {
  const actor = useFileActor();
  return useQuery({
    queryKey: fileKeys.byIncident(incidentId, actor),
    queryFn: () => fileService.getFilesByIncident(incidentId, actor),
    enabled:
      actor.role !== null && Number.isFinite(incidentId) && incidentId > 0,
  });
}

export function useUploadFileMetadata() {
  const queryClient = useQueryClient();
  const actor = useFileActor();
  return useMutation({
    mutationFn: (payload: FileUploadPayload) =>
      fileService.uploadFileMetadata(payload, actor),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: fileKeys.all });
    },
  });
}

export function useUpdateFile(fileId: string) {
  const queryClient = useQueryClient();
  const actor = useFileActor();
  return useMutation({
    mutationFn: (payload: FileUpdatePayload) =>
      fileService.updateFile(fileId, payload, actor),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: fileKeys.all });
    },
  });
}

export function useRenameFile(fileId: string) {
  const queryClient = useQueryClient();
  const actor = useFileActor();
  return useMutation({
    mutationFn: (displayName: string) =>
      fileService.renameFile(fileId, displayName, actor),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: fileKeys.all });
    },
  });
}

export function useChangeFileVisibility(fileId: string) {
  const queryClient = useQueryClient();
  const actor = useFileActor();
  return useMutation({
    mutationFn: (visibility: FileVisibility) =>
      fileService.changeVisibility(fileId, visibility, actor),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: fileKeys.all });
    },
  });
}

export function useDeleteFile() {
  const queryClient = useQueryClient();
  const actor = useFileActor();
  return useMutation({
    mutationFn: (id: string) => fileService.deleteFile(id, actor),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: fileKeys.all });
    },
  });
}
