import { Bell, CheckCheck, MailOpen, Settings } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { Dropdown } from "@/components/common";
import {
  formatRelativeTimestamp,
} from "@/components/notifications/NotificationItemCard";
import { NotificationCategoryIcon } from "@/components/notifications/NotificationCategoryIcon";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationsList,
  useNotificationSubscription,
  useUnreadNotificationCount,
} from "@/hooks/useNotifications";
import { useToast } from "@/hooks/useToast";
import type { Notification } from "@/types/notification.types";
import { cn } from "@/utils/cn";

export function NotificationMenu() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  useNotificationSubscription();

  const unreadQuery = useUnreadNotificationCount();
  const listQuery = useNotificationsList({ page: 1, pageSize: 8 });
  const markReadMutation = useMarkNotificationRead();
  const markAllMutation = useMarkAllNotificationsRead();

  const unreadCount = unreadQuery.data ?? 0;
  const items = listQuery.data?.items ?? [];

  const handleMarkAllRead = () => {
    void markAllMutation.mutateAsync().then(() => {
      showToast({
        title: "Notifications marked as read",
        description: "All unread workspace notifications cleared (local mock state).",
        variant: "success",
      });
    });
  };

  const handleItemClick = (item: Notification) => {
    if (item.status === "UNREAD") {
      void markReadMutation.mutateAsync(item.id);
    }
    if (item.actionUrl) {
      navigate(item.actionUrl);
    } else {
      navigate("/notifications");
    }
  };

  return (
    <Dropdown
      label="Workspace notifications"
      align="right"
      menuClassName="w-80 sm:w-96 p-0"
      trigger={
        <span className="relative inline-flex h-9 w-9 items-center justify-center rounded-md border border-surface-border bg-surface-card text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink-primary">
          <Bell className="h-4 w-4" aria-hidden="true" />
          {unreadCount > 0 && (
            <span
              aria-label={`${unreadCount} unread notifications`}
              className="absolute -right-1 -top-1 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-semibold text-white tabular-nums"
            >
              {unreadCount}
            </span>
          )}
        </span>
      }
    >
      <div className="flex items-center justify-between border-b border-surface-border px-4 py-3">
        <div>
          <p className="text-sm font-semibold text-ink-primary">Notifications</p>
          <p className="text-xs text-ink-muted">
            {unreadCount > 0 ? `${unreadCount} unread alerts` : "All caught up"}
          </p>
        </div>
        <div className="flex items-center gap-1">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              disabled={markAllMutation.isPending}
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-brand-600 hover:bg-brand-50"
            >
              <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Mark all read
            </button>
          )}
          <button
            type="button"
            aria-label="Notification preferences"
            onClick={() => navigate("/notification-preferences")}
            className="inline-flex h-7 w-7 items-center justify-center rounded text-ink-muted hover:bg-surface-subtle hover:text-ink-primary"
          >
            <Settings className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="max-h-80 divide-y divide-surface-border-subtle overflow-y-auto">
        {items.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <p className="text-xs font-medium text-ink-primary">
              No notifications in your inbox
            </p>
            <p className="mt-1 text-2xs text-ink-muted">
              Task, project, incident, and SLA alerts will appear here.
            </p>
          </div>
        ) : (
          items.map((item) => {
            const isUnread = item.status === "UNREAD";
            return (
              <div
                key={item.id}
                className={cn(
                  "flex items-start gap-3 px-4 py-3 transition-colors hover:bg-surface-subtle",
                  isUnread && "bg-brand-50/40"
                )}
              >
                <NotificationCategoryIcon category={item.category} size="sm" />
                <button
                  type="button"
                  onClick={() => handleItemClick(item)}
                  className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 min-w-0">
                      {isUnread && (
                        <span
                          className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500"
                          aria-hidden="true"
                        />
                      )}
                      <span className="truncate text-xs font-semibold text-ink-primary">
                        {item.title}
                      </span>
                    </span>
                    <span className="shrink-0 text-2xs tabular-nums text-ink-muted">
                      {formatRelativeTimestamp(item.createdAt)}
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-xs text-ink-secondary">
                    {item.message}
                  </p>
                </button>
                {isUnread && (
                  <button
                    type="button"
                    aria-label={`Mark "${item.title}" as read`}
                    onClick={(e) => {
                      e.stopPropagation();
                      void markReadMutation.mutateAsync(item.id);
                    }}
                    className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-ink-muted hover:bg-brand-50 hover:text-brand-600"
                    title="Mark as read"
                  >
                    <MailOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>

      <div className="border-t border-surface-border px-4 py-2.5 text-center">
        <button
          type="button"
          onClick={() => navigate("/notifications")}
          className="text-xs font-medium text-brand-600 hover:text-brand-700"
        >
          View all notifications
        </button>
      </div>
    </Dropdown>
  );
}
