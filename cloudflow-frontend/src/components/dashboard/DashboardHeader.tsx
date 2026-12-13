import { Plus, RefreshCw } from "lucide-react";

import { Badge, Button } from "@/components/common";
import { PageHeader } from "@/components/layout";
import { DASHBOARD_DATA_MODE } from "@/services/dashboard.service";

export function DashboardHeader({
  title,
  description,
  onRefresh,
  isRefreshing,
  onCreateTask,
}: {
  title: string;
  description: string;
  onRefresh: () => void;
  isRefreshing: boolean;
  onCreateTask?: () => void;
}) {
  return (
    <PageHeader
      title={title}
      description={description}
      badge={
        <Badge variant={DASHBOARD_DATA_MODE === "mock" ? "warning" : "success"} dot>
          {DASHBOARD_DATA_MODE === "mock" ? "Mock data" : "Live data"}
        </Badge>
      }
      actions={
        <>
          {onCreateTask && (
            <Button
              variant="primary"
              size="md"
              onClick={onCreateTask}
              leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
            >
              New Task
            </Button>
          )}
          <Button
            variant="outline"
            size="md"
            onClick={onRefresh}
            loading={isRefreshing}
            leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
          >
            Refresh
          </Button>
        </>
      }
    />
  );
}
