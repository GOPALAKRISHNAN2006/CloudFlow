import { BarChart3, Building2, CircleAlert, FolderPlus, ListTodo, Plus, ShieldAlert, ShieldCheck, Users } from "lucide-react";
import { lazy, Suspense, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

import { AuditActionBadge, AuditSeverityBadge } from "@/components/audit/AuditSeverityBadge";
import { Badge, Button, Input, Modal, Skeleton, SkeletonCard } from "@/components/common";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { DashboardQuickActions, type DashboardAction } from "@/components/dashboard/DashboardQuickActions";
import { IncidentSummaryCard } from "@/components/dashboard/IncidentSummaryCard";
import { ProjectProgressCard } from "@/components/dashboard/ProjectProgressCard";
import { RecentActivityCard } from "@/components/dashboard/RecentActivityCard";
import { RecentNotificationsCard } from "@/components/dashboard/RecentNotificationsCard";
import { RecentOrganizationsCard } from "@/components/dashboard/RecentOrganizationsCard";
import { RecentProjectsTable } from "@/components/dashboard/RecentProjectsTable";
import { StatCard } from "@/components/dashboard/StatCard";
import { TaskSummaryCard } from "@/components/dashboard/TaskSummaryCard";
import { IncidentMetricsCards } from "@/components/incidents/IncidentMetricsCards";
import { NotificationMetricsCards } from "@/components/notifications/NotificationMetricsCards";
import { EscalationSummaryCard } from "@/components/sla/EscalationSummaryCard";
import { SlaMetricsCards } from "@/components/sla/SlaMetricsCards";
import { useAnalyticsDashboard } from "@/hooks/useAnalytics";
import { useAuditMetrics } from "@/hooks/useAuditLogs";
import { useDashboardData } from "@/hooks/useDashboardData";
import { useAuth } from "@/hooks/useAuth";
import { useEscalationHistory } from "@/hooks/useEscalations";
import { useIncidentMetrics } from "@/hooks/useIncidents";
import { useNotificationMetrics } from "@/hooks/useNotifications";
import { useSlaMetrics } from "@/hooks/useSla";
import { useToast } from "@/hooks/useToast";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { ROLES, ROLE_LABELS, type UserRole } from "@/types/roles";
import { resolveDateRangeWindow } from "@/utils/analyticsDates";

const TrendChartCard = lazy(() =>
  import("@/components/dashboard/DashboardCharts").then((module) => ({
    default: module.TrendChartCard,
  }))
);
const WorkloadDistributionCard = lazy(() =>
  import("@/components/dashboard/DashboardCharts").then((module) => ({
    default: module.WorkloadDistributionCard,
  }))
);
const TaskDistributionCard = lazy(() =>
  import("@/components/dashboard/DashboardCharts").then((module) => ({
    default: module.TaskDistributionCard,
  }))
);
const SlaComplianceChart = lazy(() =>
  import("@/components/sla/SlaComplianceChart").then((module) => ({
    default: module.SlaComplianceChart,
  }))
);
import { DashboardEmptyState } from "@/components/dashboard/DashboardEmptyState";

const DASHBOARD_COPY: Record<UserRole, string> = {
  [ROLES.SUPER_ADMIN]: "Platform-wide organization, user, project, and incident monitoring.",
  [ROLES.ORG_ADMIN]: "Monitor users, projects, tasks, and incidents in your organization.",
  [ROLES.MANAGER]: "Keep projects, team workload, deadlines, and incidents on track.",
  [ROLES.EMPLOYEE]: "Your assigned work, upcoming deadlines, and project updates.",
};

const QUICK_ACTIONS: Record<UserRole, DashboardAction[]> = {
  [ROLES.SUPER_ADMIN]: [
    { label: "View organizations", path: "/organizations", icon: Building2 },
    { label: "Manage users", path: "/users-teams", icon: Users },
    { label: "Platform analytics", path: "/analytics", icon: BarChart3 },
  ],
  [ROLES.ORG_ADMIN]: [
    { label: "Invite users", path: "/users-teams?invite=true", icon: Users },
    { label: "Create project", path: "/projects?create=true", icon: FolderPlus },
    { label: "Manage teams", path: "/users-teams?tab=teams", icon: Users },
    { label: "View incidents", path: "/incidents", icon: ShieldAlert },
  ],
  [ROLES.MANAGER]: [
    { label: "Create task", path: "/tasks?create=true", icon: Plus },
    { label: "Create project", path: "/projects?create=true", icon: FolderPlus },
    { label: "Assign team member", path: "/users-teams?assign=true", icon: Users },
    { label: "Report incident", path: "/incidents/new", icon: CircleAlert },
  ],
  [ROLES.EMPLOYEE]: [
    { label: "View my tasks", path: "/tasks?view=mine", icon: ListTodo },
    { label: "Update task status", path: "/tasks?view=mine&update=true", icon: CircleAlert },
    { label: "View projects", path: "/projects", icon: FolderPlus },
    { label: "Report incident", path: "/incidents/new", icon: ShieldAlert },
  ],
};

export function DashboardContent({ role }: { role: UserRole }) {
  const { user, organization } = useAuth();
  const { showToast } = useToast();
  const query = useDashboardData(role);
  const incidentMetricsQuery = useIncidentMetrics();
  const slaMetricsQuery = useSlaMetrics();
  const escalationHistoryQuery = useEscalationHistory({});
  const notificationMetricsQuery = useNotificationMetrics();
  const auditMetricsQuery = useAuditMetrics(
    role === ROLES.SUPER_ADMIN || role === ROLES.ORG_ADMIN
  );
  const analyticsPreviewQuery = useAnalyticsDashboard({
    dateRange: resolveDateRangeWindow("ALL_TIME"),
    filters: {
      organizationId: "all",
      projectId: "all",
      teamId: "all",
      taskStatus: "all",
      taskPriority: "all",
      incidentSeverity: "all",
      incidentStatus: "all",
    },
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const firstName = user?.full_name.split(" ")[0] ?? "Workspace";
  const organizationLabel =
    organization.name ??
    (organization.id !== null ? `Organization #${organization.id}` : "CloudFlow");
  const taskCreationAvailable =
    role === ROLES.SUPER_ADMIN || role === ROLES.ORG_ADMIN;

  const onSubmitTask = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = taskTitle.trim();
    if (!title) return;
    showToast({
      title: "Task drafted under CORE",
      description: `"${title}" is a local preview; dashboard APIs are not connected.`,
      variant: "success",
    });
    setTaskTitle("");
    setTaskModalOpen(false);
  };

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: role === ROLES.SUPER_ADMIN ? "Platform" : organizationLabel, href: "/dashboard" },
        { label: "Dashboard" },
      ]}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
    >
      <DashboardHeader
        title={`Welcome back, ${firstName}`}
        description={`${DASHBOARD_COPY[role]} Dashboard metrics are sample data until the API endpoints are available.`}
        onRefresh={() => void query.refetch()}
        isRefreshing={query.isFetching}
        onCreateTask={taskCreationAvailable ? () => setTaskModalOpen(true) : undefined}
      />

      {query.isLoading ? (
        <div className="space-y-6" role="status" aria-label="Loading dashboard">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: role === ROLES.MANAGER ? 6 : 4 }).map((_, index) => (
              <SkeletonCard key={index} />
            ))}
          </div>
          <Skeleton className="h-72 w-full" />
          <span className="sr-only">Loading dashboard data</span>
        </div>
      ) : query.isError ? (
        <div role="alert" className="rounded-lg border border-status-danger-border bg-status-danger-bg p-6">
          <h2 className="font-semibold text-status-danger-text">Dashboard data could not be loaded</h2>
          <p className="mt-1 text-sm text-status-danger-text">
            {query.error instanceof Error ? query.error.message : "An unexpected error occurred."}
          </p>
          <Button className="mt-4" variant="danger" onClick={() => void query.refetch()}>
            Try again
          </Button>
        </div>
      ) : query.data && query.data.stats.length === 0 ? (
        <DashboardEmptyState
          title="Organization context required"
          description="An organization must be associated with your authenticated account to show tenant-scoped dashboard data."
        />
      ) : query.data ? (
        <div className="space-y-6">
          <section aria-label={`${ROLE_LABELS[role]} statistics`}>
            <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${query.data.stats.length >= 5 ? "xl:grid-cols-5" : "xl:grid-cols-4"}`}>
              {query.data.stats.map((stat) => <StatCard key={stat.id} stat={stat} />)}
            </div>
          </section>

          <DashboardQuickActions
            actions={QUICK_ACTIONS[role]}
          />

          {role !== ROLES.EMPLOYEE && incidentMetricsQuery.data && (
            <section
              aria-label="Incident operations overview"
              className="space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-semibold text-ink-primary">
                    Incident Overview
                  </h2>
                  <Badge variant="neutral">Mock telemetry</Badge>
                </div>
                <Link
                  to="/incidents"
                  className="text-xs font-medium text-brand-600 hover:text-brand-700"
                >
                  Open Incident Console
                </Link>
              </div>
              <IncidentMetricsCards metrics={incidentMetricsQuery.data} />
            </section>
          )}

          {role !== ROLES.EMPLOYEE && slaMetricsQuery.data && (
            <section
              aria-label="SLA and escalation overview"
              className="space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-semibold text-ink-primary">
                    SLA & Escalation Overview
                  </h2>
                  <Badge variant="warning">Simulated telemetry</Badge>
                </div>
                <Link
                  to="/sla"
                  className="text-xs font-medium text-brand-600 hover:text-brand-700"
                >
                  Manage SLA Policies
                </Link>
              </div>
              <SlaMetricsCards metrics={slaMetricsQuery.data} />
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <Suspense fallback={<Skeleton className="h-64 w-full" />}>
                  <SlaComplianceChart metrics={slaMetricsQuery.data} />
                </Suspense>
                <EscalationSummaryCard
                  events={escalationHistoryQuery.data ?? []}
                />
              </div>
            </section>
          )}

          {role !== ROLES.EMPLOYEE && notificationMetricsQuery.data && (
            <section
              aria-label="Notification inbox summary"
              className="space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-semibold text-ink-primary">
                    My Notification Summary
                  </h2>
                  <Badge variant="neutral">Mock inbox</Badge>
                </div>
                <Link
                  to="/notifications"
                  className="text-xs font-medium text-brand-600 hover:text-brand-700"
                >
                  Open Notification Center
                </Link>
              </div>
              <NotificationMetricsCards metrics={notificationMetricsQuery.data} />
            </section>
          )}

          {analyticsPreviewQuery.data && (
            <section
              aria-label="Analytics and reporting summary"
              className="rounded-lg border border-surface-border bg-surface-card p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <BarChart3
                      className="h-4 w-4 text-brand-600"
                      aria-hidden="true"
                    />
                    <h2 className="text-sm font-semibold text-ink-primary">
                      {role === ROLES.EMPLOYEE
                        ? "Personal Analytics Snapshot"
                        : "Analytics & Reporting Snapshot"}
                    </h2>
                  </div>
                  <p className="text-xs text-ink-secondary">
                    {role === ROLES.EMPLOYEE
                      ? `${analyticsPreviewQuery.data.summary.completedTasks} of ${analyticsPreviewQuery.data.summary.totalTasks} personal task(s) completed · ${analyticsPreviewQuery.data.summary.overdueTasks} overdue`
                      : `${analyticsPreviewQuery.data.summary.totalProjects} project(s) · ${analyticsPreviewQuery.data.summary.completedTasks}/${analyticsPreviewQuery.data.summary.totalTasks} task(s) completed · SLA compliance: ${
                          analyticsPreviewQuery.data.summary
                            .slaCompliancePercentage !== null
                            ? `${analyticsPreviewQuery.data.summary.slaCompliancePercentage}%`
                            : "Unavailable"
                        }`}
                  </p>
                </div>
                <Link
                  to="/analytics"
                  className="text-xs font-medium text-brand-600 hover:text-brand-700"
                >
                  Open Analytics & Reports
                </Link>
              </div>
            </section>
          )}

          {(role === ROLES.SUPER_ADMIN || role === ROLES.ORG_ADMIN) &&
            auditMetricsQuery.data && (
              <section
                aria-label="Recent administrative audit activity"
                className="rounded-lg border border-surface-border bg-surface-card p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldCheck
                      className="h-4 w-4 text-brand-600"
                      aria-hidden="true"
                    />
                    <h2 className="text-sm font-semibold text-ink-primary">
                      Recent Administrative Audit Events
                    </h2>
                    <Badge variant="neutral">
                      {auditMetricsQuery.data.totalEvents} total ·{" "}
                      {auditMetricsQuery.data.failedAuthAttempts} failed logins
                    </Badge>
                  </div>
                  <Link
                    to="/audit-logs"
                    className="text-xs font-medium text-brand-600 hover:text-brand-700"
                  >
                    Open Audit Logs
                  </Link>
                </div>

                {auditMetricsQuery.data.recentAdminEvents.length > 0 && (
                  <ul className="divide-y divide-surface-border-subtle text-xs">
                    {auditMetricsQuery.data.recentAdminEvents
                      .slice(0, 4)
                      .map((ev) => (
                        <li
                          key={ev.id}
                          className="flex flex-wrap items-center justify-between gap-2 py-2 first:pt-0 last:pb-0"
                        >
                          <div className="flex flex-wrap items-center gap-2 min-w-0">
                            <AuditSeverityBadge severity={ev.severity} />
                            <AuditActionBadge action={ev.action} />
                            <span className="font-medium text-ink-primary truncate">
                              {ev.actor.displayName}
                            </span>
                            <span className="text-ink-secondary truncate">
                              {ev.description}
                            </span>
                          </div>
                          <span className="font-mono text-2xs text-ink-muted shrink-0">
                            {ev.timestamp.slice(0, 16).replace("T", " ")}
                          </span>
                        </li>
                      ))}
                  </ul>
                )}
              </section>
            )}

          {role === ROLES.SUPER_ADMIN && (
            <>
              <section aria-label="Platform trends" className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <Suspense fallback={<Skeleton className="h-80 w-full" />}>
                <TrendChartCard
                  title="Organization growth"
                  description="Organization registrations by month"
                  data={query.data.trends}
                  series={[{ key: "organizations", label: "Organizations" }]}
                />
                <TrendChartCard
                  title="User registration trends"
                  description="New registrations and active users by month"
                  data={query.data.trends}
                  series={[
                    { key: "registrations", label: "Registrations" },
                    { key: "activeUsers", label: "Active users" },
                  ]}
                />
                </Suspense>
              </section>
              <section aria-label="Platform activity" className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <Suspense fallback={<Skeleton className="h-80 w-full" />}>
                <WorkloadDistributionCard
                  title="Organization activity comparison"
                  description="Tasks assigned and completed across organizations"
                  data={query.data.workload}
                />
                </Suspense>
                <RecentOrganizationsCard organizations={query.data.organizations} />
              </section>
              <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <RecentActivityCard activities={query.data.activities} />
                <IncidentSummaryCard incidents={query.data.incidents} />
              </section>
              <RecentProjectsTable searchQuery={searchQuery} projects={query.data.projects} />
            </>
          )}

          {role === ROLES.ORG_ADMIN && (
            <>
              <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <Suspense fallback={<Skeleton className="h-80 w-full" />}>
                <TrendChartCard
                  title="Task completion trends"
                  description="Tasks completed and incidents resolved over the last week"
                  data={query.data.trends}
                  series={[
                    { key: "tasksCompleted", label: "Tasks completed" },
                    { key: "incidentsResolved", label: "Incidents resolved" },
                  ]}
                />
                <WorkloadDistributionCard data={query.data.workload} />
                </Suspense>
              </section>
              <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <ProjectProgressCard projects={query.data.projects} />
                <RecentActivityCard activities={query.data.activities} />
              </section>
              <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <RecentProjectsTable searchQuery={searchQuery} projects={query.data.projects} />
                <IncidentSummaryCard incidents={query.data.incidents} />
              </section>
            </>
          )}

          {role === ROLES.MANAGER && (
            <>
              <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <Suspense fallback={<Skeleton className="h-80 w-full" />}>
                <WorkloadDistributionCard data={query.data.workload} />
                <TrendChartCard
                  title="Task completion trends"
                  description="Team tasks completed and incidents resolved"
                  data={query.data.trends}
                  series={[
                    { key: "tasksCompleted", label: "Tasks completed" },
                    { key: "incidentsResolved", label: "Incidents resolved" },
                  ]}
                />
                </Suspense>
              </section>
              <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <TaskSummaryCard tasks={query.data.tasks} title="Team task overview & deadlines" />
                <IncidentSummaryCard incidents={query.data.incidents} />
              </section>
              <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <ProjectProgressCard projects={query.data.projects} />
                <RecentActivityCard activities={query.data.activities} showAuditLog={false} />
              </section>
              <RecentProjectsTable searchQuery={searchQuery} projects={query.data.projects} />
            </>
          )}

          {role === ROLES.EMPLOYEE && (
            <>
              <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <TaskSummaryCard tasks={query.data.tasks} title="My tasks & upcoming deadlines" />
                <RecentNotificationsCard notifications={query.data.notifications} />
              </section>
              <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <ProjectProgressCard projects={query.data.projects} />
                <Suspense fallback={<Skeleton className="h-56 w-full" />}>
                  <TaskDistributionCard tasks={query.data.tasks} />
                </Suspense>
              </section>
              <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <Suspense fallback={<Skeleton className="h-80 w-full" />}>
                <WorkloadDistributionCard
                  title="My personal workload"
                  description="Your assigned and completed tasks"
                  data={query.data.workload}
                />
                <TrendChartCard
                  title="My task completion trends"
                  description="Personal task completion over the last week"
                  data={query.data.trends}
                  series={[{ key: "tasksCompleted", label: "Tasks completed" }]}
                />
                </Suspense>
              </section>
            </>
          )}
        </div>
      ) : null}

      <Modal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        title="Create Workflow Task"
        description="Create a local task draft preview. It will not be sent to a backend."
        footer={
          <>
            <Button variant="outline" onClick={() => setTaskModalOpen(false)}>Cancel</Button>
            <Button type="submit" form="dashboard-task-form">Create Task</Button>
          </>
        }
      >
        <form id="dashboard-task-form" onSubmit={onSubmitTask} className="space-y-4">
          <Input
            label="Task Title"
            required
            placeholder="Describe the work to be done"
            value={taskTitle}
            onChange={(event) => setTaskTitle(event.target.value)}
          />
        </form>
      </Modal>
    </DashboardLayout>
  );
}
