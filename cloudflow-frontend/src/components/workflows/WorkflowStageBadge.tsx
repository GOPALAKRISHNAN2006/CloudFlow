import { Badge } from "@/components/common";
import type { SemanticVariant } from "@/types/design";
import type {
  WorkflowStage,
  WorkflowStageColor,
} from "@/types/workflow.types";

const COLOR_VARIANT: Record<WorkflowStageColor, SemanticVariant> = {
  slate: "neutral",
  blue: "info",
  indigo: "brand",
  amber: "warning",
  emerald: "success",
  rose: "danger",
};

export function WorkflowStageBadge({
  stage,
  showTaskStatus = false,
}: {
  stage: Pick<WorkflowStage, "name" | "color" | "taskStatus">;
  showTaskStatus?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <Badge variant={COLOR_VARIANT[stage.color]} dot size="sm">
        {stage.name}
      </Badge>
      {showTaskStatus && (
        <span className="rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-2xs text-ink-muted">
          {stage.taskStatus}
        </span>
      )}
    </span>
  );
}
