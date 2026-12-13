import {
  Archive,
  Bell,
  BellDot,
  CheckCircle2,
  Flame,
} from "lucide-react";

import { Badge, Card } from "@/components/common";
import {
  NOTIFICATION_CATEGORY_LABELS,
  type NotificationMetrics,
} from "@/types/notification.types";

export function NotificationMetricsCards({
  metrics,
  showCategoryBreakdown = false,
}: {
  metrics: NotificationMetrics;
  showCategoryBreakdown?: boolean;
}) {
  const cards = [
    {
      label: "Total Notifications",
      value: metrics.total,
      icon: Bell,
      tone: "bg-brand-50 text-brand-600",
    },
    {
      label: "Unread Inbox",
      value: metrics.unread,
      icon: BellDot,
      tone: "bg-status-info-bg text-status-info-text",
    },
    {
      label: "Read",
      value: metrics.read,
      icon: CheckCircle2,
      tone: "bg-status-success-bg text-status-success-text",
    },
    {
      label: "Archived",
      value: metrics.archived,
      icon: Archive,
      tone: "bg-surface-subtle text-ink-secondary",
    },
    {
      label: "High / Urgent Active",
      value: metrics.highPriority,
      icon: Flame,
      tone: "bg-status-danger-bg text-status-danger-text",
    },
  ];

  const activeCategories = metrics.byCategory.filter((b) => b.count > 0);

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.label} className="p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-ink-muted">
                    {card.label}
                  </p>
                  <p className="mt-1 text-xl font-bold tabular-nums text-ink-primary">
                    {card.value}
                  </p>
                </div>
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${card.tone}`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
            </Card>
          );
        })}
      </div>

      {showCategoryBreakdown && activeCategories.length > 0 && (
        <div
          aria-label="Notification category breakdown"
          className="flex flex-wrap items-center gap-2 text-xs"
        >
          <span className="font-medium text-ink-muted">By category:</span>
          {activeCategories.map((item) => (
            <Badge key={item.category} variant="neutral" size="sm">
              {NOTIFICATION_CATEGORY_LABELS[item.category]}: {item.count}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
