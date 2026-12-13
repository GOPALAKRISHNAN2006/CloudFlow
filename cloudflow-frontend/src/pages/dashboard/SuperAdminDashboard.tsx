import { DashboardContent } from "@/components/dashboard/DashboardContent";
import { ROLES } from "@/types/roles";

export function SuperAdminDashboard() {
  return <DashboardContent role={ROLES.SUPER_ADMIN} />;
}
