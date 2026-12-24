import { Save, Timer } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  LoadingIndicator,
  Select,
} from "@/components/common";
import { useAuth } from "@/hooks/useAuth";
import {
  useSlaConfigurationSettings,
  useUpdateSlaConfiguration,
} from "@/hooks/useSettings";
import { useToast } from "@/hooks/useToast";
import { getMockOrganizationSnapshot } from "@/mocks/organizationMock";
import { useSettingsDirtyTracker } from "@/pages/settings/SettingsPage";
import { slaConfigurationSettingsSchema } from "@/schemas/settings.schema";
import type { IncidentSeverity } from "@/types/incident.types";
import { ROLES } from "@/types/roles";
import { COMMON_TIMEZONE_OPTIONS } from "@/types/settings.types";
import type { BusinessHoursConfig, SlaTarget } from "@/types/sla.types";

const DAY_LABELS = [
  { day: 1, label: "Mon" },
  { day: 2, label: "Tue" },
  { day: 3, label: "Wed" },
  { day: 4, label: "Thu" },
  { day: 5, label: "Fri" },
  { day: 6, label: "Sat" },
  { day: 0, label: "Sun" },
];

const SEVERITIES: IncidentSeverity[] = ["SEV1", "SEV2", "SEV3", "SEV4"];

