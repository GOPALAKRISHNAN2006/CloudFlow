import {
  Archive,
  ArrowUpDown,
  Bell,
  CheckCheck,
  RefreshCw,
  Settings,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  LoadingIndicator,
  Pagination,
  Select,
} from "@/components/common";
import { PageHeader } from "@/components/layout";
import { NotificationItemCard } from "@/components/notifications/NotificationItemCard";
import { NotificationMetricsCards } from "@/components/notifications/NotificationMetricsCards";
import { useAuth } from "@/hooks/useAuth";
import {
  useArchiveAllReadNotifications,
  useArchiveNotification,
  useClearNotificationHistory,
  useDeleteNotification,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useMarkNotificationUnread,
  useNotificationMetrics,
  useNotificationsList,
  useNotificationSubscription,
} from "@/hooks/useNotifications";
import { useToast } from "@/hooks/useToast";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { NOTIFICATION_DATA_MODE } from "@/services/notification.service";
import {
  NOTIFICATION_CATEGORY_LABELS,
  NOTIFICATION_PRIORITY_LABELS,
  type Notification,
  type NotificationCategory,
  type NotificationPriority,
  type NotificationSortOrder,
  type NotificationStatus,
} from "@/types/notification.types";
import { cn } from "@/utils/cn";

type StatusTab = "all" | NotificationStatus;

const PAGE_SIZE = 6;

const TABS: Array<{ id: StatusTab; label: string }> = [
  { id: "all", label: "All" },
  { id: "UNREAD", label: "Unread" },
  { id: "READ", label: "Read" },
  { id: "ARCHIVED", label: "Archived" },
];

