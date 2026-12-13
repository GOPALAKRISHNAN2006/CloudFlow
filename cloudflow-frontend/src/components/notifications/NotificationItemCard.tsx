import {
  Archive,
  ExternalLink,
  Mail,
  MailOpen,
  MoreHorizontal,
  Trash2,
} from "lucide-react";

import { Badge, Dropdown, type DropdownItem } from "@/components/common";
import { NotificationCategoryIcon } from "@/components/notifications/NotificationCategoryIcon";
import { NotificationPriorityBadge } from "@/components/notifications/NotificationPriorityBadge";
import {
  NOTIFICATION_CATEGORY_LABELS,
  type Notification,
} from "@/types/notification.types";
import { cn } from "@/utils/cn";

export function formatRelativeTimestamp(iso: string): string {
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return iso.slice(0, 10);
  const diffMin = Math.round((Date.now() - parsed) / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return iso.slice(0, 10);
}

export interface NotificationItemCardProps {
  notification: Notification;
  onOpen: (notification: Notification) => void;
  onMarkRead: (id: string) => void;
  onMarkUnread: (id: string) => void;
  onArchive: (id: string) => void;
  onDelete: (id: string) => void;
}

export function NotificationItemCard({
  notification,
  onOpen,
  onMarkRead,
  onMarkUnread,
  onArchive,
  onDelete,
}: NotificationItemCardProps) {
  const isUnread = notification.status === "UNREAD";
  const isArchived = notification.status === "ARCHIVED";

  const menuItems: DropdownItem[] = [
    ...(isUnread
      ? [
          {
            id: "mark-read",
            label: "Mark as read",
            icon: <MailOpen className="h-3.5 w-3.5" />,
            onClick: () => onMarkRead(notification.id),
          },
        ]
      : [
          {
            id: "mark-unread",
            label: "Mark as unread",
            icon: <Mail className="h-3.5 w-3.5" />,
            onClick: () => onMarkUnread(notification.id),
          },
        ]),
    ...(!isArchived
      ? [
          {
            id: "archive",
            label: "Archive notification",
            icon: <Archive className="h-3.5 w-3.5" />,
            onClick: () => onArchive(notification.id),
          },
        ]
      : []),
    {
      id: "delete",
      label: "Delete notification",
      icon: <Trash2 className="h-3.5 w-3.5" />,
      danger: true,
      dividerBefore: true,
      onClick: () => onDelete(notification.id),
    },
  ];

  return (
    <div
      className={cn(
        "group relative flex items-start gap-3.5 rounded-lg border p-4 transition-colors",
        isUnread
          ? "border-brand-200 bg-brand-50/40 hover:bg-brand-50/70"
          : "border-surface-border bg-surface-card hover:bg-surface-subtle/50"
      )}
    >
      <NotificationCategoryIcon category={notification.category} />

      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => onOpen(notification)}
            className="flex items-center gap-2 text-left font-semibold text-ink-primary hover:text-brand-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded"
          >
            {isUnread && (
              <span
                aria-label="Unread notification"
                className="h-2 w-2 shrink-0 rounded-full bg-brand-500"
              />
            )}
            <span className="text-sm">{notification.title}</span>
          </button>

          <div className="flex flex-wrap items-center gap-1.5">
            <NotificationPriorityBadge priority={notification.priority} />
            <Badge variant="neutral" size="sm">
              {NOTIFICATION_CATEGORY_LABELS[notification.category]}
            </Badge>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-ink-secondary">
          {notification.message}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-2xs text-ink-muted">
          <div className="flex flex-wrap items-center gap-2">
            {notification.actorName && (
              <span>
                By <strong className="text-ink-secondary">{notification.actorName}</strong>
              </span>
            )}
            <span>·</span>
            <time
              dateTime={notification.createdAt}
              title={notification.createdAt}
              className="tabular-nums"
            >
              {formatRelativeTimestamp(notification.createdAt)}
            </time>
            {isArchived && (
              <>
                <span>·</span>
                <Badge variant="neutral" size="sm">
                  Archived
                </Badge>
              </>
            )}
          </div>

          {notification.actionUrl && (
            <button
              type="button"
              onClick={() => onOpen(notification)}
              className="inline-flex items-center gap-1 font-medium text-brand-600 hover:underline"
            >
              Open related item
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="shrink-0">
        <Dropdown
          label={`Actions for ${notification.title}`}
          align="right"
          trigger={
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-surface-border bg-surface-card text-ink-secondary hover:bg-surface-subtle">
              <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
            </span>
          }
          items={menuItems}
        />
      </div>
    </div>
  );
}
