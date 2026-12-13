import { Calendar, Eye, Pencil, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { Avatar, Button, Card, CardContent } from "@/components/common";
import { ProjectPriorityBadge } from "@/components/projects/ProjectPriorityBadge";
import { ProjectProgress } from "@/components/projects/ProjectProgress";
import { ProjectStatusBadge } from "@/components/projects/ProjectStatusBadge";
import type { Project } from "@/types/project.types";

export interface ProjectCardProps {
  project: Project;
  showOrganization?: boolean;
  canEdit: boolean;
}

export function ProjectCard({
  project,
  showOrganization = false,
  canEdit,
}: ProjectCardProps) {
  const navigate = useNavigate();

  return (
    <Card className="flex h-full flex-col justify-between transition-shadow hover:shadow-cf-md">
      <CardContent className="space-y-4 pt-5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-brand-50 px-2 py-0.5 font-mono text-xs font-semibold text-brand-700">
                {project.key}
              </span>
              <ProjectStatusBadge status={project.status} />
            </div>
            <h3 className="mt-2 truncate text-base font-semibold text-ink-primary">
              {project.name}
            </h3>
            {showOrganization && (
              <p className="text-xs font-medium text-brand-600">
                {project.organizationName}
              </p>
            )}
          </div>
          <ProjectPriorityBadge priority={project.priority} />
        </div>

        <p className="line-clamp-2 text-sm text-ink-secondary">
          {project.description}
        </p>

        <ProjectProgress value={project.completionPercentage} />

        <div className="grid grid-cols-2 gap-3 rounded-lg border border-surface-border bg-surface-subtle/50 p-3 text-xs">
          <div>
            <p className="text-ink-muted">Owner</p>
            <div className="mt-1 flex items-center gap-1.5">
              <Avatar name={project.ownerName} size="xs" />
              <span className="truncate font-medium text-ink-primary">
                {project.ownerName}
              </span>
            </div>
          </div>
          <div>
            <p className="text-ink-muted">Assigned Team</p>
            <p className="mt-1 truncate font-medium text-ink-primary">
              {project.teamName}
            </p>
          </div>
          <div>
            <p className="flex items-center gap-1 text-ink-muted">
              <Calendar className="h-3 w-3" aria-hidden="true" />
              Schedule
            </p>
            <p className="mt-1 tabular-nums text-ink-primary">
              {project.startDate} → {project.dueDate}
            </p>
          </div>
          <div>
            <p className="flex items-center gap-1 text-ink-muted">
              <Users className="h-3 w-3" aria-hidden="true" />
              Members & Created
            </p>
            <p className="mt-1 tabular-nums text-ink-primary">
              {project.members.length} members · {project.createdAt}
            </p>
          </div>
        </div>
      </CardContent>

      <div className="flex items-center justify-between gap-2 border-t border-surface-border px-5 py-3">
        <Button
          variant="ghost"
          size="sm"
          leftIcon={<Eye className="h-3.5 w-3.5" />}
          onClick={() => navigate(`/projects/${project.id}`)}
        >
          View Project
        </Button>
        {canEdit && (
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Pencil className="h-3.5 w-3.5" />}
            onClick={() => navigate(`/projects/${project.id}/edit`)}
          >
            Edit
          </Button>
        )}
      </div>
    </Card>
  );
}
