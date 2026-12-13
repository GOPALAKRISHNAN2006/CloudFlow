import { ArrowRight, ShieldCheck } from "lucide-react";

import { Badge } from "@/components/common";
import { WorkflowStageBadge } from "@/components/workflows/WorkflowStageBadge";
import { ROLE_LABELS } from "@/types/roles";
import {
  WORKFLOW_REQUIRED_FIELD_LABELS,
  type WorkflowStage,
  type WorkflowTransition,
} from "@/types/workflow.types";

export function WorkflowTransitionList({
  stages,
  transitions,
}: {
  stages: WorkflowStage[];
  transitions: WorkflowTransition[];
}) {
  const stageMap = new Map(stages.map((s) => [s.id, s]));

  if (transitions.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-ink-muted">
        No stage transitions configured yet.
      </p>
    );
  }

  return (
    <div className="space-y-2.5">
      {transitions.map((tr) => {
        const from = stageMap.get(tr.fromStageId);
        const to = stageMap.get(tr.toStageId);
        if (!from || !to) return null;

        return (
          <div
            key={tr.id}
            className="flex flex-col gap-3 rounded-lg border border-surface-border bg-surface-card p-3.5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <WorkflowStageBadge stage={from} />
                <ArrowRight
                  className="h-3.5 w-3.5 text-ink-muted"
                  aria-hidden="true"
                />
                <WorkflowStageBadge stage={to} />
                {tr.requireConfirmation && (
                  <Badge variant="warning" size="sm">
                    <ShieldCheck className="mr-1 h-3 w-3" aria-hidden="true" />
                    Confirmation Required
                  </Badge>
                )}
              </div>
              {tr.description && (
                <p className="text-xs text-ink-secondary">{tr.description}</p>
              )}
              {tr.requiredFields.length > 0 && (
                <p className="text-2xs text-ink-muted">
                  Required fields:{" "}
                  {tr.requiredFields
                    .map((f) => WORKFLOW_REQUIRED_FIELD_LABELS[f])
                    .join(", ")}
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {tr.allowedRoles.map((role) => (
                <Badge key={role} variant="neutral" size="sm">
                  {ROLE_LABELS[role]}
                </Badge>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
