import { DashboardContent } from "@/components/dashboard/DashboardContent";
import { ROLES } from "@/types/roles";

export function ManagerDashboard() {
  return <DashboardContent role={ROLES.MANAGER} />;
}
