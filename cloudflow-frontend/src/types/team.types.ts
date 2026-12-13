import type { UserRole } from "@/types/roles";

export interface TeamMemberSummary {
  userId: number;
  fullName: string;
  email: string;
  role: UserRole;
}

export interface Team {
  id: number;
  name: string;
  description: string;
  organizationId: number;
  organizationName: string;
  managerId: number;
  managerName: string;
  members: TeamMemberSummary[];
  createdAt: string;
}

export interface TeamListParams {
  search?: string;
  managerId?: number | "all";
  organizationId?: number | "all";
  page?: number;
  pageSize?: number;
}

export interface CreateTeamPayload {
  name: string;
  description: string;
  organizationId: number;
  managerId: number;
  memberIds: number[];
}

export interface UpdateTeamPayload {
  name: string;
  description: string;
  managerId: number;
  memberIds: number[];
}
