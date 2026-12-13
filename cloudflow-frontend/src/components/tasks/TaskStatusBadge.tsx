import { Badge } from "@/components/common";
import type { SemanticVariant } from "@/types/design";
import { TASK_STATUS_LABELS, type TaskStatus } from "@/types/task.types";

const STATUS_VARIANT: Record<TaskStatus, SemanticVariant> = {
  TODO: "neutral",
  IN_PROGRESS: "info",
  IN_REVIEW: "brand",
  BLOCKED: "danger",
  DONE: "success",
  CANCELLED: "warning",
};

export function TaskStatusBadge({
  status,
  size = "sm",
}: {
  status: TaskStatus;
  size?: "sm" | "md";
}) {
  return (
    <Badge variant={STATUS_VARIANT[status]} dot size={size}>
      {TASK_STATUS_LABELS[status]}
    </Badge>
  );
}
