import { Inbox } from "lucide-react";

import { EmptyState } from "@/components/common";

export function DashboardEmptyState({
  title = "No dashboard data yet",
  description = "There is no data available for this section.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <EmptyState
      icon={<Inbox className="h-6 w-6" aria-hidden="true" />}
      title={title}
      description={description}
      className="py-8"
    />
  );
}
