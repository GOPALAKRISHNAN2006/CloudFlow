import { useNavigate } from "react-router-dom";

import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/common";
import { DashboardEmptyState } from "@/components/dashboard/DashboardEmptyState";
import type { ProjectSummary } from "@/types/dashboard.types";

export function ProjectProgressCard({ projects }: { projects: ProjectSummary[] }) {
  const navigate = useNavigate();

  return (
    <Card>
      <CardHeader
        action={
          <Button variant="ghost" size="sm" onClick={() => navigate("/projects")}>
            All projects
          </Button>
        }
      >
        <CardTitle>Project progress</CardTitle>
        <CardDescription>Completion across active delivery projects</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {projects.length === 0 ? (
          <DashboardEmptyState title="No projects yet" description="Projects available to your account will appear here." />
        ) : (
          projects.map((project) => (
            <button
              key={project.id}
              type="button"
              onClick={() => navigate(`/projects?project=${encodeURIComponent(project.id)}`)}
              className="block w-full text-left"
            >
              <span className="flex items-center justify-between gap-3">
                <span className="truncate text-sm font-medium text-ink-primary">{project.name}</span>
                <span className="text-xs tabular-nums text-ink-secondary">{project.completion}%</span>
              </span>
              <span className="mt-2 block h-2 overflow-hidden rounded-full bg-surface-subtle">
                <span
                  className="block h-full rounded-full bg-brand-500"
                  style={{ width: `${Math.min(100, Math.max(0, project.completion))}%` }}
                />
              </span>
            </button>
          ))
        )}
      </CardContent>
    </Card>
  );
}
