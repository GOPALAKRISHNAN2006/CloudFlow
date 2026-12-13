import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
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
import { useTheme } from "@/hooks/useTheme";
import type { SlaMetrics } from "@/types/sla.types";

export function SlaBreachTrendChart({ metrics }: { metrics: SlaMetrics }) {
  const { theme } = useTheme();
  const grid = theme === "dark" ? "#273449" : "#e2e8f0";
  const tick = theme === "dark" ? "#94a3b8" : "#64748b";
  const tooltip = theme === "dark" ? "#172033" : "#ffffff";
  const border = theme === "dark" ? "#334155" : "#e2e8f0";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">SLA Breach & Risk Trends</CardTitle>
        <CardDescription>
          Simulated daily trajectory of met, at-risk, and breached targets
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div
          className="h-52 w-full"
          role="img"
          aria-label="SLA breach trend chart"
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={metrics.breachTrends}
              margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
            >
              <CartesianGrid
                stroke={grid}
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="period"
                tick={{ fill: tick, fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: tick, fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: tooltip,
                  borderColor: border,
                  borderRadius: 8,
                }}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="met"
                name="Met"
                stroke="#10b981"
                strokeWidth={2}
              />
              <Line
                type="monotone"
                dataKey="atRisk"
                name="At Risk"
                stroke="#f59e0b"
                strokeWidth={2}
              />
              <Line
                type="monotone"
                dataKey="breached"
                name="Breached"
                stroke="#ef4444"
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
