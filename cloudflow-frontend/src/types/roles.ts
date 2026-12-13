/**
 * Centralized role definitions for CloudFlow RBAC route and navigation guards.
 * Note: Frontend role checks only control UI visibility; backend endpoints must
 * independently enforce RBAC and organization-level authorization.
 */
export const ROLES = {
  SUPER_ADMIN: "SUPER_ADMIN",
  ORG_ADMIN: "ORG_ADMIN",
  MANAGER: "MANAGER",
  EMPLOYEE: "EMPLOYEE",
} as const;

export type UserRole = (typeof ROLES)[keyof typeof ROLES];

export const ALL_ROLES: readonly UserRole[] = [
  ROLES.SUPER_ADMIN,
  ROLES.ORG_ADMIN,
  ROLES.MANAGER,
  ROLES.EMPLOYEE,
];

export const ROLE_LABELS: Record<UserRole, string> = {
  [ROLES.SUPER_ADMIN]: "Super Admin",
  [ROLES.ORG_ADMIN]: "Organization Admin",
  [ROLES.MANAGER]: "Manager",
  [ROLES.EMPLOYEE]: "Employee",
};

const ROLE_ALIASES: Record<string, UserRole> = {
  super_admin: ROLES.SUPER_ADMIN,
  "super admin": ROLES.SUPER_ADMIN,
  org_admin: ROLES.ORG_ADMIN,
  "org admin": ROLES.ORG_ADMIN,
  "organization admin": ROLES.ORG_ADMIN,
  manager: ROLES.MANAGER,
  "project manager": ROLES.MANAGER,
  "team lead": ROLES.MANAGER,
  employee: ROLES.EMPLOYEE,
  member: ROLES.EMPLOYEE,
  "incident responder": ROLES.EMPLOYEE,
};

export function normalizeUserRole(rawRole?: string | null): UserRole | null {
  if (!rawRole) return null;
  const trimmed = rawRole.trim();
  const upper = trimmed.toUpperCase();
  if (
    upper === ROLES.SUPER_ADMIN ||
    upper === ROLES.ORG_ADMIN ||
    upper === ROLES.MANAGER ||
    upper === ROLES.EMPLOYEE
  ) {
    return upper as UserRole;
  }
  return ROLE_ALIASES[trimmed.toLowerCase()] ?? null;
}

export function formatRoleLabel(rawRole?: string | null): string {
  const normalized = normalizeUserRole(rawRole);
  if (normalized) return ROLE_LABELS[normalized];
  return rawRole?.trim() || "Member";
}
