import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Save, ShieldAlert } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";

import { ApiClientError } from "@/api/client";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  LoadingIndicator,
  Select,
  Textarea,
} from "@/components/common";
import { EscalationLevelEditor } from "@/components/escalations/EscalationLevelEditor";
import { PageHeader } from "@/components/layout";
import { useAuth } from "@/hooks/useAuth";
import {
  useCreateEscalationPolicy,
  useEscalationActor,
  useEscalationPolicy,
  useUpdateEscalationPolicy,
} from "@/hooks/useEscalations";
import { useToast } from "@/hooks/useToast";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { canManageEscalationPolicies } from "@/mocks/escalationMock";
import {
  escalationPolicyFormSchema,
  type EscalationPolicyFormValues,
} from "@/schemas/escalation.schema";
import { teamService } from "@/services/team.service";
import { userService } from "@/services/user.service";
import type { EscalationPolicyStatus } from "@/types/escalation.types";

export function EscalationPolicyFormPage() {
  const { policyId } = useParams();
  const isEdit = Boolean(policyId);
  const numericId = Number(policyId);
  const navigate = useNavigate();
  const { role, organization } = useAuth();
  const actor = useEscalationActor();
  const { showToast } = useToast();

  const canManage = canManageEscalationPolicies(actor);
  const existingQuery = useEscalationPolicy(isEdit ? numericId : 0);
  const createMutation = useCreateEscalationPolicy();
  const updateMutation = useUpdateEscalationPolicy(numericId);

  const targetOrgId = isEdit
    ? existingQuery.data?.organizationId ?? organization.id
    : organization.id;

  const usersQuery = useQuery({
    queryKey: ["users", "escalation-form", targetOrgId, role],
    queryFn: () =>
      userService.listUsers(
        { organizationId: targetOrgId ?? "all", pageSize: 50 },
        { role, organizationId: targetOrgId }
      ),
    enabled: targetOrgId !== null,
  });

  const teamsQuery = useQuery({
    queryKey: ["teams", "escalation-form", targetOrgId, role],
    queryFn: () =>
      teamService.listTeams(
        { organizationId: targetOrgId ?? "all", pageSize: 50 },
        { role, organizationId: targetOrgId }
      ),
    enabled: targetOrgId !== null,
  });

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    setError,
    formState: { errors },
  } = useForm<EscalationPolicyFormValues>({
    resolver: zodResolver(escalationPolicyFormSchema),
    defaultValues: {
      name: "",
      description: "",
      status: "ACTIVE",
      levels: [
        {
          id: "esc-lvl-new-1",
          levelNumber: 1,
          triggerCondition: "RESPONSE_APPROACHING",
          triggerThresholdPercentage: 75,
          targetType: "ASSIGNEE",
          targetUserId: null,
          targetTeamId: null,
          notificationDescription:
            "Notify primary assignee when response SLA hits 75% elapsed.",
        },
      ],
    },
  });

  useEffect(() => {
    if (isEdit && existingQuery.data) {
      const p = existingQuery.data;
      reset({
        name: p.name,
        description: p.description,
        status: p.status,
        levels: p.levels.map((l) => ({ ...l })),
      });
    }
  }, [existingQuery.data, isEdit, reset]);

  const levels = watch("levels") ?? [];

  const levelErrorMessage =
    errors.levels?.message ??
    (Array.isArray(errors.levels)
      ? errors.levels
          .map(
            (e) =>
              e?.triggerThresholdPercentage?.message ||
              e?.levelNumber?.message ||
              e?.notificationDescription?.message
          )
          .find(Boolean)
      : undefined);

  const onSubmit = async (values: EscalationPolicyFormValues) => {
    try {
      if (isEdit) {
        const updated = await updateMutation.mutateAsync({
          ...values,
          status: values.status as EscalationPolicyStatus,
        });
        showToast({
          title: "Escalation policy updated",
          description: `"${updated.name}" saved (local mock state).`,
          variant: "success",
        });
        navigate(`/escalation-policies/${updated.id}`);
        return;
      }

      const created = await createMutation.mutateAsync({
        ...values,
        status: values.status as EscalationPolicyStatus,
      });
      showToast({
        title: "Escalation policy created",
        description: `"${created.name}" created (local mock state).`,
        variant: "success",
      });
      navigate(`/escalation-policies/${created.id}`);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setError("root", { type: "server", message: error.message });
      }
      showToast({
        title: "Could not save escalation policy",
        description:
          error instanceof Error ? error.message : "Validation failed.",
        variant: "danger",
      });
    }
  };

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: "Escalation Policies", href: "/escalation-policies" },
        { label: isEdit ? "Edit Policy" : "New Policy" },
      ]}
    >
      <div className="space-y-6">
        <PageHeader
          title={
            isEdit ? "Edit Escalation Policy" : "Create Escalation Policy"
          }
          description="Configure ordered escalation thresholds and role/member notification targets."
          actions={
            <Button
              variant="outline"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              onClick={() =>
                navigate(
                  isEdit
                    ? `/escalation-policies/${numericId}`
                    : "/escalation-policies"
                )
              }
            >
              Back
            </Button>
          }
        />

        {!canManage ? (
          <Card className="p-8 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-status-danger-bg text-status-danger-text">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-3 text-base font-semibold text-ink-primary">
              HTTP 403 · Access Denied
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Only Organization Administrators can configure escalation policies.
            </p>
            <Button
              className="mt-4"
              variant="outline"
              onClick={() => navigate("/escalation-policies")}
            >
              Return to Escalation Policies
            </Button>
          </Card>
        ) : isEdit && existingQuery.isLoading ? (
          <LoadingIndicator label="Loading escalation policy..." fullHeight />
        ) : (
          <form
            onSubmit={handleSubmit((vals) => void onSubmit(vals))}
            noValidate
            className="max-w-4xl space-y-6"
          >
            {errors.root?.message && (
              <div
                role="alert"
                className="rounded-lg border border-status-danger-border bg-status-danger-bg p-3 text-xs text-status-danger-text"
              >
                {errors.root.message}
              </div>
            )}

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Policy Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Input
                  label="Escalation Policy Name"
                  required
                  placeholder="e.g. Production Critical Escalation Chain"
                  error={errors.name?.message}
                  {...register("name")}
                />

                <Textarea
                  label="Description"
                  required
                  rows={3}
                  placeholder="Describe escalation cadence and who receives threshold alerts..."
                  error={errors.description?.message}
                  {...register("description")}
                />

                <Select
                  label="Status"
                  options={[
                    { value: "ACTIVE", label: "Active" },
                    { value: "INACTIVE", label: "Inactive" },
                  ]}
                  {...register("status")}
                />
              </CardContent>
            </Card>

            <EscalationLevelEditor
              levels={levels}
              organizationUsers={usersQuery.data?.items ?? []}
              organizationTeams={teamsQuery.data?.items ?? []}
              error={levelErrorMessage}
              onChange={(nextLevels) =>
                setValue("levels", nextLevels, { shouldValidate: true })
              }
            />

            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  navigate(
                    isEdit
                      ? `/escalation-policies/${numericId}`
                      : "/escalation-policies"
                  )
                }
              >
                Cancel
              </Button>
              <Button
                type="submit"
                loading={createMutation.isPending || updateMutation.isPending}
                leftIcon={<Save className="h-4 w-4" />}
              >
                {isEdit ? "Save Escalation Policy" : "Create Escalation Policy"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </DashboardLayout>
  );
}