export function SLASettingsPage() {
  const { role, organization } = useAuth();
  const { showToast } = useToast();
  const { setSectionDirty } = useSettingsDirtyTracker();

  const isSuperAdmin = role === ROLES.SUPER_ADMIN;
  const allOrgs = isSuperAdmin ? getMockOrganizationSnapshot() : [];
  const [selectedOrgId, setSelectedOrgId] = useState<number | undefined>(
    isSuperAdmin ? organization.id ?? allOrgs[0]?.id ?? 1 : undefined
  );

  const query = useSlaConfigurationSettings(selectedOrgId);
  const updateMutation = useUpdateSlaConfiguration();

  const [defaultPolicyId, setDefaultPolicyId] = useState<number>(0);
  const [businessHours, setBusinessHours] = useState<BusinessHoursConfig | null>(
    null
  );
  const [targets, setTargets] = useState<Record<IncidentSeverity, SlaTarget> | null>(
    null
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [localDirty, setLocalDirty] = useState(false);

  useEffect(() => {
    if (query.data) {
      setDefaultPolicyId(query.data.defaultPolicyId ?? 0);
      setBusinessHours({
        ...query.data.businessHours,
        workingDays: [...query.data.businessHours.workingDays],
        holidayDates: [...query.data.businessHours.holidayDates],
      });
      setTargets({
        SEV1: { ...query.data.targets.SEV1 },
        SEV2: { ...query.data.targets.SEV2 },
        SEV3: { ...query.data.targets.SEV3 },
        SEV4: { ...query.data.targets.SEV4 },
      });
      setLocalDirty(false);
      setSectionDirty(false);
      setFormError(null);
    }
  }, [query.data, setSectionDirty]);

  useEffect(() => {
    return () => setSectionDirty(false);
  }, [setSectionDirty]);

  if (query.isLoading || !businessHours || !targets) {
    return <LoadingIndicator label="Loading SLA configuration..." fullHeight />;
  }

  if (query.isError || !query.data) {
    return (
      <Card className="p-6">
        <p className="text-sm font-medium text-status-danger-text">
          {query.error instanceof Error
            ? query.error.message
            : "SLA settings unavailable."}
        </p>
      </Card>
    );
  }

  const data = query.data;
  const readOnly = !data.canEdit;

  const markDirty = () => {
    setLocalDirty(true);
    setSectionDirty(true);
  };

  const handleSave = async () => {
    setFormError(null);
    const parsed = slaConfigurationSettingsSchema.safeParse({
      defaultPolicyId,
      businessHours,
      targets,
    });
    if (!parsed.success) {
      const msg =
        parsed.error.issues[0]?.message ?? "Invalid SLA configuration.";
      setFormError(msg);
      return;
    }

    const chosenPolicy = data.policies.find((p) => p.id === defaultPolicyId);
    if (chosenPolicy && chosenPolicy.status !== "ACTIVE") {
      setFormError("Inactive SLA policies cannot be assigned as default.");
      return;
    }

    try {
      await updateMutation.mutateAsync(parsed.data);
      setLocalDirty(false);
      setSectionDirty(false);
      showToast({
        title: "SLA default configuration saved",
        description:
          "Default policy, business hours, and severity targets updated for future evaluations.",
        variant: "success",
      });
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not save SLA configuration."
      );
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2 space-y-0">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Timer className="h-4 w-4 text-brand-600" aria-hidden="true" />
              SLA Default Configuration
            </CardTitle>
            <CardDescription>
              Updates the organization default SLA policy for future incidents without changing existing incident-specific SLA assignments or historical evaluations.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="warning" size="sm">
              Simulated SLA Engine
            </Badge>
            <Link
              to="/sla"
              className="text-xs font-medium text-brand-600 hover:underline"
            >
              Manage SLA Policies
            </Link>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          {isSuperAdmin && allOrgs.length > 0 && (
            <div className="max-w-xs">
              <Select
                label="Target Organization"
                aria-label="Target Organization"
                options={allOrgs.map((o) => ({
                  value: String(o.id),
                  label: o.name,
                }))}
                value={String(data.organizationId)}
                onChange={(e) => setSelectedOrgId(Number(e.target.value))}
              />
            </div>
          )}

          {readOnly && (
            <div className="rounded-lg border border-status-warning-border bg-status-warning-bg px-3.5 py-2.5 text-xs text-status-warning-text">
              View-only mode: only Organization Administrators can update default SLA policies.
            </div>
          )}

          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-status-danger-border bg-status-danger-bg px-3.5 py-2.5 text-xs text-status-danger-text"
            >
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Default Organization SLA Policy"
              aria-label="Default Organization SLA Policy"
              disabled={readOnly}
              options={data.policies.map((p) => ({
                value: String(p.id),
                label: `${p.name} (${p.status})`,
              }))}
              value={String(defaultPolicyId)}
              onChange={(e) => {
                const nextId = Number(e.target.value);
                setDefaultPolicyId(nextId);
                const chosen = data.policies.find((p) => p.id === nextId);
                if (chosen) {
                  setBusinessHours({
                    ...chosen.businessHours,
                    workingDays: [...chosen.businessHours.workingDays],
                    holidayDates: [...chosen.businessHours.holidayDates],
                  });
                  setTargets({
                    SEV1: { ...chosen.targets.SEV1 },
                    SEV2: { ...chosen.targets.SEV2 },
                    SEV3: { ...chosen.targets.SEV3 },
                    SEV4: { ...chosen.targets.SEV4 },
                  });
                }
                markDirty();
              }}
            />

            <Select
              label="Business Hours Timezone"
              aria-label="Business Hours Timezone"
              disabled={readOnly}
              options={COMMON_TIMEZONE_OPTIONS.map((tz) => ({
                value: tz,
                label: tz,
              }))}
              value={businessHours.timezone}
              onChange={(e) => {
                setBusinessHours({ ...businessHours, timezone: e.target.value });
                markDirty();
              }}
            />
          </div>

          <div className="space-y-3 rounded-lg border border-surface-border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium text-ink-primary">
                Business Hours Window
              </p>
              <label className="inline-flex items-center gap-2 text-xs text-ink-secondary">
                <input
                  type="checkbox"
                  disabled={readOnly}
                  checked={businessHours.is24x7}
                  onChange={(e) => {
                    setBusinessHours({
                      ...businessHours,
                      is24x7: e.target.checked,
                    });
                    markDirty();
                  }}
                />
                24/7 Coverage
              </label>
            </div>

            {!businessHours.is24x7 && (
              <>
                <div className="flex flex-wrap gap-2">
                  {DAY_LABELS.map(({ day, label }) => {
                    const checked = businessHours.workingDays.includes(day);
                    return (
                      <label
                        key={day}
                        className="inline-flex items-center gap-1.5 rounded-md border border-surface-border px-2.5 py-1 text-xs"
                      >
                        <input
                          type="checkbox"
                          disabled={readOnly}
                          checked={checked}
                          onChange={(e) => {
                            const nextDays = e.target.checked
                              ? [...businessHours.workingDays, day]
                              : businessHours.workingDays.filter((d) => d !== day);
                            setBusinessHours({
                              ...businessHours,
                              workingDays: nextDays,
                            });
                            markDirty();
                          }}
                        />
                        {label}
                      </label>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 max-w-md">
                  <Input
                    label="Start Time (HH:mm)"
                    disabled={readOnly}
                    value={businessHours.startTime}
                    onChange={(e) => {
                      setBusinessHours({
                        ...businessHours,
                        startTime: e.target.value,
                      });
                      markDirty();
                    }}
                  />
                  <Input
                    label="End Time (HH:mm)"
                    disabled={readOnly}
                    value={businessHours.endTime}
                    onChange={(e) => {
                      setBusinessHours({
                        ...businessHours,
                        endTime: e.target.value,
                      });
                      markDirty();
                    }}
                  />
                </div>
              </>
            )}
          </div>

          <div className="space-y-2.5">
            <p className="text-sm font-medium text-ink-primary">
              Default Response & Resolution Targets (minutes)
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {SEVERITIES.map((sev) => (
                <div
                  key={sev}
                  className="rounded-lg border border-surface-border p-3 space-y-2"
                >
                  <p className="text-xs font-semibold text-ink-primary">{sev}</p>
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      label="Response (m)"
                      type="number"
                      min={1}
                      disabled={readOnly}
                      value={String(targets[sev].responseTargetMinutes)}
                      onChange={(e) => {
                        setTargets({
                          ...targets,
                          [sev]: {
                            ...targets[sev],
                            responseTargetMinutes: Number(e.target.value) || 0,
                          },
                        });
                        markDirty();
                      }}
                    />
                    <Input
                      label="Resolution (m)"
                      type="number"
                      min={1}
                      disabled={readOnly}
                      value={String(targets[sev].resolutionTargetMinutes)}
                      onChange={(e) => {
                        setTargets({
                          ...targets,
                          [sev]: {
                            ...targets[sev],
                            resolutionTargetMinutes: Number(e.target.value) || 0,
                          },
                        });
                        markDirty();
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {!readOnly && (
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={!localDirty}
                onClick={() => {
                  setDefaultPolicyId(data.defaultPolicyId ?? 0);
                  setBusinessHours(data.businessHours);
                  setTargets(data.targets);
                  setLocalDirty(false);
                  setSectionDirty(false);
                  setFormError(null);
                }}
              >
                Cancel
              </Button>
              <Button
                type="button"
                loading={updateMutation.isPending}
                leftIcon={<Save className="h-4 w-4" />}
                onClick={() => void handleSave()}
              >
                Save SLA Defaults
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
