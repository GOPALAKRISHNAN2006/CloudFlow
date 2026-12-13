import { Badge } from "@/components/common";
import type { SemanticVariant } from "@/types/design";
import { TASK_TYPE_LABELS, type TaskType } from "@/types/task.types";

const TYPE_VARIANT: Record<TaskType, SemanticVariant> = {
  FEATURE: "brand",
  BUG: "danger",
  IMPROVEMENT: "info",
  MAINTENANCE: "warning",
  SUPPORT: "neutral",
};

export function TaskTypeBadge({
  taskType,
  size = "sm",
}: {
  taskType: TaskType;
  size?: "sm" | "md";
}) {
  return (
    <Badge variant={TYPE_VARIANT[taskType]} size={size}>
      {TASK_TYPE_LABELS[taskType]}
    </Badge>
  );
}
