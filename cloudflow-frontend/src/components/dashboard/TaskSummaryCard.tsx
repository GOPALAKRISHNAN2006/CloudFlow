import { useNavigate } from "react-router-dom";

import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/common";
import { DashboardEmptyState } from "@/components/dashboard/DashboardEmptyState";
import type { TaskSummary } from "@/types/dashboard.types";

const STATUS_TONE = {
  "To Do": "neutral",
  "In Progress": "info",
  "In Review": "warning",
  Done: "success",
} as const;

const PRIORITY_TONE = {
  Low: "neutral",
  Medium: "info",
  High: "warning",
  Critical: "danger",
} as const;

export function TaskSummaryCard({
  tasks,
  title = "Task overview",
}: {
  tasks: TaskSummary[];
  title?: string;
}) {
  const navigate = useNavigate();

  return (
    <Card>
      <CardHeader
        action={
          <Button variant="ghost" size="sm" onClick={() => navigate("/tasks")}>
            View all
          </Button>
        }
      >
        <CardTitle>{title}</CardTitle>
        <CardDescription>Tasks that need attention and upcoming deadlines</CardDescription>
      </CardHeader>
      <CardContent className="divide-y divide-surface-border-subtle py-1">
        {tasks.length === 0 ? (
          <DashboardEmptyState title="No tasks assigned" description="Tasks assigned to you will appear here." />
        ) : (
          tasks.map((task) => (
            <button
              key={task.id}
              type="button"
              onClick={() => navigate(`/tasks?taskId=${encodeURIComponent(task.id)}`)}
              className="flex w-full flex-col items-start gap-2 py-3 text-left hover:bg-surface-subtle/50 sm:flex-row sm:items-center sm:justify-between"
            >
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-ink-primary">{task.title}</span>
                <span className="mt-1 block text-xs text-ink-muted">{task.id} · {task.project} · Due {task.dueDate}</span>
              </span>
              <span className="flex shrink-0 items-center gap-2">
                <Badge variant={PRIORITY_TONE[task.priority]} size="sm">{task.priority}</Badge>
                <Badge variant={STATUS_TONE[task.status]} size="sm">{task.status}</Badge>
              </span>
            </button>
          ))
        )}
      </CardContent>
    </Card>
  );
}
