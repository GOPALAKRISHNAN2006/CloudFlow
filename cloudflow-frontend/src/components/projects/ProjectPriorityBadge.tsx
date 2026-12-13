import { Badge } from "@/components/common";
import type { SemanticVariant } from "@/types/design";
import {
  PROJECT_PRIORITY_LABELS,
  type ProjectPriority,
} from "@/types/project.types";

const PRIORITY_VARIANT: Record<ProjectPriority, SemanticVariant> = {
  LOW: "neutral",
  MEDIUM: "info",
  HIGH: "warning",
  CRITICAL: "danger",
};

export function ProjectPriorityBadge({
  priority,
  size = "sm",
}: {
  priority: ProjectPriority;
  size?: "sm" | "md";
}) {
  return (
    <Badge variant={PRIORITY_VARIANT[priority]} size={size}>
      {PROJECT_PRIORITY_LABELS[priority]}
    </Badge>
  );
}
