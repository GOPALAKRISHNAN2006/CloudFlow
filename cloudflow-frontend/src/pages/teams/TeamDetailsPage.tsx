import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Pencil, Trash2, UserPlus, Users } from "lucide-react";
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
  Avatar,
  Badge,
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
import { AssignTeamMembersModal } from "@/components/teams/AssignTeamMembersModal";
import { UserRoleBadge } from "@/components/users/UserStatusBadges";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { teamService } from "@/services/team.service";
import { userService } from "@/services/user.service";
import type { TeamMemberSummary } from "@/types/team.types";

export function TeamDetailsPage() {
  const { id } = useParams();
  const teamId = Number(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { role, organization } = useAuth();
  const { showToast } = useToast();

  const actor = { role, organizationId: organization.id };
  const [assignOpen, setAssignOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<TeamMemberSummary | null>(
    null
  );

  const teamQuery = useQuery({
    queryKey: ["teams", "detail", teamId, role, organization.id],
    queryFn: () => teamService.getTeam(teamId, actor),
    enabled: Number.isFinite(teamId) && teamId > 0,
  });

  const team = teamQuery.data;

  const orgUsersQuery = useQuery({
    queryKey: ["users", "team-assign", team?.organizationId],
    queryFn: () =>
      userService.listUsers(
        { organizationId: team?.organizationId ?? "all", pageSize: 50 },
        actor
      ),
    enabled: Boolean(team),
  });

  const assignMutation = useMutation({
    mutationFn: (memberIds: number[]) =>
      teamService.assignMembers(teamId, memberIds, actor),
    onSuccess: (updated) => {
      queryClient.setQueryData(
        ["teams", "detail", teamId, role, organization.id],
        updated
      );
      void queryClient.invalidateQueries({ queryKey: ["teams"] });
      void queryClient.invalidateQueries({ queryKey: ["users"] });
      showToast({
        title: "Team members updated",
        description: `${updated.name} now has ${updated.members.length} members (local mock state).`,
        variant: "success",
      });
      setAssignOpen(false);
    },
    onError: (err) => {
      showToast({
        title: "Could not update team members",
        description: err instanceof Error ? err.message : "Unexpected error.",
        variant: "danger",
      });
    },
  });

  const removeMutation = useMutation({
    mutationFn: (userId: number) =>
      teamService.removeMember(teamId, userId, actor),
    onSuccess: (updated) => {
      queryClient.setQueryData(
        ["teams", "detail", teamId, role, organization.id],
        updated
      );
      void queryClient.invalidateQueries({ queryKey: ["teams"] });
      void queryClient.invalidateQueries({ queryKey: ["users"] });
      showToast({
        title: "Member removed",
        description: `Updated roster for ${updated.name}.`,
        variant: "info",
      });
      setRemoveTarget(null);
    },
    onError: (err) => {
      showToast({
        title: "Cannot remove member",
        description: err instanceof Error ? err.message : "Unexpected error.",
        variant: "danger",
      });
      setRemoveTarget(null);
    },
  });

  const memberColumns: TableColumn<TeamMemberSummary>[] = [
    {
      key: "member",
      header: "Member",
      render: (m) => (
        <div className="flex items-center gap-3">
          <Avatar name={m.fullName} size="sm" />
          <div>
            <p className="font-medium text-ink-primary">
              {m.fullName}
              {team && m.userId === team.managerId && (
                <Badge variant="brand" size="sm" className="ml-2">
                  Manager
                </Badge>
              )}
            </p>
            <p className="text-xs text-ink-muted">{m.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      render: (m) => <UserRoleBadge role={m.role} />,
    },
    {
      key: "actions",
      header: "",
      align: "right",
      render: (m) =>
        team && m.userId !== team.managerId ? (
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<Trash2 className="h-3.5 w-3.5 text-status-danger-text" />}
            onClick={() => setRemoveTarget(m)}
          >
            Remove
          </Button>
        ) : (
          <span className="text-xs text-ink-muted">Lead</span>
        ),
    },
  ];

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: "Users & Teams", href: "/users-teams?tab=teams" },
        { label: team?.name ?? "Team Details" },
      ]}
    >
      {teamQuery.isLoading ? (
        <LoadingIndicator label="Loading team details..." fullHeight />
      ) : teamQuery.isError || !team ? (
        <Card className="p-6 text-center">
          <p className="text-base font-semibold text-ink-primary">
            Team could not be loaded
          </p>
          <p className="mt-1 text-sm text-ink-secondary">
            {teamQuery.error instanceof Error
              ? teamQuery.error.message
              : "Team not found."}
          </p>
          <Button
            className="mt-4"
            variant="outline"
            onClick={() => navigate("/users-teams?tab=teams")}
          >
            Back to Teams
          </Button>
        </Card>
      ) : (
        <div className="space-y-6">
          <PageHeader
            title={team.name}
            description={team.description}
            badge={
              <Badge variant="brand" size="sm">
                {team.members.length} members
              </Badge>
            }
            actions={
              <>
                <Button
                  variant="outline"
                  leftIcon={<ArrowLeft className="h-4 w-4" />}
                  onClick={() => navigate("/users-teams?tab=teams")}
                >
                  All Teams
                </Button>
                <Button
                  variant="outline"
                  leftIcon={<Pencil className="h-4 w-4" />}
                  onClick={() => navigate(`/teams/${team.id}/edit`)}
                >
                  Edit Team
                </Button>
                <Button
                  variant="primary"
                  leftIcon={<UserPlus className="h-4 w-4" />}
                  onClick={() => setAssignOpen(true)}
                >
                  Assign Members
                </Button>
              </>
            }
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <Card className="p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                Team Manager
              </p>
              <div className="mt-2 flex items-center gap-2.5">
                <Avatar name={team.managerName} size="sm" />
                <span className="text-sm font-semibold text-ink-primary">
                  {team.managerName}
                </span>
              </div>
            </Card>
            <Card className="p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                Organization
              </p>
              <p className="mt-2 text-sm font-semibold text-ink-primary">
                {team.organizationName}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                Created Date
              </p>
              <p className="mt-2 text-sm font-semibold tabular-nums text-ink-primary">
                {team.createdAt}
              </p>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Team Members</CardTitle>
              <CardDescription>
                Members assigned to {team.name}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table
                columns={memberColumns}
                data={team.members}
                rowKey={(m) => String(m.userId)}
                emptyIcon={<Users className="h-6 w-6" />}
                emptyTitle="No team members"
                emptyDescription="Assign organization users to this team."
              />
            </CardContent>
          </Card>

          <AssignTeamMembersModal
            open={assignOpen}
            onClose={() => setAssignOpen(false)}
            teamName={team.name}
            managerId={team.managerId}
            availableUsers={orgUsersQuery.data?.items ?? []}
            initialMemberIds={team.members.map((m) => m.userId)}
            loading={assignMutation.isPending}
            onSave={async (memberIds) => {
              await assignMutation.mutateAsync(memberIds);
            }}
          />

          <ConfirmDialog
            open={Boolean(removeTarget)}
            onClose={() => setRemoveTarget(null)}
            loading={removeMutation.isPending}
            variant="danger"
            title="Remove team member?"
            description={
              removeTarget
                ? `Remove ${removeTarget.fullName} from ${team.name}?`
                : ""
            }
            confirmLabel="Remove"
            onConfirm={() => {
              if (!removeTarget) return;
              removeMutation.mutate(removeTarget.userId);
            }}
          />
        </div>
      )}
    </DashboardLayout>
  );
}
