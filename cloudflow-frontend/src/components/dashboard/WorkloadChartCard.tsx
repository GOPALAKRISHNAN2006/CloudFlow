import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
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
import { WORKLOAD_TREND_30D, WORKLOAD_TREND_7D } from "@/data/dashboardMock";
import { useTheme } from "@/hooks/useTheme";
import type { TrendData } from "@/types/dashboard.types";
import { cn } from "@/utils/cn";

export function WorkloadChartCard({
  data: providedData,
  title = "Task completion trends",
  description,
}: {
  data?: TrendData[];
  title?: string;
  description?: string;
}) {
  const [range, setRange] = useState<"7d" | "30d">("7d");
  const { theme } = useTheme();
  const data = providedData ?? (range === "7d" ? WORKLOAD_TREND_7D : WORKLOAD_TREND_30D);

  const gridColor = theme === "dark" ? "#1e293b" : "#e2e8f0";
  const tickColor = theme === "dark" ? "#94a3b8" : "#64748b";
  const tooltipBg = theme === "dark" ? "#172033" : "#ffffff";
  const tooltipBorder = theme === "dark" ? "#334155" : "#e2e8f0";

  return (
    <Card className="flex flex-col">
      <CardHeader
        action={
          <div
            className="inline-flex rounded-md border border-surface-border bg-surface-subtle p-0.5"
            role="group"
            aria-label="Chart timeframe"
          >
            {(["7d", "30d"] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setRange(option)}
                className={cn(
                  "rounded-sm px-2.5 py-1 text-xs font-medium transition-colors",
                  range === option
                    ? "bg-surface-card text-ink-primary shadow-cf-xs"
                    : "text-ink-muted hover:text-ink-primary"
                )}
              >
                {option === "7d" ? "7 Days" : "30 Days"}
              </button>
            ))}
          </div>
        }
      >
        <CardTitle>{title}</CardTitle>
        <CardDescription>
          {description ?? `Tasks completed and incidents resolved (${range})`}
        </CardDescription>
      </CardHeader>

      <CardContent className="flex-1 pt-5">
        <div className="mb-4 flex flex-wrap items-center gap-5 text-xs">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" />
            <span className="text-ink-secondary">Tasks Completed</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            <span className="text-ink-secondary">Incidents Resolved</span>
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data}
              margin={{ top: 6, right: 10, left: -20, bottom: 0 }}
            >
              <defs>
                <linearGradient id="cfTasksGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="cfIncGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis
                dataKey="day"
                tick={{ fill: tickColor, fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: tickColor, fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: tooltipBg,
                  borderColor: tooltipBorder,
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
              />
              <Area
                type="monotone"
                dataKey="tasksCompleted"
                name="Tasks Completed"
                stroke="#6366f1"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#cfTasksGrad)"
              />
              <Area
                type="monotone"
                dataKey="incidentsResolved"
                name="Incidents Resolved"
                stroke="#10b981"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#cfIncGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
