import {
  Activity,
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Percent,
  ShieldX,
} from "lucide-react";

import { Card } from "@/components/common";
import type { SlaMetrics } from "@/types/sla.types";

export function SlaMetricsCards({ metrics }: { metrics: SlaMetrics }) {
  const cards = [
    {
      label: "Evaluated Incidents",
      value: String(metrics.totalEvaluated),
      icon: Activity,
      tone: "bg-brand-50 text-brand-600",
    },
    {
      label: "SLA Met / Within",
      value: String(metrics.met + metrics.withinTarget),
      icon: CheckCircle2,
      tone: "bg-status-success-bg text-status-success-text",
    },
    {
      label: "SLA At Risk",
      value: String(metrics.atRisk),
      icon: AlertTriangle,
      tone: "bg-status-warning-bg text-status-warning-text",
    },
    {
      label: "SLA Breached",
      value: String(metrics.breached),
      icon: ShieldX,
      tone: "bg-status-danger-bg text-status-danger-text",
    },
    {
      label: "Response Compliance",
      value: `${metrics.responseCompliancePercentage}%`,
      icon: Percent,
      tone: "bg-status-info-bg text-status-info-text",
    },
    {
      label: "Resolution Compliance",
      value: `${metrics.resolutionCompliancePercentage}%`,
      icon: Percent,
      tone: "bg-brand-50 text-brand-600",
    },
    {
      label: "Simulated Escalations",
      value: String(metrics.escalationCount),
      icon: BellRing,
      tone: "bg-surface-subtle text-ink-primary",
    },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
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
  );
}
