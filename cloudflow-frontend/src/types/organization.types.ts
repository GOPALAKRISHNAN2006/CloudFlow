export type OrganizationStatus = "Active" | "Suspended" | "Pending";

export interface Organization {
  id: number;
  name: string;
  slug: string;
  description: string;
  contactEmail: string;
  status: OrganizationStatus;
  createdAt: string;
  userCount: number;
  projectCount: number;
  teamCount: number;
}

export interface OrganizationListParams {
  search?: string;
  status?: OrganizationStatus | "all";
  page?: number;
  pageSize?: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface CreateOrganizationPayload {
  name: string;
  slug: string;
  description: string;
  contactEmail: string;
  status: OrganizationStatus;
}

export interface UpdateOrganizationPayload {
  name: string;
  slug: string;
  description: string;
  contactEmail: string;
  status: OrganizationStatus;
}
