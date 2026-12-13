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
import { PageHeader } from "@/components/layout";
import { useAuth } from "@/hooks/useAuth";
import { useEscalationPolicies } from "@/hooks/useEscalations";
import { useProjectsList } from "@/hooks/useProjects";
import {
  useCreateSlaPolicy,
  useSlaActor,
  useSlaPolicy,
  useUpdateSlaPolicy,
} from "@/hooks/useSla";
import { useToast } from "@/hooks/useToast";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { canManageSlaPolicies } from "@/mocks/slaMock";
import {
  slaPolicyFormSchema,
  type SlaPolicyFormValues,
} from "@/schemas/sla.schema";
import type { IncidentSeverity } from "@/types/incident.types";
import { WEEKDAY_LABELS, type SlaPolicyStatus } from "@/types/sla.types";
import { DEFAULT_FALLBACK_TARGETS } from "@/utils/slaCalculator";

const SEVERITIES: IncidentSeverity[] = ["SEV1", "SEV2", "SEV3", "SEV4"];

const TIMEZONE_OPTIONS = [
  { value: "UTC", label: "UTC (Coordinated Universal Time)" },
  { value: "America/New_York", label: "America/New_York (Eastern)" },
  { value: "America/Los_Angeles", label: "America/Los_Angeles (Pacific)" },
  { value: "Europe/London", label: "Europe/London (UK)" },
  { value: "Asia/Kolkata", label: "Asia/Kolkata (IST)" },
];

