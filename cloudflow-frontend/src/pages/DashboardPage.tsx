import { useAuth } from "@/hooks/useAuth";
import {
  EmployeeDashboard,
  ManagerDashboard,
  OrgAdminDashboard,
  SuperAdminDashboard,
} from "@/pages/dashboard";
import { ROLES } from "@/types/roles";

export function DashboardPage() {
  const { role } = useAuth();

  switch (role) {
    case ROLES.SUPER_ADMIN:
      return <SuperAdminDashboard />;
    case ROLES.ORG_ADMIN:
      return <OrgAdminDashboard />;
    case ROLES.MANAGER:
      return <ManagerDashboard />;
    case ROLES.EMPLOYEE:
      return <EmployeeDashboard />;
    default:
      return (
        <div className="flex min-h-64 items-center justify-center">
          <p className="text-sm text-ink-secondary">
            Your account does not have a supported dashboard role.
          </p>
        </div>
      );
  }
}
