import { useNavigate } from "react-router-dom";

import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/common";
import { RECENT_ACTIVITIES } from "@/data/dashboardMock";
import type { ActivityItem } from "@/types/dashboard.types";

export function RecentActivityCard({
  activities = RECENT_ACTIVITIES,
  showAuditLog = true,
}: {
  activities?: ActivityItem[];
  showAuditLog?: boolean;
}) {
  const navigate = useNavigate();

  return (
    <Card className="flex flex-col">
      <CardHeader
        action={
          showAuditLog && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/audit-logs")}
          >
            Audit log
          </Button>
          )
        }
      >
        <CardTitle>Recent Activity</CardTitle>
        <CardDescription>
          Live workflow transitions, approvals & incident events
        </CardDescription>
      </CardHeader>

      <CardContent className="divide-y divide-surface-border-subtle py-1">
        {activities.map((event) => (
          <div key={event.id} className="flex items-start gap-3 py-3.5">
            <Avatar name={event.actor} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="text-sm text-ink-primary">
                <span className="font-medium">{event.actor}</span>{" "}
                <span className="text-ink-secondary">{event.action}</span>{" "}
                <Badge variant={event.variant} size="sm" className="font-mono">
                  {event.targetCode}
                </Badge>
              </p>
              <p className="mt-1 truncate text-xs text-ink-secondary">
                {event.targetTitle}
              </p>
              <p className="mt-1 text-2xs text-ink-muted">{event.timestamp}</p>
            </div>
          </div>
        ))}
        {activities.length === 0 && (
          <p className="py-8 text-center text-sm text-ink-muted">
            No recent activity to display.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
