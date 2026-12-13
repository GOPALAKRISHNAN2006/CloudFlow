import { Badge } from "@/components/common";
import {
  NOTIFICATION_PRIORITY_LABELS,
  type NotificationPriority,
} from "@/types/notification.types";

const PRIORITY_VARIANT: Record<
  NotificationPriority,
  "neutral" | "brand" | "warning" | "danger"
> = {
  LOW: "neutral",
  NORMAL: "brand",
  HIGH: "warning",
  URGENT: "danger",
};

export function NotificationPriorityBadge({
  priority,
  size = "sm",
}: {
  priority: NotificationPriority;
  size?: "sm" | "md";
}) {
  return (
    <Badge variant={PRIORITY_VARIANT[priority]} size={size}>
      {NOTIFICATION_PRIORITY_LABELS[priority]}
    </Badge>
  );
}
