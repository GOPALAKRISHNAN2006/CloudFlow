import {
  Eye,
  GitBranch,
  MoreHorizontal,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Search,
  Star,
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
import { PageHeader } from "@/components/layout";
import { WorkflowStatusBadge } from "@/components/workflows/WorkflowStatusBadge";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import {
  useSetDefaultWorkflow,
  useSetWorkflowActive,
  useWorkflowsList,
} from "@/hooks/useWorkflows";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { canManageWorkflows } from "@/mocks/workflowMock";
import { WORKFLOW_DATA_MODE } from "@/services/workflow.service";
import { ROLES } from "@/types/roles";
import type { Workflow } from "@/types/workflow.types";

const PAGE_SIZE = 5;

export function WorkflowsPage() {
  const navigate = useNavigate();
  const { role } = useAuth();
  const { showToast } = useToast();

  const canManage = canManageWorkflows(role);
  const showOrganization = role === ROLES.SUPER_ADMIN;

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">(
    "all"
  );
  const [page, setPage] = useState(1);
  const [toggleTarget, setToggleTarget] = useState<Workflow | null>(null);
  const [defaultTarget, setDefaultTarget] = useState<Workflow | null>(null);

  const workflowsQuery = useWorkflowsList({
    search,
    status: statusFilter,
    page,
    pageSize: PAGE_SIZE,
  });

  const setActiveMutation = useSetWorkflowActive();
  const setDefaultMutation = useSetDefaultWorkflow();

  const handleConfirmToggle = async () => {
    if (!toggleTarget) return;
    try {
      const updated = await setActiveMutation.mutateAsync({
        id: toggleTarget.id,
        isActive: !toggleTarget.isActive,
      });
      showToast({
        title: `Workflow ${updated.isActive ? "activated" : "deactivated"}`,
        description: `${updated.name} updated (local mock state).`,
        variant: updated.isActive ? "success" : "warning",
      });
      setToggleTarget(null);
    } catch (error) {
      showToast({
        title: "Cannot update workflow status",
        description:
          error instanceof Error ? error.message : "Operation blocked.",
        variant: "danger",
      });
      setToggleTarget(null);
    }
  };

  const handleConfirmDefault = async () => {
    if (!defaultTarget) return;
    try {
      const updated = await setDefaultMutation.mutateAsync(defaultTarget.id);
      showToast({
        title: "Default workflow updated",
        description: `${updated.name} is now the organization default (local mock state).`,
        variant: "success",
      });
      setDefaultTarget(null);
    } catch (error) {
      showToast({
        title: "Cannot change default workflow",
        description:
          error instanceof Error ? error.message : "Operation blocked.",
        variant: "danger",
      });
      setDefaultTarget(null);
    }
  };

  const columns: TableColumn<Workflow>[] = [
    {
      key: "workflow",
      header: "Workflow",
      render: (wf) => (
        <div className="min-w-[210px] max-w-sm">
          <div className="flex items-center gap-2">
            <span className="font-medium text-ink-primary">{wf.name}</span>
            <span className="rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-2xs text-ink-muted">
              v{wf.version}
            </span>
          </div>
          <p className="mt-0.5 truncate text-xs text-ink-muted">
            {wf.description}
          </p>
        </div>
      ),
    },
    ...(showOrganization
      ? [
          {
            key: "organization",
            header: "Organization",
            render: (wf: Workflow) => (
              <span className="text-xs font-medium text-ink-secondary whitespace-nowrap">
                {wf.organizationName}
              </span>
            ),
          },
        ]
      : []),
    {
      key: "structure",
      header: "Stages & Transitions",
      render: (wf) => (
        <div className="text-xs tabular-nums whitespace-nowrap">
          <p className="font-medium text-ink-primary">
            {wf.stages.length} stages
          </p>
          <p className="text-2xs text-ink-muted">
            {wf.transitions.length} transitions
          </p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (wf) => (
        <WorkflowStatusBadge isActive={wf.isActive} isDefault={wf.isDefault} />
      ),
    },
    {
      key: "updated",
      header: "Last Updated",
      render: (wf) => (
        <span className="text-xs tabular-nums text-ink-secondary whitespace-nowrap">
          {wf.updatedAt}
        </span>
      ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      render: (wf) => {
        const items: DropdownItem[] = [
          {
            id: "view",
            label: "View workflow",
            icon: <Eye className="h-4 w-4" />,
            onClick: () => navigate(`/workflows/${wf.id}`),
          },
        ];

        if (canManage) {
          items.push({
            id: "edit",
            label: "Edit workflow",
            icon: <Pencil className="h-4 w-4" />,
            onClick: () => navigate(`/workflows/${wf.id}/edit`),
          });
          if (wf.isActive && !wf.isDefault) {
            items.push({
              id: "default",
              label: "Set as org default",
              icon: <Star className="h-4 w-4" />,
              dividerBefore: true,
              onClick: () => setDefaultTarget(wf),
            });
          }
          items.push({
            id: "toggle",
            label: wf.isActive ? "Deactivate" : "Activate",
            icon: <Power className="h-4 w-4" />,
            danger: wf.isActive,
            dividerBefore: !wf.isActive || wf.isDefault,
            onClick: () => setToggleTarget(wf),
          });
        }

        return (
          <div onClick={(e) => e.stopPropagation()}>
            <Dropdown
              label={`Actions for ${wf.name}`}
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

  const items = workflowsQuery.data?.items ?? [];

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: "Dashboard", href: "/dashboard" },
        { label: "Workflows" },
      ]}
    >
      <div className="space-y-6">
        <PageHeader
          title="Workflows"
          description={
            canManage
              ? "Configure dynamic task stages, transition rules, role permissions, and project defaults."
              : "Inspect organization workflow stages, transition gates, and role rules."
          }
          badge={
            <Badge
              variant={WORKFLOW_DATA_MODE === "mock" ? "warning" : "success"}
              dot
            >
              {WORKFLOW_DATA_MODE === "mock" ? "Mock data" : "Live data"}
            </Badge>
          }
          actions={
            canManage ? (
              <Button
                variant="primary"
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={() => navigate("/workflows/new")}
              >
                Create Workflow
              </Button>
            ) : undefined
          }
        />

        <Card className="p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Input
              aria-label="Search workflows"
              placeholder="Search by workflow name or description..."
              leftIcon={<Search className="h-4 w-4" />}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />

            <Select
              aria-label="Filter workflows by status"
              value={statusFilter}
              options={[
                { value: "all", label: "All statuses" },
                { value: "active", label: "Active only" },
                { value: "inactive", label: "Inactive only" },
              ]}
              onChange={(e) => {
                setStatusFilter(
                  e.target.value as "all" | "active" | "inactive"
                );
                setPage(1);
              }}
            />
          </div>
        </Card>

        {workflowsQuery.isError ? (
          <Card className="p-8 text-center">
            <h2 className="text-base font-semibold text-ink-primary">
              Failed to load workflows
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              {workflowsQuery.error instanceof Error
                ? workflowsQuery.error.message
                : "Could not load workflows."}
            </p>
            <Button
              className="mt-4"
              variant="outline"
              leftIcon={<RefreshCw className="h-4 w-4" />}
              onClick={() => void workflowsQuery.refetch()}
            >
              Retry
            </Button>
          </Card>
        ) : !workflowsQuery.isLoading && items.length === 0 ? (
          <EmptyState
            icon={<GitBranch className="h-6 w-6" />}
            title="No workflows found"
            description={
              search || statusFilter !== "all"
                ? "Try adjusting your workflow search or status filter."
                : "Create your first workflow to customize stage transitions."
            }
            actionLabel={canManage ? "Create Workflow" : undefined}
            onAction={
              canManage ? () => navigate("/workflows/new") : undefined
            }
          />
        ) : (
          <Table
            columns={columns}
            data={items}
            rowKey={(wf) => String(wf.id)}
            loading={workflowsQuery.isLoading}
            skeletonRows={4}
            onRowClick={(wf) => navigate(`/workflows/${wf.id}`)}
          />
        )}

        {workflowsQuery.data && workflowsQuery.data.total > 0 && (
          <Pagination
            currentPage={workflowsQuery.data.page}
            totalPages={workflowsQuery.data.totalPages}
            totalItems={workflowsQuery.data.total}
            pageSize={workflowsQuery.data.pageSize}
            onPageChange={setPage}
          />
        )}
      </div>

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        onClose={() => setToggleTarget(null)}
        loading={setActiveMutation.isPending}
        variant={toggleTarget?.isActive ? "danger" : "primary"}
        title={
          toggleTarget?.isActive
            ? "Deactivate workflow?"
            : "Activate workflow?"
        }
        description={
          toggleTarget
            ? toggleTarget.isActive
              ? `Deactivate "${toggleTarget.name}"? Workflows still assigned to projects or marked as organization default cannot be deactivated.`
              : `Activate "${toggleTarget.name}" so projects in your organization can use it?`
            : ""
        }
        confirmLabel={
          toggleTarget?.isActive ? "Deactivate" : "Activate"
        }
        onConfirm={() => void handleConfirmToggle()}
      />

      <ConfirmDialog
        open={Boolean(defaultTarget)}
        onClose={() => setDefaultTarget(null)}
        loading={setDefaultMutation.isPending}
        variant="primary"
        title="Set as organization default?"
        description={
          defaultTarget
            ? `Projects without an explicit workflow override will inherit "${defaultTarget.name}".`
            : ""
        }
        confirmLabel="Set as Default"
        onConfirm={() => void handleConfirmDefault()}
      />
    </DashboardLayout>
  );
}
