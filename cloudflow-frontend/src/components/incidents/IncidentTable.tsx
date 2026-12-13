import { Eye, MoreHorizontal, Pencil, UserPlus } from "lucide-react";
import { useNavigate } from "react-router-dom";

import {
  Dropdown,
  Table,
  type DropdownItem,
  type TableColumn,
} from "@/components/common";
import { IncidentAssignee } from "@/components/incidents/IncidentAssignee";
import { IncidentCategoryBadge } from "@/components/incidents/IncidentCategoryBadge";
import { IncidentPriorityBadge } from "@/components/incidents/IncidentPriorityBadge";
import { IncidentSeverityBadge } from "@/components/incidents/IncidentSeverityBadge";
import { IncidentStatusBadge } from "@/components/incidents/IncidentStatusBadge";
import type { Incident } from "@/types/incident.types";

export interface IncidentTableProps {
  incidents: Incident[];
  loading?: boolean;
  canEditIncident: (incident: Incident) => boolean;
  canAssignIncident: (incident: Incident) => boolean;
  onRequestAssign?: (incident: Incident) => void;
}

export function IncidentTable({
  incidents,
  loading = false,
  canEditIncident,
  canAssignIncident,
  onRequestAssign,
}: IncidentTableProps) {
  const navigate = useNavigate();

  const columns: TableColumn<Incident>[] = [
    {
      key: "incident",
      header: "Incident",
      render: (inc) => (
        <div className="min-w-[220px] max-w-xs">
          <div className="flex items-center gap-2">
            <span className="rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-xs font-semibold text-ink-primary">
              {inc.incidentNumber}
            </span>
            <span className="truncate font-medium text-ink-primary">
              {inc.title}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <IncidentCategoryBadge category={inc.category} />
            {inc.projectKey && (
              <span className="text-2xs font-mono text-brand-600">
                {inc.projectKey}
              </span>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "severityPriority",
      header: "Severity & Priority",
      render: (inc) => (
        <div className="flex flex-col items-start gap-1">
          <IncidentSeverityBadge severity={inc.severity} />
          <IncidentPriorityBadge priority={inc.priority} />
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (inc) => <IncidentStatusBadge status={inc.status} />,
    },
    {
      key: "assigneeTeam",
      header: "Assignee & Team",
      render: (inc) => (
        <div className="space-y-1 min-w-[150px]">
          <IncidentAssignee name={inc.assigneeName} />
          <p className="text-2xs text-ink-muted">{inc.teamName}</p>
        </div>
      ),
    },
    {
      key: "dates",
      header: "Reported / Updated",
      render: (inc) => (
        <div className="text-xs tabular-nums whitespace-nowrap">
          <p className="text-ink-primary">{inc.createdAt.slice(0, 10)}</p>
          <p className="text-2xs text-ink-muted">
            Updated {inc.updatedAt.slice(0, 10)}
          </p>
        </div>
      ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      render: (inc) => {
        const items: DropdownItem[] = [
          {
            id: "view",
            label: "View incident",
            icon: <Eye className="h-4 w-4" />,
            onClick: () => navigate(`/incidents/${inc.id}`),
          },
        ];

        if (canEditIncident(inc)) {
          items.push({
            id: "edit",
            label: "Edit incident",
            icon: <Pencil className="h-4 w-4" />,
            onClick: () => navigate(`/incidents/${inc.id}/edit`),
          });
        }

        if (canAssignIncident(inc) && onRequestAssign) {
          items.push({
            id: "assign",
            label: "Assign responder",
            icon: <UserPlus className="h-4 w-4" />,
            onClick: () => onRequestAssign(inc),
          });
        }

        return (
          <div onClick={(e) => e.stopPropagation()}>
            <Dropdown
              label={`Actions for ${inc.incidentNumber}`}
              align="right"
              trigger={
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-muted hover:bg-surface-subtle hover:text-ink-primary">
                  <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                </span>
              }
              items={items}
            />
          </div>
        );
      },
    },
  ];

  return (
    <Table
      columns={columns}
      data={incidents}
      rowKey={(row) => String(row.id)}
      loading={loading}
      skeletonRows={5}
      onRowClick={(row) => navigate(`/incidents/${row.id}`)}
    />
  );
}
