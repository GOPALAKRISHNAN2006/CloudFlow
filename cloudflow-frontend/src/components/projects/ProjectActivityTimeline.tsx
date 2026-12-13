import { Clock } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
} from "@/components/common";
import type { ProjectActivity } from "@/types/project.types";

export function ProjectActivityTimeline({
  activities,
  projectKey,
}: {
  activities: ProjectActivity[];
  projectKey: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Project Activity</CardTitle>
        <CardDescription>
          Audit-ready operational milestones and membership updates for{" "}
          {projectKey}.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {activities.length === 0 ? (
          <EmptyState
            icon={<Clock className="h-5 w-5" />}
            title="No project activity yet"
            description="Project configuration updates, status changes, and member assignments will appear here."
          />
        ) : (
          <ol className="space-y-4">
            {activities.map((item, idx) => (
              <li
                key={item.id}
                className="relative flex gap-3 pb-4 last:pb-0"
              >
                {idx < activities.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="absolute left-[11px] top-6 h-[calc(100%-12px)] w-px bg-surface-border"
                  />
                )}
                <span
                  aria-hidden="true"
                  className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-brand-200 bg-brand-50 text-brand-600"
                >
                  <Clock className="h-3 w-3" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-medium text-ink-primary">
                      {item.action}
                      <span className="ml-1.5 font-normal text-ink-secondary">
                        by {item.actorName}
                      </span>
                    </p>
                    <span className="text-xs text-ink-muted">
                      {item.timestamp}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-ink-secondary">
                    {item.detail}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
