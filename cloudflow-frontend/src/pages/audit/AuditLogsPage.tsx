import { BarChart3, Download, RefreshCw } from "lucide-react";
import { useState } from "react";

import {
  AuditDetailsModal,
  AuditFilterBar,
  AuditLogTable,
  AuditMetricsCards,
  AuditMetricsCharts,
} from "@/components/audit";
import { Badge, Button, Skeleton, SkeletonCard } from "@/components/common";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  useAuditLogsList,
  useAuditMetrics,
  useExportAuditLogs,
} from "@/hooks/useAuditLogs";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { getMockOrganizationSnapshot } from "@/mocks/organizationMock";
import { getMockUsersSnapshot } from "@/mocks/userMock";
import { AUDIT_DATA_MODE } from "@/services/audit.service";
import type { AuditListParams, AuditLog } from "@/types/audit.types";
import { ROLES, ROLE_LABELS } from "@/types/roles";
import { triggerCsvDownload } from "@/utils/csvExport";

const INITIAL_PARAMS: AuditListParams = {
  search: "",
  organizationId: "all",
  category: "all",
  action: "all",
  severity: "all",
  actorUserId: "all",
  entityType: "all",
  source: "all",
  startDate: "",
  endDate: "",
  sortBy: "timestamp",
  sortOrder: "desc",
  page: 1,
  pageSize: 10,
};

export function AuditLogsPage() {
  const { role, organization } = useAuth();
  const { showToast } = useToast();
  const [params, setParams] = useState<AuditListParams>(INITIAL_PARAMS);
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [showCharts, setShowCharts] = useState(false);

  const listQuery = useAuditLogsList(params);
  const metricsQuery = useAuditMetrics();
  const exportMutation = useExportAuditLogs();

  const organizations =
    role === ROLES.SUPER_ADMIN
      ? getMockOrganizationSnapshot().map((o) => ({ id: o.id, name: o.name }))
      : [];

  const actors = getMockUsersSnapshot()
    .filter((u) => {
      if (role === ROLES.SUPER_ADMIN) {
        return params.organizationId && params.organizationId !== "all"
          ? u.organizationId === params.organizationId
          : true;
      }
      return organization.id !== null && u.organizationId === organization.id;
    })
    .map((u) => ({ id: u.id, fullName: u.fullName }));

  const handleExport = async () => {
    try {
      const result = await exportMutation.mutateAsync(params);
      triggerCsvDownload(result.filename, result.csvContent);
      showToast({
        title: "Audit log CSV exported",
        description: `Downloaded ${result.rowCount} authorized event(s) from ${result.title}.`,
        variant: "success",
      });
    } catch (err) {
      showToast({
        title: "Export failed",
        description:
          err instanceof Error
            ? err.message
            : "Could not export audit logs.",
        variant: "danger",
      });
    }
  };

  return (
    <DashboardLayout
      breadcrumbs={[
        {
          label:
            role === ROLES.SUPER_ADMIN
              ? "Platform"
              : organization.name ?? "Workspace",
          href: "/dashboard",
        },
        { label: "Audit Logs" },
      ]}
    >
      <PageHeader
        title="Audit Logs"
        description="Read-only activity trail across authentication, administration, projects, tasks, workflows, incidents, and files."
        badge={
          <div className="flex flex-wrap items-center gap-2">
            {AUDIT_DATA_MODE === "mock" && (
              <Badge variant="warning">Mock audit store</Badge>
            )}
            {role && <Badge variant="brand">{ROLE_LABELS[role]}</Badge>}
          </div>
        }
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<BarChart3 className="h-4 w-4" />}
              onClick={() => setShowCharts((prev) => !prev)}
            >
              {showCharts ? "Hide Charts" : "Audit Charts"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<RefreshCw className="h-4 w-4" />}
              loading={listQuery.isFetching}
              onClick={() => {
                void listQuery.refetch();
                void metricsQuery.refetch();
              }}
            >
              Refresh
            </Button>
            <Button
              size="sm"
              leftIcon={<Download className="h-4 w-4" />}
              loading={exportMutation.isPending}
              onClick={() => void handleExport()}
            >
              Export CSV
            </Button>
          </>
        }
      />

      <div className="space-y-6">
        {metricsQuery.isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : metricsQuery.data ? (
          <>
            <AuditMetricsCards metrics={metricsQuery.data} />
            {showCharts && <AuditMetricsCharts metrics={metricsQuery.data} />}
          </>
        ) : null}

        <AuditFilterBar
          params={params}
          organizations={organizations}
          actors={actors}
          onChange={setParams}
          onReset={() => setParams(INITIAL_PARAMS)}
        />

        {listQuery.isLoading ? (
          <Skeleton className="h-64 w-full" />
        ) : listQuery.isError ? (
          <div
            role="alert"
            className="rounded-lg border border-status-danger-border bg-status-danger-bg p-6"
          >
            <h2 className="font-semibold text-status-danger-text">
              Audit logs could not be loaded
            </h2>
            <p className="mt-1 text-sm text-status-danger-text">
              {listQuery.error instanceof Error
                ? listQuery.error.message
                : "An unexpected error occurred."}
            </p>
            <Button
              className="mt-4"
              variant="danger"
              size="sm"
              onClick={() => void listQuery.refetch()}
            >
              Retry
            </Button>
          </div>
        ) : listQuery.data ? (
          <AuditLogTable
            logs={listQuery.data.items}
            total={listQuery.data.total}
            page={listQuery.data.page}
            pageSize={listQuery.data.pageSize}
            totalPages={listQuery.data.totalPages}
            loading={listQuery.isFetching}
            onPageChange={(page) => setParams((prev) => ({ ...prev, page }))}
            onSelectLog={setSelectedLog}
          />
        ) : null}
      </div>

      <AuditDetailsModal
        log={selectedLog}
        onClose={() => setSelectedLog(null)}
      />
    </DashboardLayout>
  );
}
