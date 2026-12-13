import { useQuery } from "@tanstack/react-query";
import {
  Eye,
  Layers,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  Dropdown,
  Input,
  Pagination,
  Select,
  Table,
  type TableColumn,
} from "@/components/common";
import { PageHeader } from "@/components/layout";
import { useAuth } from "@/hooks/useAuth";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { TEAM_DATA_MODE, teamService } from "@/services/team.service";
import { userService } from "@/services/user.service";
import { ROLES } from "@/types/roles";
import type { Team } from "@/types/team.types";

const PAGE_SIZE = 5;

export function TeamsDirectoryContent({
  embedded = false,
}: {
  embedded?: boolean;
}) {
  const navigate = useNavigate();
  const { role, organization } = useAuth();
  const actor = { role, organizationId: organization.id };

  const [search, setSearch] = useState("");
  const [managerFilter, setManagerFilter] = useState<number | "all">("all");
  const [page, setPage] = useState(1);

  const teamsQuery = useQuery({
    queryKey: [
      "teams",
      "list",
      role,
      organization.id,
      search,
      managerFilter,
      page,
    ],
    queryFn: () =>
      teamService.listTeams(
        {
          search,
          managerId: managerFilter,
          page,
          pageSize: PAGE_SIZE,
        },
        actor
      ),
  });

  const usersQuery = useQuery({
    queryKey: ["users", "manager-filter", role, organization.id],
    queryFn: () => userService.listUsers({ pageSize: 50 }, actor),
  });

  const managerOptions = useMemo(() => {
    const candidates = (usersQuery.data?.items ?? []).filter(
      (u) => u.role === ROLES.MANAGER || u.role === ROLES.ORG_ADMIN
    );
    return [
      { value: "all", label: "All Managers" },
      ...candidates.map((u) => ({
        value: String(u.id),
        label: u.fullName,
      })),
    ];
  }, [usersQuery.data?.items]);

  const columns: TableColumn<Team>[] = [
    {
      key: "team",
      header: "Team",
      render: (row) => (
        <div>
          <p className="font-medium text-ink-primary">{row.name}</p>
          <p className="text-xs text-ink-muted truncate max-w-xs">
            {row.description}
          </p>
        </div>
      ),
    },
    {
      key: "manager",
      header: "Team Manager",
      render: (row) => (
        <div className="flex items-center gap-2">
          <Avatar name={row.managerName} size="xs" />
          <span className="text-sm text-ink-secondary">{row.managerName}</span>
        </div>
      ),
    },
    {
      key: "members",
      header: "Members",
      render: (row) => (
        <Badge variant="neutral" size="sm" className="tabular-nums">
          {row.members.length} members
        </Badge>
      ),
    },
    ...(role === ROLES.SUPER_ADMIN
      ? [
          {
            key: "organization",
            header: "Organization",
            render: (row: Team) => (
              <span className="text-sm text-ink-secondary">
                {row.organizationName}
              </span>
            ),
          },
        ]
      : []),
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
                label: "View Team",
                icon: <Eye className="h-4 w-4" />,
                onClick: () => navigate(`/teams/${row.id}`),
              },
              {
                id: "edit",
                label: "Edit Team",
                icon: <Pencil className="h-4 w-4" />,
                onClick: () => navigate(`/teams/${row.id}/edit`),
              },
            ]}
          />
        </div>
      ),
    },
  ];

  const data = teamsQuery.data;

  return (
    <div className="space-y-4">
      {!embedded && (
        <PageHeader
          title="Teams"
          description="Organize engineering and incident response teams and manage membership."
          badge={
            <Badge
              variant={TEAM_DATA_MODE === "mock" ? "warning" : "success"}
              dot
            >
              {TEAM_DATA_MODE === "mock" ? "Mock data" : "Live data"}
            </Badge>
          }
          actions={
            <Button
              variant="primary"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => navigate("/teams/new")}
            >
              Create Team
            </Button>
          }
        />
      )}

      <Card>
        <CardContent className="space-y-4 pt-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
              <div className="w-full sm:max-w-xs">
                <Input
                  aria-label="Search teams"
                  placeholder="Search teams or managers..."
                  leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                />
              </div>

              <div className="w-full sm:w-52">
                <Select
                  aria-label="Filter teams by manager"
                  value={String(managerFilter)}
                  onChange={(e) => {
                    const val = e.target.value;
                    setManagerFilter(val === "all" ? "all" : Number(val));
                    setPage(1);
                  }}
                  options={managerOptions}
                />
              </div>
            </div>

            {embedded && (
              <Button
                variant="primary"
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={() => navigate("/teams/new")}
              >
                Create Team
              </Button>
            )}
          </div>

          {teamsQuery.isError ? (
            <div
              role="alert"
              className="rounded-lg border border-status-danger-border bg-status-danger-bg p-5 text-sm text-status-danger-text"
            >
              <p className="font-semibold">Unable to load teams</p>
              <p className="mt-1">
                {teamsQuery.error instanceof Error
                  ? teamsQuery.error.message
                  : "Unexpected error."}
              </p>
              <Button
                className="mt-3"
                variant="danger"
                size="sm"
                onClick={() => void teamsQuery.refetch()}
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
                loading={teamsQuery.isLoading}
                onRowClick={(row) => navigate(`/teams/${row.id}`)}
                emptyIcon={<Layers className="h-6 w-6" />}
                emptyTitle="No teams found"
                emptyDescription="Try clearing your filters or create a new team."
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
    </div>
  );
}

export function TeamsPage() {
  const { organization, role } = useAuth();
  const orgLabel =
    role === ROLES.SUPER_ADMIN
      ? "Platform"
      : organization.name ?? "Organization";

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: orgLabel, href: "/dashboard" },
        { label: "Teams" },
      ]}
    >
      <TeamsDirectoryContent />
    </DashboardLayout>
  );
}
