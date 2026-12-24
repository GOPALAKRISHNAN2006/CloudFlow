import { zodResolver } from "@hookform/resolvers/zod";
import { RotateCcw, Save } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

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
  Textarea,
} from "@/components/common";
import { useAuth } from "@/hooks/useAuth";
import {
  useOrganizationSettings,
  useUpdateOrganizationSettings,
} from "@/hooks/useSettings";
import { useToast } from "@/hooks/useToast";
import { getMockOrganizationSnapshot } from "@/mocks/organizationMock";
import { useSettingsDirtyTracker } from "@/pages/settings/SettingsPage";
import { organizationSettingsSchema } from "@/schemas/settings.schema";
import { ROLES } from "@/types/roles";
import {
  COMMON_TIMEZONE_OPTIONS,
  SETTINGS_LANGUAGE_OPTIONS,
  type UpdateOrganizationSettingsPayload,
} from "@/types/settings.types";

export function OrganizationSettingsPage() {
  const { role, organization } = useAuth();
  const { showToast } = useToast();
  const { setSectionDirty } = useSettingsDirtyTracker();

  const isSuperAdmin = role === ROLES.SUPER_ADMIN;
  const allOrgs = isSuperAdmin ? getMockOrganizationSnapshot() : [];
  const [selectedOrgId, setSelectedOrgId] = useState<number | undefined>(
    isSuperAdmin ? organization.id ?? allOrgs[0]?.id ?? 1 : undefined
  );

  const settingsQuery = useOrganizationSettings(selectedOrgId);
  const updateMutation = useUpdateOrganizationSettings(selectedOrgId);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<UpdateOrganizationSettingsPayload>({
    resolver: zodResolver(organizationSettingsSchema),
  });

  useEffect(() => {
    setSectionDirty(isDirty);
    return () => setSectionDirty(false);
  }, [isDirty, setSectionDirty]);

  useEffect(() => {
    if (settingsQuery.data) {
      reset({
        name: settingsQuery.data.name,
        description: settingsQuery.data.description,
        contactEmail: settingsQuery.data.contactEmail,
        contactPhone: settingsQuery.data.contactPhone,
        website: settingsQuery.data.website,
        defaultTimezone: settingsQuery.data.defaultTimezone,
        defaultLanguage: settingsQuery.data.defaultLanguage,
        logoText: settingsQuery.data.logoText,
        logoColor: settingsQuery.data.logoColor,
      });
    }
  }, [settingsQuery.data, reset]);

  const onSubmit = async (values: UpdateOrganizationSettingsPayload) => {
    try {
      const updated = await updateMutation.mutateAsync(values);
      reset({
        name: updated.name,
        description: updated.description,
        contactEmail: updated.contactEmail,
        contactPhone: updated.contactPhone,
        website: updated.website,
        defaultTimezone: updated.defaultTimezone,
        defaultLanguage: updated.defaultLanguage,
        logoText: updated.logoText,
        logoColor: updated.logoColor,
      });
      showToast({
        title: "Organization settings saved",
        description: `${updated.name} configuration updated in mock workspace store.`,
        variant: "success",
      });
    } catch (err) {
      showToast({
        title: "Failed to save organization settings",
        description: err instanceof Error ? err.message : "Permission or validation error.",
        variant: "danger",
      });
    }
  };

  if (settingsQuery.isLoading) {
    return (
      <LoadingIndicator label="Loading organization settings..." fullHeight />
    );
  }

  if (settingsQuery.isError || !settingsQuery.data) {
    return (
      <Card className="p-6">
        <p className="text-sm font-medium text-status-danger-text">
          {settingsQuery.error instanceof Error
            ? settingsQuery.error.message
            : "Organization settings unavailable."}
        </p>
      </Card>
    );
  }

  const org = settingsQuery.data;
  const readOnly = !org.canEdit;

  return (
    <form
      onSubmit={handleSubmit((vals) => void onSubmit(vals))}
      noValidate
      className="space-y-6"
    >
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2 space-y-0">
          <div>
            <CardTitle className="text-base">Organization Settings</CardTitle>
            <CardDescription>
              Configure tenant identity, contact details, and regional defaults.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="neutral" size="sm">
              {org.slug}
            </Badge>
            {readOnly && <Badge variant="warning">View only</Badge>}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {isSuperAdmin && allOrgs.length > 0 && (
            <div className="max-w-xs">
              <Select
                label="Target Organization"
                aria-label="Target Organization"
                options={allOrgs.map((o) => ({
                  value: String(o.id),
                  label: `${o.name} (${o.slug})`,
                }))}
                value={String(org.organizationId)}
                onChange={(e) => setSelectedOrgId(Number(e.target.value))}
              />
            </div>
          )}

          {readOnly && (
            <div className="rounded-lg border border-status-warning-border bg-status-warning-bg px-3.5 py-2.5 text-xs text-status-warning-text">
              Your current role has read-only access to organization configuration.
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Organization Name"
              required
              disabled={readOnly}
              error={errors.name?.message}
              {...register("name")}
            />
            <Input
              label="Organization Slug (Read-only)"
              value={org.slug}
              disabled
            />
            <Input
              label="Contact Email"
              type="email"
              required
              disabled={readOnly}
              error={errors.contactEmail?.message}
              {...register("contactEmail")}
            />
            <Input
              label="Contact Phone"
              disabled={readOnly}
              error={errors.contactPhone?.message}
              {...register("contactPhone")}
            />
            <Input
              label="Website URL"
              placeholder="https://example.com"
              disabled={readOnly}
              error={errors.website?.message}
              {...register("website")}
            />
            <Select
              label="Default Timezone"
              disabled={readOnly}
              options={COMMON_TIMEZONE_OPTIONS.map((tz) => ({
                value: tz,
                label: tz,
              }))}
              error={errors.defaultTimezone?.message}
              {...register("defaultTimezone")}
            />
            <Select
              label="Default Language"
              disabled={readOnly}
              options={SETTINGS_LANGUAGE_OPTIONS}
              error={errors.defaultLanguage?.message}
              {...register("defaultLanguage")}
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Logo Badge Text"
                disabled={readOnly}
                error={errors.logoText?.message}
                {...register("logoText")}
              />
              <Input
                label="Brand Hex Color"
                disabled={readOnly}
                error={errors.logoColor?.message}
                {...register("logoColor")}
              />
            </div>
          </div>

          <Textarea
            label="Organization Description"
            rows={3}
            disabled={readOnly}
            error={errors.description?.message}
            {...register("description")}
          />

          {!readOnly && (
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                disabled={!isDirty}
                leftIcon={<RotateCcw className="h-4 w-4" />}
                onClick={() => reset()}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                loading={updateMutation.isPending}
                leftIcon={<Save className="h-4 w-4" />}
              >
                Save Organization
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </form>
  );
}
