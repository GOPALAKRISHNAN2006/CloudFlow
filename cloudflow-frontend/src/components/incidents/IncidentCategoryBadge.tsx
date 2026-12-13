import { Badge } from "@/components/common";
import type { IncidentCategory } from "@/types/incident.types";

export function IncidentCategoryBadge({
  category,
  size = "sm",
}: {
  category: IncidentCategory;
  size?: "sm" | "md";
}) {
  return (
    <Badge variant="neutral" size={size}>
      {category}
    </Badge>
  );
}
