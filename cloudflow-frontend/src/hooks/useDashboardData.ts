import { useQuery } from "@tanstack/react-query";

import { useAuth } from "@/hooks/useAuth";
import { dashboardService } from "@/services/dashboard.service";
import type { UserRole } from "@/types/roles";

export function useDashboardData(role: UserRole) {
  const { organization, user } = useAuth();

  return useQuery({
    queryKey: ["dashboard", role, organization.id, user?.id],
    queryFn: () =>
      dashboardService.getDashboard(
        role,
        organization.id,
        user?.id ?? null,
        user?.full_name
      ),
  });
}
