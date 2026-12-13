import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Save } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";

import { ApiClientError } from "@/api/client";
import {
  Avatar,
  Button,
  Card,
  CardContent,
  Input,
  LoadingIndicator,
  Select,
  Textarea,
} from "@/components/common";
import { PageHeader } from "@/components/layout";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { teamFormSchema, type TeamFormValues } from "@/schemas/team.schema";
import { organizationService } from "@/services/organization.service";
import { teamService } from "@/services/team.service";
import { userService } from "@/services/user.service";
import { formatRoleLabel, ROLES } from "@/types/roles";

export function TeamFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const teamId = Number(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { role, organization } = useAuth();
  const { showToast } = useToast();

  const isSuperAdmin = role === ROLES.SUPER_ADMIN;
  const defaultOrgId = organization.id ?? 1;
  const actor = { role, organizationId: organization.id };

  const existingQuery = useQuery({
    queryKey: ["teams", "detail", teamId, role, organization.id],
    queryFn: () => teamService.getTeam(teamId, actor),
    enabled: isEdit && Number.isFinite(teamId) && teamId > 0,
  });

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    setError,
    formState: { errors },
  } = useForm<TeamFormValues>({
    resolver: zodResolver(teamFormSchema),
    defaultValues: {
      name: "",
      description: "",
      organizationId: defaultOrgId,
      managerId: 0,
      memberIds: [],
    },
  });

  const selectedOrgId = Number(watch("organizationId")) || defaultOrgId;
  const selectedManagerId = Number(watch("managerId")) || 0;
  const selectedMemberIds = watch("memberIds") ?? [];

  const orgsQuery = useQuery({
    queryKey: ["organizations", "team-form"],
    queryFn: () => organizationService.listOrganizations({ pageSize: 50 }),
    enabled: isSuperAdmin,
  });

  const usersQuery = useQuery({
    queryKey: ["users", "team-form", selectedOrgId],
    queryFn: () =>
      userService.listUsers(
        { organizationId: selectedOrgId, pageSize: 50 },
        { role, organizationId: selectedOrgId }
      ),
  });

  useEffect(() => {
    if (isEdit && existingQuery.data) {
      reset({
        name: existingQuery.data.name,
        description: existingQuery.data.description,
        organizationId: existingQuery.data.organizationId,
        managerId: existingQuery.data.managerId,
        memberIds: existingQuery.data.members.map((m) => m.userId),
      });
    }
  }, [existingQuery.data, isEdit, reset]);

  const orgUsers = usersQuery.data?.items ?? [];
  const managerCandidates = orgUsers.filter(
    (u) => u.role === ROLES.MANAGER || u.role === ROLES.ORG_ADMIN
  );

  const toggleMember = (userId: number) => {
    if (userId === selectedManagerId) return;
    const next = selectedMemberIds.includes(userId)
      ? selectedMemberIds.filter((item) => item !== userId)
      : [...selectedMemberIds, userId];
    setValue("memberIds", next, { shouldValidate: true });
  };

  const saveMutation = useMutation({
    mutationFn: (values: TeamFormValues) =>
      isEdit
        ? teamService.updateTeam(
            teamId,
            {
              name: values.name,
              description: values.description,
              managerId: values.managerId,
              memberIds: values.memberIds,
            },
            actor
          )
        : teamService.createTeam(
            {
              name: values.name,
              description: values.description,
              organizationId: isSuperAdmin ? values.organizationId : defaultOrgId,
              managerId: values.managerId,
              memberIds: values.memberIds,
            },
            actor
          ),
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({ queryKey: ["teams"] });
      void queryClient.invalidateQueries({ queryKey: ["users"] });
      showToast({
        title: isEdit ? "Team updated" : "Team created",
        description: `${saved.name} saved in local mock state.`,
        variant: "success",
      });
      navigate(`/teams/${saved.id}`);
    },
    onError: (err) => {
      if (err instanceof ApiClientError && err.code === "DUPLICATE_TEAM_NAME") {
        setError("name", { type: "manual", message: err.message });
        return;
      }
      showToast({
        title: "Could not save team",
        description: err instanceof Error ? err.message : "Unexpected error.",
        variant: "danger",
      });
    },
  });

  const orgOptions = (orgsQuery.data?.items ?? []).map((o) => ({
    value: String(o.id),
    label: o.name,
  }));

  const managerOptions = (
    managerCandidates.length > 0 ? managerCandidates : orgUsers
  ).map((u) => ({
    value: String(u.id),
    label: `${u.fullName} (${formatRoleLabel(u.role)})`,
  }));

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: "Users & Teams", href: "/users-teams?tab=teams" },
        { label: isEdit ? "Edit Team" : "Create Team" },
      ]}
    >
      <PageHeader
        title={isEdit ? "Edit Team" : "Create Team"}
        description={
          isEdit
            ? "Update team details, lead manager, and assigned members."
            : "Create a functional team scoped to your organization."
        }
        actions={
          <Button
            variant="outline"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            onClick={() => navigate("/users-teams?tab=teams")}
          >
            Back
          </Button>
        }
      />

      {isEdit && existingQuery.isLoading ? (
        <LoadingIndicator label="Loading team..." fullHeight />
      ) : (
        <Card className="max-w-2xl">
          <CardContent className="pt-6">
            <form
              onSubmit={handleSubmit((values) => saveMutation.mutate(values))}
              noValidate
              className="space-y-4"
            >
              <Input
                label="Team Name"
                required
                placeholder="e.g., Reliability Engineering"
                error={errors.name?.message}
                {...register("name")}
              />

              <Textarea
                label="Description"
                required
                placeholder="Describe this team's operational ownership..."
                rows={3}
                error={errors.description?.message}
                {...register("description")}
              />

              {isSuperAdmin && !isEdit ? (
                <Select
                  label="Organization"
                  required
                  options={orgOptions}
                  error={errors.organizationId?.message}
                  {...register("organizationId", {
                    onChange: () => {
                      setValue("managerId", 0);
                      setValue("memberIds", []);
                    },
                  })}
                />
              ) : (
                <Input
                  label="Organization"
                  value={
                    existingQuery.data?.organizationName ??
                    organization.name ??
                    `Organization #${defaultOrgId}`
                  }
                  disabled
                />
              )}

              <Select
                label="Team Manager"
                required
                placeholder="Select a team manager"
                options={managerOptions}
                error={errors.managerId?.message}
                {...register("managerId")}
              />

              <div className="space-y-2">
                <p className="text-sm font-medium text-ink-primary">
                  Team Members
                </p>
                <div className="max-h-56 space-y-2 overflow-y-auto rounded-lg border border-surface-border p-3">
                  {orgUsers.length === 0 ? (
                    <p className="text-xs text-ink-muted">
                      No users available in this organization.
                    </p>
                  ) : (
                    orgUsers.map((u) => {
                      const isMgr = u.id === selectedManagerId;
                      const checked = isMgr || selectedMemberIds.includes(u.id);
                      return (
                        <label
                          key={u.id}
                          className="flex cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1.5 hover:bg-surface-subtle"
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={isMgr}
                              onChange={() => toggleMember(u.id)}
                              className="h-4 w-4 rounded border-surface-border-strong text-brand-500 focus:ring-brand-500"
                            />
                            <Avatar name={u.fullName} size="xs" />
                            <span className="truncate text-sm text-ink-primary">
                              {u.fullName}
                            </span>
                          </span>
                          <span className="text-2xs text-ink-muted">
                            {isMgr ? "Manager" : formatRoleLabel(u.role)}
                          </span>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <Button
                  variant="outline"
                  onClick={() => navigate("/users-teams?tab=teams")}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  loading={saveMutation.isPending}
                  leftIcon={<Save className="h-4 w-4" />}
                >
                  {isEdit ? "Save Changes" : "Create Team"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </DashboardLayout>
  );
}
