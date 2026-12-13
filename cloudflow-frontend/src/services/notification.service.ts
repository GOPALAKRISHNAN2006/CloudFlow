import { apiClient, parseApiError } from "@/api/client";
import {
  mockArchiveAllReadNotifications,
  mockArchiveNotification,
  mockClearNotificationHistory,
  mockCreateNotification,
  mockDeleteNotification,
  mockGetNotificationById,
  mockGetNotificationMetrics,
  mockGetNotificationPreferences,
  mockGetUnreadNotificationCount,
  mockListNotifications,
  mockMarkAllNotificationsAsRead,
  mockMarkNotificationAsRead,
  mockMarkNotificationAsUnread,
  mockResetNotificationPreferences,
  mockUpdateNotificationPreferences,
} from "@/mocks/notificationMock";
import type { APIResponse } from "@/types/api";
import type {
  CreateNotificationPayload,
  Notification,
  NotificationActorContext,
  NotificationCategory,
  NotificationListParams,
  NotificationMetrics,
  NotificationPreferences,
} from "@/types/notification.types";
import type { PaginatedResult } from "@/types/organization.types";

export const NOTIFICATION_DATA_MODE: "mock" | "api" = "mock";

export const NOTIFICATION_ENDPOINTS = {
  list: "/notifications",
  detail: (id: string) => `/notifications/${id}`,
  read: (id: string) => `/notifications/${id}/read`,
  unread: (id: string) => `/notifications/${id}/unread`,
  readAll: "/notifications/read-all",
  archive: (id: string) => `/notifications/${id}/archive`,
  archiveRead: "/notifications/archive-read",
  clearHistory: "/notifications/history",
  unreadCount: "/notifications/unread-count",
  metrics: "/notifications/metrics",
  preferences: "/notifications/preferences",
  preferencesReset: "/notifications/preferences/reset",
} as const;

