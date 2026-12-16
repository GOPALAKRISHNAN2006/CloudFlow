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
} from "@/components/common";
import { PageHeader } from "@/components/layout";
import { EntityAuditTimeline } from "@/components/audit/EntityAuditTimeline";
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
import { userService } from "@/services/user.service";
import { ROLES } from "@/types/roles";
import type { AccountStatus, UpdateUserPayload } from "@/types/user.types";

export function UserDetailsPage() {
  const { id } = useParams();
  const userId = Number(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { role, organization } = useAuth();
  const { showToast } = useToast();

  const canManageUsers =
    role === ROLES.SUPER_ADMIN || role === ROLES.ORG_ADMIN;
  const actor = { role, organizationId: organization.id };

  const [editOpen, setEditOpen] = useState(false);
  const [confirmStatus, setConfirmStatus] = useState(false);

  const userQuery = useQuery({
    queryKey: ["users", "detail", userId, role, organization.id],
    queryFn: () => userService.getUser(userId, actor),
    enabled: Number.isFinite(userId) && userId > 0,
  });

  const targetUser = userQuery.data;

  const teamsQuery = useQuery({
    queryKey: ["teams", "user-detail", targetUser?.organizationId],
    queryFn: () =>
      teamService.listTeams(
        { organizationId: targetUser?.organizationId ?? "all", pageSize: 50 },
        actor
      ),
    enabled: Boolean(targetUser),
  });

  const updateMutation = useMutation({
    mutationFn: (payload: UpdateUserPayload) =>
      userService.updateUser(userId, payload, actor),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ["users"] });
      showToast({
        title: "User updated",
        description: `${updated.fullName} updated in local mock state.`,
        variant: "success",
      });
      setEditOpen(false);
    },
  });

  const statusMutation = useMutation({
    mutationFn: (accountStatus: AccountStatus) =>
      userService.updateUserStatus(userId, accountStatus, actor),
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
      setConfirmStatus(false);
    },
  });

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: "Users & Teams", href: "/users-teams" },
        { label: targetUser?.fullName ?? "User Details" },
      ]}
    >
      {userQuery.isLoading ? (
        <LoadingIndicator label="Loading user profile..." fullHeight />
      ) : userQuery.isError || !targetUser ? (
        <Card className="p-6 text-center">
          <p className="text-base font-semibold text-ink-primary">
            User could not be loaded
          </p>
          <p className="mt-1 text-sm text-ink-secondary">
            {userQuery.error instanceof Error
              ? userQuery.error.message
              : "User not found."}
          </p>
          <Button
            className="mt-4"
            variant="outline"
            onClick={() => navigate("/users-teams")}
          >
            Back to Users
          </Button>
        </Card>
      ) : (
        <div className="space-y-6">
          <PageHeader
            title={targetUser.fullName}
            description={targetUser.email}
            badge={<UserRoleBadge role={targetUser.role} />}
            actions={
              <>
                <Button
                  variant="outline"
                  leftIcon={<ArrowLeft className="h-4 w-4" />}
                  onClick={() => navigate("/users-teams")}
                >
                  Back
                </Button>
                {canManageUsers && (
                  <>
                    <Button
                      variant="outline"
                      leftIcon={<Pencil className="h-4 w-4" />}
                      onClick={() => setEditOpen(true)}
                    >
                      Edit User
                    </Button>
                    <Button
                      variant={
                        targetUser.accountStatus === "Active"
                          ? "danger"
                          : "primary"
                      }
                      leftIcon={<Power className="h-4 w-4" />}
                      onClick={() => setConfirmStatus(true)}
                    >
                      {targetUser.accountStatus === "Active"
                        ? "Deactivate"
                        : "Activate"}
                    </Button>
                  </>
                )}
              </>
            }
          />

          <Card>
            <CardHeader>
              <div className="flex items-center gap-3.5">
                <Avatar name={targetUser.fullName} size="lg" />
                <div>
                  <CardTitle>{targetUser.fullName}</CardTitle>
                  <CardDescription className="flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    {targetUser.email}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                  Organization
                </p>
                <p className="mt-1 text-sm font-medium text-ink-primary">
                  {targetUser.organizationName}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                  Assigned Team
                </p>
                <p className="mt-1 text-sm font-medium text-ink-primary">
                  {targetUser.teamName ?? "Unassigned"}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                  Account / Invitation
                </p>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  <AccountStatusBadge status={targetUser.accountStatus} />
                  <InvitationStatusBadge status={targetUser.invitationStatus} />
                </div>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                  Joined Date
                </p>
                <p className="mt-1 text-sm tabular-nums text-ink-primary">
                  {targetUser.joinedAt}
                </p>
              </div>
            </CardContent>
          </Card>

          <EditUserModal
            open={editOpen}
            onClose={() => setEditOpen(false)}
            user={targetUser}
            teams={teamsQuery.data?.items ?? []}
            actorRole={role}
            loading={updateMutation.isPending}
            onSubmit={async (payload) => {
              await updateMutation.mutateAsync(payload);
            }}
          />

          {canManageUsers && (
            <EntityAuditTimeline
              entityType="USER"
              entityId={targetUser.id}
              mode="actor"
              title="Recent Account Audit Activity"
              description="Audit trail of workspace actions initiated by this account."
            />
          )}

          <ConfirmDialog
            open={confirmStatus}
            onClose={() => setConfirmStatus(false)}
            loading={statusMutation.isPending}
            variant={
              targetUser.accountStatus === "Active" ? "danger" : "primary"
            }
            title={
              targetUser.accountStatus === "Active"
                ? `Deactivate ${targetUser.fullName}?`
                : `Activate ${targetUser.fullName}?`
            }
            description={
              targetUser.accountStatus === "Active"
                ? "This user will no longer be able to access organization projects or incidents."
                : "Restores active account access for this user."
            }
            confirmLabel={
              targetUser.accountStatus === "Active" ? "Deactivate" : "Activate"
            }
            onConfirm={() =>
              statusMutation.mutate(
                targetUser.accountStatus === "Active" ? "Inactive" : "Active"
              )
            }
          />
        </div>
      )}
    </DashboardLayout>
  );
}
