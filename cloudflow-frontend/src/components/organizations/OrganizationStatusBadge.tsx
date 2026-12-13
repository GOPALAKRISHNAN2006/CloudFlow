import { Badge } from "@/components/common";
import type { SemanticVariant } from "@/types/design";
import type { OrganizationStatus } from "@/types/organization.types";

const ORG_STATUS_TONE: Record<OrganizationStatus, SemanticVariant> = {
  Active: "success",
  Pending: "warning",
  Suspended: "danger",
};

export function OrganizationStatusBadge({ status }: { status: OrganizationStatus }) {
  return (
    <Badge variant={ORG_STATUS_TONE[status]} dot size="sm">
      {status}
    </Badge>
  );
}
