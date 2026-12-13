import { Badge } from "@/components/common";

export function WorkflowStatusBadge({
  isActive,
  isDefault = false,
}: {
  isActive: boolean;
  isDefault?: boolean;
}) {
  return (
    <div className="inline-flex flex-wrap items-center gap-1.5">
      <Badge variant={isActive ? "success" : "neutral"} dot size="sm">
        {isActive ? "Active" : "Inactive"}
      </Badge>
      {isDefault && (
        <Badge variant="brand" size="sm">
          Org Default
        </Badge>
      )}
    </div>
  );
}
