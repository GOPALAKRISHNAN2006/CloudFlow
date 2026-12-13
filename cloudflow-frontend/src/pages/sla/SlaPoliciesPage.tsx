import {
  ArrowUpDown,
  BarChart3,
  BellRing,
  CheckCircle2,
  Eye,
  MoreHorizontal,
  PauseCircle,
  Pencil,
  Plus,
  RefreshCw,
  Timer,
} from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  Dropdown,
  EmptyState,
  Input,
  Pagination,
  Select,
  Skeleton,
  Table,
  type DropdownItem,
  type TableColumn,
} from "@/components/common";
import { PageHeader } from "@/components/layout";
import { EscalationSummaryCard } from "@/components/sla/EscalationSummaryCard";
import { SlaMetricsCards } from "@/components/sla/SlaMetricsCards";
import { useAuth } from "@/hooks/useAuth";
import { useEscalationHistory } from "@/hooks/useEscalations";
import {
  useSlaActor,
  useSlaMetrics,
  useSlaPolicies,
  useToggleSlaPolicyStatus,
} from "@/hooks/useSla";
import { useToast } from "@/hooks/useToast";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { canManageSlaPolicies } from "@/mocks/slaMock";
import { SLA_DATA_MODE } from "@/services/sla.service";
import type {
  SlaPolicy,
  SlaPolicyStatus,
  SlaSortField,
  SortDirection,
} from "@/types/sla.types";
import { formatDurationMinutes } from "@/utils/slaCalculator";

const SlaComplianceChart = lazy(() =>
  import("@/components/sla/SlaComplianceChart").then((m) => ({
    default: m.SlaComplianceChart,
  }))
);
const SlaBreachTrendChart = lazy(() =>
  import("@/components/sla/SlaBreachTrendChart").then((m) => ({
    default: m.SlaBreachTrendChart,
  }))
);
const SlaBySeverityChart = lazy(() =>
  import("@/components/sla/SlaBySeverityChart").then((m) => ({
    default: m.SlaBySeverityChart,
  }))
);

const PAGE_SIZE = 6;

