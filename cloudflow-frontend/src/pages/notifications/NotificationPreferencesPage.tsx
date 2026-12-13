import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, RotateCcw, Save } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";

import {
  Badge,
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
import { useAuth } from "@/hooks/useAuth";
import {
  useNotificationPreferences,
  useResetNotificationPreferences,
  useUpdateNotificationPreferences,
} from "@/hooks/useNotifications";
import { useToast } from "@/hooks/useToast";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import {
  notificationPreferencesSchema,
  type NotificationPreferencesFormValues,
} from "@/schemas/notificationPreferences.schema";
import { NOTIFICATION_DATA_MODE } from "@/services/notification.service";
import {
  NOTIFICATION_CATEGORY_LABELS,
  type NotificationCategory,
} from "@/types/notification.types";

const CATEGORIES = Object.keys(
  NOTIFICATION_CATEGORY_LABELS
) as NotificationCategory[];

export function NotificationPreferencesPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const prefsQuery = useNotificationPreferences();
  const updateMutation = useUpdateNotificationPreferences();
  const resetMutation = useResetNotificationPreferences();

  const { register, handleSubmit, reset, watch } =
    useForm<NotificationPreferencesFormValues>({
      resolver: zodResolver(notificationPreferencesSchema),
      defaultValues: {
        inAppEnabled: true,
        categories: {
          TASK: true,
          PROJECT: true,
          WORKFLOW: true,
          INCIDENT: true,
          SLA: true,
          ESCALATION: true,
          SYSTEM: true,
        },
        highPriorityOnly: false,
        dailySummaryEnabled: true,
      },
    });

  useEffect(() => {
    if (prefsQuery.data) {
      reset({
        inAppEnabled: prefsQuery.data.inAppEnabled,
        categories: { ...prefsQuery.data.categories },
        highPriorityOnly: prefsQuery.data.highPriorityOnly,
        dailySummaryEnabled: prefsQuery.data.dailySummaryEnabled,
      });
    }
  }, [prefsQuery.data, reset]);

  const inAppEnabled = watch("inAppEnabled");

  const onSubmit = async (values: NotificationPreferencesFormValues) => {
    const saved = await updateMutation.mutateAsync(values);
    reset({
      inAppEnabled: saved.inAppEnabled,
      categories: { ...saved.categories },
      highPriorityOnly: saved.highPriorityOnly,
      dailySummaryEnabled: saved.dailySummaryEnabled,
    });
    showToast({
      title: "Notification preferences saved",
      description:
        "Future mock notifications for your account will follow these rules.",
      variant: "success",
    });
  };

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: "Notifications", href: "/notifications" },
        { label: "Preferences" },
      ]}
    >
      <div className="space-y-6">
        <PageHeader
          title="Notification Preferences"
          description={`Configure in-app notification delivery rules for ${user?.full_name ?? "your account"}.`}
          badge={
            <Badge
              variant={NOTIFICATION_DATA_MODE === "mock" ? "warning" : "success"}
              dot
            >
              {NOTIFICATION_DATA_MODE === "mock" ? "Mock storage" : "Live API"}
            </Badge>
          }
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                leftIcon={<ArrowLeft className="h-4 w-4" />}
                onClick={() => navigate("/notifications")}
              >
                Back to Notifications
              </Button>
              <Button
                variant="outline"
                leftIcon={<RotateCcw className="h-4 w-4" />}
                onClick={() => setConfirmResetOpen(true)}
              >
                Reset to Defaults
              </Button>
            </div>
          }
        />

        {prefsQuery.isLoading ? (
          <LoadingIndicator label="Loading preferences..." fullHeight />
        ) : (
          <form
            onSubmit={handleSubmit((vals) => void onSubmit(vals))}
            className="max-w-3xl space-y-6"
          >
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">In-App Delivery Controls</CardTitle>
                <CardDescription>
                  Controls which generated mock notifications appear in your Header bell and Notification Center.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <label className="flex items-start gap-3 rounded-lg border border-surface-border p-3.5">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 rounded border-surface-border text-brand-500"
                    {...register("inAppEnabled")}
                  />
                  <div>
                    <span className="font-semibold text-ink-primary">
                      Enable in-app notifications
                    </span>
                    <p className="text-xs text-ink-muted">
                      Master switch for all workspace notifications delivered to your inbox.
                    </p>
                  </div>
                </label>

                <label className="flex items-start gap-3 rounded-lg border border-surface-border p-3.5">
                  <input
                    type="checkbox"
                    disabled={!inAppEnabled}
                    className="mt-0.5 h-4 w-4 rounded border-surface-border text-brand-500"
                    {...register("highPriorityOnly")}
                  />
                  <div>
                    <span className="font-semibold text-ink-primary">
                      High & Urgent priority alerts only
                    </span>
                    <p className="text-xs text-ink-muted">
                      Suppress Low and Normal notifications while still receiving High and Urgent alerts.
                    </p>
                  </div>
                </label>

                <label className="flex items-start gap-3 rounded-lg border border-surface-border p-3.5">
                  <input
                    type="checkbox"
                    disabled={!inAppEnabled}
                    className="mt-0.5 h-4 w-4 rounded border-surface-border text-brand-500"
                    {...register("dailySummaryEnabled")}
                  />
                  <div>
                    <span className="font-semibold text-ink-primary">
                      Daily summary digest preference
                    </span>
                    <p className="text-xs text-ink-muted">
                      Stores summary preference metadata for future backend scheduling.
                    </p>
                  </div>
                </label>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Category Subscriptions</CardTitle>
                <CardDescription>
                  Choose which operational domains generate in-app notifications for you.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2">
                {CATEGORIES.map((category) => (
                  <label
                    key={category}
                    className="flex items-center justify-between rounded-lg border border-surface-border px-3.5 py-2.5 text-sm"
                  >
                    <span className="font-medium text-ink-primary">
                      {NOTIFICATION_CATEGORY_LABELS[category]}
                    </span>
                    <input
                      type="checkbox"
                      disabled={!inAppEnabled}
                      aria-label={`Enable ${NOTIFICATION_CATEGORY_LABELS[category]} notifications`}
                      className="h-4 w-4 rounded border-surface-border text-brand-500"
                      {...register(`categories.${category}`)}
                    />
                  </label>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  External Channels
                  <Badge variant="neutral" size="sm">
                    Planned / Future Functionality
                  </Badge>
                </CardTitle>
                <CardDescription>
                  Email (SES) and SMS (SNS) notifications are not implemented in frontend mock mode and do not send external messages.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2 text-xs text-ink-muted">
                <div className="rounded-lg border border-dashed border-surface-border p-3">
                  <p className="font-semibold text-ink-secondary">
                    Email Notifications (Future)
                  </p>
                  <p className="mt-1">
                    Disabled until backend SNS/SES worker integration is deployed.
                  </p>
                </div>
                <div className="rounded-lg border border-dashed border-surface-border p-3">
                  <p className="font-semibold text-ink-secondary">
                    SMS Critical Alerts (Future)
                  </p>
                  <p className="mt-1">
                    Disabled until backend SMS escalation transport is configured.
                  </p>
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-end gap-2">
              <Button
                type="submit"
                loading={updateMutation.isPending}
                leftIcon={<Save className="h-4 w-4" />}
              >
                Save Preferences
              </Button>
            </div>
          </form>
        )}
      </div>

      <ConfirmDialog
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        loading={resetMutation.isPending}
        variant="warning"
        title="Reset notification preferences to defaults?"
        description="This re-enables all seven notification categories and restores standard priority settings."
        confirmLabel="Reset Defaults"
        onConfirm={() => {
          setConfirmResetOpen(false);
          void resetMutation.mutateAsync().then((defaults) => {
            reset({
              inAppEnabled: defaults.inAppEnabled,
              categories: { ...defaults.categories },
              highPriorityOnly: defaults.highPriorityOnly,
              dailySummaryEnabled: defaults.dailySummaryEnabled,
            });
            showToast({
              title: "Preferences reset",
              description: "Default notification settings restored.",
              variant: "info",
            });
          });
        }}
      />
    </DashboardLayout>
  );
}
