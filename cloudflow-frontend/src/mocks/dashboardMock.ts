import type { SemanticVariant } from "@/types/design";
import { ROLES, type UserRole } from "@/types/roles";
import type {
  ActivityItem,
  DashboardData,
  DashboardStat,
  IncidentSummary,
  NotificationSummary,
  OrganizationSummary,
  ProjectSummary,
  TaskSummary,
  TrendData,
  WorkloadData,
} from "@/types/dashboard.types";
import {
  RECENT_ACTIVITIES,
  RECENT_PROJECTS,
  WORKLOAD_TREND_7D,
} from "@/data/dashboardMock";

const platformOrganizations: OrganizationSummary[] = [
  { id: "org-1", name: "Acme Cloud Corp", users: 248, projects: 14, status: "Active", registeredAt: "Today" },
  { id: "org-2", name: "Northstar Systems", users: 186, projects: 9, status: "Active", registeredAt: "Yesterday" },
  { id: "org-3", name: "Vertex Digital", users: 92, projects: 6, status: "Trial", registeredAt: "2 days ago" },
];

const organizationProjects: ProjectSummary[] = RECENT_PROJECTS.map((project, index) => ({
  ...project,
  completion: [72, 58, 91, 35, 18, 100][index] ?? 0,
}));

const tenantTasks: TaskSummary[] = [
  { id: "CORE-142", title: "Rotate RDS IAM authentication policy", project: "CORE", status: "In Progress", dueDate: "Today", priority: "High", assignee: "Priya Nair" },
  { id: "PAY-087", title: "Validate payment failover runbook", project: "PAY", status: "To Do", dueDate: "Tomorrow", priority: "Critical", assignee: "Rohan Kapoor" },
  { id: "OBS-318", title: "Add latency budget alert to dashboard", project: "OBS", status: "In Review", dueDate: "Jun 18", priority: "Medium", assignee: "Sneha Verma" },
  { id: "SEC-044", title: "Review quarterly access permissions", project: "SEC", status: "To Do", dueDate: "Jun 20", priority: "Low", assignee: "Aarav Mehta" },
];

const tenantIncidents: IncidentSummary[] = [
  { id: "INC-089", title: "Checkout API read-replica lag spike", severity: "SEV-2", status: "Investigating", project: "PAY", updatedAt: "14 mins ago" },
  { id: "INC-091", title: "Elevated authentication latency in EU", severity: "SEV-3", status: "Mitigating", project: "CORE", updatedAt: "38 mins ago" },
  { id: "INC-092", title: "Webhook retry queue growing", severity: "SEV-3", status: "Open", project: "PAY", updatedAt: "1 hour ago" },
];

const tenantWorkload: WorkloadData[] = [
  { name: "Priya", assigned: 18, completed: 13 },
  { name: "Rohan", assigned: 15, completed: 10 },
  { name: "Sneha", assigned: 12, completed: 9 },
  { name: "Kabir", assigned: 11, completed: 8 },
];

const tenantTrends: TrendData[] = WORKLOAD_TREND_7D.map((point) => ({
  period: point.day,
  tasksCompleted: point.tasksCompleted,
  incidentsResolved: point.incidentsResolved,
}));

const tenantActivities: ActivityItem[] = RECENT_ACTIVITIES.map((activity) => ({ ...activity }));

const platformActivities: ActivityItem[] = [
  { id: "platform-1", actor: "CloudFlow Platform", action: "onboarded organization", targetCode: "ORG-028", targetTitle: "Northstar Systems", timestamp: "18 mins ago", variant: "success" },
  { id: "platform-2", actor: "Platform Admin", action: "updated platform access policy", targetCode: "POL-014", targetTitle: "Organization administrator controls", timestamp: "1 hour ago", variant: "brand" },
  { id: "platform-3", actor: "CloudFlow Platform", action: "resolved platform alert", targetCode: "PLAT-012", targetTitle: "API gateway latency returned to baseline", timestamp: "2 hours ago", variant: "info" },
];

const platformIncidents: IncidentSummary[] = [
  { id: "PLAT-012", title: "API gateway latency above platform threshold", severity: "SEV-2", status: "Investigating", project: "Platform API", updatedAt: "18 mins ago" },
  { id: "PLAT-009", title: "Background job queue processing delay", severity: "SEV-3", status: "Mitigating", project: "Platform Workers", updatedAt: "46 mins ago" },
];

const tenantNotifications: NotificationSummary[] = [
  { id: "notif-1", title: "SLA warning · INC-089", description: "Response target is approaching for the Checkout API incident.", timestamp: "4 mins ago", severity: "critical" },
  { id: "notif-2", title: "Approval requested · CORE-142", description: "Priya Nair requested a task transition approval.", timestamp: "19 mins ago", severity: "warning" },
  { id: "notif-3", title: "Project update · OBS", description: "Observability project progress was updated.", timestamp: "1 hour ago", severity: "info" },
];

const stat = (
  id: string,
  label: string,
  value: string,
  metricKey: DashboardStat["metricKey"],
  variant: SemanticVariant,
  description: string
): DashboardStat => ({ id, label, value, metricKey, variant, description });

