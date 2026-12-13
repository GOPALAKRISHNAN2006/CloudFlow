import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Send } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";

import { ApiClientError } from "@/api/client";
import {
  Button,
  Card,
  CardContent,
  Input,
  Select,
} from "@/components/common";
import { PageHeader } from "@/components/layout";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import {
  inviteUserSchema,
  type InviteUserFormValues,
} from "@/schemas/user.schema";
import { organizationService } from "@/services/organization.service";
import { teamService } from "@/services/team.service";
import { userService } from "@/services/user.service";
import { ROLE_LABELS, ROLES } from "@/types/roles";

export function InviteUserPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { role, organization } = useAuth();
  const { showToast } = useToast();

  const isSuperAdmin = role === ROLES.SUPER_ADMIN;
  const defaultOrgId = organization.id ?? 1;

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors },
  } = useForm<InviteUserFormValues>({
    resolver: zodResolver(inviteUserSchema),
    defaultValues: {
      fullName: "",
      email: "",
      role: ROLES.EMPLOYEE,
      organizationId: defaultOrgId,
      teamId: "",
    },
  });

  const selectedOrgId = Number(watch("organizationId")) || defaultOrgId;

  const orgsQuery = useQuery({
    queryKey: ["organizations", "invite-dropdown"],
    queryFn: () => organizationService.listOrganizations({ pageSize: 50 }),
    enabled: isSuperAdmin,
  });

  const teamsQuery = useQuery({
    queryKey: ["teams", "invite-dropdown", selectedOrgId],
    queryFn: () =>
      teamService.listTeams(
        { organizationId: selectedOrgId, pageSize: 50 },
        { role, organizationId: selectedOrgId }
      ),
  });

  useEffect(() => {
    setValue("teamId", "");
  }, [selectedOrgId, setValue]);

  const inviteMutation = useMutation({
    mutationFn: (values: InviteUserFormValues) =>
      userService.inviteUser(
        {
          fullName: values.fullName,
          email: values.email,
          role: values.role,
          organizationId: isSuperAdmin ? values.organizationId : defaultOrgId,
          teamId: values.teamId ? Number(values.teamId) : null,
        },
        { role, organizationId: organization.id }
      ),
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: ["users"] });
      showToast({
        title: "Invitation created",
        description: `Pending invitation added for ${created.email} (local mock state).`,
        variant: "success",
      });
      navigate(`/users/${created.id}`);
    },
    onError: (err) => {
      if (err instanceof ApiClientError && err.code === "DUPLICATE_EMAIL") {
        setError("email", { type: "manual", message: err.message });
        return;
      }
      showToast({
        title: "Invitation failed",
        description: err instanceof Error ? err.message : "Unexpected error.",
        variant: "danger",
      });
    },
  });

  const roleOptions = (
    isSuperAdmin
      ? [ROLES.SUPER_ADMIN, ROLES.ORG_ADMIN, ROLES.MANAGER, ROLES.EMPLOYEE]
      : [ROLES.ORG_ADMIN, ROLES.MANAGER, ROLES.EMPLOYEE]
  ).map((r) => ({ value: r, label: ROLE_LABELS[r] }));

  const orgOptions = (orgsQuery.data?.items ?? []).map((o) => ({
    value: String(o.id),
    label: `${o.name} (${o.slug})`,
  }));

  const teamOptions = [
    { value: "", label: "No initial team" },
    ...(teamsQuery.data?.items ?? []).map((t) => ({
      value: String(t.id),
      label: t.name,
    })),
  ];

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: "Users & Teams", href: "/users-teams" },
        { label: "Invite User" },
      ]}
    >
      <PageHeader
        title="Invite User"
        description="Send a workspace invitation with an assigned role and optional initial team."
        actions={
          <Button
            variant="outline"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            onClick={() => navigate("/users-teams")}
          >
            Back
          </Button>
        }
      />

      <Card className="max-w-2xl">
        <CardContent className="pt-6">
          <form
            onSubmit={handleSubmit((values) => inviteMutation.mutate(values))}
            noValidate
            className="space-y-4"
          >
            <Input
              label="Full Name"
              required
              placeholder="e.g., Priya Nair"
              error={errors.fullName?.message}
              {...register("fullName")}
            />

            <Input
              label="Work Email"
              type="email"
              required
              placeholder="priya@acmecloud.io"
              error={errors.email?.message}
              {...register("email")}
            />

            {isSuperAdmin ? (
              <Select
                label="Organization"
                required
                options={orgOptions}
                error={errors.organizationId?.message}
                {...register("organizationId")}
              />
            ) : (
              <Input
                label="Organization"
                value={organization.name ?? `Organization #${defaultOrgId}`}
                disabled
              />
            )}

            <Select
              label="Assigned Role"
              required
              options={roleOptions}
              error={errors.role?.message}
              {...register("role")}
            />

            <Select
              label="Initial Team (Optional)"
              options={teamOptions}
              error={errors.teamId?.message}
              {...register("teamId")}
            />

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => navigate("/users-teams")}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                loading={inviteMutation.isPending}
                leftIcon={<Send className="h-4 w-4" />}
              >
                Send Invitation
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
