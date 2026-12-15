import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  AnalyticsChartCard,
  useAnalyticsChartTheme,
} from "@/components/analytics/AnalyticsChartCard";
import { Badge, Card, CardContent } from "@/components/common";
import type {
  AnalyticsTrendPoint,
  TaskAnalytics,
  WorkflowAnalytics,
} from "@/types/analytics.types";

const TASK_STATUS_COLORS: Record<string, string> = {
  TODO: "#94a3b8",
  IN_PROGRESS: "#6366f1",
  IN_REVIEW: "#f59e0b",
  BLOCKED: "#ef4444",
  DONE: "#10b981",
  CANCELLED: "#64748b",
};

const PRIORITY_COLORS: Record<string, string> = {
  CRITICAL: "#ef4444",
  HIGH: "#f59e0b",
  MEDIUM: "#0ea5e9",
  LOW: "#94a3b8",
};

export function TaskAnalyticsSection({
  data,
  trends,
  workflowAnalytics,
  isPersonalOnly,
}: {
  data: TaskAnalytics;
  trends: AnalyticsTrendPoint[];
  workflowAnalytics: WorkflowAnalytics;
  isPersonalOnly: boolean;
}) {
  const chartColors = useAnalyticsChartTheme();
  const hasTrends = trends.some(
    (t) => t.tasksCreated > 0 || t.tasksCompleted > 0
  );
  const hasTasks = data.totalTasks > 0;

  return (
    <section
      aria-label={
        isPersonalOnly ? "Personal task analytics" : "Task and workflow analytics"
      }
      className="space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-ink-primary">
            {isPersonalOnly ? "My Task Analytics" : "Task & Workflow Analytics"}
          </h2>
          <p className="text-xs text-ink-muted">
            Task counts are tracked separately from estimated effort hours.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="info">
            {data.totalTasks} task(s) · {data.totalEstimatedHours}h estimated
          </Badge>
          {!isPersonalOnly && (
            <Badge variant="neutral">
              {workflowAnalytics.activeWorkflows}/{workflowAnalytics.totalWorkflows}{" "}
              active workflows
            </Badge>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-ink-muted">Task Counts (Done / Total)</p>
            <p className="mt-1 text-xl font-semibold text-ink-primary">
              {data.completedTasks} / {data.totalTasks}
            </p>
            <p className="mt-0.5 text-xs text-ink-secondary">
              {data.activeTasks} active · {data.overdueTasks} overdue
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-ink-muted">Estimated Effort (Done / Total)</p>
            <p className="mt-1 text-xl font-semibold text-ink-primary">
              {data.completedEstimatedHours}h / {data.totalEstimatedHours}h
            </p>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Sum of task effort estimates
            </p>
          </CardContent>
        </Card>

        <Card className="sm:col-span-2">
          <CardContent className="p-4">
            <p className="text-xs text-ink-muted">Average Completion Time</p>
            <p className="mt-1 text-xl font-semibold text-ink-primary">
              {data.averageCompletionDays !== null
                ? `${data.averageCompletionDays} days`
                : "Unavailable"}
            </p>
            <p className="mt-0.5 text-xs text-ink-secondary">
              {data.averageCompletionReason}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <AnalyticsChartCard
            title="Tasks Created & Completed Over Time"
            description="Monthly task creation and completion trends in UTC"
            ariaLabel="Tasks created and completed over time chart"
            isEmpty={!hasTrends}
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={trends}
                margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
              >
                <CartesianGrid
                  stroke={chartColors.grid}
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: chartColors.tick, fontSize: 12 }}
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
                <Line
                  type="monotone"
                  dataKey="tasksCreated"
                  name="Tasks Created"
                  stroke="#6366f1"
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="tasksCompleted"
                  name="Tasks Completed"
                  stroke="#10b981"
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </AnalyticsChartCard>
        </div>

        <AnalyticsChartCard
          title="Tasks by Priority"
          description="Priority distribution across scoped tasks"
          ariaLabel="Tasks by priority chart"
          isEmpty={!hasTasks}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data.byPriority}
              margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
            >
              <CartesianGrid
                stroke={chartColors.grid}
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={{ fill: chartColors.tick, fontSize: 12 }}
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
              <Bar dataKey="count" name="Tasks" radius={[6, 6, 0, 0]}>
                {data.byPriority.map((entry) => (
                  <Cell
                    key={entry.priority}
                    fill={PRIORITY_COLORS[entry.priority] ?? "#6366f1"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </AnalyticsChartCard>
      </div>

      <AnalyticsChartCard
        title="Task Status & Workflow Stage Distribution"
        description="Task volume grouped across mapped workflow statuses"
        ariaLabel="Task status distribution chart"
        isEmpty={!hasTasks}
        heightClass="h-56"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data.byStatus}
            margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
          >
            <CartesianGrid
              stroke={chartColors.grid}
              strokeDasharray="3 3"
              vertical={false}
            />
            <XAxis
              dataKey="label"
              tick={{ fill: chartColors.tick, fontSize: 12 }}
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
            <Bar dataKey="count" name="Tasks" radius={[6, 6, 0, 0]}>
              {data.byStatus.map((entry) => (
                <Cell
                  key={entry.status}
                  fill={TASK_STATUS_COLORS[entry.status] ?? "#6366f1"}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </AnalyticsChartCard>
    </section>
  );
}
