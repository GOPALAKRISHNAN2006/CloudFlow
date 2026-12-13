import { ArrowRight } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/common";
import { WorkflowStageBadge } from "@/components/workflows/WorkflowStageBadge";
import type { WorkflowStage, WorkflowTransition } from "@/types/workflow.types";

export function WorkflowPreview({
  name,
  stages,
  transitions,
}: {
  name: string;
  stages: WorkflowStage[];
  transitions: WorkflowTransition[];
}) {
  const ordered = [...stages].sort((a, b) => a.order - b.order);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">Workflow Preview · {name || "Untitled"}</CardTitle>
        <CardDescription>
          {ordered.length} ordered stages · {transitions.length} transition
          rules configured
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap items-center gap-2">
          {ordered.map((stage, idx) => (
            <div key={stage.id} className="inline-flex items-center gap-2">
              <WorkflowStageBadge stage={stage} showTaskStatus />
              {idx < ordered.length - 1 && (
                <ArrowRight
                  className="h-3.5 w-3.5 text-ink-muted"
                  aria-hidden="true"
                />
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