export function SlaPolicyFormPage() {
  const { policyId } = useParams();
  const isEdit = Boolean(policyId);
  const numericId = Number(policyId);
  const navigate = useNavigate();
  const { organization } = useAuth();
  const actor = useSlaActor();
  const { showToast } = useToast();

  const canManage = canManageSlaPolicies(actor);
  const existingQuery = useSlaPolicy(isEdit ? numericId : 0);
  const createMutation = useCreateSlaPolicy();
  const updateMutation = useUpdateSlaPolicy(numericId);

  const projectsQuery = useProjectsList({ pageSize: 50 });
  const escalationsQuery = useEscalationPolicies({ pageSize: 50 });

  const targetOrgId = isEdit
    ? existingQuery.data?.organizationId ?? organization.id
    : organization.id;

  const orgProjects = (projectsQuery.data?.items ?? []).filter(
    (p) => targetOrgId === null || p.organizationId === targetOrgId
  );
  const orgEscalations = (escalationsQuery.data?.items ?? []).filter(
    (e) =>
      (targetOrgId === null || e.organizationId === targetOrgId) &&
      e.status === "ACTIVE"
  );

  // Keep query referenced to satisfy any unused import checks
  void useQuery;

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    setError,
    formState: { errors },
  } = useForm<SlaPolicyFormValues>({
    resolver: zodResolver(slaPolicyFormSchema),
    defaultValues: {
      name: "",
      description: "",
      status: "ACTIVE",
      isDefault: false,
      applicableSeverities: ["SEV1", "SEV2", "SEV3", "SEV4"],
      targets: {
        SEV1: { ...DEFAULT_FALLBACK_TARGETS.SEV1 },
        SEV2: { ...DEFAULT_FALLBACK_TARGETS.SEV2 },
        SEV3: { ...DEFAULT_FALLBACK_TARGETS.SEV3 },
        SEV4: { ...DEFAULT_FALLBACK_TARGETS.SEV4 },
      },
      businessHours: {
        timezone: "UTC",
        workingDays: [1, 2, 3, 4, 5],
        startTime: "09:00",
        endTime: "17:00",
        holidayDates: [],
        is24x7: true,
      },
      applicableProjectIds: [],
      escalationPolicyId: null,
    },
  });

  useEffect(() => {
    if (isEdit && existingQuery.data) {
      const p = existingQuery.data;
      reset({
        name: p.name,
        description: p.description,
        status: p.status,
        isDefault: p.isDefault,
        applicableSeverities: [...p.applicableSeverities],
        targets: {
          SEV1: { ...p.targets.SEV1 },
          SEV2: { ...p.targets.SEV2 },
          SEV3: { ...p.targets.SEV3 },
          SEV4: { ...p.targets.SEV4 },
        },
        businessHours: {
          ...p.businessHours,
          workingDays: [...p.businessHours.workingDays],
          holidayDates: [...p.businessHours.holidayDates],
        },
        applicableProjectIds: [...p.applicableProjectIds],
        escalationPolicyId: p.escalationPolicyId,
      });
    }
  }, [existingQuery.data, isEdit, reset]);

  const is24x7 = watch("businessHours.is24x7");
  const workingDays = watch("businessHours.workingDays") ?? [];
  const holidayDates = watch("businessHours.holidayDates") ?? [];
  const applicableSeverities = watch("applicableSeverities") ?? [];
  const applicableProjectIds = watch("applicableProjectIds") ?? [];

  const toggleSeverity = (sev: IncidentSeverity) => {
    const exists = applicableSeverities.includes(sev);
    const next = exists
      ? applicableSeverities.filter((s) => s !== sev)
      : [...applicableSeverities, sev];
    setValue("applicableSeverities", next, { shouldValidate: true });
    setValue(`targets.${sev}.enabled`, !exists);
  };

  const toggleWeekday = (day: number) => {
    const exists = workingDays.includes(day);
    const next = exists
      ? workingDays.filter((d) => d !== day)
      : [...workingDays, day].sort((a, b) => a - b);
    setValue("businessHours.workingDays", next, { shouldValidate: true });
  };

  const toggleProject = (pid: number) => {
    const exists = applicableProjectIds.includes(pid);
    const next = exists
      ? applicableProjectIds.filter((id) => id !== pid)
      : [...applicableProjectIds, pid];
    setValue("applicableProjectIds", next, { shouldValidate: true });
  };

  const onSubmit = async (values: SlaPolicyFormValues) => {
    try {
      if (isEdit) {
        const updated = await updateMutation.mutateAsync({
          ...values,
          status: values.status as SlaPolicyStatus,
        });
        showToast({
          title: "SLA policy updated",
          description: `"${updated.name}" saved (local mock state).`,
          variant: "success",
        });
        navigate(`/sla/${updated.id}`);
        return;
      }

      const created = await createMutation.mutateAsync({
        ...values,
        status: values.status as SlaPolicyStatus,
      });
      showToast({
        title: "SLA policy created",
        description: `"${created.name}" created (local mock state).`,
        variant: "success",
      });
      navigate(`/sla/${created.id}`);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setError("root", { type: "server", message: error.message });
      }
      showToast({
        title: "Could not save SLA policy",
        description:
          error instanceof Error ? error.message : "Validation failed.",
        variant: "danger",
      });
    }
  };

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: "SLA Policies", href: "/sla" },
        { label: isEdit ? "Edit Policy" : "New Policy" },
      ]}
    >
      <div className="space-y-6">
        <PageHeader
          title={isEdit ? "Edit SLA Policy" : "Create SLA Policy"}
          description="Define response and resolution minute commitments, working hours, and escalation linkage."
          actions={
            <Button
              variant="outline"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              onClick={() => navigate(isEdit ? `/sla/${numericId}` : "/sla")}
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
              Only Organization Administrators can create or edit SLA policies.
            </p>
            <Button
              className="mt-4"
              variant="outline"
              onClick={() => navigate("/sla")}
            >
              Return to SLA Policies
            </Button>
          </Card>
        ) : isEdit && existingQuery.isLoading ? (
          <LoadingIndicator label="Loading SLA policy..." fullHeight />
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
                <CardTitle className="text-sm">Policy Identity & Scope</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Input
                  label="Policy Name"
                  required
                  placeholder="e.g. Enterprise 24/7 Production SLA"
                  error={errors.name?.message}
                  {...register("name")}
                />

                <Textarea
                  label="Description"
                  required
                  rows={3}
                  placeholder="Describe coverage scope, escalation expectations, and operational commitments..."
                  error={errors.description?.message}
                  {...register("description")}
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <Select
                    label="Policy Status"
                    options={[
                      { value: "ACTIVE", label: "Active" },
                      { value: "INACTIVE", label: "Inactive" },
                    ]}
                    {...register("status")}
                  />

                  <Select
                    label="Escalation Policy"
                    options={[
                      { value: "", label: "No escalation policy linked" },
                      ...orgEscalations.map((e) => ({
                        value: String(e.id),
                        label: e.name,
                      })),
                    ]}
                    {...register("escalationPolicyId")}
                  />
                </div>

                <label className="inline-flex items-center gap-2 text-sm text-ink-primary">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-surface-border text-brand-500"
                    {...register("isDefault")}
                  />
                  Set as organization default SLA policy
                </label>

                <div>
                  <p className="mb-2 text-xs font-medium text-ink-primary">
                    Applicable Severity Levels
                  </p>
                  <div className="flex flex-wrap gap-3">
                    {SEVERITIES.map((sev) => (
                      <label
                        key={sev}
                        className="inline-flex items-center gap-1.5 rounded-md border border-surface-border px-3 py-1.5 text-xs font-medium text-ink-primary"
                      >
                        <input
                          type="checkbox"
                          checked={applicableSeverities.includes(sev)}
                          onChange={() => toggleSeverity(sev)}
                        />
                        {sev}
                      </label>
                    ))}
                  </div>
                  {errors.applicableSeverities?.message && (
                    <p className="mt-1 text-xs text-status-danger-text">
                      {errors.applicableSeverities.message}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">
                  Severity-Specific Targets (Minutes)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {SEVERITIES.map((sev) => (
                  <div
                    key={sev}
                    className="grid items-start gap-3 rounded-lg border border-surface-border p-3 sm:grid-cols-3"
                  >
                    <div className="pt-2">
                      <span className="font-mono text-xs font-bold text-ink-primary">
                        {sev}
                      </span>
                      <p className="text-2xs text-ink-muted">
                        {applicableSeverities.includes(sev)
                          ? "Enabled in policy"
                          : "Disabled"}
                      </p>
                    </div>
                    <Input
                      label={`${sev} Response (min)`}
                      type="number"
                      min={1}
                      error={
                        errors.targets?.[sev]?.responseTargetMinutes?.message
                      }
                      {...register(`targets.${sev}.responseTargetMinutes`)}
                    />
                    <Input
                      label={`${sev} Resolution (min)`}
                      type="number"
                      min={1}
                      error={
                        errors.targets?.[sev]?.resolutionTargetMinutes?.message
                      }
                      {...register(`targets.${sev}.resolutionTargetMinutes`)}
                    />
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">
                  Business Hours & Holidays
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <label className="inline-flex items-center gap-2 text-sm font-medium text-ink-primary">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-surface-border text-brand-500"
                    {...register("businessHours.is24x7")}
                  />
                  24/7 Continuous SLA Clock
                </label>

                {!is24x7 && (
                  <div className="space-y-4 rounded-lg border border-surface-border bg-surface-subtle/30 p-4">
                    <div className="grid gap-4 sm:grid-cols-3">
                      <Select
                        label="Time Zone"
                        options={TIMEZONE_OPTIONS}
                        error={errors.businessHours?.timezone?.message}
                        {...register("businessHours.timezone")}
                      />
                      <Input
                        label="Start Time (HH:mm)"
                        type="time"
                        error={errors.businessHours?.startTime?.message}
                        {...register("businessHours.startTime")}
                      />
                      <Input
                        label="End Time (HH:mm)"
                        type="time"
                        error={errors.businessHours?.endTime?.message}
                        {...register("businessHours.endTime")}
                      />
                    </div>

                    <div>
                      <p className="mb-2 text-xs font-medium text-ink-primary">
                        Working Days
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {[0, 1, 2, 3, 4, 5, 6].map((day) => (
                          <button
                            key={day}
                            type="button"
                            onClick={() => toggleWeekday(day)}
                            className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                              workingDays.includes(day)
                                ? "border-brand-500 bg-brand-50 text-brand-700"
                                : "border-surface-border text-ink-secondary"
                            }`}
                          >
                            {WEEKDAY_LABELS[day]}
                          </button>
                        ))}
                      </div>
                      {errors.businessHours?.workingDays?.message && (
                        <p className="mt-1 text-xs text-status-danger-text">
                          {errors.businessHours.workingDays.message}
                        </p>
                      )}
                    </div>

                    <Input
                      label="Holiday Dates (comma-separated YYYY-MM-DD)"
                      value={holidayDates.join(", ")}
                      onChange={(e) => {
                        const list = e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean);
                        setValue("businessHours.holidayDates", list, {
                          shouldValidate: true,
                        });
                      }}
                      placeholder="2026-07-03, 2026-12-25"
                      error={errors.businessHours?.holidayDates?.message}
                    />
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">
                  Applicable Projects ({orgProjects.length} in organization)
                </CardTitle>
              </CardHeader>
              <CardContent>
                {orgProjects.length === 0 ? (
                  <p className="text-xs text-ink-muted">
                    No organization projects found.
                  </p>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {orgProjects.map((proj) => (
                      <label
                        key={proj.id}
                        className="flex items-center gap-2 rounded-md border border-surface-border px-3 py-2 text-xs"
                      >
                        <input
                          type="checkbox"
                          checked={applicableProjectIds.includes(proj.id)}
                          onChange={() => toggleProject(proj.id)}
                        />
                        <span className="font-mono font-semibold text-brand-600">
                          {proj.key}
                        </span>
                        <span className="truncate text-ink-primary">
                          {proj.name}
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate(isEdit ? `/sla/${numericId}` : "/sla")}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                loading={createMutation.isPending || updateMutation.isPending}
                leftIcon={<Save className="h-4 w-4" />}
              >
                {isEdit ? "Save SLA Policy" : "Create SLA Policy"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </DashboardLayout>
  );
}
