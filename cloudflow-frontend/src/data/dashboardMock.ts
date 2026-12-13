import type { SemanticVariant } from "@/types/design";

export interface DemoUser {
  name: string;
  email: string;
  roleLabel: string;
  organization: string;
  organizationSlug: string;
}

export interface DemoNotification {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  severity: "critical" | "warning" | "info" | "success";
  unread: boolean;
}

export interface DashboardStat {
  id: string;
  label: string;
  value: string;
  delta: string;
  deltaLabel: string;
  variant: SemanticVariant;
  metricKey: "projects" | "tasks" | "incidents" | "sla";
}

export interface ActivityEvent {
  id: string;
  actor: string;
  action: string;
  targetCode: string;
  targetTitle: string;
  timestamp: string;
  variant: SemanticVariant;
}

export interface ProjectSummary {
  id: string;
  key: string;
  name: string;
  team: string;
  lead: string;
  status: "Active" | "On Hold" | "Planned" | "Completed";
  openTasks: number;
  openIncidents: number;
  slaHealth: string;
  updatedAt: string;
}

export interface ThroughputPoint {
  day: string;
  tasksCompleted: number;
  incidentsResolved: number;
}

export const DEMO_USER: DemoUser = {
  name: "Aarav Mehta",
  email: "aarav.mehta@acmecloud.io",
  roleLabel: "Organization Admin",
  organization: "Acme Cloud Corp",
  organizationSlug: "acme-cloud",
};

export const INITIAL_NOTIFICATIONS: DemoNotification[] = [
  {
    id: "notif-1",
    title: "SEV-1 SLA Warning · INC-089",
    description: "Database connection pool spike approaching 15m response threshold.",
    timestamp: "4m ago",
    severity: "critical",
    unread: true,
  },
  {
    id: "notif-2",
    title: "Approval Requested · CORE-142",
    description: "Priya Nair requested transition from In Review to Production Ready.",
    timestamp: "19m ago",
    severity: "warning",
    unread: true,
  },
  {
    id: "notif-3",
    title: "Workflow Published · Incident Triage v2",
    description: "Updated escalation rule applied to active SEV-1/SEV-2 incidents.",
    timestamp: "1h ago",
    severity: "info",
    unread: true,
  },
  {
    id: "notif-4",
    title: "Incident Resolved · INC-084",
    description: "Payment webhook latency stabilized; RCA summary attached.",
    timestamp: "3h ago",
    severity: "success",
    unread: false,
  },
];

export const DASHBOARD_STATS: DashboardStat[] = [
  {
    id: "stat-projects",
    label: "Active Projects",
    value: "14",
    delta: "+2",
    deltaLabel: "this month",
    variant: "brand",
    metricKey: "projects",
  },
  {
    id: "stat-tasks",
    label: "Open Workflow Tasks",
    value: "86",
    delta: "-11%",
    deltaLabel: "vs last week",
    variant: "info",
    metricKey: "tasks",
  },
  {
    id: "stat-incidents",
    label: "Active Incidents",
    value: "3",
    delta: "1 SEV-1",
    deltaLabel: "2 SEV-3",
    variant: "danger",
    metricKey: "incidents",
  },
  {
    id: "stat-sla",
    label: "SLA Compliance",
    value: "98.4%",
    delta: "+1.2%",
    deltaLabel: "30-day rolling",
    variant: "success",
    metricKey: "sla",
  },
];

export const RECENT_ACTIVITIES: ActivityEvent[] = [
  {
    id: "act-1",
    actor: "Priya Nair",
    action: "requested approval on",
    targetCode: "CORE-142",
    targetTitle: "Rotate RDS IAM authentication policy",
    timestamp: "6 mins ago",
    variant: "warning",
  },
  {
    id: "act-2",
    actor: "Rohan Kapoor",
    action: "acknowledged incident",
    targetCode: "INC-089",
    targetTitle: "Checkout API read-replica lag spike",
    timestamp: "14 mins ago",
    variant: "danger",
  },
  {
    id: "act-3",
    actor: "Sneha Verma",
    action: "moved task to Done",
    targetCode: "PLAT-318",
    targetTitle: "S3 pre-signed URL MIME validation",
    timestamp: "42 mins ago",
    variant: "success",
  },
  {
    id: "act-4",
    actor: "Aarav Mehta",
    action: "updated SLA policy",
    targetCode: "SLA-SEV1",
    targetTitle: "15m response / 240m resolution target",
    timestamp: "2 hours ago",
    variant: "brand",
  },
];

export const RECENT_PROJECTS: ProjectSummary[] = [
  {
    id: "proj-1",
    key: "CORE",
    name: "Core Identity & Multi-Tenancy",
    team: "Platform Engineering",
    lead: "Priya Nair",
    status: "Active",
    openTasks: 24,
    openIncidents: 1,
    slaHealth: "99.1%",
    updatedAt: "12 mins ago",
  },
  {
    id: "proj-2",
    key: "PAY",
    name: "Payment Gateway Resilience",
    team: "Checkout SRE",
    lead: "Rohan Kapoor",
    status: "Active",
    openTasks: 18,
    openIncidents: 2,
    slaHealth: "96.4%",
    updatedAt: "38 mins ago",
  },
  {
    id: "proj-3",
    key: "OBS",
    name: "CloudWatch Telemetry Pipeline",
    team: "Observability",
    lead: "Sneha Verma",
    status: "Active",
    openTasks: 15,
    openIncidents: 0,
    slaHealth: "100%",
    updatedAt: "2 hours ago",
  },
  {
    id: "proj-4",
    key: "SEC",
    name: "SOC2 Audit & RBAC Hardening",
    team: "Security Ops",
    lead: "Aarav Mehta",
    status: "On Hold",
    openTasks: 9,
    openIncidents: 0,
    slaHealth: "100%",
    updatedAt: "Yesterday",
  },
  {
    id: "proj-5",
    key: "AUTO",
    name: "Lambda SLA Escalation Engine",
    team: "Automation",
    lead: "Vikram Joshi",
    status: "Planned",
    openTasks: 12,
    openIncidents: 0,
    slaHealth: "N/A",
    updatedAt: "2 days ago",
  },
  {
    id: "proj-6",
    key: "DOCS",
    name: "Runbook & Postmortem Portal",
    team: "Developer Experience",
    lead: "Meera Iyer",
    status: "Completed",
    openTasks: 0,
    openIncidents: 0,
    slaHealth: "100%",
    updatedAt: "4 days ago",
  },
];

export const WORKLOAD_TREND_7D: ThroughputPoint[] = [
  { day: "Mon", tasksCompleted: 14, incidentsResolved: 3 },
  { day: "Tue", tasksCompleted: 19, incidentsResolved: 2 },
  { day: "Wed", tasksCompleted: 16, incidentsResolved: 4 },
  { day: "Thu", tasksCompleted: 24, incidentsResolved: 2 },
  { day: "Fri", tasksCompleted: 21, incidentsResolved: 5 },
  { day: "Sat", tasksCompleted: 9, incidentsResolved: 1 },
  { day: "Sun", tasksCompleted: 11, incidentsResolved: 1 },
];

export const WORKLOAD_TREND_30D: ThroughputPoint[] = [
  { day: "W1", tasksCompleted: 64, incidentsResolved: 11 },
  { day: "W2", tasksCompleted: 78, incidentsResolved: 14 },
  { day: "W3", tasksCompleted: 71, incidentsResolved: 9 },
  { day: "W4", tasksCompleted: 92, incidentsResolved: 13 },
];
