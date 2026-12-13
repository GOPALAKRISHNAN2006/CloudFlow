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
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/common";
import { useTheme } from "@/hooks/useTheme";
import type { IncidentMetrics } from "@/types/incident.types";

const SEVERITY_COLORS: Record<string, string> = {
  SEV1: "#ef4444",
  SEV2: "#f59e0b",
  SEV3: "#0ea5e9",
  SEV4: "#94a3b8",
};

export function IncidentMetricsCharts({
  metrics,
}: {
  metrics: IncidentMetrics;
}) {
  const { theme } = useTheme();
  const grid = theme === "dark" ? "#273449" : "#e2e8f0";
  const tick = theme === "dark" ? "#94a3b8" : "#64748b";
  const tooltip = theme === "dark" ? "#172033" : "#ffffff";
  const border = theme === "dark" ? "#334155" : "#e2e8f0";

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Incidents by Severity</CardTitle>
          <CardDescription>Distribution across SEV1–SEV4 tiers</CardDescription>
        </CardHeader>
        <CardContent>
          <div
            className="h-52 w-full"
            role="img"
            aria-label="Incidents by severity chart"
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={metrics.bySeverity}
                margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
              >
                <CartesianGrid stroke={grid} strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: tick, fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: tick, fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: tooltip, borderColor: border, borderRadius: 8 }} />
                <Bar dataKey="count" name="Incidents" radius={[6, 6, 0, 0]}>
                  {metrics.bySeverity.map((entry) => (
                    <Cell
                      key={entry.key}
                      fill={SEVERITY_COLORS[entry.key] ?? "#6366f1"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Incidents by Status</CardTitle>
          <CardDescription>Active triage & resolution stages</CardDescription>
        </CardHeader>
        <CardContent>
          <div
            className="h-52 w-full"
            role="img"
            aria-label="Incidents by status chart"
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={metrics.byStatus}
                margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
              >
                <CartesianGrid stroke={grid} strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: tick, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: tick, fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: tooltip, borderColor: border, borderRadius: 8 }} />
                <Bar dataKey="count" name="Incidents" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Incident Volume Trends</CardTitle>
          <CardDescription>Simulated weekly reported vs resolved volume</CardDescription>
        </CardHeader>
        <CardContent>
          <div
            className="h-52 w-full"
            role="img"
            aria-label="Incident trends chart"
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={metrics.trends}
                margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
              >
                <CartesianGrid stroke={grid} strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="period" tick={{ fill: tick, fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: tick, fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: tooltip, borderColor: border, borderRadius: 8 }} />
                <Legend />
                <Line type="monotone" dataKey="reported" name="Reported" stroke="#ef4444" strokeWidth={2} />
                <Line type="monotone" dataKey="resolved" name="Resolved" stroke="#10b981" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Incidents by Category</CardTitle>
          <CardDescription>Domain breakdown across infrastructure & apps</CardDescription>
        </CardHeader>
        <CardContent>
          <div
            className="h-52 w-full"
            role="img"
            aria-label="Incidents by category chart"
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={metrics.byCategory}
                margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
              >
                <CartesianGrid stroke={grid} strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: tick, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: tick, fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: tooltip, borderColor: border, borderRadius: 8 }} />
                <Bar dataKey="count" name="Incidents" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
