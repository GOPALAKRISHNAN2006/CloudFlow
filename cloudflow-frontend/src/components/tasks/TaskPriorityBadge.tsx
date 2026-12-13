import { Badge } from "@/components/common";
import type { SemanticVariant } from "@/types/design";
import { TASK_PRIORITY_LABELS, type TaskPriority } from "@/types/task.types";

const PRIORITY_VARIANT: Record<TaskPriority, SemanticVariant> = {
  LOW: "neutral",
  MEDIUM: "info",
  HIGH: "warning",
  CRITICAL: "danger",
};

export function TaskPriorityBadge({
  priority,
  size = "sm",
}: {
  priority: TaskPriority;
  size?: "sm" | "md";
}) {
  return (
    <Badge variant={PRIORITY_VARIANT[priority]} size={size}>
      {TASK_PRIORITY_LABELS[priority]}
    </Badge>
  );
}
