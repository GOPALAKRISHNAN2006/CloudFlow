import { useEffect, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/hooks/useAuth";
import { subscribeAuditUpdates } from "@/mocks/auditEvents";
import { AUDIT_DATA_MODE, auditService } from "@/services/audit.service";
import type {
  AuditActorContext,
  AuditEntityType,
  AuditListParams,
} from "@/types/audit.types";

export function buildAuditActorScope(actor: AuditActorContext) {
  return {
    role: actor.role ?? "anonymous",
    organizationId: actor.organizationId ?? "none",
    userId: actor.userId ?? "none",
  } as const;
}

export const auditKeys = {
  all: ["audit-logs"] as const,
  list: (actor: AuditActorContext, params: AuditListParams) =>
    [...auditKeys.all, "list", buildAuditActorScope(actor), params] as const,
  detail: (actor: AuditActorContext, auditId: string) =>
    [...auditKeys.all, "detail", buildAuditActorScope(actor), auditId] as const,
  entity: (
    actor: AuditActorContext,
    entityType: AuditEntityType,
    entityId: string | number
  ) =>
    [
      ...auditKeys.all,
      "entity",
      buildAuditActorScope(actor),
      entityType,
      String(entityId),
    ] as const,
  actorEvents: (actor: AuditActorContext, targetUserId: number) =>
    [
      ...auditKeys.all,
      "actor",
      buildAuditActorScope(actor),
      targetUserId,
    ] as const,
  metrics: (actor: AuditActorContext) =>
    [...auditKeys.all, "metrics", buildAuditActorScope(actor)] as const,
};

export function useAuditActor(): AuditActorContext {
  const { user, role, organization } = useAuth();
  return useMemo(
    () => ({
      userId: user?.id ?? null,
      role,
      organizationId: organization.id,
      fullName: user?.full_name ?? null,
    }),
    [user?.id, user?.full_name, role, organization.id]
  );
}

const clientSubscribers = new WeakMap<
  ReturnType<typeof useQueryClient>,
  { count: number; unsubscribe: () => void }
>();

/**
 * Reference-counted live audit subscription per QueryClient instance.
 * Prevents duplicate listeners across sibling hooks and cleans up cleanly on unmount.
 */
export function useAuditLiveSubscription(enabled = true) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!enabled || AUDIT_DATA_MODE !== "mock") return;

    let entry = clientSubscribers.get(queryClient);
    if (!entry) {
      const unsubscribe = subscribeAuditUpdates(() => {
        void queryClient.invalidateQueries({ queryKey: auditKeys.all });
      });
      entry = { count: 0, unsubscribe };
      clientSubscribers.set(queryClient, entry);
    }
    entry.count += 1;

    return () => {
      const current = clientSubscribers.get(queryClient);
      if (!current) return;
      current.count -= 1;
      if (current.count <= 0) {
        current.unsubscribe();
        clientSubscribers.delete(queryClient);
      }
    };
  }, [enabled, queryClient]);
}

export function useAuditLogsList(params: AuditListParams) {
  const actor = useAuditActor();
  useAuditLiveSubscription(actor.role !== null);

  return useQuery({
    queryKey: auditKeys.list(actor, params),
    queryFn: () => auditService.listAuditLogs(params, actor),
    enabled: actor.role !== null,
  });
}

export function useAuditLogDetails(auditId: string | null) {
  const actor = useAuditActor();
  return useQuery({
    queryKey: auditKeys.detail(actor, auditId ?? ""),
    queryFn: () => auditService.getAuditLogById(auditId!, actor),
    enabled: actor.role !== null && Boolean(auditId),
  });
}

export function useEntityAuditLogs(
  entityType: AuditEntityType,
  entityId: string | number | null | undefined,
  enabled = true
) {
  const actor = useAuditActor();
  useAuditLiveSubscription(enabled && actor.role !== null && Boolean(entityId));

  return useQuery({
    queryKey: auditKeys.entity(actor, entityType, entityId ?? ""),
    queryFn: () =>
      auditService.getAuditLogsByEntity(entityType, entityId!, actor),
    enabled:
      enabled &&
      actor.role !== null &&
      entityId !== null &&
      entityId !== undefined &&
      String(entityId).length > 0,
  });
}

export function useActorAuditLogs(targetUserId: number | null | undefined) {
  const actor = useAuditActor();
  useAuditLiveSubscription(actor.role !== null && Boolean(targetUserId));

  return useQuery({
    queryKey: auditKeys.actorEvents(actor, targetUserId ?? 0),
    queryFn: () => auditService.getAuditLogsByActor(targetUserId!, actor),
    enabled:
      actor.role !== null &&
      typeof targetUserId === "number" &&
      targetUserId > 0,
  });
}

export function useAuditMetrics(enabled = true) {
  const actor = useAuditActor();
  useAuditLiveSubscription(enabled && actor.role !== null);

  return useQuery({
    queryKey: auditKeys.metrics(actor),
    queryFn: () => auditService.getAuditMetrics(actor),
    enabled: enabled && actor.role !== null,
  });
}

export function useExportAuditLogs() {
  const actor = useAuditActor();
  return useMutation({
    mutationFn: (params: AuditListParams) =>
      auditService.exportAuditLogs(params, actor),
  });
}
