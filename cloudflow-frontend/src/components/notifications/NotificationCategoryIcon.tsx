import {
  Bell,
  BellRing,
  CheckSquare,
  FolderKanban,
  GitBranch,
  Megaphone,
  ShieldAlert,
  Timer,
} from "lucide-react";

import type { NotificationCategory } from "@/types/notification.types";
import { cn } from "@/utils/cn";

const CATEGORY_STYLES: Record<
  NotificationCategory,
  { icon: typeof Bell; tone: string }
> = {
  TASK: {
    icon: CheckSquare,
    tone: "bg-brand-50 text-brand-600",
  },
  PROJECT: {
    icon: FolderKanban,
    tone: "bg-status-info-bg text-status-info-text",
  },
  WORKFLOW: {
    icon: GitBranch,
    tone: "bg-surface-subtle text-ink-primary",
  },
  INCIDENT: {
    icon: ShieldAlert,
    tone: "bg-status-danger-bg text-status-danger-text",
  },
  SLA: {
    icon: Timer,
    tone: "bg-status-warning-bg text-status-warning-text",
  },
  ESCALATION: {
    icon: BellRing,
    tone: "bg-status-danger-bg text-status-danger-text",
  },
  SYSTEM: {
    icon: Megaphone,
    tone: "bg-status-success-bg text-status-success-text",
  },
};

export function NotificationCategoryIcon({
  category,
  size = "md",
}: {
  category: NotificationCategory;
  size?: "sm" | "md";
}) {
  const { icon: Icon, tone } = CATEGORY_STYLES[category] ?? {
    icon: Bell,
    tone: "bg-surface-subtle text-ink-secondary",
  };

  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-lg",
        size === "sm" ? "h-7 w-7" : "h-9 w-9",
        tone
      )}
    >
      <Icon
        className={size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"}
        aria-hidden="true"
      />
    </span>
  );
}
