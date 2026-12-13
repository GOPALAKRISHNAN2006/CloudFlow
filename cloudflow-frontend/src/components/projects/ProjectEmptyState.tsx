import { FolderKanban } from "lucide-react";

import { EmptyState } from "@/components/common";

export interface ProjectEmptyStateProps {
  filtered?: boolean;
  canCreate?: boolean;
  onCreate?: () => void;
  onClearFilters?: () => void;
}

export function ProjectEmptyState({
  filtered = false,
  canCreate = false,
  onCreate,
  onClearFilters,
}: ProjectEmptyStateProps) {
  return (
    <EmptyState
      icon={<FolderKanban className="h-6 w-6" />}
      title={filtered ? "No matching projects" : "No projects found"}
      description={
        filtered
          ? "No projects matched your search query or selected filters. Try adjusting or resetting your filters."
          : canCreate
            ? "Create your first project to organize workflows, tasks, team ownership, and incidents."
            : "You are not currently assigned to any projects in this workspace."
      }
      actionLabel={
        filtered
          ? onClearFilters
            ? "Reset filters"
            : undefined
          : canCreate && onCreate
            ? "Create project"
            : undefined
      }
      onAction={filtered ? onClearFilters : onCreate}
    />
  );
}
