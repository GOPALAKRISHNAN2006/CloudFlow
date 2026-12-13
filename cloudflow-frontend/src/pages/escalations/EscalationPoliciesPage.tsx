import {
  BellRing,
  CheckCircle2,
  Eye,
  MoreHorizontal,
  PauseCircle,
  Pencil,
  Plus,
  Timer,
} from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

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
  Table,
  type DropdownItem,
  type TableColumn,
} from "@/components/common";
import { EscalationPolicyBadge } from "@/components/escalations/EscalationPolicyBadge";
import { PageHeader } from "@/components/layout";
import { useAuth } from "@/hooks/useAuth";
import {
  useEscalationActor,
  useEscalationPolicies,
  useToggleEscalationPolicyStatus,
} from "@/hooks/useEscalations";
import { useToast } from "@/hooks/useToast";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { canManageEscalationPolicies } from "@/mocks/escalationMock";
import { ESCALATION_DATA_MODE } from "@/services/escalation.service";
import type {
  EscalationPolicy,
  EscalationPolicyStatus,
} from "@/types/escalation.types";

const PAGE_SIZE = 6;

export function EscalationPoliciesPage() {
  const navigate = useNavigate();
  const { organization } = useAuth();
  const actor = useEscalationActor();
  const { showToast } = useToast();

  const canManage = canManageEscalationPolicies(actor);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    EscalationPolicyStatus | "all"
  >("all");
  const [page, setPage] = useState(1);
  const [confirmToggle, setConfirmToggle] = useState<{
    policy: EscalationPolicy;
    nextStatus: EscalationPolicyStatus;
  } | null>(null);

  const policiesQuery = useEscalationPolicies({
    search,
    status: statusFilter,
    page,
    pageSize: PAGE_SIZE,
  });
  const toggleMutation = useToggleEscalationPolicyStatus();

  const policies = policiesQuery.data?.items ?? [];

  const handleConfirmToggle = async () => {
    if (!confirmToggle) return;
    try {
      const updated = await toggleMutation.mutateAsync({
        id: confirmToggle.policy.id,
        status: confirmToggle.nextStatus,
      });
      showToast({
        title: `Escalation policy ${updated.status === "ACTIVE" ? "activated" : "deactivated"}`,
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

  const columns: TableColumn<EscalationPolicy>[] = [
    {
      key: "name",
      header: "Escalation Policy",
      render: (policy) => (
        <div className="min-w-[220px] max-w-sm">
          <p className="font-semibold text-ink-primary">{policy.name}</p>
          <p className="mt-0.5 truncate text-xs text-ink-muted">
            {policy.description}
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
      render: (policy) => <EscalationPolicyBadge status={policy.status} />,
    },
    {
      key: "levels",
      header: "Escalation Levels",
      render: (policy) => (
        <Badge variant="neutral" size="sm">
          {policy.levels.length} {policy.levels.length === 1 ? "level" : "levels"}
        </Badge>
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
            label: "View escalation policy",
            icon: <Eye className="h-3.5 w-3.5" />,
            onClick: () => navigate(`/escalation-policies/${policy.id}`),
          },
          ...(canManage
            ? [
                {
                  id: "edit",
                  label: "Edit escalation policy",
                  icon: <Pencil className="h-3.5 w-3.5" />,
                  onClick: () =>
                    navigate(`/escalation-policies/${policy.id}/edit`),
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
        { label: "SLA Policies", href: "/sla" },
        { label: "Escalation Policies" },
      ]}
    >
      <div className="space-y-6">
        <PageHeader
          title="Escalation Policies"
          description="Define multi-level threshold triggers and organizational escalation targets (no automated background alerts in mock mode)."
          badge={
            <Badge
              variant={ESCALATION_DATA_MODE === "mock" ? "warning" : "success"}
              dot
            >
              {ESCALATION_DATA_MODE === "mock" ? "Mock mode" : "Live API"}
            </Badge>
          }
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                leftIcon={<Timer className="h-4 w-4" />}
                onClick={() => navigate("/sla")}
              >
                SLA Policies
              </Button>
              {canManage && (
                <Button
                  leftIcon={<Plus className="h-4 w-4" />}
                  onClick={() => navigate("/escalation-policies/new")}
                >
                  Create Escalation Policy
                </Button>
              )}
            </div>
          }
        />

        <Card className="p-4">
          <div className="grid gap-3 md:grid-cols-2">
            <Input
              aria-label="Search escalation policies"
              placeholder="Search escalation policy name or description..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
            <Select
              aria-label="Filter escalation policies by status"
              value={statusFilter}
              options={[
                { value: "all", label: "All statuses" },
                { value: "ACTIVE", label: "Active" },
                { value: "INACTIVE", label: "Inactive" },
              ]}
              onChange={(e) => {
                setStatusFilter(e.target.value as EscalationPolicyStatus | "all");
                setPage(1);
              }}
            />
          </div>
        </Card>

        {policiesQuery.isError ? (
          <Card className="p-6 text-center">
            <p className="font-semibold text-status-danger-text">
              Could not load escalation policies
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
            icon={<BellRing className="h-6 w-6" />}
            title="No escalation policies found"
            description="Create a multi-level escalation chain to pair with your SLA policies."
            actionLabel={canManage ? "Create Escalation Policy" : undefined}
            onAction={
              canManage ? () => navigate("/escalation-policies/new") : undefined
            }
          />
        ) : (
          <div className="space-y-4">
            <Table
              data={policies}
              columns={columns}
              loading={policiesQuery.isLoading}
              rowKey={(p) => String(p.id)}
              onRowClick={(p) => navigate(`/escalation-policies/${p.id}`)}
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
            ? "Deactivate escalation policy?"
            : "Activate escalation policy?"
        }
        description={
          confirmToggle
            ? `Mark "${confirmToggle.policy.name}" as ${confirmToggle.nextStatus}?`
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
