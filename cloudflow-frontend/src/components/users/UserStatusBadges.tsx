import { Badge } from "@/components/common";
import type { SemanticVariant } from "@/types/design";
import { ROLES, formatRoleLabel, type UserRole } from "@/types/roles";
import type { AccountStatus, InvitationStatus } from "@/types/user.types";

const ACCOUNT_TONE: Record<AccountStatus, SemanticVariant> = {
  Active: "success",
  Inactive: "neutral",
};

const INVITE_TONE: Record<InvitationStatus, SemanticVariant> = {
  Accepted: "success",
  Pending: "warning",
  Expired: "danger",
};

const ROLE_TONE: Record<UserRole, SemanticVariant> = {
  [ROLES.SUPER_ADMIN]: "brand",
  [ROLES.ORG_ADMIN]: "info",
  [ROLES.MANAGER]: "warning",
  [ROLES.EMPLOYEE]: "neutral",
};

export function AccountStatusBadge({ status }: { status: AccountStatus }) {
  return (
    <Badge variant={ACCOUNT_TONE[status]} dot size="sm">
      {status}
    </Badge>
  );
}

export function InvitationStatusBadge({ status }: { status: InvitationStatus }) {
  return (
    <Badge variant={INVITE_TONE[status]} size="sm">
      {status}
    </Badge>
  );
}

export function UserRoleBadge({ role }: { role: UserRole }) {
  return (
    <Badge variant={ROLE_TONE[role]} size="sm">
      {formatRoleLabel(role)}
    </Badge>
  );
}
