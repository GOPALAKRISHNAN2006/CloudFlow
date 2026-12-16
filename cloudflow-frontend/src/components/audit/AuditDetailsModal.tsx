import { ShieldCheck } from "lucide-react";

import {
  AuditActionBadge,
  AuditCategoryBadge,
  AuditSeverityBadge,
} from "@/components/audit/AuditSeverityBadge";
import { Badge, Button, Modal } from "@/components/common";
import {
  AUDIT_ENTITY_TYPE_LABELS,
  type AuditLog,
} from "@/types/audit.types";

export interface AuditDetailsModalProps {
  log: AuditLog | null;
  onClose: () => void;
}

export function AuditDetailsModal({ log, onClose }: AuditDetailsModalProps) {
  return (
    <Modal
      open={Boolean(log)}
      onClose={onClose}
      title={log ? `Audit Event · ${log.id}` : "Audit Event Details"}
      description={
        log
          ? `${log.organizationName ?? "Platform"} · Recorded ${log.timestamp}`
          : undefined
      }
      size="lg"
      footer={
        <Button variant="outline" onClick={onClose}>
          Close
        </Button>
      }
    >
      {log && (
        <div className="space-y-5 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <AuditSeverityBadge severity={log.severity} />
            <AuditCategoryBadge category={log.category} />
            <AuditActionBadge action={log.action} />
            <Badge variant="neutral" size="sm">
              {log.source === "SYSTEM" ? "System" : "User Action"}
            </Badge>
          </div>

          <div className="rounded-lg border border-surface-border bg-surface-subtle/50 p-3.5">
            <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
              Description
            </p>
            <p className="mt-1 text-sm text-ink-primary">{log.description}</p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                Actor
              </p>
              <p className="mt-1 font-medium text-ink-primary">
                {log.actor.displayName}
              </p>
              <p className="text-xs text-ink-secondary">
                Role: {log.actor.role}
                {log.actor.userId !== null ? ` · ID #${log.actor.userId}` : ""}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                Target Entity
              </p>
              <p className="mt-1 font-medium text-ink-primary">
                {log.entityDisplayName}
              </p>
              <p className="text-xs text-ink-secondary">
                {AUDIT_ENTITY_TYPE_LABELS[log.entityType]} · ID{" "}
                <span className="font-mono">{log.entityId}</span>
              </p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                Timestamp (UTC)
              </p>
              <p className="mt-1 font-mono text-xs text-ink-primary">
                {log.timestamp}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                Correlation ID
              </p>
              <p className="mt-1 font-mono text-xs text-ink-primary">
                {log.correlationId ?? "Not assigned"}
              </p>
            </div>
          </div>

          {log.changes.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                Recorded Field Changes
              </p>
              <div className="overflow-x-auto rounded-lg border border-surface-border">
                <table className="min-w-full divide-y divide-surface-border text-xs">
                  <thead className="bg-surface-subtle/60">
                    <tr>
                      <th className="px-3 py-2 text-left font-semibold text-ink-muted">
                        Field
                      </th>
                      <th className="px-3 py-2 text-left font-semibold text-ink-muted">
                        Before
                      </th>
                      <th className="px-3 py-2 text-left font-semibold text-ink-muted">
                        After
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-border-subtle">
                    {log.changes.map((chg, idx) => (
                      <tr key={`${chg.field}-${idx}`}>
                        <td className="px-3 py-2 font-mono text-ink-primary">
                          {chg.field}
                        </td>
                        <td className="px-3 py-2 text-ink-secondary">
                          {chg.before === null ? "—" : String(chg.before)}
                        </td>
                        <td className="px-3 py-2 font-medium text-ink-primary">
                          {chg.after === null ? "—" : String(chg.after)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {Object.keys(log.metadata).length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                Sanitized Context Metadata
              </p>
              <dl className="grid grid-cols-1 gap-2 rounded-lg border border-surface-border bg-surface-subtle/30 p-3 sm:grid-cols-2">
                {Object.entries(log.metadata).map(([key, val]) => (
                  <div key={key} className="text-xs">
                    <dt className="font-mono text-ink-muted">{key}</dt>
                    <dd className="text-ink-primary">
                      {val === null ? "null" : String(val)}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          <div className="flex items-start gap-2 rounded-md border border-surface-border bg-surface-subtle/50 p-3 text-xs text-ink-secondary">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-brand-600"
              aria-hidden="true"
            />
            <span>
              Mock audit entries are read-only in the UI and cannot be edited or
              deleted. Production immutability, retention policies, and server-side
              event generation will be enforced by FastAPI.
            </span>
          </div>
        </div>
      )}
    </Modal>
  );
}
