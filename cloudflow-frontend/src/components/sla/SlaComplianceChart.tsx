import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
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

export function SlaComplianceChart({ metrics }: { metrics: SlaMetrics }) {
  const { theme } = useTheme();
  const tooltip = theme === "dark" ? "#172033" : "#ffffff";
  const border = theme === "dark" ? "#334155" : "#e2e8f0";

  const chartData = [
    { name: "Met", value: metrics.met, color: "#10b981" },
    { name: "Within Target", value: metrics.withinTarget, color: "#6366f1" },
    { name: "At Risk", value: metrics.atRisk, color: "#f59e0b" },
    { name: "Breached", value: metrics.breached, color: "#ef4444" },
  ].filter((d) => d.value > 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">SLA Compliance Breakdown</CardTitle>
        <CardDescription>
          Simulated response & resolution compliance across active scope
        </CardDescription>
      </CardHeader>
      <CardContent>
        {chartData.length === 0 ? (
          <p className="py-12 text-center text-xs text-ink-muted">
            No evaluated incidents in current scope.
          </p>
        ) : (
          <div
            className="h-52 w-full"
            role="img"
            aria-label="SLA compliance breakdown chart"
          >
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={45}
                  outerRadius={74}
                  paddingAngle={3}
                >
                  {chartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltip,
                    borderColor: border,
                    borderRadius: 8,
                  }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
