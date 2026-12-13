import { BellRing } from "lucide-react";

import { Badge, EmptyState } from "@/components/common";
import {
  ESCALATION_TRIGGER_LABELS,
  type EscalationEvent,
} from "@/types/escalation.types";

export function EscalationTimeline({
  events,
}: {
  events: EscalationEvent[];
}) {
  if (events.length === 0) {
    return (
      <EmptyState
        icon={<BellRing className="h-5 w-5" />}
        title="No simulated escalations recorded"
        description="Eligible escalation levels appear here when evaluated against incident SLA deadlines (no background timers or real notifications run in mock mode)."
      />
    );
  }

  return (
    <ol className="space-y-3">
      {events.map((ev) => (
        <li
          key={ev.id}
          className="flex flex-col gap-1.5 rounded-lg border border-surface-border bg-surface-subtle/40 px-4 py-3 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="warning" size="sm">
                Level {ev.levelNumber}
              </Badge>
              <span className="font-semibold text-ink-primary">
                {ESCALATION_TRIGGER_LABELS[ev.triggerCondition]}
              </span>
              <Badge variant="neutral" size="sm">
                Simulated
              </Badge>
            </div>
            <span className="tabular-nums text-ink-muted">
              {ev.triggeredAt.slice(0, 16).replace("T", " ")} UTC
            </span>
          </div>
          <p className="text-ink-secondary">
            Target: <strong className="text-ink-primary">{ev.targetLabel}</strong> ·{" "}
            {ev.escalationPolicyName}
          </p>
          <p className="text-ink-muted">{ev.notificationDescription}</p>
        </li>
      ))}
    </ol>
  );
}
