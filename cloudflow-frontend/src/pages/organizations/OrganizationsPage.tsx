import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Building2,
  Eye,
  MoreHorizontal,
  Pencil,
  Plus,
  Power,
  Search,
} from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Badge,
  Button,
  Card,
  CardContent,
  ConfirmDialog,
  Dropdown,
  Input,
  Pagination,
  Select,
  Table,
  type TableColumn,
} from "@/components/common";
import { PageHeader } from "@/components/layout";
import { OrganizationStatusBadge } from "@/components/organizations/OrganizationStatusBadge";
import { useToast } from "@/hooks/useToast";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import {
  ORGANIZATION_DATA_MODE,
  organizationService,
} from "@/services/organization.service";
import type {
  Organization,
  OrganizationStatus,
} from "@/types/organization.types";

const PAGE_SIZE = 4;

export function OrganizationsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<OrganizationStatus | "all">(
    "all"
  );
  const [page, setPage] = useState(1);
  const [statusTarget, setStatusTarget] = useState<Organization | null>(null);

  const orgsQuery = useQuery({
    queryKey: ["organizations", "list", search, statusFilter, page],
    queryFn: () =>
      organizationService.listOrganizations({
        search,
        status: statusFilter,
        page,
        pageSize: PAGE_SIZE,
      }),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: OrganizationStatus }) =>
      organizationService.updateOrganizationStatus(id, status),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ["organizations"] });
      showToast({
        title: `Organization ${updated.status === "Active" ? "activated" : "suspended"}`,
        description: `${updated.name} is now ${updated.status} (local mock state).`,
        variant: updated.status === "Active" ? "success" : "warning",
      });
      setStatusTarget(null);
    },
    onError: (err) => {
      showToast({
        title: "Status update failed",
        description: err instanceof Error ? err.message : "Could not update organization.",
        variant: "danger",
      });
    },
  });

  const nextStatusFor = (org: Organization): OrganizationStatus =>
    org.status === "Active" ? "Suspended" : "Active";

  const columns: TableColumn<Organization>[] = [
    {
      key: "name",
      header: "Organization",
      render: (row) => (
        <div>
          <p className="font-medium text-ink-primary">{row.name}</p>
          <p className="font-mono text-xs text-ink-muted">{row.slug}</p>
        </div>
      ),
    },
    {
      key: "contactEmail",
      header: "Contact Email",
      render: (row) => (
        <span className="text-sm text-ink-secondary">{row.contactEmail}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => <OrganizationStatusBadge status={row.status} />,
    },
    {
      key: "counts",
      header: "Users / Projects",
      render: (row) => (
        <span className="text-xs tabular-nums text-ink-secondary">
          <span className="font-medium text-ink-primary">{row.userCount}</span>{" "}
          users ·{" "}
          <span className="font-medium text-ink-primary">{row.projectCount}</span>{" "}
          projects
        </span>
      ),
    },
    {
      key: "createdAt",
      header: "Created",
      render: (row) => (
        <span className="text-xs text-ink-muted tabular-nums">
          {row.createdAt}
        </span>
      ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      render: (row) => (
        <div onClick={(e) => e.stopPropagation()}>
          <Dropdown
            label={`Actions for ${row.name}`}
            align="right"
            trigger={
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-muted hover:bg-surface-subtle hover:text-ink-primary">
                <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
              </span>
            }
            items={[
              {
                id: "view",
                label: "View Details",
                icon: <Eye className="h-4 w-4" />,
                onClick: () => navigate(`/organizations/${row.id}`),
              },
              {
                id: "edit",
                label: "Edit Organization",
                icon: <Pencil className="h-4 w-4" />,
                onClick: () => navigate(`/organizations/${row.id}/edit`),
              },
              {
                id: "toggle-status",
                label:
                  row.status === "Active"
                    ? "Suspend Organization"
                    : "Activate Organization",
                icon: <Power className="h-4 w-4" />,
                danger: row.status === "Active",
                dividerBefore: true,
                onClick: () => setStatusTarget(row),
              },
            ]}
          />
        </div>
      ),
    },
  ];

  const data = orgsQuery.data;

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: "Platform", href: "/dashboard" },
        { label: "Organizations" },
      ]}
      searchQuery={search}
      onSearchChange={(val) => {
        setSearch(val);
        setPage(1);
      }}
    >
      <PageHeader
        title="Organizations"
        description="Manage multi-tenant organizations, workspace status, and platform onboarding."
        badge={
          <Badge variant={ORGANIZATION_DATA_MODE === "mock" ? "warning" : "success"} dot>
            {ORGANIZATION_DATA_MODE === "mock" ? "Mock data" : "Live data"}
          </Badge>
        }
        actions={
          <Button
            variant="primary"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => navigate("/organizations/new")}
          >
            New Organization
          </Button>
        }
      />

      <Card>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="w-full sm:max-w-xs">
              <Input
                aria-label="Search organizations"
                placeholder="Search by name, slug, or email..."
                leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <div className="w-full sm:w-48">
              <Select
                aria-label="Filter organizations by status"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as OrganizationStatus | "all");
                  setPage(1);
                }}
                options={[
                  { value: "all", label: "All Statuses" },
                  { value: "Active", label: "Active" },
                  { value: "Pending", label: "Pending" },
                  { value: "Suspended", label: "Suspended" },
                ]}
              />
            </div>
          </div>

          {orgsQuery.isError ? (
            <div
              role="alert"
              className="rounded-lg border border-status-danger-border bg-status-danger-bg p-5 text-sm text-status-danger-text"
            >
              <p className="font-semibold">Unable to load organizations</p>
              <p className="mt-1">
                {orgsQuery.error instanceof Error
                  ? orgsQuery.error.message
                  : "Unexpected error."}
              </p>
              <Button
                className="mt-3"
                variant="danger"
                size="sm"
                onClick={() => void orgsQuery.refetch()}
              >
                Retry
              </Button>
            </div>
          ) : (
            <>
              <Table
                columns={columns}
                data={data?.items ?? []}
                rowKey={(row) => String(row.id)}
                loading={orgsQuery.isLoading}
                onRowClick={(row) => navigate(`/organizations/${row.id}`)}
                emptyIcon={<Building2 className="h-6 w-6" />}
                emptyTitle="No organizations found"
                emptyDescription="Try clearing your search or status filter, or create a new organization."
              />

              {data && (
                <Pagination
                  currentPage={data.page}
                  totalPages={data.totalPages}
                  totalItems={data.total}
                  pageSize={data.pageSize}
                  onPageChange={setPage}
                />
              )}
            </>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        loading={statusMutation.isPending}
        variant={statusTarget?.status === "Active" ? "danger" : "primary"}
        title={
          statusTarget?.status === "Active"
            ? "Suspend organization?"
            : "Activate organization?"
        }
        description={
          statusTarget
            ? statusTarget.status === "Active"
              ? `Suspending ${statusTarget.name} will restrict workspace access for its members in production.`
              : `Activating ${statusTarget.name} will restore workspace access for its members.`
            : ""
        }
        confirmLabel={
          statusTarget?.status === "Active" ? "Suspend" : "Activate"
        }
        onConfirm={() => {
          if (!statusTarget) return;
          statusMutation.mutate({
            id: statusTarget.id,
            status: nextStatusFor(statusTarget),
          });
        }}
      />
    </DashboardLayout>
  );
}
