import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FolderKanban,
  ListChecks,
  ShieldAlert,
  Timer,
} from "lucide-react";

import { Card, CardContent } from "@/components/common";
import type {
  AnalyticsSummary,
  TaskAnalytics,
} from "@/types/analytics.types";
import { cn } from "@/utils/cn";

export interface AnalyticsSummaryCardsProps {
  summary: AnalyticsSummary;
  taskAnalytics: TaskAnalytics;
  isPersonalOnly: boolean;
}

interface SummaryTile {
  id: string;
  label: string;
  value: string;
  helper: string;
  icon: typeof FolderKanban;
  accentClass: string;
}

export function AnalyticsSummaryCards({
  summary,
  taskAnalytics,
  isPersonalOnly,
}: AnalyticsSummaryCardsProps) {
  const tiles: SummaryTile[] = isPersonalOnly
    ? [
        {
          id: "my-projects",
          label: "My Projects",
          value: String(summary.totalProjects),
          helper: `${summary.activeProjects} active in current scope`,
          icon: FolderKanban,
          accentClass: "text-brand-600 bg-brand-50 dark:bg-brand-950/40",
        },
        {
          id: "my-tasks",
          label: "My Assigned Tasks",
          value: String(summary.totalTasks),
          helper: `${taskAnalytics.totalEstimatedHours}h estimated effort`,
          icon: ListChecks,
          accentClass:
            "text-status-info-text bg-status-info-bg",
        },
        {
          id: "my-completed",
          label: "Completed Tasks",
          value: String(summary.completedTasks),
          helper: `${taskAnalytics.completedEstimatedHours}h completed effort`,
          icon: CheckCircle2,
          accentClass:
            "text-status-success-text bg-status-success-bg",
        },
        {
          id: "my-overdue",
          label: "Overdue Tasks",
          value: String(summary.overdueTasks),
          helper: `${taskAnalytics.activeTasks} active tasks remaining`,
          icon: AlertTriangle,
          accentClass:
            summary.overdueTasks > 0
              ? "text-status-danger-text bg-status-danger-bg"
              : "text-ink-secondary bg-surface-subtle",
        },
      ]
    : [
        {
          id: "total-projects",
          label: "Projects",
          value: String(summary.totalProjects),
          helper: `${summary.activeProjects} active in selected window`,
          icon: FolderKanban,
          accentClass: "text-brand-600 bg-brand-50 dark:bg-brand-950/40",
        },
        {
          id: "total-tasks",
          label: "Tasks",
          value: String(summary.totalTasks),
          helper: `${summary.completedTasks} done · ${taskAnalytics.totalEstimatedHours}h est.`,
          icon: ListChecks,
          accentClass:
            "text-status-info-text bg-status-info-bg",
        },
        {
          id: "overdue-tasks",
          label: "Overdue Tasks",
          value: String(summary.overdueTasks),
          helper: `${taskAnalytics.activeTasks} active tasks`,
          icon: Clock,
          accentClass:
            summary.overdueTasks > 0
              ? "text-status-warning-text bg-status-warning-bg"
              : "text-ink-secondary bg-surface-subtle",
        },
        {
          id: "open-incidents",
          label: "Open Incidents",
          value: String(summary.openIncidents),
          helper: `${summary.evaluatedIncidentsCount} total in window`,
          icon: ShieldAlert,
          accentClass:
            summary.openIncidents > 0
              ? "text-status-danger-text bg-status-danger-bg"
              : "text-status-success-text bg-status-success-bg",
        },
        {
          id: "sla-compliance",
          label: "SLA Compliance",
          value:
            summary.slaCompliancePercentage !== null
              ? `${summary.slaCompliancePercentage}%`
              : "Unavailable",
          helper:
            summary.evaluatedIncidentsCount > 0
              ? `Simulated across ${summary.evaluatedIncidentsCount} incident(s)`
              : "No evaluated incidents in scope",
          icon: Timer,
          accentClass:
            summary.slaCompliancePercentage === null
              ? "text-ink-muted bg-surface-subtle"
              : summary.slaCompliancePercentage >= 90
                ? "text-status-success-text bg-status-success-bg"
                : "text-status-warning-text bg-status-warning-bg",
        },
      ];

  return (
    <section
      aria-label="Analytics summary metrics"
      className={cn(
        "grid grid-cols-1 gap-4 sm:grid-cols-2",
        tiles.length === 5 ? "xl:grid-cols-5" : "xl:grid-cols-4"
      )}
    >
      {tiles.map((tile) => {
        const Icon = tile.icon;
        return (
          <Card key={tile.id}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-ink-muted">
                    {tile.label}
                  </p>
                  <p className="mt-1.5 text-2xl font-semibold tracking-tight text-ink-primary">
                    {tile.value}
                  </p>
                  <p className="mt-1 text-xs text-ink-secondary truncate">
                    {tile.helper}
                  </p>
                </div>
                <span
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                    tile.accentClass
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </section>
  );
}