export function NotificationsPage() {
  const navigate = useNavigate();
  const { organization } = useAuth();
  const { showToast } = useToast();

  useNotificationSubscription();

  const [activeTab, setActiveTab] = useState<StatusTab>("all");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<NotificationCategory | "all">("all");
  const [priority, setPriority] = useState<NotificationPriority | "all">("all");
  const [sortOrder, setSortOrder] = useState<NotificationSortOrder>("desc");
  const [page, setPage] = useState(1);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const listQuery = useNotificationsList({
    search,
    category,
    priority,
    status: activeTab,
    sortOrder,
    page,
    pageSize: PAGE_SIZE,
  });
  const metricsQuery = useNotificationMetrics();

  const markReadMutation = useMarkNotificationRead();
  const markUnreadMutation = useMarkNotificationUnread();
  const markAllMutation = useMarkAllNotificationsRead();
  const archiveMutation = useArchiveNotification();
  const archiveReadMutation = useArchiveAllReadNotifications();
  const deleteMutation = useDeleteNotification();
  const clearHistoryMutation = useClearNotificationHistory();

  const notifications = listQuery.data?.items ?? [];
  const metrics = metricsQuery.data;

  const handleOpenNotification = (notification: Notification) => {
    if (notification.status === "UNREAD") {
      void markReadMutation.mutateAsync(notification.id);
    }
    if (notification.actionUrl) {
      navigate(notification.actionUrl);
    }
  };

  const categoryOptions = [
    { value: "all", label: "All categories" },
    ...(Object.keys(NOTIFICATION_CATEGORY_LABELS) as NotificationCategory[]).map(
      (cat) => ({
        value: cat,
        label: NOTIFICATION_CATEGORY_LABELS[cat],
      })
    ),
  ];

  const priorityOptions = [
    { value: "all", label: "All priorities" },
    ...(Object.keys(NOTIFICATION_PRIORITY_LABELS) as NotificationPriority[]).map(
      (prio) => ({
        value: prio,
        label: NOTIFICATION_PRIORITY_LABELS[prio],
      })
    ),
  ];

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: organization.name ?? "Workspace", href: "/dashboard" },
        { label: "Notifications" },
      ]}
    >
      <div className="space-y-6">
        <PageHeader
          title="Notifications"
          description="Monitor task assignments, project changes, workflow transitions, incidents, and simulated SLA/escalation alerts."
          badge={
            <div className="flex flex-wrap items-center gap-2">
              {metrics && (
                <Badge variant={metrics.unread > 0 ? "brand" : "neutral"}>
                  {metrics.unread} unread
                </Badge>
              )}
              <Badge
                variant={NOTIFICATION_DATA_MODE === "mock" ? "warning" : "success"}
                dot
              >
                {NOTIFICATION_DATA_MODE === "mock"
                  ? "Mock mode (Simulated)"
                  : "Live API"}
              </Badge>
            </div>
          }
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Settings className="h-3.5 w-3.5" />}
                onClick={() => navigate("/notification-preferences")}
              >
                Preferences
              </Button>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<CheckCheck className="h-3.5 w-3.5" />}
                loading={markAllMutation.isPending}
                disabled={!metrics || metrics.unread === 0}
                onClick={() => {
                  void markAllMutation.mutateAsync().then((res) => {
                    showToast({
                      title: "All notifications marked read",
                      description: `${res.updatedCount} notification(s) updated in local mock inbox.`,
                      variant: "success",
                    });
                  });
                }}
              >
                Mark all read
              </Button>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Archive className="h-3.5 w-3.5" />}
                loading={archiveReadMutation.isPending}
                disabled={!metrics || metrics.read === 0}
                onClick={() => {
                  void archiveReadMutation.mutateAsync().then((res) => {
                    showToast({
                      title: "Read notifications archived",
                      description: `${res.archivedCount} notification(s) moved to Archived.`,
                      variant: "info",
                    });
                  });
                }}
              >
                Archive all read
              </Button>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                disabled={!metrics || metrics.read + metrics.archived === 0}
                onClick={() => setConfirmClearOpen(true)}
              >
                Clear history
              </Button>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                loading={listQuery.isFetching}
                onClick={() => {
                  void listQuery.refetch();
                  void metricsQuery.refetch();
                }}
              >
                Refresh
              </Button>
            </div>
          }
        />

        {metrics && (
          <NotificationMetricsCards metrics={metrics} showCategoryBreakdown />
        )}

        <div className="flex flex-col gap-4">
          <div
            role="tablist"
            aria-label="Notification inbox status filter"
            className="flex flex-wrap gap-2 border-b border-surface-border pb-2"
          >
            {TABS.map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setPage(1);
                  }}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                    selected
                      ? "border border-brand-200 bg-brand-50 text-brand-700"
                      : "text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary"
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <Card className="p-4">
            <div className="grid gap-3 md:grid-cols-4">
              <Input
                aria-label="Search notifications"
                placeholder="Search title, message, or actor..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />

              <Select
                aria-label="Filter notifications by category"
                value={category}
                options={categoryOptions}
                onChange={(e) => {
                  setCategory(e.target.value as NotificationCategory | "all");
                  setPage(1);
                }}
              />

              <Select
                aria-label="Filter notifications by priority"
                value={priority}
                options={priorityOptions}
                onChange={(e) => {
                  setPriority(e.target.value as NotificationPriority | "all");
                  setPage(1);
                }}
              />

              <div className="flex items-center justify-end">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full md:w-auto"
                  leftIcon={<ArrowUpDown className="h-3.5 w-3.5" />}
                  onClick={() =>
                    setSortOrder((prev) => (prev === "desc" ? "asc" : "desc"))
                  }
                >
                  {sortOrder === "desc" ? "Newest first" : "Oldest first"}
                </Button>
              </div>
            </div>
          </Card>

          {listQuery.isLoading ? (
            <LoadingIndicator label="Loading notifications..." fullHeight />
          ) : listQuery.isError ? (
            <Card className="p-6 text-center">
              <p className="font-semibold text-status-danger-text">
                Could not load notifications
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {listQuery.error instanceof Error
                  ? listQuery.error.message
                  : "Unexpected error."}
              </p>
              <Button
                className="mt-4"
                variant="outline"
                onClick={() => void listQuery.refetch()}
              >
                Retry
              </Button>
            </Card>
          ) : notifications.length === 0 ? (
            <EmptyState
              icon={<Bell className="h-6 w-6" />}
              title="No notifications in this view"
              description="Adjust filters or switch inbox tabs to review other workspace alerts."
              actionLabel={
                search || category !== "all" || priority !== "all"
                  ? "Reset Filters"
                  : undefined
              }
              onAction={
                search || category !== "all" || priority !== "all"
                  ? () => {
                      setSearch("");
                      setCategory("all");
                      setPriority("all");
                      setPage(1);
                    }
                  : undefined
              }
            />
          ) : (
            <div className="space-y-3">
              {notifications.map((item) => (
                <NotificationItemCard
                  key={item.id}
                  notification={item}
                  onOpen={handleOpenNotification}
                  onMarkRead={(id) => void markReadMutation.mutateAsync(id)}
                  onMarkUnread={(id) => void markUnreadMutation.mutateAsync(id)}
                  onArchive={(id) => {
                    void archiveMutation.mutateAsync(id).then(() => {
                      showToast({
                        title: "Notification archived",
                        description: "Moved to Archived tab (local mock state).",
                        variant: "info",
                      });
                    });
                  }}
                  onDelete={(id) => {
                    void deleteMutation.mutateAsync(id).then(() => {
                      showToast({
                        title: "Notification deleted",
                        description: "Removed from local mock inbox.",
                        variant: "warning",
                      });
                    });
                  }}
                />
              ))}

              {listQuery.data && listQuery.data.total > PAGE_SIZE && (
                <Pagination
                  currentPage={listQuery.data.page}
                  totalPages={listQuery.data.totalPages}
                  totalItems={listQuery.data.total}
                  pageSize={listQuery.data.pageSize}
                  onPageChange={setPage}
                />
              )}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        loading={clearHistoryMutation.isPending}
        variant="danger"
        title="Clear read & archived notification history?"
        description="This deletes all READ and ARCHIVED notifications from your local mock inbox while preserving unread items."
        confirmLabel="Clear History"
        onConfirm={() => {
          setConfirmClearOpen(false);
          void clearHistoryMutation.mutateAsync().then((res) => {
            showToast({
              title: "History cleared",
              description: `Deleted ${res.clearedCount} read/archived notification(s).`,
              variant: "warning",
            });
          });
        }}
      />
    </DashboardLayout>
  );
}
