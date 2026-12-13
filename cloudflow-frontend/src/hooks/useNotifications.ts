import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { useAuth } from "@/hooks/useAuth";
import { subscribeNotificationUpdates } from "@/mocks/notificationEvents";
import { notificationService } from "@/services/notification.service";
import type {
  CreateNotificationPayload,
  NotificationActorContext,
  NotificationCategory,
  NotificationListParams,
} from "@/types/notification.types";

export const notificationKeys = {
  all: ["notifications"] as const,
  list: (actor: NotificationActorContext, params: NotificationListParams) =>
    [
      "notifications",
      "list",
      actor.role,
      actor.organizationId,
      actor.userId,
      params,
    ] as const,
  detail: (id: string, actor: NotificationActorContext) =>
    [
      "notifications",
      "detail",
      id,
      actor.role,
      actor.organizationId,
      actor.userId,
    ] as const,
  unreadCount: (actor: NotificationActorContext) =>
    [
      "notifications",
      "unread-count",
      actor.role,
      actor.organizationId,
      actor.userId,
    ] as const,
  metrics: (actor: NotificationActorContext) =>
    [
      "notifications",
      "metrics",
      actor.role,
      actor.organizationId,
      actor.userId,
    ] as const,
  preferences: (actor: NotificationActorContext) =>
    [
      "notifications",
      "preferences",
      actor.role,
      actor.organizationId,
      actor.userId,
    ] as const,
};

export function useNotificationActor(): NotificationActorContext {
  const { user, role, organization } = useAuth();
  return {
    userId: user?.id ?? null,
    role,
    organizationId: organization.id,
    fullName: user?.full_name ?? null,
  };
}

/**
 * Coordinates a single shared QueryClient subscription per (queryClient, userId)
 * so multiple mounted components (e.g. Header + NotificationsPage) do not attach duplicate listeners.
 */
const activeSubscriptions = new WeakMap<
  object,
  { userId: number; refs: number; unsubscribe: () => void }
>();

export function useNotificationSubscription(): void {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? null;

  useEffect(() => {
    if (userId === null) return;

    const current = activeSubscriptions.get(queryClient);
    if (current && current.userId === userId) {
      current.refs += 1;
      return () => {
        current.refs -= 1;
        if (current.refs <= 0) {
          current.unsubscribe();
          activeSubscriptions.delete(queryClient);
        }
      };
    }

    if (current) {
      current.unsubscribe();
      activeSubscriptions.delete(queryClient);
    }

    const unsubscribe = subscribeNotificationUpdates((event) => {
      if (event.recipientUserId === userId) {
        void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
        void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      }
    });

    const entry = { userId, refs: 1, unsubscribe };
    activeSubscriptions.set(queryClient, entry);

    return () => {
      entry.refs -= 1;
      if (entry.refs <= 0) {
        entry.unsubscribe();
        if (activeSubscriptions.get(queryClient) === entry) {
          activeSubscriptions.delete(queryClient);
        }
      }
    };
  }, [queryClient, userId]);
}

export function useNotificationsList(params: NotificationListParams = {}) {
  const actor = useNotificationActor();
  return useQuery({
    queryKey: notificationKeys.list(actor, params),
    queryFn: () => notificationService.listNotifications(params, actor),
    enabled: actor.userId !== null && actor.role !== null,
  });
}

export function useNotificationDetails(id: string) {
  const actor = useNotificationActor();
  return useQuery({
    queryKey: notificationKeys.detail(id, actor),
    queryFn: () => notificationService.getNotificationById(id, actor),
    enabled: actor.userId !== null && actor.role !== null && Boolean(id),
  });
}

export function useUnreadNotificationCount() {
  const actor = useNotificationActor();
  return useQuery({
    queryKey: notificationKeys.unreadCount(actor),
    queryFn: () => notificationService.getUnreadNotificationCount(actor),
    enabled: actor.userId !== null && actor.role !== null,
  });
}

export function useNotificationMetrics() {
  const actor = useNotificationActor();
  return useQuery({
    queryKey: notificationKeys.metrics(actor),
    queryFn: () => notificationService.getNotificationMetrics(actor),
    enabled: actor.userId !== null && actor.role !== null,
  });
}

export function useNotificationPreferences() {
  const actor = useNotificationActor();
  return useQuery({
    queryKey: notificationKeys.preferences(actor),
    queryFn: () => notificationService.getNotificationPreferences(actor),
    enabled: actor.userId !== null && actor.role !== null,
  });
}

export function useCreateNotification() {
  const queryClient = useQueryClient();
  const actor = useNotificationActor();
  return useMutation({
    mutationFn: (payload: CreateNotificationPayload) =>
      notificationService.createNotification(payload, actor),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: notificationKeys.all });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  const actor = useNotificationActor();
  return useMutation({
    mutationFn: (id: string) =>
      notificationService.markNotificationAsRead(id, actor),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: notificationKeys.all });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useMarkNotificationUnread() {
  const queryClient = useQueryClient();
  const actor = useNotificationActor();
  return useMutation({
    mutationFn: (id: string) =>
      notificationService.markNotificationAsUnread(id, actor),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: notificationKeys.all });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  const actor = useNotificationActor();
  return useMutation({
    mutationFn: () => notificationService.markAllNotificationsAsRead(actor),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: notificationKeys.all });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useArchiveNotification() {
  const queryClient = useQueryClient();
  const actor = useNotificationActor();
  return useMutation({
    mutationFn: (id: string) =>
      notificationService.archiveNotification(id, actor),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: notificationKeys.all });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useArchiveAllReadNotifications() {
  const queryClient = useQueryClient();
  const actor = useNotificationActor();
  return useMutation({
    mutationFn: () => notificationService.archiveAllReadNotifications(actor),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: notificationKeys.all });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useDeleteNotification() {
  const queryClient = useQueryClient();
  const actor = useNotificationActor();
  return useMutation({
    mutationFn: (id: string) => notificationService.deleteNotification(id, actor),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: notificationKeys.all });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useClearNotificationHistory() {
  const queryClient = useQueryClient();
  const actor = useNotificationActor();
  return useMutation({
    mutationFn: () => notificationService.clearNotificationHistory(actor),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: notificationKeys.all });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useUpdateNotificationPreferences() {
  const queryClient = useQueryClient();
  const actor = useNotificationActor();
  return useMutation({
    mutationFn: (updates: {
      inAppEnabled: boolean;
      categories: Record<NotificationCategory, boolean>;
      highPriorityOnly: boolean;
      dailySummaryEnabled: boolean;
    }) => notificationService.updateNotificationPreferences(updates, actor),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    },
  });
}

export function useResetNotificationPreferences() {
  const queryClient = useQueryClient();
  const actor = useNotificationActor();
  return useMutation({
    mutationFn: () => notificationService.resetNotificationPreferences(actor),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    },
  });
}
