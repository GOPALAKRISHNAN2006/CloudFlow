import { Eye } from "lucide-react";

import {
  AuditActionBadge,
  AuditCategoryBadge,
  AuditSeverityBadge,
} from "@/components/audit/AuditSeverityBadge";
import {
  Badge,
  Button,
  Pagination,
  Table,
  type TableColumn,
} from "@/components/common";
import {
  AUDIT_ENTITY_TYPE_LABELS,
  type AuditLog,
} from "@/types/audit.types";

export interface AuditLogTableProps {
  logs: AuditLog[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  loading?: boolean;
  onPageChange: (page: number) => void;
  onSelectLog: (log: AuditLog) => void;
}

export function AuditLogTable({
  logs,
  total,
  page,
  pageSize,
  totalPages,
  loading = false,
  onPageChange,
  onSelectLog,
}: AuditLogTableProps) {
  const columns: TableColumn<AuditLog>[] = [
    {
      key: "timestamp",
      header: "Timestamp",
      render: (row) => (
        <span className="font-mono text-xs tabular-nums text-ink-secondary">
          {row.timestamp.slice(0, 19).replace("T", " ")}
        </span>
      ),
    },
    {
      key: "actor",
      header: "Actor",
      render: (row) => (
        <div>
          <p className="font-medium text-ink-primary">{row.actor.displayName}</p>
          <p className="text-2xs text-ink-muted">{row.actor.role}</p>
        </div>
      ),
    },
    {
      key: "action",
      header: "Action",
      render: (row) => <AuditActionBadge action={row.action} />,
    },
    {
      key: "category",
      header: "Category",
      render: (row) => <AuditCategoryBadge category={row.category} />,
    },
    {
      key: "entity",
      header: "Entity",
      render: (row) => (
        <div className="max-w-[240px]">
          <p className="truncate font-medium text-ink-primary">
            {row.entityDisplayName}
          </p>
          <p className="text-2xs text-ink-muted">
            {AUDIT_ENTITY_TYPE_LABELS[row.entityType]}
          </p>
        </div>
      ),
    },
    {
      key: "severity",
      header: "Severity",
      render: (row) => <AuditSeverityBadge severity={row.severity} />,
    },
    {
      key: "source",
      header: "Source",
      render: (row) => (
        <Badge variant="neutral" size="sm">
          {row.source === "SYSTEM" ? "System" : "User"}
        </Badge>
      ),
    },
    {
      key: "details",
      header: "Details",
      align: "right",
      render: (row) => (
        <Button
          variant="ghost"
          size="sm"
          leftIcon={<Eye className="h-3.5 w-3.5" />}
          aria-label={`Inspect audit event ${row.id}`}
          onClick={() => onSelectLog(row)}
        >
          View
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-3">
      <Table
        columns={columns}
        data={logs}
        rowKey={(row) => row.id}
        loading={loading}
        emptyTitle="No matching audit logs"
        emptyDescription="No authorized audit events matched your current search or filter selection."
      />
      {total > 0 && (
        <Pagination
          currentPage={page}
          totalPages={totalPages}
          totalItems={total}
          pageSize={pageSize}
          onPageChange={onPageChange}
        />
      )}
    </div>
  );
}
