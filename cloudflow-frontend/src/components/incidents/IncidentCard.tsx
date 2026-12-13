import { Calendar, Eye, Pencil } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { Button, Card, CardContent } from "@/components/common";
import { IncidentAssignee } from "@/components/incidents/IncidentAssignee";
import { IncidentCategoryBadge } from "@/components/incidents/IncidentCategoryBadge";
import { IncidentPriorityBadge } from "@/components/incidents/IncidentPriorityBadge";
import { IncidentSeverityBadge } from "@/components/incidents/IncidentSeverityBadge";
import { IncidentStatusBadge } from "@/components/incidents/IncidentStatusBadge";
import type { Incident } from "@/types/incident.types";

export function IncidentCard({
  incident,
  canEdit,
}: {
  incident: Incident;
  canEdit: boolean;
}) {
  const navigate = useNavigate();

  return (
    <Card className="flex h-full flex-col justify-between transition-shadow hover:shadow-cf-md">
      <CardContent className="space-y-3 pt-5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded bg-surface-subtle px-2 py-0.5 font-mono text-xs font-semibold text-ink-primary">
                {incident.incidentNumber}
              </span>
              <IncidentSeverityBadge severity={incident.severity} />
              <IncidentPriorityBadge priority={incident.priority} />
            </div>
            <h3 className="mt-2 truncate text-base font-semibold text-ink-primary">
              {incident.title}
            </h3>
          </div>
          <IncidentStatusBadge status={incident.status} />
        </div>

        <p className="line-clamp-2 text-sm text-ink-secondary">
          {incident.description}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <IncidentCategoryBadge category={incident.category} />
          {incident.projectKey && (
            <span className="rounded bg-brand-50 px-1.5 py-0.5 font-mono text-2xs font-medium text-brand-700">
              {incident.projectKey}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 rounded-lg border border-surface-border bg-surface-subtle/50 p-3 text-xs">
          <div>
            <p className="text-ink-muted">Assignee</p>
            <div className="mt-1">
              <IncidentAssignee name={incident.assigneeName} />
            </div>
          </div>
          <div>
            <p className="text-ink-muted">Response Team</p>
            <p className="mt-1 truncate font-medium text-ink-primary">
              {incident.teamName}
            </p>
          </div>
          <div>
            <p className="flex items-center gap-1 text-ink-muted">
              <Calendar className="h-3 w-3" aria-hidden="true" />
              Reported
            </p>
            <p className="mt-1 tabular-nums text-ink-primary">
              {incident.createdAt.slice(0, 10)}
            </p>
          </div>
          <div>
            <p className="text-ink-muted">Updated</p>
            <p className="mt-1 tabular-nums text-ink-primary">
              {incident.updatedAt.slice(0, 10)}
            </p>
          </div>
        </div>
      </CardContent>

      <div className="flex items-center justify-between gap-2 border-t border-surface-border px-5 py-3">
        <Button
          variant="ghost"
          size="sm"
          leftIcon={<Eye className="h-3.5 w-3.5" />}
          onClick={() => navigate(`/incidents/${incident.id}`)}
        >
          View Incident
        </Button>
        {canEdit && (
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Pencil className="h-3.5 w-3.5" />}
            onClick={() => navigate(`/incidents/${incident.id}/edit`)}
          >
            Edit
          </Button>
        )}
      </div>
    </Card>
  );
}
