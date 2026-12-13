import {
  Activity,
  AlertOctagon,
  CheckCircle2,
  Flame,
  ShieldAlert,
  UserX,
} from "lucide-react";

import { Card } from "@/components/common";
import type { IncidentMetrics } from "@/types/incident.types";

export function IncidentMetricsCards({
  metrics,
}: {
  metrics: IncidentMetrics;
}) {
  const cards = [
    {
      label: "Total Incidents",
      value: metrics.total,
      icon: ShieldAlert,
      tone: "bg-brand-50 text-brand-600",
    },
    {
      label: "Open Incidents",
      value: metrics.open,
      icon: AlertOctagon,
      tone: "bg-status-warning-bg text-status-warning-text",
    },
    {
      label: "Critical (SEV1)",
      value: metrics.critical,
      icon: Flame,
      tone: "bg-status-danger-bg text-status-danger-text",
    },
    {
      label: "Investigating",
      value: metrics.investigating,
      icon: Activity,
      tone: "bg-status-info-bg text-status-info-text",
    },
    {
      label: "Resolved / Closed",
      value: metrics.resolved,
      icon: CheckCircle2,
      tone: "bg-status-success-bg text-status-success-text",
    },
    {
      label: "Unassigned",
      value: metrics.unassigned,
      icon: UserX,
      tone: "bg-surface-subtle text-ink-secondary",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <Card key={card.label} className="p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-ink-muted">
                  {card.label}
                </p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-ink-primary">
                  {card.value}
                </p>
              </div>
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${card.tone}`}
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
