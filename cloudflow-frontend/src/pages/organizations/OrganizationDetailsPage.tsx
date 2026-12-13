import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Mail, Pencil, Power } from "lucide-react";
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
  Avatar,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  LoadingIndicator,
  Table,
  type TableColumn,
} from "@/components/common";
import { PageHeader } from "@/components/layout";
import { OrganizationStatsCards } from "@/components/organizations/OrganizationStatsCards";
import { OrganizationStatusBadge } from "@/components/organizations/OrganizationStatusBadge";
import { AccountStatusBadge, UserRoleBadge } from "@/components/users/UserStatusBadges";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { organizationService } from "@/services/organization.service";
import { teamService } from "@/services/team.service";
import { userService } from "@/services/user.service";
import type { OrganizationStatus } from "@/types/organization.types";
import type { Team } from "@/types/team.types";
import type { ManagedUser } from "@/types/user.types";

export function OrganizationDetailsPage() {
  const { id } = useParams();
  const orgId = Number(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { role } = useAuth();
  const { showToast } = useToast();
  const [confirmToggle, setConfirmToggle] = useState(false);

  const actor = { role, organizationId: orgId };

  const orgQuery = useQuery({
    queryKey: ["organizations", "detail", orgId],
    queryFn: () => organizationService.getOrganization(orgId),
    enabled: Number.isFinite(orgId) && orgId > 0,
  });

  const usersQuery = useQuery({
    queryKey: ["users", "org-detail", orgId],
    queryFn: () =>
      userService.listUsers({ organizationId: orgId, pageSize: 20 }, actor),
    enabled: Number.isFinite(orgId) && orgId > 0,
  });

  const teamsQuery = useQuery({
    queryKey: ["teams", "org-detail", orgId],
    queryFn: () =>
      teamService.listTeams({ organizationId: orgId, pageSize: 20 }, actor),
    enabled: Number.isFinite(orgId) && orgId > 0,
  });

  const statusMutation = useMutation({
    mutationFn: (nextStatus: OrganizationStatus) =>
      organizationService.updateOrganizationStatus(orgId, nextStatus),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ["organizations"] });
      showToast({
        title: `Organization ${updated.status === "Active" ? "activated" : "suspended"}`,
        description: `${updated.name} status updated (local mock state).`,
        variant: updated.status === "Active" ? "success" : "warning",
      });
      setConfirmToggle(false);
    },
  });

  const org = orgQuery.data;

  const userColumns: TableColumn<ManagedUser>[] = [
    {
      key: "name",
      header: "Member",
      render: (u) => (
        <div className="flex items-center gap-2.5">
          <Avatar name={u.fullName} size="xs" />
          <div>
            <p className="font-medium text-ink-primary">{u.fullName}</p>
            <p className="text-xs text-ink-muted">{u.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      render: (u) => <UserRoleBadge role={u.role} />,
    },
    {
      key: "team",
      header: "Team",
      render: (u) => (
        <span className="text-xs text-ink-secondary">
          {u.teamName ?? "Unassigned"}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (u) => <AccountStatusBadge status={u.accountStatus} />,
    },
  ];

  const teamColumns: TableColumn<Team>[] = [
    {
      key: "name",
      header: "Team",
      render: (t) => (
        <div>
          <p className="font-medium text-ink-primary">{t.name}</p>
          <p className="text-xs text-ink-muted truncate max-w-xs">
            {t.description}
          </p>
        </div>
      ),
    },
    {
      key: "manager",
      header: "Manager",
      render: (t) => (
        <span className="text-sm text-ink-secondary">{t.managerName}</span>
      ),
    },
    {
      key: "members",
      header: "Members",
      render: (t) => (
        <span className="text-xs font-medium tabular-nums text-ink-primary">
          {t.members.length} members
        </span>
      ),
    },
  ];

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: "Platform", href: "/dashboard" },
        { label: "Organizations", href: "/organizations" },
        { label: org?.name ?? "Details" },
      ]}
    >
      {orgQuery.isLoading ? (
        <LoadingIndicator label="Loading organization details..." fullHeight />
      ) : orgQuery.isError || !org ? (
        <Card className="p-6 text-center">
          <p className="text-base font-semibold text-ink-primary">
            Organization could not be loaded
          </p>
          <p className="mt-1 text-sm text-ink-secondary">
            {orgQuery.error instanceof Error
              ? orgQuery.error.message
              : "Organization record was not found."}
          </p>
          <Button
            className="mt-4"
            variant="outline"
            onClick={() => navigate("/organizations")}
          >
            Back to Organizations
          </Button>
        </Card>
      ) : (
        <div className="space-y-6">
          <PageHeader
            title={org.name}
            description={org.description || "No description provided."}
            badge={<OrganizationStatusBadge status={org.status} />}
            actions={
              <>
                <Button
                  variant="outline"
                  leftIcon={<ArrowLeft className="h-4 w-4" />}
                  onClick={() => navigate("/organizations")}
                >
                  All Organizations
                </Button>
                <Button
                  variant="outline"
                  leftIcon={<Pencil className="h-4 w-4" />}
                  onClick={() => navigate(`/organizations/${org.id}/edit`)}
                >
                  Edit
                </Button>
                <Button
                  variant={org.status === "Active" ? "danger" : "primary"}
                  leftIcon={<Power className="h-4 w-4" />}
                  onClick={() => setConfirmToggle(true)}
                >
                  {org.status === "Active" ? "Suspend" : "Activate"}
                </Button>
              </>
            }
          />

          <OrganizationStatsCards
            organization={org}
            userCountOverride={usersQuery.data?.total ?? org.userCount}
            teamCountOverride={teamsQuery.data?.total ?? org.teamCount}
          />

          <Card>
            <CardHeader>
              <CardTitle>Organization Profile</CardTitle>
              <CardDescription>
                Tenant identifier and primary administrative contact
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                  Slug
                </p>
                <p className="mt-1 font-mono text-sm font-semibold text-ink-primary">
                  {org.slug}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                  Contact Email
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-primary">
                  <Mail className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                  {org.contactEmail}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                  Status
                </p>
                <div className="mt-1">
                  <OrganizationStatusBadge status={org.status} />
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Organization Users</CardTitle>
                <CardDescription>
                  Members belonging to {org.name}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table
                  columns={userColumns}
                  data={usersQuery.data?.items ?? []}
                  rowKey={(u) => String(u.id)}
                  loading={usersQuery.isLoading}
                  onRowClick={(u) => navigate(`/users/${u.id}`)}
                  emptyTitle="No users in this organization"
                  emptyDescription="Invite users to populate this organization."
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Organization Teams</CardTitle>
                <CardDescription>
                  Functional teams within {org.name}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table
                  columns={teamColumns}
                  data={teamsQuery.data?.items ?? []}
                  rowKey={(t) => String(t.id)}
                  loading={teamsQuery.isLoading}
                  onRowClick={(t) => navigate(`/teams/${t.id}`)}
                  emptyTitle="No teams created yet"
                  emptyDescription="Create a team under this organization to group members."
                />
              </CardContent>
            </Card>
          </div>

          <ConfirmDialog
            open={confirmToggle}
            onClose={() => setConfirmToggle(false)}
            loading={statusMutation.isPending}
            variant={org.status === "Active" ? "danger" : "primary"}
            title={
              org.status === "Active"
                ? `Suspend ${org.name}?`
                : `Activate ${org.name}?`
            }
            description={
              org.status === "Active"
                ? "Members of a suspended organization cannot access tenant resources once backend enforcement is active."
                : "Restoring active status allows organization members to sign in and collaborate."
            }
            confirmLabel={org.status === "Active" ? "Suspend" : "Activate"}
            onConfirm={() =>
              statusMutation.mutate(
                org.status === "Active" ? "Suspended" : "Active"
              )
            }
          />
        </div>
      )}
    </DashboardLayout>
  );
}
