import { UserMinus } from "lucide-react";

import { Avatar } from "@/components/common";

export function TaskAssignee({
  name,
  email,
  size = "xs",
}: {
  name: string | null;
  email?: string | null;
  size?: "xs" | "sm";
}) {
  if (!name) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
        <UserMinus className="h-3.5 w-3.5" aria-hidden="true" />
        Unassigned
      </span>
    );
  }

  return (
    <div className="flex items-center gap-2 min-w-0">
      <Avatar name={name} size={size} />
      <div className="min-w-0">
        <p className="truncate text-xs font-medium text-ink-primary">{name}</p>
        {email && (
          <p className="truncate text-2xs text-ink-muted">{email}</p>
        )}
      </div>
    </div>
  );
}
