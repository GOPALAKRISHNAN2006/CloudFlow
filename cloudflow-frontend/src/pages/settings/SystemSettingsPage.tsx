import { zodResolver } from "@hookform/resolvers/zod";
import { Save, ServerCog } from "lucide-react";
import { useEffect } from "react";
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
} from "@/components/common";
import {
  useSystemPreferences,
  useUpdateSystemPreferences,
} from "@/hooks/useSettings";
import { useToast } from "@/hooks/useToast";
import { useSettingsDirtyTracker } from "@/pages/settings/SettingsPage";
import { systemPreferencesSchema } from "@/schemas/settings.schema";
import {
  COMMON_TIMEZONE_OPTIONS,
  SETTINGS_LANGUAGE_OPTIONS,
  type UpdateSystemPreferencesPayload,
} from "@/types/settings.types";

export function SystemSettingsPage() {
  const { showToast } = useToast();
  const { setSectionDirty } = useSettingsDirtyTracker();

  const query = useSystemPreferences();
  const updateMutation = useUpdateSystemPreferences();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<UpdateSystemPreferencesPayload>({
    resolver: zodResolver(systemPreferencesSchema),
    defaultValues: {
      maintenanceModePlanned: false,
      maintenanceBannerMessage: "",
      defaultTimezone: "UTC",
      defaultLanguage: "en-US",
    },
  });

  useEffect(() => {
    setSectionDirty(isDirty);
    return () => setSectionDirty(false);
  }, [isDirty, setSectionDirty]);

  useEffect(() => {
    if (query.data) {
      reset({
        maintenanceModePlanned: query.data.maintenanceModePlanned,
        maintenanceBannerMessage: query.data.maintenanceBannerMessage,
        defaultTimezone: query.data.defaultTimezone,
        defaultLanguage: query.data.defaultLanguage,
      });
    }
  }, [query.data, reset]);

  const onSubmit = async (values: UpdateSystemPreferencesPayload) => {
    try {
      const updated = await updateMutation.mutateAsync(values);
      reset({
        maintenanceModePlanned: updated.maintenanceModePlanned,
        maintenanceBannerMessage: updated.maintenanceBannerMessage,
        defaultTimezone: updated.defaultTimezone,
        defaultLanguage: updated.defaultLanguage,
      });
      showToast({
        title: "System preferences updated",
        description:
          "Platform default locale and informational maintenance notice saved in mock state.",
        variant: "success",
      });
    } catch (err) {
      showToast({
        title: "Could not save system preferences",
        description: err instanceof Error ? err.message : "Permission denied.",
        variant: "danger",
      });
    }
  };

  if (query.isLoading) {
    return <LoadingIndicator label="Loading system preferences..." fullHeight />;
  }

  if (query.isError || !query.data) {
    return (
      <Card className="p-6">
        <p className="text-sm font-medium text-status-danger-text">
          {query.error instanceof Error
            ? query.error.message
            : "System preferences unavailable."}
        </p>
      </Card>
    );
  }

  const sys = query.data;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ServerCog className="h-4 w-4 text-brand-600" aria-hidden="true" />
            Platform Environment Overview
          </CardTitle>
          <CardDescription>
            Informational platform status visible to Super Administrators only. Secrets and infrastructure controls are never exposed in frontend state.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3 text-sm">
          <div>
            <p className="text-xs text-ink-muted">Application</p>
            <p className="mt-1 font-semibold text-ink-primary">
              {sys.appName} v{sys.appVersion}
            </p>
          </div>
          <div>
            <p className="text-xs text-ink-muted">Environment Mode</p>
            <div className="mt-1">
              <Badge variant="warning">Frontend Mock Mode</Badge>
            </div>
          </div>
          <div>
            <p className="text-xs text-ink-muted">Maintenance Indicator</p>
            <div className="mt-1">
              <Badge variant={sys.maintenanceModePlanned ? "warning" : "success"}>
                {sys.maintenanceModePlanned ? "Planned Notice Enabled" : "Normal"}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Module & Feature Availability</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          {sys.availableModules.map((mod) => (
            <div
              key={mod.id}
              className="flex items-center justify-between rounded-lg border border-surface-border px-3 py-2 text-xs"
            >
              <span className="font-medium text-ink-primary">{mod.label}</span>
              <Badge
                variant={mod.status === "PLANNED" ? "neutral" : "warning"}
                size="sm"
              >
                {mod.status === "MOCK_ONLY" ? "Mock Active" : "Planned"}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>

      <form
        onSubmit={handleSubmit((vals) => void onSubmit(vals))}
        noValidate
      >
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">
              Platform Defaults & Maintenance Notice (Mock)
            </CardTitle>
            <CardDescription>
              Maintenance mode toggle is strictly informational and does not disable workspace access or alter cloud infrastructure.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                label="Default Platform Timezone"
                options={COMMON_TIMEZONE_OPTIONS.map((tz) => ({
                  value: tz,
                  label: tz,
                }))}
                error={errors.defaultTimezone?.message}
                {...register("defaultTimezone")}
              />
              <Select
                label="Default Platform Language"
                options={SETTINGS_LANGUAGE_OPTIONS}
                error={errors.defaultLanguage?.message}
                {...register("defaultLanguage")}
              />
            </div>

            <label className="flex items-start gap-3 rounded-lg border border-surface-border p-3.5 text-sm">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 rounded border-surface-border text-brand-500"
                {...register("maintenanceModePlanned")}
              />
              <div>
                <span className="font-medium text-ink-primary">
                  Display planned maintenance indicator (informational only)
                </span>
                <p className="text-xs text-ink-muted">
                  Does not enforce downtime or modify AWS ECS/RDS resources.
                </p>
              </div>
            </label>

            <Input
              label="Maintenance Notice Message (Optional)"
              placeholder="e.g., Scheduled engine patch Sunday 02:00 UTC"
              error={errors.maintenanceBannerMessage?.message}
              {...register("maintenanceBannerMessage")}
            />

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={!isDirty}
                onClick={() => reset()}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                loading={updateMutation.isPending}
                leftIcon={<Save className="h-4 w-4" />}
              >
                Save System Preferences
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
