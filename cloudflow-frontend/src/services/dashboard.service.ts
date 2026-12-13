import { apiClient } from "@/api/client";
import type { APIResponse } from "@/types/api";
import type { DashboardData } from "@/types/dashboard.types";
import { ROLES, type UserRole } from "@/types/roles";
import { getMockDashboardData } from "@/mocks/dashboardMock";

export type DashboardDataMode = "mock" | "api";

// Keep mock mode explicit until the backend exposes role-specific dashboard APIs.
export const DASHBOARD_DATA_MODE: DashboardDataMode = "mock";

const DASHBOARD_ENDPOINTS: Record<UserRole, string> = {
  [ROLES.SUPER_ADMIN]: "/dashboard/super-admin",
  [ROLES.ORG_ADMIN]: "/dashboard/organization",
  [ROLES.MANAGER]: "/dashboard/manager",
  [ROLES.EMPLOYEE]: "/dashboard/employee",
};

async function fetchDashboardFromApi(role: UserRole): Promise<DashboardData> {
  const response = await apiClient.get<APIResponse<DashboardData>>(
    DASHBOARD_ENDPOINTS[role]
  );
  return response.data.data;
}

export const dashboardService = {
  async getSuperAdminDashboard(): Promise<DashboardData> {
    return this.getDashboard(ROLES.SUPER_ADMIN, null);
  },

  async getOrganizationAdminDashboard(organizationId: number | null): Promise<DashboardData> {
    return this.getDashboard(ROLES.ORG_ADMIN, organizationId);
  },

  async getManagerDashboard(organizationId: number | null): Promise<DashboardData> {
    return this.getDashboard(ROLES.MANAGER, organizationId);
  },

  async getEmployeeDashboard(organizationId: number | null): Promise<DashboardData> {
    return this.getDashboard(ROLES.EMPLOYEE, organizationId);
  },

  async getDashboard(
    role: UserRole,
    organizationId: number | null,
    userId: number | null = null,
    userName?: string
  ): Promise<DashboardData> {
    if (DASHBOARD_DATA_MODE === "mock") {
      return getMockDashboardData(role, organizationId, userId, userName);
    }

    // Tenant identity is intentionally not sent by the client; the API must scope
    // organization data using the authenticated principal and enforce RBAC.
    return fetchDashboardFromApi(role);
  },
};
