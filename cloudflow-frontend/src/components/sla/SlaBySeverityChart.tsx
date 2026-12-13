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
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/common";
import { useTheme } from "@/hooks/useTheme";
import type { SlaMetrics } from "@/types/sla.types";

export function SlaBySeverityChart({ metrics }: { metrics: SlaMetrics }) {
  const { theme } = useTheme();
  const grid = theme === "dark" ? "#273449" : "#e2e8f0";
  const tick = theme === "dark" ? "#94a3b8" : "#64748b";
  const tooltip = theme === "dark" ? "#172033" : "#ffffff";
  const border = theme === "dark" ? "#334155" : "#e2e8f0";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">SLA Outcomes by Severity</CardTitle>
        <CardDescription>
          Simulated SEV1–SEV4 compliance distribution
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div
          className="h-52 w-full"
          role="img"
          aria-label="SLA by severity chart"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={metrics.bySeverity}
              margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
            >
              <CartesianGrid
                stroke={grid}
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="severity"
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
              <Bar
                dataKey="metOrWithin"
                name="Met / Within"
                fill="#10b981"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="atRisk"
                name="At Risk"
                fill="#f59e0b"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="breached"
                name="Breached"
                fill="#ef4444"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