export const notificationService = {
  async listNotifications(
    params: NotificationListParams,
    actor: NotificationActorContext
  ): Promise<PaginatedResult<Notification>> {
    if (NOTIFICATION_DATA_MODE === "mock") {
      return mockListNotifications(params, actor);
    }
    try {
      const response = await apiClient.get<
        APIResponse<PaginatedResult<Notification>>
      >(NOTIFICATION_ENDPOINTS.list, { params });
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async getNotificationById(
    id: string,
    actor: NotificationActorContext
  ): Promise<Notification> {
    if (NOTIFICATION_DATA_MODE === "mock") {
      return mockGetNotificationById(id, actor);
    }
    try {
      const response = await apiClient.get<APIResponse<Notification>>(
        NOTIFICATION_ENDPOINTS.detail(id)
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async createNotification(
    payload: CreateNotificationPayload,
    actor: NotificationActorContext
  ): Promise<Notification> {
    if (NOTIFICATION_DATA_MODE === "mock") {
      return mockCreateNotification(payload, actor);
    }
    try {
      const response = await apiClient.post<APIResponse<Notification>>(
        NOTIFICATION_ENDPOINTS.list,
        payload
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async markNotificationAsRead(
    id: string,
    actor: NotificationActorContext
  ): Promise<Notification> {
    if (NOTIFICATION_DATA_MODE === "mock") {
      return mockMarkNotificationAsRead(id, actor);
    }
    try {
      const response = await apiClient.patch<APIResponse<Notification>>(
        NOTIFICATION_ENDPOINTS.read(id)
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async markNotificationAsUnread(
    id: string,
    actor: NotificationActorContext
  ): Promise<Notification> {
    if (NOTIFICATION_DATA_MODE === "mock") {
      return mockMarkNotificationAsUnread(id, actor);
    }
    try {
      const response = await apiClient.patch<APIResponse<Notification>>(
        NOTIFICATION_ENDPOINTS.unread(id)
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async markAllNotificationsAsRead(
    actor: NotificationActorContext
  ): Promise<{ updatedCount: number }> {
    if (NOTIFICATION_DATA_MODE === "mock") {
      return mockMarkAllNotificationsAsRead(actor);
    }
    try {
      const response = await apiClient.post<
        APIResponse<{ updatedCount: number }>
      >(NOTIFICATION_ENDPOINTS.readAll);
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async archiveNotification(
    id: string,
    actor: NotificationActorContext
  ): Promise<Notification> {
    if (NOTIFICATION_DATA_MODE === "mock") {
      return mockArchiveNotification(id, actor);
    }
    try {
      const response = await apiClient.patch<APIResponse<Notification>>(
        NOTIFICATION_ENDPOINTS.archive(id)
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async archiveAllReadNotifications(
    actor: NotificationActorContext
  ): Promise<{ archivedCount: number }> {
    if (NOTIFICATION_DATA_MODE === "mock") {
      return mockArchiveAllReadNotifications(actor);
    }
    try {
      const response = await apiClient.post<
        APIResponse<{ archivedCount: number }>
      >(NOTIFICATION_ENDPOINTS.archiveRead);
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async deleteNotification(
    id: string,
    actor: NotificationActorContext
  ): Promise<{ deletedId: string }> {
    if (NOTIFICATION_DATA_MODE === "mock") {
      return mockDeleteNotification(id, actor);
    }
    try {
      const response = await apiClient.delete<APIResponse<{ deletedId: string }>>(
        NOTIFICATION_ENDPOINTS.detail(id)
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async clearNotificationHistory(
    actor: NotificationActorContext
  ): Promise<{ clearedCount: number }> {
    if (NOTIFICATION_DATA_MODE === "mock") {
      return mockClearNotificationHistory(actor);
    }
    try {
      const response = await apiClient.delete<
        APIResponse<{ clearedCount: number }>
      >(NOTIFICATION_ENDPOINTS.clearHistory);
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async getUnreadNotificationCount(
    actor: NotificationActorContext
  ): Promise<number> {
    if (NOTIFICATION_DATA_MODE === "mock") {
      return mockGetUnreadNotificationCount(actor);
    }
    try {
      const response = await apiClient.get<APIResponse<{ count: number }>>(
        NOTIFICATION_ENDPOINTS.unreadCount
      );
      return response.data.data.count;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async getNotificationMetrics(
    actor: NotificationActorContext
  ): Promise<NotificationMetrics> {
    if (NOTIFICATION_DATA_MODE === "mock") {
      return mockGetNotificationMetrics(actor);
    }
    try {
      const response = await apiClient.get<APIResponse<NotificationMetrics>>(
        NOTIFICATION_ENDPOINTS.metrics
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async getNotificationPreferences(
    actor: NotificationActorContext,
    targetUserId?: number
  ): Promise<NotificationPreferences> {
    if (NOTIFICATION_DATA_MODE === "mock") {
      return mockGetNotificationPreferences(actor, targetUserId);
    }
    try {
      const response = await apiClient.get<
        APIResponse<NotificationPreferences>
      >(NOTIFICATION_ENDPOINTS.preferences);
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async updateNotificationPreferences(
    updates: {
      inAppEnabled: boolean;
      categories: Record<NotificationCategory, boolean>;
      highPriorityOnly: boolean;
      dailySummaryEnabled: boolean;
    },
    actor: NotificationActorContext,
    targetUserId?: number
  ): Promise<NotificationPreferences> {
    if (NOTIFICATION_DATA_MODE === "mock") {
      return mockUpdateNotificationPreferences(updates, actor, targetUserId);
    }
    try {
      const response = await apiClient.put<
        APIResponse<NotificationPreferences>
      >(NOTIFICATION_ENDPOINTS.preferences, updates);
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async resetNotificationPreferences(
    actor: NotificationActorContext
  ): Promise<NotificationPreferences> {
    if (NOTIFICATION_DATA_MODE === "mock") {
      return mockResetNotificationPreferences(actor);
    }
    try {
      const response = await apiClient.post<
        APIResponse<NotificationPreferences>
      >(NOTIFICATION_ENDPOINTS.preferencesReset);
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },
};
