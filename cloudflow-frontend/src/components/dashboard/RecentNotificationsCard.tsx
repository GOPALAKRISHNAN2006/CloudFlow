import { Bell } from "lucide-react";

import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/common";
import { DashboardEmptyState } from "@/components/dashboard/DashboardEmptyState";
import type { NotificationSummary } from "@/types/dashboard.types";

const TONE = {
  critical: "danger",
  warning: "warning",
  info: "info",
  success: "success",
} as const;

export function RecentNotificationsCard({ notifications }: { notifications: NotificationSummary[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent notifications</CardTitle>
        <CardDescription>Updates relevant to your work</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {notifications.length === 0 ? (
          <DashboardEmptyState title="You're all caught up" description="New notifications will appear here." />
        ) : (
          notifications.map((notification) => (
            <div key={notification.id} className="flex gap-3">
              <Bell className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-medium text-ink-primary">{notification.title}</p>
                  <Badge variant={TONE[notification.severity]} size="sm">{notification.severity}</Badge>
                </div>
                <p className="mt-1 text-xs text-ink-secondary">{notification.description}</p>
                <p className="mt-1 text-2xs text-ink-muted">{notification.timestamp}</p>
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
