import { DashboardContent } from "@/components/dashboard/DashboardContent";
import { ROLES } from "@/types/roles";

export function EmployeeDashboard() {
  return <DashboardContent role={ROLES.EMPLOYEE} />;
}
