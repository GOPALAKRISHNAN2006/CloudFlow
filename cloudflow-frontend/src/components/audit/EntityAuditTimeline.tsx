import { Eye, ShieldCheck } from "lucide-react";
import { useState } from "react";

import { AuditDetailsModal } from "@/components/audit/AuditDetailsModal";
import {
  AuditActionBadge,
  AuditSeverityBadge,
} from "@/components/audit/AuditSeverityBadge";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Skeleton,
} from "@/components/common";
import { useActorAuditLogs, useEntityAuditLogs } from "@/hooks/useAuditLogs";
import type { AuditEntityType, AuditLog } from "@/types/audit.types";

export interface EntityAuditTimelineProps {
  entityType: AuditEntityType;
  entityId: string | number;
  title?: string;
  description?: string;
  /** When mode="actor", loads authorized audit logs performed by entityId (userId). */
  mode?: "entity" | "actor";
}

export function EntityAuditTimeline({
  entityType,
  entityId,
  title = "Audit History",
  description = "Role-scoped audit trail events linked to this record (mock mode).",
  mode = "entity",
}: EntityAuditTimelineProps) {
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);

  const entityQuery = useEntityAuditLogs(
    entityType,
    entityId,
    mode === "entity"
  );
  const actorQuery = useActorAuditLogs(
    mode === "actor" && typeof entityId === "number" ? entityId : null
  );

  const query = mode === "actor" ? actorQuery : entityQuery;
  const logs = query.data ?? [];

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2 space-y-0">
          <div>
            <CardTitle className="flex items-center gap-2 text-sm">
              <ShieldCheck
                className="h-4 w-4 text-brand-600"
                aria-hidden="true"
              />
              {title}
            </CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
          <Badge variant="neutral" size="sm">
            {logs.length} event(s)
          </Badge>
        </CardHeader>
        <CardContent>
          {query.isLoading ? (
            <Skeleton className="h-24 w-full" />
          ) : query.isError ? (
            <p className="text-xs text-ink-muted">
              {query.error instanceof Error
                ? query.error.message
                : "Audit history is unavailable for your current role."}
            </p>
          ) : logs.length === 0 ? (
            <EmptyState
              icon={<ShieldCheck className="h-5 w-5" />}
              title="No authorized audit history"
              description="Recorded mutations on this item appear here when permitted by your role."
              className="py-6"
            />
          ) : (
            <ol className="space-y-3">
              {logs.map((log) => (
                <li
                  key={log.id}
                  className="flex flex-wrap items-start justify-between gap-3 border-b border-surface-border pb-3 last:border-b-0 last:pb-0"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <AuditActionBadge action={log.action} />
                      <AuditSeverityBadge severity={log.severity} />
                      <span className="text-xs font-medium text-ink-primary">
                        {log.actor.displayName}
                      </span>
                    </div>
                    <p className="text-xs text-ink-secondary">
                      {log.description}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-2xs tabular-nums text-ink-muted">
                      {log.timestamp.slice(0, 16).replace("T", " ")}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      leftIcon={<Eye className="h-3.5 w-3.5" />}
                      aria-label={`Inspect audit event ${log.id}`}
                      onClick={() => setSelectedLog(log)}
                    >
                      Details
                    </Button>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>

      <AuditDetailsModal
        log={selectedLog}
        onClose={() => setSelectedLog(null)}
      />
    </>
  );
}