export function SlaPoliciesPage() {
  const navigate = useNavigate();
  const { organization } = useAuth();
  const actor = useSlaActor();
  const { showToast } = useToast();

  const canManage = canManageSlaPolicies(actor);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<SlaPolicyStatus | "all">(
    "all"
  );
  const [sortBy, setSortBy] = useState<SlaSortField>("updatedAt");
  const [sortOrder, setSortOrder] = useState<SortDirection>("desc");
  const [page, setPage] = useState(1);
  const [showCharts, setShowCharts] = useState(false);
  const [confirmToggle, setConfirmToggle] = useState<{
    policy: SlaPolicy;
    nextStatus: SlaPolicyStatus;
  } | null>(null);

  const policiesQuery = useSlaPolicies({
    search,
    status: statusFilter,
    sortBy,
    sortOrder,
    page,
    pageSize: PAGE_SIZE,
  });
  const metricsQuery = useSlaMetrics();
  const historyQuery = useEscalationHistory({});
  const toggleMutation = useToggleSlaPolicyStatus();

  const policies = policiesQuery.data?.items ?? [];

  const handleConfirmToggle = async () => {
    if (!confirmToggle) return;
    try {
      const updated = await toggleMutation.mutateAsync({
        id: confirmToggle.policy.id,
        status: confirmToggle.nextStatus,
      });
      showToast({
        title: `SLA policy ${updated.status === "ACTIVE" ? "activated" : "deactivated"}`,
        description: `${updated.name} status updated (local mock state).`,
        variant: updated.status === "ACTIVE" ? "success" : "warning",
      });
      setConfirmToggle(null);
    } catch (error) {
      showToast({
        title: "Status update failed",
        description:
          error instanceof Error ? error.message : "Could not update policy.",
        variant: "danger",
      });
      setConfirmToggle(null);
    }
  };

  const columns: TableColumn<SlaPolicy>[] = [
    {
      key: "name",
      header: "Policy",
      render: (policy) => (
        <div className="min-w-[210px] max-w-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-ink-primary">
              {policy.name}
            </span>
            {policy.isDefault && (
              <Badge variant="brand" size="sm">
                Default
              </Badge>
            )}
          </div>
          <p className="mt-0.5 truncate text-xs text-ink-muted">
            {policy.businessHours.is24x7
              ? "24/7 UTC coverage"
              : `${policy.businessHours.startTime}–${policy.businessHours.endTime} ${policy.businessHours.timezone}`}
          </p>
        </div>
      ),
    },
    {
      key: "organization",
      header: "Organization",
      render: (policy) => (
        <span className="text-xs text-ink-secondary">
          {policy.organizationName}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (policy) => (
        <Badge
          variant={policy.status === "ACTIVE" ? "success" : "neutral"}
          size="sm"
        >
          {policy.status === "ACTIVE" ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      key: "targets",
      header: "SEV1 / SEV2 Targets",
      render: (policy) => (
        <div className="space-y-0.5 text-2xs tabular-nums text-ink-secondary">
          <p>
            Resp: {formatDurationMinutes(policy.targets.SEV1.responseTargetMinutes)} /{" "}
            {formatDurationMinutes(policy.targets.SEV2.responseTargetMinutes)}
          </p>
          <p>
            Res: {formatDurationMinutes(policy.targets.SEV1.resolutionTargetMinutes)} /{" "}
            {formatDurationMinutes(policy.targets.SEV2.resolutionTargetMinutes)}
          </p>
        </div>
      ),
    },
    {
      key: "severities",
      header: "Severities",
      render: (policy) => (
        <div className="flex flex-wrap gap-1">
          {policy.applicableSeverities.map((sev) => (
            <Badge key={sev} variant="neutral" size="sm">
              {sev}
            </Badge>
          ))}
        </div>
      ),
    },
    {
      key: "escalation",
      header: "Escalation Policy",
      render: (policy) =>
        policy.escalationPolicyId && policy.escalationPolicyName ? (
          <Link
            to={`/escalation-policies/${policy.escalationPolicyId}`}
            onClick={(e) => e.stopPropagation()}
            className="text-xs font-medium text-brand-600 hover:underline"
          >
            {policy.escalationPolicyName}
          </Link>
        ) : (
          <span className="text-xs text-ink-muted">None</span>
        ),
    },
    {
      key: "updatedAt",
      header: "Updated",
      render: (policy) => (
        <span className="text-xs tabular-nums text-ink-muted">
          {policy.updatedAt}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (policy) => {
        const items: DropdownItem[] = [
          {
            id: "view",
            label: "View policy details",
            icon: <Eye className="h-3.5 w-3.5" />,
            onClick: () => navigate(`/sla/${policy.id}`),
          },
          ...(canManage
            ? [
                {
                  id: "edit",
                  label: "Edit SLA policy",
                  icon: <Pencil className="h-3.5 w-3.5" />,
                  onClick: () => navigate(`/sla/${policy.id}/edit`),
                },
                {
                  id: "toggle",
                  label:
                    policy.status === "ACTIVE"
                      ? "Deactivate policy"
                      : "Activate policy",
                  icon:
                    policy.status === "ACTIVE" ? (
                      <PauseCircle className="h-3.5 w-3.5" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ),
                  danger: policy.status === "ACTIVE",
                  onClick: () =>
                    setConfirmToggle({
                      policy,
                      nextStatus:
                        policy.status === "ACTIVE" ? "INACTIVE" : "ACTIVE",
                    }),
                },
              ]
            : []),
        ];
        return (
          <div
            onClick={(e) => e.stopPropagation()}
            className="inline-flex justify-end"
          >
            <Dropdown
              align="right"
              trigger={
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-surface-border bg-surface-card text-ink-secondary hover:bg-surface-subtle">
                  <MoreHorizontal className="h-4 w-4" />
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
    <DashboardLayout
      breadcrumbs={[
        { label: organization.name ?? "Workspace", href: "/dashboard" },
        { label: "SLA Policies" },
      ]}
    >
      <div className="space-y-6">
        <PageHeader
          title="SLA Management & Tracking"
          description="Configure response and resolution commitments, business-hours schedules, and simulated compliance metrics."
          badge={
            <Badge
              variant={SLA_DATA_MODE === "mock" ? "warning" : "success"}
              dot
            >
              {SLA_DATA_MODE === "mock" ? "Mock mode (Simulated)" : "Live API"}
            </Badge>
          }
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                leftIcon={<BellRing className="h-4 w-4" />}
                onClick={() => navigate("/escalation-policies")}
              >
                Escalation Policies
              </Button>
              <Button
                variant="outline"
                leftIcon={<BarChart3 className="h-4 w-4" />}
                onClick={() => setShowCharts((prev) => !prev)}
              >
                {showCharts ? "Hide SLA Charts" : "SLA Analytics"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                onClick={() => {
                  void policiesQuery.refetch();
                  void metricsQuery.refetch();
                }}
                loading={policiesQuery.isFetching}
              >
                Refresh
              </Button>
              {canManage && (
                <Button
                  leftIcon={<Plus className="h-4 w-4" />}
                  onClick={() => navigate("/sla/new")}
                >
                  Create SLA Policy
                </Button>
              )}
            </div>
          }
        />

        {metricsQuery.data && <SlaMetricsCards metrics={metricsQuery.data} />}

        {showCharts && metricsQuery.data && (
          <Suspense fallback={<Skeleton className="h-64 w-full" />}>
            <div className="space-y-4">
              <div className="grid gap-4 lg:grid-cols-2">
                <SlaComplianceChart metrics={metricsQuery.data} />
                <SlaBreachTrendChart metrics={metricsQuery.data} />
              </div>
              <div className="grid gap-4 lg:grid-cols-2">
                <SlaBySeverityChart metrics={metricsQuery.data} />
                <EscalationSummaryCard events={historyQuery.data ?? []} />
              </div>
            </div>
          </Suspense>
        )}

        <Card className="p-4">
          <div className="grid gap-3 md:grid-cols-4">
            <Input
              aria-label="Search SLA policies"
              placeholder="Search policy name or organization..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />

            <Select
              aria-label="Filter SLA policies by status"
              value={statusFilter}
              options={[
                { value: "all", label: "All statuses" },
                { value: "ACTIVE", label: "Active" },
                { value: "INACTIVE", label: "Inactive" },
              ]}
              onChange={(e) => {
                setStatusFilter(e.target.value as SlaPolicyStatus | "all");
                setPage(1);
              }}
            />

            <div className="flex items-center gap-2 md:col-span-2">
              <Select
                aria-label="Sort SLA policies by"
                value={sortBy}
                options={[
                  { value: "updatedAt", label: "Sort: Last updated" },
                  { value: "name", label: "Sort: Policy name" },
                  { value: "status", label: "Sort: Status" },
                  { value: "responseTarget", label: "Sort: SEV1 response target" },
                ]}
                onChange={(e) => {
                  setSortBy(e.target.value as SlaSortField);
                  setPage(1);
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                leftIcon={<ArrowUpDown className="h-3.5 w-3.5" />}
                onClick={() =>
                  setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))
                }
              >
                {sortOrder === "asc" ? "Asc" : "Desc"}
              </Button>
            </div>
          </div>
        </Card>

        {policiesQuery.isError ? (
          <Card className="p-6 text-center">
            <p className="font-semibold text-status-danger-text">
              Could not load SLA policies
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              {policiesQuery.error instanceof Error
                ? policiesQuery.error.message
                : "Unexpected error."}
            </p>
            <Button
              className="mt-4"
              variant="outline"
              onClick={() => void policiesQuery.refetch()}
            >
              Retry
            </Button>
          </Card>
        ) : policies.length === 0 && !policiesQuery.isLoading ? (
          <EmptyState
            icon={<Timer className="h-6 w-6" />}
            title="No SLA policies match your filters"
            description="Adjust search criteria or configure a new tenant SLA policy."
            actionLabel={canManage ? "Create SLA Policy" : undefined}
            onAction={canManage ? () => navigate("/sla/new") : undefined}
          />
        ) : (
          <div className="space-y-4">
            <Table
              data={policies}
              columns={columns}
              loading={policiesQuery.isLoading}
              rowKey={(p) => String(p.id)}
              onRowClick={(p) => navigate(`/sla/${p.id}`)}
            />
            {policiesQuery.data && policiesQuery.data.total > PAGE_SIZE && (
              <Pagination
                currentPage={policiesQuery.data.page}
                totalPages={policiesQuery.data.totalPages}
                totalItems={policiesQuery.data.total}
                pageSize={policiesQuery.data.pageSize}
                onPageChange={setPage}
              />
            )}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(confirmToggle)}
        onClose={() => setConfirmToggle(null)}
        loading={toggleMutation.isPending}
        variant={confirmToggle?.nextStatus === "INACTIVE" ? "warning" : "primary"}
        title={
          confirmToggle?.nextStatus === "INACTIVE"
            ? "Deactivate SLA policy?"
            : "Activate SLA policy?"
        }
        description={
          confirmToggle
            ? `Mark "${confirmToggle.policy.name}" as ${confirmToggle.nextStatus}? Inactive policies cannot be newly assigned to projects or incidents.`
            : ""
        }
        confirmLabel={
          confirmToggle?.nextStatus === "INACTIVE" ? "Deactivate" : "Activate"
        }
        onConfirm={() => void handleConfirmToggle()}
      />
    </DashboardLayout>
  );
}
