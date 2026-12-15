import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  AnalyticsChartCard,
  useAnalyticsChartTheme,
} from "@/components/analytics/AnalyticsChartCard";
import { Badge, Table, type TableColumn } from "@/components/common";
import type {
  ProjectAnalytics,
  ProjectAnalyticsItem,
} from "@/types/analytics.types";
import type { SemanticVariant } from "@/types/design";

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: "#6366f1",
  PLANNING: "#0ea5e9",
  ON_HOLD: "#f59e0b",
  COMPLETED: "#10b981",
  ARCHIVED: "#94a3b8",
};

const STATUS_BADGE_VARIANTS: Record<string, SemanticVariant> = {
  ACTIVE: "brand",
  PLANNING: "info",
  ON_HOLD: "warning",
  COMPLETED: "success",
  ARCHIVED: "neutral",
};

export function ProjectAnalyticsSection({
  data,
}: {
  data: ProjectAnalytics;
}) {
  const chartColors = useAnalyticsChartTheme();
  const nonZeroStatuses = data.byStatus.filter((s) => s.count > 0);
  const comparisonData = data.projects.slice(0, 8).map((p) => ({
    key: p.projectKey,
    completion: p.completionPercentage,
    tasks: p.totalTasks,
    overdue: p.overdueTasks,
  }));

  const columns: TableColumn<ProjectAnalyticsItem>[] = [
    {
      key: "project",
      header: "Project",
      render: (row) => (
        <div>
          <span className="font-mono text-xs text-ink-muted">
            {row.projectKey}
          </span>
          <p className="font-medium text-ink-primary">{row.name}</p>
        </div>
      ),
    },
    {
      key: "team",
      header: "Team",
      render: (row) => (
        <span className="text-ink-secondary">{row.teamName}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge variant={STATUS_BADGE_VARIANTS[row.status] ?? "neutral"} dot>
          {row.status.replace("_", " ")}
        </Badge>
      ),
    },
    {
      key: "progress",
      header: "Progress",
      render: (row) => (
        <div className="flex items-center gap-2 min-w-[110px]">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-subtle">
            <div
              className="h-full rounded-full bg-brand-600"
              style={{ width: `${row.completionPercentage}%` }}
            />
          </div>
          <span className="font-mono text-xs text-ink-primary">
            {row.completionPercentage}%
          </span>
        </div>
      ),
    },
    {
      key: "tasks",
      header: "Tasks (Done / Total)",
      align: "right",
      render: (row) => (
        <span className="font-mono text-xs">
          {row.completedTasks} / {row.totalTasks}
        </span>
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
  ];

  return (
    <section aria-label="Project analytics" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-ink-primary">
            Project Analytics
          </h2>
          <p className="text-xs text-ink-muted">
            Completion percentages, task load, and open incidents across
            authorized projects. Avg completion:{" "}
            {data.averageCompletionPercentage !== null
              ? `${data.averageCompletionPercentage}%`
              : "Unavailable"}
          </p>
        </div>
        <Badge variant="neutral">{data.totalProjects} project(s)</Badge>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <AnalyticsChartCard
          title="Projects by Status"
          description="Lifecycle distribution of projects overlapping the selected window"
          ariaLabel="Project status distribution chart"
          isEmpty={nonZeroStatuses.length === 0}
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
              <Bar dataKey="count" name="Projects" radius={[6, 6, 0, 0]}>
                {data.byStatus.map((entry) => (
                  <Cell
                    key={entry.status}
                    fill={STATUS_COLORS[entry.status] ?? "#6366f1"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </AnalyticsChartCard>

        <AnalyticsChartCard
          title="Project Completion Comparison"
          description="Completion percentage per authorized project"
          ariaLabel="Project completion comparison chart"
          isEmpty={comparisonData.length === 0}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={comparisonData}
              margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
            >
              <CartesianGrid
                stroke={chartColors.grid}
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="key"
                tick={{ fill: chartColors.tick, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={[0, 100]}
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
              <Bar
                dataKey="completion"
                name="Completion %"
                fill="#10b981"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </AnalyticsChartCard>
      </div>

      <Table
        columns={columns}
        data={data.projects}
        rowKey={(row) => String(row.projectId)}
        emptyTitle="No matching projects"
        emptyDescription="Try widening your date range or clearing project/team filters."
      />
    </section>
  );
}