const statSets: Record<UserRole, DashboardStat[]> = {
  [ROLES.SUPER_ADMIN]: [
    stat("organizations", "Total organizations", "28", "organizations", "brand", "Across the CloudFlow platform"),
    stat("users", "Registered users", "3,840", "users", "info", "Across all organizations"),
    stat("active-organizations", "Active organizations", "24", "activeOrganizations", "success", "4 organizations onboarding"),
    stat("projects", "Total projects", "126", "projects", "neutral", "Platform-wide project count"),
    stat("incidents", "Platform incidents", "7", "incidents", "danger", "Open platform-level incidents"),
  ],
  [ROLES.ORG_ADMIN]: [
    stat("users", "Organization users", "48", "users", "brand", "Members in your organization"),
    stat("projects", "Active projects", "14", "projects", "success", "Across your organization"),
    stat("completed", "Completed tasks", "326", "completedTasks", "info", "Tasks completed this month"),
    stat("pending", "Pending tasks", "86", "pendingTasks", "warning", "Tasks awaiting action"),
    stat("incidents", "Open incidents", "3", "incidents", "danger", "Incidents in your organization"),
  ],
  [ROLES.MANAGER]: [
    stat("projects", "Assigned projects", "4", "projects", "brand", "Projects you lead"),
    stat("tasks", "Team tasks", "86", "tasks", "info", "Tasks across your team"),
    stat("pending", "Pending tasks", "24", "pendingTasks", "warning", "Tasks awaiting action"),
    stat("completed", "Completed tasks", "51", "completedTasks", "success", "Tasks completed this period"),
    stat("overdue", "Overdue tasks", "7", "overdueTasks", "danger", "Past their due date"),
    stat("incidents", "Open incidents", "3", "incidents", "danger", "Incidents in your projects"),
  ],
  [ROLES.EMPLOYEE]: [
    stat("tasks", "My assigned tasks", "8", "tasks", "brand", "Tasks assigned to you"),
    stat("in-progress", "In progress", "3", "inProgress", "info", "Tasks you are working on"),
    stat("completed", "Completed tasks", "16", "completedTasks", "success", "Tasks completed this month"),
    stat("overdue", "Overdue tasks", "1", "overdueTasks", "danger", "Needs your attention"),
  ],
};

function platformTrends(): TrendData[] {
  return [
    { period: "Jan", organizations: 3, registrations: 184, activeUsers: 720 },
    { period: "Feb", organizations: 5, registrations: 226, activeUsers: 810 },
    { period: "Mar", organizations: 4, registrations: 312, activeUsers: 960 },
    { period: "Apr", organizations: 6, registrations: 288, activeUsers: 1100 },
    { period: "May", organizations: 5, registrations: 371, activeUsers: 1240 },
    { period: "Jun", organizations: 5, registrations: 420, activeUsers: 1380 },
  ];
}

function emptyDashboard(
  role: UserRole,
  organizationId: number | null,
  userId: number | null
): DashboardData {
  return {
    role,
    organizationId,
    userId,
    stats: [],
    trends: [],
    workload: [],
    projects: [],
    tasks: [],
    incidents: [],
    activities: [],
    organizations: [],
    notifications: [],
  };
}

export function getMockDashboardData(
  role: UserRole,
  organizationId: number | null,
  userId: number | null = null,
  userName = "Current user"
): DashboardData {
  if (role !== ROLES.SUPER_ADMIN && organizationId === null) {
    return emptyDashboard(role, organizationId, userId);
  }

  if (role === ROLES.SUPER_ADMIN) {
    return {
      ...emptyDashboard(role, null, userId),
      stats: statSets[role],
      trends: platformTrends(),
      workload: [
        { name: "Acme Cloud", assigned: 84, completed: 63 },
        { name: "Northstar", assigned: 72, completed: 55 },
        { name: "Vertex", assigned: 49, completed: 41 },
        { name: "BluePeak", assigned: 38, completed: 29 },
      ],
      organizations: platformOrganizations,
      projects: organizationProjects,
      activities: platformActivities,
      incidents: platformIncidents,
    };
  }

  const scopedProjects = organizationProjects.map((project) => ({ ...project }));
  const scopedTasks = role === ROLES.EMPLOYEE
    ? tenantTasks.slice(0, 3).map((task) => ({ ...task, assignee: userName }))
    : tenantTasks;

  return {
    ...emptyDashboard(role, organizationId, userId),
    stats: statSets[role],
    trends: tenantTrends,
    workload: role === ROLES.EMPLOYEE
      ? [{ name: "My workload", assigned: 8, completed: 3 }]
      : tenantWorkload,
    projects: role === ROLES.EMPLOYEE ? scopedProjects.filter((project) => project.status === "Active").slice(0, 2) : scopedProjects,
    tasks: scopedTasks,
    incidents: role === ROLES.EMPLOYEE ? [] : tenantIncidents,
    activities: tenantActivities,
    notifications: tenantNotifications,
  };
}
