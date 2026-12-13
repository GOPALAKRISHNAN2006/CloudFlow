import { ArrowUpRight, BellRing } from "lucide-react";
import { Link } from "react-router-dom";

import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/common";
import {
  ESCALATION_TRIGGER_LABELS,
  type EscalationEvent,
} from "@/types/escalation.types";

export function EscalationSummaryCard({
  events,
}: {
  events: EscalationEvent[];
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <div>
          <CardTitle className="flex items-center gap-2 text-sm">
            <BellRing className="h-4 w-4 text-status-warning-text" aria-hidden="true" />
            Recent Simulated Escalations
          </CardTitle>
          <CardDescription>
            Deterministic mock escalation events (no live notifications sent)
          </CardDescription>
        </div>
        <Link
          to="/escalation-policies"
          className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:underline"
        >
          Policies
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </CardHeader>
      <CardContent>
        {events.length === 0 ? (
          <p className="py-6 text-center text-xs text-ink-muted">
            No escalation events recorded in current workspace scope.
          </p>
        ) : (
          <ul className="space-y-2.5">
            {events.slice(0, 4).map((ev) => (
              <li
                key={ev.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-surface-border bg-surface-subtle/40 px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <Link
                    to={`/incidents/${ev.incidentId}`}
                    className="font-mono font-semibold text-brand-600 hover:underline"
                  >
                    {ev.incidentNumber}
                  </Link>{" "}
                  <span className="font-medium text-ink-primary">
                    · Level {ev.levelNumber}
                  </span>
                  <p className="truncate text-ink-secondary">
                    {ESCALATION_TRIGGER_LABELS[ev.triggerCondition]} →{" "}
                    {ev.targetLabel}
                  </p>
                </div>
                <Badge variant="warning" size="sm">
                  Simulated
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
