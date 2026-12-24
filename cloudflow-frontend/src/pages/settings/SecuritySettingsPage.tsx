import { zodResolver } from "@hookform/resolvers/zod";
import { Lock, Save, ShieldCheck } from "lucide-react";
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
} from "@/components/common";
import { useAuth } from "@/hooks/useAuth";
import {
  useSecuritySettings,
  useUpdateSecurityPreferences,
} from "@/hooks/useSettings";
import { useToast } from "@/hooks/useToast";
import { useSettingsDirtyTracker } from "@/pages/settings/SettingsPage";
import { securityPreferencesSchema } from "@/schemas/settings.schema";
import type { UpdateSecurityPreferencesPayload } from "@/types/settings.types";

export function SecuritySettingsPage() {
  const { isAuthenticated, user } = useAuth();
  const { showToast } = useToast();
  const { setSectionDirty } = useSettingsDirtyTracker();

  const securityQuery = useSecuritySettings();
  const updateMutation = useUpdateSecurityPreferences();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<UpdateSecurityPreferencesPayload>({
    resolver: zodResolver(securityPreferencesSchema),
    defaultValues: {
      sessionTimeoutMinutes: 60,
      requireReauthForSensitiveActions: false,
      loginAlertsEnabled: true,
    },
  });

  useEffect(() => {
    setSectionDirty(isDirty);
    return () => setSectionDirty(false);
  }, [isDirty, setSectionDirty]);

  useEffect(() => {
    if (securityQuery.data) {
      reset({
        sessionTimeoutMinutes: securityQuery.data.sessionTimeoutMinutes,
        requireReauthForSensitiveActions:
          securityQuery.data.requireReauthForSensitiveActions,
        loginAlertsEnabled: securityQuery.data.loginAlertsEnabled,
      });
    }
  }, [securityQuery.data, reset]);

  const onSubmit = async (values: UpdateSecurityPreferencesPayload) => {
    try {
      const updated = await updateMutation.mutateAsync(values);
      reset({
        sessionTimeoutMinutes: updated.sessionTimeoutMinutes,
        requireReauthForSensitiveActions:
          updated.requireReauthForSensitiveActions,
        loginAlertsEnabled: updated.loginAlertsEnabled,
      });
      showToast({
        title: "Security preferences saved",
        description: "Account login alert and timeout preferences updated.",
        variant: "success",
      });
    } catch (err) {
      showToast({
        title: "Could not save security preferences",
        description: err instanceof Error ? err.message : "Validation error.",
        variant: "danger",
      });
    }
  };

  if (securityQuery.isLoading) {
    return <LoadingIndicator label="Loading security settings..." fullHeight />;
  }

  const security = securityQuery.data;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="h-4 w-4 text-brand-600" aria-hidden="true" />
            Session & Authentication Status
          </CardTitle>
          <CardDescription>
            Inspect session handling and account security posture without exposing tokens or cookies.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 text-sm">
          <div className="rounded-lg border border-surface-border p-3.5">
            <p className="text-xs font-medium text-ink-muted">Authentication</p>
            <div className="mt-1.5 flex items-center gap-2">
              <Badge variant={isAuthenticated ? "success" : "warning"} dot>
                {isAuthenticated ? "Authenticated Session" : "Unauthenticated"}
              </Badge>
            </div>
            <p className="mt-1.5 text-xs text-ink-secondary">
              Account: {user?.email ?? "Unknown"}
            </p>
          </div>

          <div className="rounded-lg border border-surface-border p-3.5">
            <p className="text-xs font-medium text-ink-muted">
              Multi-Factor Authentication (MFA)
            </p>
            <div className="mt-1.5 flex items-center gap-2">
              <Badge variant="neutral">Not Implemented</Badge>
            </div>
            <p className="mt-1.5 text-xs text-ink-secondary">
              {security?.mfaStatusNote}
            </p>
          </div>

          <div className="sm:col-span-2 rounded-lg border border-surface-border bg-surface-subtle/40 p-3.5 text-xs text-ink-secondary">
            <p className="font-semibold text-ink-primary">Token Security Guidance</p>
            <p className="mt-1">{security?.sessionStoragePolicy}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Lock className="h-4 w-4 text-ink-muted" aria-hidden="true" />
            Password Management
            <Badge variant="warning" size="sm">
              Backend Endpoint Unavailable
            </Badge>
          </CardTitle>
          <CardDescription>
            {security?.passwordChangeNote}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border border-dashed border-surface-border bg-surface-subtle/30 p-4 text-xs text-ink-muted">
            Password changes cannot be completed or simulated in frontend mock mode. Once FastAPI authentication endpoints (Backend Task 3) are deployed, this panel will submit verified current/new password payloads over HTTPS.
          </div>
        </CardContent>
      </Card>

      <form
        onSubmit={handleSubmit((vals) => void onSubmit(vals))}
        noValidate
      >
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Login & Session Preferences</CardTitle>
            <CardDescription>
              Configure client-side security preferences stored per authenticated account.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="max-w-xs">
              <Input
                label="Preferred Session Timeout (Minutes)"
                type="number"
                min={15}
                max={480}
                error={errors.sessionTimeoutMinutes?.message}
                {...register("sessionTimeoutMinutes", { valueAsNumber: true })}
              />
            </div>

            <label className="flex items-start gap-3 rounded-lg border border-surface-border p-3.5 text-sm">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 rounded border-surface-border text-brand-500"
                {...register("loginAlertsEnabled")}
              />
              <div>
                <span className="font-medium text-ink-primary">
                  Security login alerts
                </span>
                <p className="text-xs text-ink-muted">
                  Records preference to surface unusual sign-in notices once backend tracking is connected.
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 rounded-lg border border-surface-border p-3.5 text-sm">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 rounded border-surface-border text-brand-500"
                {...register("requireReauthForSensitiveActions")}
              />
              <div>
                <span className="font-medium text-ink-primary">
                  Require re-authentication for sensitive admin actions (planned)
                </span>
                <p className="text-xs text-ink-muted">
                  Stores preference metadata for future backend step-up verification.
                </p>
              </div>
            </label>

            <div className="flex justify-end">
              <Button
                type="submit"
                loading={updateMutation.isPending}
                leftIcon={<Save className="h-4 w-4" />}
              >
                Save Security Preferences
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
