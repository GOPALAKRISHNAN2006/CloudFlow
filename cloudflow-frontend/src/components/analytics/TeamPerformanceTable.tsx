import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  AnalyticsChartCard,
  useAnalyticsChartTheme,
} from "@/components/analytics/AnalyticsChartCard";
import { Badge, Card, CardContent, Table, type TableColumn } from "@/components/common";
import type { TeamPerformance, UserPerformance } from "@/types/analytics.types";

export function TeamPerformanceTable({
  teams,
  users,
  isPersonalOnly,
}: {
  teams: TeamPerformance[];
  users: UserPerformance[];
  isPersonalOnly: boolean;
}) {
  const chartColors = useAnalyticsChartTheme();

  if (isPersonalOnly) {
    const me = users[0] ?? null;
    return (
      <section aria-label="Personal workload summary" className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-ink-primary">
            Personal Workload Summary
          </h2>
          <p className="text-xs text-ink-muted">
            Your individual assignment load in the selected date range. Team and
            peer records are omitted for employee accounts.
          </p>
        </div>

        {me ? (
          <Card>
            <CardContent className="grid grid-cols-2 gap-4 p-4 sm:grid-cols-5">
              <div>
                <p className="text-xs text-ink-muted">Assigned</p>
                <p className="mt-1 text-lg font-semibold text-ink-primary">
                  {me.tasksAssigned}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">Completed</p>
                <p className="mt-1 text-lg font-semibold text-status-success-text">
                  {me.tasksCompleted}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">Active Workload</p>
                <p className="mt-1 text-lg font-semibold text-ink-primary">
                  {me.activeWorkload}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">Overdue</p>
                <p className="mt-1 text-lg font-semibold text-status-danger-text">
                  {me.overdueTasks}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">Estimated Hours</p>
                <p className="mt-1 text-lg font-semibold text-ink-primary">
                  {me.estimatedHours}h
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-4 text-sm text-ink-muted">
              No personal workload record found for your active session.
            </CardContent>
          </Card>
        )}
      </section>
    );
  }

  const teamColumns: TableColumn<TeamPerformance>[] = [
    {
      key: "team",
      header: "Team",
      render: (row) => (
        <div>
          <p className="font-medium text-ink-primary">{row.teamName}</p>
          <p className="text-xs text-ink-muted">{row.organizationName}</p>
        </div>
      ),
    },
    {
      key: "members",
      header: "Members",
      align: "right",
      render: (row) => <span className="font-mono text-xs">{row.memberCount}</span>,
    },
    {
      key: "assigned",
      header: "Assigned Tasks",
      align: "right",
      render: (row) => (
        <span className="font-mono text-xs">{row.tasksAssigned}</span>
      ),
    },
    {
      key: "completed",
      header: "Completed",
      align: "right",
      render: (row) => (
        <span className="font-mono text-xs text-status-success-text">
          {row.tasksCompleted}
        </span>
      ),
    },
    {
      key: "active",
      header: "Active Load",
      align: "right",
      render: (row) => (
        <span className="font-mono text-xs">{row.activeWorkload}</span>
      ),
    },
    {
      key: "overdue",
      header: "Overdue",
      align: "right",
      render: (row) => (
        <Badge variant={row.overdueTasks > 0 ? "danger" : "neutral"} size="sm">
          {row.overdueTasks}
        </Badge>
      ),
    },
    {
      key: "incidents",
      header: "Open Incidents",
      align: "right",
      render: (row) => (
        <span className="font-mono text-xs">{row.openIncidents}</span>
      ),
    },
    {
      key: "rate",
      header: "Completion Rate",
      align: "right",
      render: (row) => (
        <span className="font-mono text-xs">
          {row.completionRate !== null ? `${row.completionRate}%` : "Unavailable"}
        </span>
      ),
    },
  ];

  const userColumns: TableColumn<UserPerformance>[] = [
    {
      key: "user",
      header: "Member",
      render: (row) => (
        <div>
          <p className="font-medium text-ink-primary">{row.fullName}</p>
          <p className="text-xs text-ink-muted">{row.teamName ?? "Unassigned"}</p>
        </div>
      ),
    },
    {
      key: "assigned",
      header: "Assigned Tasks",
      align: "right",
      render: (row) => (
        <span className="font-mono text-xs">{row.tasksAssigned}</span>
      ),
    },
    {
      key: "completed",
      header: "Completed",
      align: "right",
      render: (row) => (
        <span className="font-mono text-xs">{row.tasksCompleted}</span>
      ),
    },
    {
      key: "active",
      header: "Active Load",
      align: "right",
      render: (row) => (
        <span className="font-mono text-xs">{row.activeWorkload}</span>
      ),
    },
    {
      key: "overdue",
      header: "Overdue",
      align: "right",
      render: (row) => (
        <Badge variant={row.overdueTasks > 0 ? "warning" : "neutral"} size="sm">
          {row.overdueTasks}
        </Badge>
      ),
    },
    {
      key: "incidents",
      header: "Incidents",
      align: "right",
      render: (row) => (
        <span className="font-mono text-xs">{row.incidentAssignments}</span>
      ),
    },
  ];

  const hasTeamWorkload = teams.some(
    (t) => t.tasksAssigned > 0 || t.activeWorkload > 0
  );

  return (
    <section aria-label="Team and workload analytics" className="space-y-4">
      <div>
        <h2 className="text-base font-semibold text-ink-primary">
          Team & Workload Distribution
        </h2>
        <p className="text-xs text-ink-muted">
          Capacity and assignment distribution within your authorized scope.
          Displayed counts are operational workload indicators, not employee
          rankings.
        </p>
      </div>

      <AnalyticsChartCard
        title="Team Workload Distribution"
        description="Assigned, completed, and overdue tasks across authorized teams"
        ariaLabel="Team workload distribution chart"
        isEmpty={!hasTeamWorkload}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={teams}
            margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
          >
            <CartesianGrid
              stroke={chartColors.grid}
              strokeDasharray="3 3"
              vertical={false}
            />
            <XAxis
              dataKey="teamName"
              tick={{ fill: chartColors.tick, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: chartColors.tick, fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: chartColors.tooltipBg,
                borderColor: chartColors.tooltipBorder,
                borderRadius: 8,
              }}
            />
            <Legend />
            <Bar
              dataKey="tasksAssigned"
              name="Assigned"
              fill="#6366f1"
              radius={[4, 4, 0, 0]}
            />
            <Bar
              dataKey="tasksCompleted"
              name="Completed"
              fill="#10b981"
              radius={[4, 4, 0, 0]}
            />
            <Bar
              dataKey="overdueTasks"
              name="Overdue"
              fill="#ef4444"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </AnalyticsChartCard>

      <div className="space-y-4">
        <Table
          columns={teamColumns}
          data={teams}
          rowKey={(row) => String(row.teamId)}
          emptyTitle="No teams in current scope"
          emptyDescription="Adjust organization or team filters to inspect team metrics."
        />

        <Table
          columns={userColumns}
          data={users}
          rowKey={(row) => String(row.userId)}
          emptyTitle="No user assignments in current scope"
          emptyDescription="No authorized team members match the current filter selection."
        />
      </div>
    </section>
  );
}
