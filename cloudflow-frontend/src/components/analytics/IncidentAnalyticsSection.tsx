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
import { Badge, Card, CardContent, Table, type TableColumn } from "@/components/common";
import type {
  AnalyticsTrendPoint,
  IncidentAnalytics,
} from "@/types/analytics.types";
import { formatDurationMinutes } from "@/utils/incidentSla";

const SEVERITY_COLORS: Record<string, string> = {
  SEV1: "#ef4444",
  SEV2: "#f59e0b",
  SEV3: "#0ea5e9",
  SEV4: "#94a3b8",
};

export function IncidentAnalyticsSection({
  data,
  trends,
}: {
  data: IncidentAnalytics;
  trends: AnalyticsTrendPoint[];
}) {
  const chartColors = useAnalyticsChartTheme();
  const hasIncidents = data.totalIncidents > 0;
  const hasIncidentTrends = trends.some(
    (t) => t.incidentsCreated > 0 || t.incidentsResolved > 0
  );

  const projectColumns: TableColumn<IncidentAnalytics["byProject"][number]>[] =
    [
      {
        key: "project",
        header: "Project",
        render: (row) => (
          <div>
            <span className="font-mono text-xs text-ink-muted">
              {row.projectKey}
            </span>
            <p className="font-medium text-ink-primary">{row.projectName}</p>
          </div>
        ),
      },
      {
        key: "count",
        header: "Incidents",
        align: "right",
        render: (row) => (
          <Badge variant="neutral" size="sm">
            {row.count}
          </Badge>
        ),
      },
    ];

  return (
    <section aria-label="Incident analytics" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-ink-primary">
            Incident Operations Analytics
          </h2>
          <p className="text-xs text-ink-muted">
            MTTA and MTTR are calculated only from incidents containing valid
            acknowledgement and resolution timestamps.
          </p>
        </div>
        <Badge variant="neutral">{data.totalIncidents} incident(s)</Badge>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-ink-muted">Open Incidents</p>
            <p className="mt-1 text-xl font-semibold text-ink-primary">
              {data.openIncidents}
            </p>
            <p className="mt-0.5 text-xs text-ink-secondary">
              {data.resolvedIncidents} resolved · {data.closedIncidents} closed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-ink-muted">Mean Time to Acknowledge (MTTA)</p>
            <p className="mt-1 text-xl font-semibold text-ink-primary">
              {data.mttaMinutes !== null
                ? formatDurationMinutes(data.mttaMinutes)
                : "Unavailable"}
            </p>
            <p className="mt-0.5 text-xs text-ink-secondary">
              {data.mttaSampleSize > 0
                ? `Across ${data.mttaSampleSize} acknowledged incident(s)`
                : "No valid acknowledgement timestamps"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-ink-muted">Mean Time to Resolve (MTTR)</p>
            <p className="mt-1 text-xl font-semibold text-ink-primary">
              {data.mttrMinutes !== null
                ? formatDurationMinutes(data.mttrMinutes)
                : "Unavailable"}
            </p>
            <p className="mt-0.5 text-xs text-ink-secondary">
              {data.mttrSampleSize > 0
                ? `Across ${data.mttrSampleSize} resolved incident(s)`
                : "No valid resolution timestamps"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-ink-muted">Critical / High Severity</p>
            <p className="mt-1 text-xl font-semibold text-ink-primary">
              {(data.bySeverity.find((s) => s.severity === "SEV1")?.count ?? 0) +
                (data.bySeverity.find((s) => s.severity === "SEV2")?.count ?? 0)}
            </p>
            <p className="mt-0.5 text-xs text-ink-secondary">
              SEV1 + SEV2 incidents in selected window
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <AnalyticsChartCard
          title="Incidents by Severity"
          description="Distribution across SEV1–SEV4 tiers"
          ariaLabel="Incidents by severity distribution chart"
          isEmpty={!hasIncidents}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data.bySeverity}
              margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
            >
              <CartesianGrid
                stroke={chartColors.grid}
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="severity"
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
              <Bar dataKey="count" name="Incidents" radius={[6, 6, 0, 0]}>
                {data.bySeverity.map((entry) => (
                  <Cell
                    key={entry.severity}
                    fill={SEVERITY_COLORS[entry.severity] ?? "#6366f1"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </AnalyticsChartCard>

        <AnalyticsChartCard
          title="Incident Creation & Resolution Trends"
          description="Monthly incidents reported vs resolved"
          ariaLabel="Incident creation and resolution trends chart"
          isEmpty={!hasIncidentTrends}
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
                dataKey="incidentsCreated"
                name="Reported"
                stroke="#ef4444"
                strokeWidth={2}
              />
              <Line
                type="monotone"
                dataKey="incidentsResolved"
                name="Resolved"
                stroke="#10b981"
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        </AnalyticsChartCard>
      </div>

      <Table
        columns={projectColumns}
        data={data.byProject}
        rowKey={(row) => `${row.projectKey}-${row.projectId ?? "none"}`}
        emptyTitle="No incidents mapped to projects"
        emptyDescription="Incidents matching the active filters will appear grouped by project here."
      />
    </section>
  );
}
