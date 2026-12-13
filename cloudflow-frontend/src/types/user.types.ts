import type { UserRole } from "@/types/roles";

export type AccountStatus = "Active" | "Inactive";
export type InvitationStatus = "Accepted" | "Pending" | "Expired";

export interface ManagedUser {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  organizationId: number;
  organizationName: string;
  teamId: number | null;
  teamName: string | null;
  accountStatus: AccountStatus;
  invitationStatus: InvitationStatus;
  joinedAt: string;
}

export interface UserListParams {
  search?: string;
  role?: UserRole | "all";
  status?: AccountStatus | "all";
  organizationId?: number | "all";
  page?: number;
  pageSize?: number;
}

export interface InviteUserPayload {
  fullName: string;
  email: string;
  role: UserRole;
  organizationId: number;
  teamId: number | null;
}

export interface UpdateUserPayload {
  fullName: string;
  email: string;
  role: UserRole;
  teamId: number | null;
  accountStatus: AccountStatus;
}
