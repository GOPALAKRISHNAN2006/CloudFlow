import { zodResolver } from "@hookform/resolvers/zod";
import { RotateCcw, Save } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";

import {
  Avatar,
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
  useProfileSettings,
  useUpdateProfileSettings,
} from "@/hooks/useSettings";
import { useToast } from "@/hooks/useToast";
import { useSettingsDirtyTracker } from "@/pages/settings/SettingsPage";
import { userProfileSettingsSchema } from "@/schemas/settings.schema";
import { ROLE_LABELS } from "@/types/roles";
import {
  COMMON_TIMEZONE_OPTIONS,
  SETTINGS_LANGUAGE_OPTIONS,
  type UpdateUserProfilePayload,
} from "@/types/settings.types";

const AVATAR_COLOR_OPTIONS = [
  { value: "#4f46e5", label: "Indigo" },
  { value: "#0ea5e9", label: "Sky Blue" },
  { value: "#10b981", label: "Emerald" },
  { value: "#f59e0b", label: "Amber" },
  { value: "#6366f1", label: "Violet" },
];

export function ProfileSettingsPage() {
  const { showToast } = useToast();
  const { setSectionDirty } = useSettingsDirtyTracker();
  const profileQuery = useProfileSettings();
  const updateMutation = useUpdateProfileSettings();

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isDirty },
  } = useForm<UpdateUserProfilePayload>({
    resolver: zodResolver(userProfileSettingsSchema),
    defaultValues: {
      displayName: "",
      avatarColor: "#4f46e5",
      jobTitle: "",
      phoneNumber: "",
      timezone: "UTC",
      language: "en-US",
      theme: "light",
      dashboardCompactMode: false,
    },
  });

  useEffect(() => {
    setSectionDirty(isDirty);
    return () => setSectionDirty(false);
  }, [isDirty, setSectionDirty]);

  useEffect(() => {
    if (profileQuery.data) {
      reset({
        displayName: profileQuery.data.displayName,
        avatarColor: profileQuery.data.avatarColor,
        jobTitle: profileQuery.data.jobTitle,
        phoneNumber: profileQuery.data.phoneNumber,
        timezone: profileQuery.data.timezone,
        language: profileQuery.data.language,
        theme: profileQuery.data.theme,
        dashboardCompactMode: profileQuery.data.dashboardCompactMode,
      });
    }
  }, [profileQuery.data, reset]);

  const onSubmit = async (values: UpdateUserProfilePayload) => {
    try {
      const updated = await updateMutation.mutateAsync(values);
      reset({
        displayName: updated.displayName,
        avatarColor: updated.avatarColor,
        jobTitle: updated.jobTitle,
        phoneNumber: updated.phoneNumber,
        timezone: updated.timezone,
        language: updated.language,
        theme: updated.theme,
        dashboardCompactMode: updated.dashboardCompactMode,
      });
      showToast({
        title: "Profile settings saved",
        description: "Display name, locale, and theme preference updated.",
        variant: "success",
      });
    } catch (err) {
      showToast({
        title: "Could not save profile",
        description: err instanceof Error ? err.message : "Validation error.",
        variant: "danger",
      });
    }
  };

  if (profileQuery.isLoading) {
    return <LoadingIndicator label="Loading profile settings..." fullHeight />;
  }

  if (profileQuery.isError || !profileQuery.data) {
    return (
      <Card className="p-6">
        <p className="text-sm font-medium text-status-danger-text">
          {profileQuery.error instanceof Error
            ? profileQuery.error.message
            : "Could not load your profile."}
        </p>
      </Card>
    );
  }

  const profile = profileQuery.data;
  const previewName = watch("displayName") || profile.displayName;

  return (
    <form
      onSubmit={handleSubmit((vals) => void onSubmit(vals))}
      noValidate
      className="space-y-6"
    >
      <Card>
        <CardHeader>
          <CardTitle className="text-base">My Profile</CardTitle>
          <CardDescription>
            Manage your display profile and personal UI preferences. Role and
            organization membership are read-only and controlled by workspace
            administrators.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex flex-wrap items-center gap-4 rounded-lg border border-surface-border bg-surface-subtle/40 p-4">
            <Avatar name={previewName} size="lg" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-ink-primary">
                {previewName}
              </p>
              <p className="text-xs text-ink-secondary">{profile.email}</p>
              <div className="flex flex-wrap gap-2">
                <Badge variant="brand" size="sm">
                  {ROLE_LABELS[profile.role]}
                </Badge>
                <Badge variant="neutral" size="sm">
                  {profile.organizationName ?? "Platform"}
                </Badge>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Display Name"
              required
              error={errors.displayName?.message}
              {...register("displayName")}
            />
            <Input
              label="Job Title"
              required
              error={errors.jobTitle?.message}
              {...register("jobTitle")}
            />
            <Input
              label="Work Email (Read-only)"
              value={profile.email}
              disabled
            />
            <Input
              label="Assigned Role (Read-only)"
              value={ROLE_LABELS[profile.role]}
              disabled
            />
            <Input
              label="Organization (Read-only)"
              value={profile.organizationName ?? "Platform"}
              disabled
            />
            <Input
              label="Phone Number"
              placeholder="+1 415 555 0100"
              error={errors.phoneNumber?.message}
              {...register("phoneNumber")}
            />
            <Select
              label="Avatar Accent Metadata"
              options={AVATAR_COLOR_OPTIONS}
              error={errors.avatarColor?.message}
              {...register("avatarColor")}
            />
            <Select
              label="Timezone"
              options={COMMON_TIMEZONE_OPTIONS.map((tz) => ({
                value: tz,
                label: tz,
              }))}
              error={errors.timezone?.message}
              {...register("timezone")}
            />
            <Select
              label="Language"
              options={SETTINGS_LANGUAGE_OPTIONS}
              error={errors.language?.message}
              {...register("language")}
            />
            <Select
              label="Theme Preference"
              options={[
                { value: "light", label: "Light mode" },
                { value: "dark", label: "Dark mode" },
              ]}
              error={errors.theme?.message}
              {...register("theme")}
            />
          </div>

          <label className="flex items-start gap-3 rounded-lg border border-surface-border p-3.5 text-sm">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 rounded border-surface-border text-brand-500"
              {...register("dashboardCompactMode")}
            />
            <div>
              <span className="font-medium text-ink-primary">
                Compact dashboard card density
              </span>
              <p className="text-xs text-ink-muted">
                Stores your preferred table and card spacing density.
              </p>
            </div>
          </label>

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
              Save Profile
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
