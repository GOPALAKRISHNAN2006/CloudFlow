import {
  Building2,
  CheckSquare,
  CircleCheck,
  Clock3,
  FolderKanban,
  ShieldAlert,
  Users,
} from "lucide-react";

import { Badge, Card } from "@/components/common";
import type { DashboardStat } from "@/types/dashboard.types";
import { cn } from "@/utils/cn";

const METRIC_ICONS: Record<DashboardStat["metricKey"], typeof FolderKanban> = {
  organizations: Building2,
  activeOrganizations: Building2,
  users: Users,
  projects: FolderKanban,
  tasks: CheckSquare,
  pendingTasks: Clock3,
  completedTasks: CircleCheck,
  inProgress: Clock3,
  overdueTasks: Clock3,
  incidents: ShieldAlert,
};

const ICON_TONE: Record<DashboardStat["variant"], string> = {
  neutral: "bg-surface-subtle text-ink-secondary",
  brand: "bg-brand-50 text-brand-600",
  info: "bg-status-info-bg text-status-info-text",
  danger: "bg-status-danger-bg text-status-danger-text",
  success: "bg-status-success-bg text-status-success-text",
  warning: "bg-status-warning-bg text-status-warning-text",
};

export function StatCard({ stat }: { stat: DashboardStat }) {
  const Icon = METRIC_ICONS[stat.metricKey];

  return (
    <Card className="p-5 transition-shadow duration-fast hover:shadow-cf-sm">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
          {stat.label}
        </p>
        <div
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
            ICON_TONE[stat.variant]
          )}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </div>
      </div>

      <p className="mt-3 text-3xl font-bold tracking-tight text-ink-primary tabular-nums">
        {stat.value}
      </p>

      <div className="mt-3 flex items-center gap-2">
        {stat.delta && (
          <Badge variant={stat.variant} size="sm">
            {stat.delta}
          </Badge>
        )}
        <span className="text-xs text-ink-muted">{stat.description}</span>
      </div>
    </Card>
  );
}
