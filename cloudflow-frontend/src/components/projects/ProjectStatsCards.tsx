import {
  CheckCircle2,
  FolderKanban,
  PauseCircle,
  ShieldAlert,
} from "lucide-react";

import { Card } from "@/components/common";
import type { Project } from "@/types/project.types";

export function ProjectStatsCards({ projects }: { projects: Project[] }) {
  const total = projects.length;
  const activeCount = projects.filter((p) => p.status === "ACTIVE").length;
  const completedCount = projects.filter((p) => p.status === "COMPLETED").length;
  const openIncidents = projects.reduce(
    (sum, p) => sum + p.stats.openIncidents,
    0
  );
  const attentionCount = projects.filter(
    (p) => p.status === "ON_HOLD" || p.priority === "CRITICAL"
  ).length;

  const cards = [
    {
      label: "Visible Projects",
      value: total,
      helper: "Within authorized scope",
      icon: FolderKanban,
      tone: "bg-brand-50 text-brand-600",
    },
    {
      label: "Active Execution",
      value: activeCount,
      helper: `${completedCount} completed`,
      icon: CheckCircle2,
      tone: "bg-status-success-bg text-status-success-text",
    },
    {
      label: "Critical / On Hold",
      value: attentionCount,
      helper: "Needs lead review",
      icon: PauseCircle,
      tone: "bg-status-warning-bg text-status-warning-text",
    },
    {
      label: "Open Incidents",
      value: openIncidents,
      helper: "Across listed projects",
      icon: ShieldAlert,
      tone:
        openIncidents > 0
          ? "bg-status-danger-bg text-status-danger-text"
          : "bg-surface-subtle text-ink-muted",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <Card key={card.label} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-ink-muted">
                  {card.label}
                </p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-ink-primary">
                  {card.value}
                </p>
                <p className="mt-1 text-xs text-ink-secondary">{card.helper}</p>
              </div>
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${card.tone}`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
