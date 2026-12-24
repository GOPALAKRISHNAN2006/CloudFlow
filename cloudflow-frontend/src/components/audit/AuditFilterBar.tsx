import { RotateCcw, Search } from "lucide-react";

import { Button, Card, CardContent, Input, Select } from "@/components/common";
import {
  AUDIT_ACTION_LABELS,
  AUDIT_CATEGORY_LABELS,
  AUDIT_ENTITY_TYPE_LABELS,
  AUDIT_SEVERITY_LABELS,
  type AuditAction,
  type AuditCategory,
  type AuditEntityType,
  type AuditListParams,
  type AuditSeverity,
  type AuditSource,
} from "@/types/audit.types";

export interface AuditFilterBarProps {
  params: AuditListParams;
  organizations: Array<{ id: number; name: string }>;
  actors?: Array<{ id: number; fullName: string }>;
  onChange: (next: AuditListParams) => void;
  onReset: () => void;
}

const CATEGORY_OPTIONS = [
  { value: "all", label: "All categories" },
  ...(Object.entries(AUDIT_CATEGORY_LABELS) as Array<[AuditCategory, string]>).map(
    ([value, label]) => ({ value, label })
  ),
];

const ACTION_OPTIONS = [
  { value: "all", label: "All actions" },
  ...(Object.entries(AUDIT_ACTION_LABELS) as Array<[AuditAction, string]>).map(
    ([value, label]) => ({ value, label })
  ),
];

const SEVERITY_OPTIONS = [
  { value: "all", label: "All severities" },
  ...(Object.entries(AUDIT_SEVERITY_LABELS) as Array<[AuditSeverity, string]>).map(
    ([value, label]) => ({ value, label })
  ),
];

const ENTITY_OPTIONS = [
  { value: "all", label: "All entity types" },
  ...(
    Object.entries(AUDIT_ENTITY_TYPE_LABELS) as Array<[AuditEntityType, string]>
  ).map(([value, label]) => ({ value, label })),
];

const SOURCE_OPTIONS = [
  { value: "all", label: "All sources" },
  { value: "USER_ACTION", label: "User Action" },
  { value: "SYSTEM", label: "System" },
];

const SORT_OPTIONS = [
  { value: "timestamp:desc", label: "Newest first" },
  { value: "timestamp:asc", label: "Oldest first" },
  { value: "severity:desc", label: "Highest severity" },
  { value: "severity:asc", label: "Lowest severity" },
];

export function AuditFilterBar({
  params,
  organizations,
  actors = [],
  onChange,
  onReset,
}: AuditFilterBarProps) {
  const dateError =
    params.startDate && params.endDate && params.startDate > params.endDate
      ? "Start date must be on or before end date."
      : undefined;

  const sortValue = `${params.sortBy ?? "timestamp"}:${params.sortOrder ?? "desc"}`;

  return (
    <Card>
      <CardContent className="space-y-4 p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="w-full sm:max-w-sm">
            <Input
              label="Search audit events"
              placeholder="Search actor, entity, description, correlation ID..."
              leftIcon={<Search className="h-4 w-4" />}
              value={params.search ?? ""}
              onChange={(e) =>
                onChange({ ...params, search: e.target.value, page: 1 })
              }
            />
          </div>

          <Button
            variant="outline"
            size="sm"
            leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            onClick={onReset}
          >
            Reset Filters
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {organizations.length > 0 && (
            <Select
              label="Organization"
              aria-label="Filter by organization"
              options={[
                { value: "all", label: "All organizations" },
                ...organizations.map((o) => ({
                  value: String(o.id),
                  label: o.name,
                })),
              ]}
              value={String(params.organizationId ?? "all")}
              onChange={(e) => {
                const raw = e.target.value;
                onChange({
                  ...params,
                  organizationId: raw === "all" ? "all" : Number(raw),
                  page: 1,
                });
              }}
            />
          )}

          <Select
            label="Category"
            aria-label="Filter by category"
            options={CATEGORY_OPTIONS}
            value={params.category ?? "all"}
            onChange={(e) =>
              onChange({
                ...params,
                category: e.target.value as AuditCategory | "all",
                page: 1,
              })
            }
          />

          <Select
            label="Action"
            aria-label="Filter by action"
            options={ACTION_OPTIONS}
            value={params.action ?? "all"}
            onChange={(e) =>
              onChange({
                ...params,
                action: e.target.value as AuditAction | "all",
                page: 1,
              })
            }
          />

          <Select
            label="Severity"
            aria-label="Filter by severity"
            options={SEVERITY_OPTIONS}
            value={params.severity ?? "all"}
            onChange={(e) =>
              onChange({
                ...params,
                severity: e.target.value as AuditSeverity | "all",
                page: 1,
              })
            }
          />

          <Select
            label="Entity Type"
            aria-label="Filter by entity type"
            options={ENTITY_OPTIONS}
            value={params.entityType ?? "all"}
            onChange={(e) =>
              onChange({
                ...params,
                entityType: e.target.value as AuditEntityType | "all",
                page: 1,
              })
            }
          />

          <Select
            label="Source"
            aria-label="Filter by source"
            options={SOURCE_OPTIONS}
            value={params.source ?? "all"}
            onChange={(e) =>
              onChange({
                ...params,
                source: e.target.value as AuditSource | "all",
                page: 1,
              })
            }
          />

          {actors.length > 0 && (
            <Select
              label="Actor"
              aria-label="Filter by actor"
              options={[
                { value: "all", label: "All actors" },
                ...actors.map((a) => ({
                  value: String(a.id),
                  label: a.fullName,
                })),
              ]}
              value={String(params.actorUserId ?? "all")}
              onChange={(e) => {
                const raw = e.target.value;
                onChange({
                  ...params,
                  actorUserId: raw === "all" ? "all" : Number(raw),
                  page: 1,
                });
              }}
            />
          )}

          <Input
            label="From Date"
            type="date"
            value={params.startDate ?? ""}
            error={dateError}
            onChange={(e) =>
              onChange({ ...params, startDate: e.target.value, page: 1 })
            }
          />

          <Input
            label="To Date"
            type="date"
            value={params.endDate ?? ""}
            onChange={(e) =>
              onChange({ ...params, endDate: e.target.value, page: 1 })
            }
          />

          <Select
            label="Sort Order"
            aria-label="Sort audit logs"
            options={SORT_OPTIONS}
            value={sortValue}
            onChange={(e) => {
              const [sortBy, sortOrder] = e.target.value.split(":") as [
                "timestamp" | "severity",
                "asc" | "desc",
              ];
              onChange({ ...params, sortBy, sortOrder, page: 1 });
            }}
          />
        </div>
      </CardContent>
    </Card>
  );
}
