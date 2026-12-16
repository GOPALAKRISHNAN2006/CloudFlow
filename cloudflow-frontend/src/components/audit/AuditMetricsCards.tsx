import {
  Activity,
  AlertOctagon,
  CalendarClock,
  ShieldAlert,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { AnalyticsChartCard, useAnalyticsChartTheme } from "@/components/analytics";
import { Card, CardContent } from "@/components/common";
import type { AuditMetrics } from "@/types/audit.types";
import { cn } from "@/utils/cn";

export function AuditMetricsCards({ metrics }: { metrics: AuditMetrics }) {
  const tiles = [
    {
      id: "total-audit",
      label: "Total Audit Events",
      value: String(metrics.totalEvents),
      helper: "Authorized events in view",
      icon: Activity,
      accent: "text-brand-600 bg-brand-50 dark:bg-brand-950/40",
    },
    {
      id: "today-audit",
      label: "Events Today",
      value: String(metrics.eventsToday),
      helper: "UTC day activity",
      icon: CalendarClock,
      accent: "text-status-info-text bg-status-info-bg",
    },
    {
      id: "high-severity",
      label: "High / Critical Events",
      value: String(metrics.highSeverityEvents),
      helper: "Security, breach & escalation alerts",
      icon: ShieldAlert,
      accent:
        metrics.highSeverityEvents > 0
          ? "text-status-danger-text bg-status-danger-bg"
          : "text-ink-secondary bg-surface-subtle",
    },
    {
      id: "failed-auth",
      label: "Failed Logins",
      value: String(metrics.failedAuthAttempts),
      helper: "Rejected sign-in attempts",
      icon: AlertOctagon,
      accent:
        metrics.failedAuthAttempts > 0
          ? "text-status-warning-text bg-status-warning-bg"
          : "text-ink-secondary bg-surface-subtle",
    },
  ];

  return (
    <section
      aria-label="Audit summary metrics"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {tiles.map((tile) => {
        const Icon = tile.icon;
        return (
          <Card key={tile.id}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-ink-muted">
                    {tile.label}
                  </p>
                  <p className="mt-1.5 text-2xl font-semibold tracking-tight text-ink-primary">
                    {tile.value}
                  </p>
                  <p className="mt-1 truncate text-xs text-ink-secondary">
                    {tile.helper}
                  </p>
                </div>
                <span
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                    tile.accent
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </section>
  );
}

export function AuditMetricsCharts({ metrics }: { metrics: AuditMetrics }) {
  const chartColors = useAnalyticsChartTheme();

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <AnalyticsChartCard
        title="Audit Events by Category"
        description="Distribution of authorized events across CloudFlow domains"
        ariaLabel="Audit events by category chart"
        isEmpty={metrics.byCategory.length === 0}
        heightClass="h-56"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={metrics.byCategory.slice(0, 8)}
            margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
          >
            <CartesianGrid
              stroke={chartColors.grid}
              strokeDasharray="3 3"
              vertical={false}
            />
            <XAxis
              dataKey="label"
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
            <Bar dataKey="count" name="Events" fill="#6366f1" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </AnalyticsChartCard>

      <AnalyticsChartCard
        title="Last 7 Days Audit Volume"
        description="Daily authorized audit activity in UTC"
        ariaLabel="Last 7 days audit volume chart"
        isEmpty={metrics.byDay.every((d) => d.count === 0)}
        heightClass="h-56"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={metrics.byDay}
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
            <Bar dataKey="count" name="Events" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </AnalyticsChartCard>
    </div>
  );
}
