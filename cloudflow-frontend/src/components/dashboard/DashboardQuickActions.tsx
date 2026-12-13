import type { ComponentType } from "react";
import { useNavigate } from "react-router-dom";

import { Button, Card, CardContent, CardHeader, CardTitle } from "@/components/common";

export interface DashboardAction {
  label: string;
  path: string;
  icon: ComponentType<{ className?: string }>;
}

export function DashboardQuickActions({
  actions,
  onCreateTask,
}: {
  actions: DashboardAction[];
  onCreateTask?: () => void;
}) {
  const navigate = useNavigate();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Quick actions</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2.5">
        {actions.map(({ label, path, icon: Icon }) => (
          <Button
            key={label}
            variant="outline"
            size="sm"
            leftIcon={<Icon className="h-4 w-4" aria-hidden="true" />}
            onClick={() => navigate(path)}
          >
            {label}
          </Button>
        ))}
        {onCreateTask && (
          <Button
            variant="primary"
            size="sm"
            leftIcon={<span aria-hidden="true">+</span>}
            onClick={onCreateTask}
          >
            New Task
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
