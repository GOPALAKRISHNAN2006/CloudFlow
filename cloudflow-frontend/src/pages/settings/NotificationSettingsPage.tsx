import { Bell } from "lucide-react";
import { Link } from "react-router-dom";

import {
  Badge,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/common";
import { NotificationPreferencesForm } from "@/components/notifications/NotificationPreferencesForm";
import { useSettingsDirtyTracker } from "@/pages/settings/SettingsPage";

export function NotificationSettingsPage() {
  const { setSectionDirty } = useSettingsDirtyTracker();

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Bell className="h-4 w-4 text-brand-600" aria-hidden="true" />
              Notification Preferences
              <Badge variant="neutral" size="sm">
                Synced with Notification Center
              </Badge>
            </CardTitle>
            <CardDescription>
              Shared configuration with{" "}
              <Link
                to="/notification-preferences"
                className="font-medium text-brand-600 hover:underline"
              >
                /notification-preferences
              </Link>
              . Updates apply immediately across your inbox.
            </CardDescription>
          </div>
        </CardHeader>
      </Card>

      <NotificationPreferencesForm onDirtyChange={setSectionDirty} />
    </div>
  );
}
