import { DashboardContent } from "@/components/dashboard/DashboardContent";
import { ROLES } from "@/types/roles";

export function OrgAdminDashboard() {
  return <DashboardContent role={ROLES.ORG_ADMIN} />;
}
