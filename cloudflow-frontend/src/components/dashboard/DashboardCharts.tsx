import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/common";
import { DashboardEmptyState } from "@/components/dashboard/DashboardEmptyState";
import { useTheme } from "@/hooks/useTheme";
import type { TaskSummary, TrendData, WorkloadData } from "@/types/dashboard.types";

const SERIES_COLORS = ["#6366f1", "#10b981", "#f59e0b", "#0ea5e9"];
const TASK_COLORS: Record<TaskSummary["status"], string> = {
  "To Do": "#94a3b8",
  "In Progress": "#6366f1",
  "In Review": "#f59e0b",
  Done: "#10b981",
};

function useChartTheme() {
  const { theme } = useTheme();
  return {
    grid: theme === "dark" ? "#273449" : "#e2e8f0",
    tick: theme === "dark" ? "#94a3b8" : "#64748b",
    tooltip: theme === "dark" ? "#172033" : "#ffffff",
    border: theme === "dark" ? "#334155" : "#e2e8f0",
  };
}

export function TrendChartCard({
  title,
  description,
  data,
  series,
}: {
  title: string;
  description: string;
  data: TrendData[];
  series: { key: keyof TrendData; label: string }[];
}) {
  const colors = useChartTheme();
  const visibleSeries = series.filter((item) =>
    data.some((point) => typeof point[item.key] === "number")
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {data.length === 0 || visibleSeries.length === 0 ? (
          <DashboardEmptyState />
        ) : (
          <div className="h-64 w-full" role="img" aria-label={`${title} chart`}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid stroke={colors.grid} strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="period" tick={{ fill: colors.tick, fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: colors.tick, fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: colors.tooltip, borderColor: colors.border, borderRadius: 8 }} />
                <Legend />
                {visibleSeries.map((item, index) => (
                  <Line
                    key={item.key}
                    type="monotone"
                    dataKey={item.key}
                    name={item.label}
                    stroke={SERIES_COLORS[index % SERIES_COLORS.length]}
                    strokeWidth={2}
                    dot={false}
                    connectNulls
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function WorkloadDistributionCard({
  title = "Team workload",
  description = "Assigned and completed tasks by team member",
  data,
}: {
  title?: string;
  description?: string;
  data: WorkloadData[];
}) {
  const colors = useChartTheme();

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <DashboardEmptyState />
        ) : (
          <>
            <div className="mb-3 flex flex-wrap gap-4 text-xs text-ink-secondary">
              <span><span className="mr-2 inline-block h-2.5 w-2.5 rounded-sm bg-indigo-500" />Assigned</span>
              <span><span className="mr-2 inline-block h-2.5 w-2.5 rounded-sm bg-emerald-500" />Completed</span>
            </div>
            <div className="h-64 w-full" role="img" aria-label={`${title} bar chart`}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke={colors.grid} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: colors.tick, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: colors.tick, fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: colors.tooltip, borderColor: colors.border, borderRadius: 8 }} />
                  <Bar dataKey="assigned" name="Assigned" fill={SERIES_COLORS[0]} radius={[3, 3, 0, 0]} />
                  <Bar dataKey="completed" name="Completed" fill={SERIES_COLORS[1]} radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export function TaskDistributionCard({ tasks }: { tasks: TaskSummary[] }) {
  const data = (["To Do", "In Progress", "In Review", "Done"] as const)
    .map((status) => ({
      name: status,
      value: tasks.filter((task) => task.status === status).length,
    }))
    .filter((entry) => entry.value > 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Task distribution</CardTitle>
        <CardDescription>Current tasks grouped by status</CardDescription>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <DashboardEmptyState />
        ) : (
          <div className="flex flex-col items-center gap-5 sm:flex-row">
            <div className="h-48 w-full max-w-[220px]" role="img" aria-label="Task distribution donut chart">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={data} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={3}>
                    {data.map((entry) => (
                      <Cell key={entry.name} fill={TASK_COLORS[entry.name as TaskSummary["status"]]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="w-full space-y-2 text-sm">
              {data.map((entry) => (
                <li key={entry.name} className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-ink-secondary">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: TASK_COLORS[entry.name as TaskSummary["status"]] }} />
                    {entry.name}
                  </span>
                  <span className="font-medium tabular-nums text-ink-primary">{entry.value}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
