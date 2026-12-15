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
import { Badge, Card, CardContent } from "@/components/common";
import type {
  AnalyticsTrendPoint,
  SLAAnalytics,
} from "@/types/analytics.types";

export function SLAAnalyticsSection({
  data,
  trends,
}: {
  data: SLAAnalytics;
  trends: AnalyticsTrendPoint[];
}) {
  const chartColors = useAnalyticsChartTheme();
  const hasTrendData = trends.some(
    (t) =>
      t.slaMet > 0 ||
      t.slaWithinTarget > 0 ||
      t.slaAtRisk > 0 ||
      t.slaBreached > 0
  );

  return (
    <section aria-label="SLA analytics" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-ink-primary">
              SLA & Escalation Analytics
            </h2>
            <Badge variant="warning">Simulated SLA Engine</Badge>
          </div>
          <p className="text-xs text-ink-muted">
            Evaluated using the shared business-hours SLA calculator; historical
            point-in-time snapshots are grouped by incident month.
          </p>
        </div>
        <Badge variant="neutral">{data.totalEvaluated} evaluated</Badge>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-ink-muted">SLA Met %</p>
            <p className="mt-1 text-xl font-semibold text-status-success-text">
              {data.metPercentage !== null ? `${data.metPercentage}%` : "Unavailable"}
            </p>
            <p className="mt-0.5 text-xs text-ink-secondary">
              {data.metCount} incident(s) met
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-ink-muted">Breached %</p>
            <p className="mt-1 text-xl font-semibold text-status-danger-text">
              {data.breachedPercentage !== null
                ? `${data.breachedPercentage}%`
                : "Unavailable"}
            </p>
            <p className="mt-0.5 text-xs text-ink-secondary">
              {data.breachedCount} breached · {data.atRiskCount} at risk
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-ink-muted">Response SLA Compliance</p>
            <p className="mt-1 text-xl font-semibold text-ink-primary">
              {data.responseCompliancePercentage !== null
                ? `${data.responseCompliancePercentage}%`
                : "Unavailable"}
            </p>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Within acknowledgement target
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-ink-muted">Resolution SLA Compliance</p>
            <p className="mt-1 text-xl font-semibold text-ink-primary">
              {data.resolutionCompliancePercentage !== null
                ? `${data.resolutionCompliancePercentage}%`
                : "Unavailable"}
            </p>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Within resolution target
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-ink-muted">Escalations Logged</p>
            <p className="mt-1 text-xl font-semibold text-ink-primary">
              {data.escalationCount}
            </p>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Simulated escalation events
            </p>
          </CardContent>
        </Card>
      </div>

      <AnalyticsChartCard
        title="SLA Outcomes by Incident Period"
        description="Simulated SLA outcomes grouped by incident creation month"
        ariaLabel="SLA compliance trend chart"
        badgeText="Simulated"
        badgeVariant="warning"
        isEmpty={!hasTrendData}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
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
            <Bar dataKey="slaMet" name="Met" stackId="sla" fill="#10b981" />
            <Bar
              dataKey="slaWithinTarget"
              name="Within Target"
              stackId="sla"
              fill="#6366f1"
            />
            <Bar
              dataKey="slaAtRisk"
              name="At Risk"
              stackId="sla"
              fill="#f59e0b"
            />
            <Bar
              dataKey="slaBreached"
              name="Breached"
              stackId="sla"
              fill="#ef4444"
            />
          </BarChart>
        </ResponsiveContainer>
      </AnalyticsChartCard>
    </section>
  );
}
