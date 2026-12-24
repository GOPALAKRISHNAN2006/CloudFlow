import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { Badge, Button } from "@/components/common";
import { PageHeader } from "@/components/layout";
import { NotificationPreferencesForm } from "@/components/notifications/NotificationPreferencesForm";
import { useAuth } from "@/hooks/useAuth";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { NOTIFICATION_DATA_MODE } from "@/services/notification.service";

export function NotificationPreferencesPage() {
  const navigate = useNavigate();
  const { user } = useAuth();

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
            <Button
              variant="outline"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              onClick={() => navigate("/notifications")}
            >
              Back to Notifications
            </Button>
          }
        />

        <NotificationPreferencesForm />
      </div>
    </DashboardLayout>
  );
}
