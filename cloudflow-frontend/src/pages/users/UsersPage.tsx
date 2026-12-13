import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Eye,
  MoreHorizontal,
  Pencil,
  Power,
  Search,
  UserPlus,
  Users as UsersIcon,
} from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Avatar,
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
import { EditUserModal } from "@/components/users/EditUserModal";
import {
  AccountStatusBadge,
  InvitationStatusBadge,
  UserRoleBadge,
} from "@/components/users/UserStatusBadges";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { teamService } from "@/services/team.service";
import { USER_DATA_MODE, userService } from "@/services/user.service";
import { ROLE_LABELS, ROLES, type UserRole } from "@/types/roles";
import type {
  AccountStatus,
  ManagedUser,
  UpdateUserPayload,
} from "@/types/user.types";

const PAGE_SIZE = 5;

export function UsersDirectoryContent({
  embedded = false,
}: {
  embedded?: boolean;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { role, organization } = useAuth();
  const { showToast } = useToast();

  const canManageUsers =
    role === ROLES.SUPER_ADMIN || role === ROLES.ORG_ADMIN;
  const actor = { role, organizationId: organization.id };

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<UserRole | "all">("all");
  const [statusFilter, setStatusFilter] = useState<AccountStatus | "all">("all");
  const [page, setPage] = useState(1);
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);
  const [statusTarget, setStatusTarget] = useState<ManagedUser | null>(null);

  const usersQuery = useQuery({
    queryKey: [
      "users",
      "list",
      role,
      organization.id,
      search,
      roleFilter,
      statusFilter,
      page,
    ],
    queryFn: () =>
      userService.listUsers(
        {
          search,
          role: roleFilter,
          status: statusFilter,
          page,
          pageSize: PAGE_SIZE,
        },
        actor
      ),
  });

  const teamsQuery = useQuery({
    queryKey: [
      "teams",
      "for-user-edit",
      role,
      editingUser?.organizationId ?? organization.id,
    ],
    queryFn: () =>
      teamService.listTeams(
        {
          organizationId: editingUser?.organizationId ?? organization.id ?? "all",
          pageSize: 50,
        },
        actor
      ),
    enabled: Boolean(editingUser),
  });

  const updateUserMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number;
      payload: UpdateUserPayload;
    }) => userService.updateUser(id, payload, actor),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ["users"] });
      showToast({
        title: "User updated",
        description: `${updated.fullName} updated in local mock state.`,
        variant: "success",
      });
      setEditingUser(null);
    },
    onError: (err) => {
      showToast({
        title: "Could not update user",
        description: err instanceof Error ? err.message : "Unexpected error.",
        variant: "danger",
      });
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({
      id,
      accountStatus,
    }: {
      id: number;
      accountStatus: AccountStatus;
    }) => userService.updateUserStatus(id, accountStatus, actor),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ["users"] });
      showToast({
        title:
          updated.accountStatus === "Active"
            ? "User activated"
            : "User deactivated",
        description: `${updated.fullName} is now ${updated.accountStatus}.`,
        variant: updated.accountStatus === "Active" ? "success" : "warning",
      });
      setStatusTarget(null);
    },
  });

  const columns: TableColumn<ManagedUser>[] = [
    {
      key: "user",
      header: "User",
      render: (row) => (
        <div className="flex items-center gap-3">
          <Avatar name={row.fullName} size="sm" />
          <div>
            <p className="font-medium text-ink-primary">{row.fullName}</p>
            <p className="text-xs text-ink-muted">{row.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      render: (row) => <UserRoleBadge role={row.role} />,
    },
    ...(role === ROLES.SUPER_ADMIN
      ? [
          {
            key: "organization",
            header: "Organization",
            render: (row: ManagedUser) => (
              <span className="text-sm text-ink-secondary">
                {row.organizationName}
              </span>
            ),
          },
        ]
      : []),
    {
      key: "team",
      header: "Team",
      render: (row) => (
        <span className="text-xs text-ink-secondary">
          {row.teamName ?? "Unassigned"}
        </span>
      ),
    },
    {
      key: "accountStatus",
      header: "Account",
      render: (row) => <AccountStatusBadge status={row.accountStatus} />,
    },
    {
      key: "invitationStatus",
      header: "Invitation",
      render: (row) => (
        <InvitationStatusBadge status={row.invitationStatus} />
      ),
    },
    {
      key: "joinedAt",
      header: "Joined",
      render: (row) => (
        <span className="text-xs text-ink-muted tabular-nums">
          {row.joinedAt}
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
            label={`Actions for ${row.fullName}`}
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
                onClick: () => navigate(`/users/${row.id}`),
              },
              ...(canManageUsers
                ? [
                    {
                      id: "edit",
                      label: "Edit User",
                      icon: <Pencil className="h-4 w-4" />,
                      onClick: () => setEditingUser(row),
                    },
                    {
                      id: "toggle",
                      label:
                        row.accountStatus === "Active"
                          ? "Deactivate User"
                          : "Activate User",
                      icon: <Power className="h-4 w-4" />,
                      danger: row.accountStatus === "Active",
                      dividerBefore: true,
                      onClick: () => setStatusTarget(row),
                    },
                  ]
                : []),
            ]}
          />
        </div>
      ),
    },
  ];

  const data = usersQuery.data;

  return (
    <div className="space-y-4">
      {!embedded && (
        <PageHeader
          title="Users"
          description={
            role === ROLES.SUPER_ADMIN
              ? "Platform-wide user administration across all organizations."
              : role === ROLES.ORG_ADMIN
                ? "Manage users, roles, invitations, and team assignments in your organization."
                : "View members and team assignments within your organization."
          }
          badge={
            <Badge
              variant={USER_DATA_MODE === "mock" ? "warning" : "success"}
              dot
            >
              {USER_DATA_MODE === "mock" ? "Mock data" : "Live data"}
            </Badge>
          }
          actions={
            canManageUsers ? (
              <Button
                variant="primary"
                leftIcon={<UserPlus className="h-4 w-4" />}
                onClick={() => navigate("/users/invite")}
              >
                Invite User
              </Button>
            ) : undefined
          }
        />
      )}

      <Card>
        <CardContent className="space-y-4 pt-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
              <div className="w-full sm:max-w-xs">
                <Input
                  aria-label="Search users"
                  placeholder="Search by name, email, or team..."
                  leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                />
              </div>
              <div className="w-full sm:w-44">
                <Select
                  aria-label="Filter users by role"
                  value={roleFilter}
                  onChange={(e) => {
                    setRoleFilter(e.target.value as UserRole | "all");
                    setPage(1);
                  }}
                  options={[
                    { value: "all", label: "All Roles" },
                    { value: ROLES.SUPER_ADMIN, label: ROLE_LABELS[ROLES.SUPER_ADMIN] },
                    { value: ROLES.ORG_ADMIN, label: ROLE_LABELS[ROLES.ORG_ADMIN] },
                    { value: ROLES.MANAGER, label: ROLE_LABELS[ROLES.MANAGER] },
                    { value: ROLES.EMPLOYEE, label: ROLE_LABELS[ROLES.EMPLOYEE] },
                  ]}
                />
              </div>
              <div className="w-full sm:w-40">
                <Select
                  aria-label="Filter users by status"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value as AccountStatus | "all");
                    setPage(1);
                  }}
                  options={[
                    { value: "all", label: "All Statuses" },
                    { value: "Active", label: "Active" },
                    { value: "Inactive", label: "Inactive" },
                  ]}
                />
              </div>
            </div>

            {embedded && canManageUsers && (
              <Button
                variant="primary"
                leftIcon={<UserPlus className="h-4 w-4" />}
                onClick={() => navigate("/users/invite")}
              >
                Invite User
              </Button>
            )}
          </div>

          {usersQuery.isError ? (
            <div
              role="alert"
              className="rounded-lg border border-status-danger-border bg-status-danger-bg p-5 text-sm text-status-danger-text"
            >
              <p className="font-semibold">Unable to load users</p>
              <p className="mt-1">
                {usersQuery.error instanceof Error
                  ? usersQuery.error.message
                  : "Unexpected error."}
              </p>
              <Button
                className="mt-3"
                variant="danger"
                size="sm"
                onClick={() => void usersQuery.refetch()}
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
                loading={usersQuery.isLoading}
                onRowClick={(row) => navigate(`/users/${row.id}`)}
                emptyIcon={<UsersIcon className="h-6 w-6" />}
                emptyTitle="No users found"
                emptyDescription="No users matched your search or role filters."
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

      <EditUserModal
        open={Boolean(editingUser)}
        onClose={() => setEditingUser(null)}
        user={editingUser}
        teams={teamsQuery.data?.items ?? []}
        actorRole={role}
        loading={updateUserMutation.isPending}
        onSubmit={async (payload) => {
          if (!editingUser) return;
          await updateUserMutation.mutateAsync({ id: editingUser.id, payload });
        }}
      />

      <ConfirmDialog
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        loading={statusMutation.isPending}
        variant={statusTarget?.accountStatus === "Active" ? "danger" : "primary"}
        title={
          statusTarget?.accountStatus === "Active"
            ? "Deactivate user account?"
            : "Activate user account?"
        }
        description={
          statusTarget
            ? statusTarget.accountStatus === "Active"
              ? `${statusTarget.fullName} will lose workspace access until reactivated.`
              : `${statusTarget.fullName} will regain access to the organization workspace.`
            : ""
        }
        confirmLabel={
          statusTarget?.accountStatus === "Active" ? "Deactivate" : "Activate"
        }
        onConfirm={() => {
          if (!statusTarget) return;
          statusMutation.mutate({
            id: statusTarget.id,
            accountStatus:
              statusTarget.accountStatus === "Active" ? "Inactive" : "Active",
          });
        }}
      />
    </div>
  );
}

export function UsersPage() {
  const { organization, role } = useAuth();
  const orgLabel =
    role === ROLES.SUPER_ADMIN
      ? "Platform"
      : organization.name ?? "Organization";

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: orgLabel, href: "/dashboard" },
        { label: "Users" },
      ]}
    >
      <UsersDirectoryContent />
    </DashboardLayout>
  );
}
