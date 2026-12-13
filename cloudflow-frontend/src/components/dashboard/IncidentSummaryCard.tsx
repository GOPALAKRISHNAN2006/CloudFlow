import { useNavigate } from "react-router-dom";

import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/common";
import { DashboardEmptyState } from "@/components/dashboard/DashboardEmptyState";
import type { IncidentSummary } from "@/types/dashboard.types";

const INCIDENT_TONE = {
  "SEV-1": "danger",
  "SEV-2": "danger",
  "SEV-3": "warning",
  "SEV-4": "info",
} as const;

export function IncidentSummaryCard({ incidents }: { incidents: IncidentSummary[] }) {
  const navigate = useNavigate();

  return (
    <Card>
      <CardHeader
        action={
          <Button variant="ghost" size="sm" onClick={() => navigate("/incidents")}>
            View incidents
          </Button>
        }
      >
        <CardTitle>Open incidents</CardTitle>
        <CardDescription>Recent incidents requiring attention</CardDescription>
      </CardHeader>
      <CardContent className="divide-y divide-surface-border-subtle py-1">
        {incidents.length === 0 ? (
          <DashboardEmptyState title="No open incidents" description="There are no incidents to display." />
        ) : (
          incidents.map((incident) => (
            <button
              key={incident.id}
              type="button"
              onClick={() => navigate(`/incidents?incidentId=${encodeURIComponent(incident.id)}`)}
              className="flex w-full flex-wrap items-center justify-between gap-2 py-3 text-left hover:bg-surface-subtle/50"
            >
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-ink-primary">{incident.title}</span>
                <span className="mt-1 block text-xs text-ink-muted">{incident.id} · {incident.project} · {incident.updatedAt}</span>
              </span>
              <span className="flex items-center gap-2">
                <Badge variant={INCIDENT_TONE[incident.severity]} size="sm">{incident.severity}</Badge>
                <span className="text-xs text-ink-secondary">{incident.status}</span>
              </span>
            </button>
          ))
        )}
      </CardContent>
    </Card>
  );
}
