import { Badge } from "@/components/common";
import type { SemanticVariant } from "@/types/design";
import {
  PROJECT_STATUS_LABELS,
  type ProjectStatus,
} from "@/types/project.types";

const STATUS_VARIANT: Record<ProjectStatus, SemanticVariant> = {
  PLANNING: "info",
  ACTIVE: "success",
  ON_HOLD: "warning",
  COMPLETED: "brand",
  ARCHIVED: "neutral",
};

export function ProjectStatusBadge({
  status,
  size = "sm",
}: {
  status: ProjectStatus;
  size?: "sm" | "md";
}) {
  return (
    <Badge variant={STATUS_VARIANT[status]} dot size={size}>
      {PROJECT_STATUS_LABELS[status]}
    </Badge>
  );
}
