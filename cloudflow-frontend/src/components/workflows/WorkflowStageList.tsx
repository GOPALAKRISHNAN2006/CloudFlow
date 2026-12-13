import { ArrowRight, CheckCircle2 } from "lucide-react";

import { Badge } from "@/components/common";
import { WorkflowStageBadge } from "@/components/workflows/WorkflowStageBadge";
import type { WorkflowStage } from "@/types/workflow.types";

export function WorkflowStageList({ stages }: { stages: WorkflowStage[] }) {
  const ordered = [...stages].sort((a, b) => a.order - b.order);

  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {ordered.map((stage, idx) => (
        <div
          key={stage.id}
          className="relative flex flex-col justify-between rounded-lg border border-surface-border bg-surface-subtle/40 p-3.5"
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-2xs font-semibold text-ink-muted">
                STAGE {stage.order}
              </span>
              <div className="flex items-center gap-1.5">
                {stage.isTerminal && (
                  <Badge variant="neutral" size="sm">
                    <CheckCircle2 className="mr-1 h-3 w-3" aria-hidden="true" />
                    Terminal
                  </Badge>
                )}
                {idx < ordered.length - 1 && (
                  <ArrowRight
                    className="hidden h-3.5 w-3.5 text-ink-muted xl:inline"
                    aria-hidden="true"
                  />
                )}
              </div>
            </div>

            <WorkflowStageBadge stage={stage} showTaskStatus />

            <p className="text-xs leading-relaxed text-ink-secondary">
              {stage.description}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
