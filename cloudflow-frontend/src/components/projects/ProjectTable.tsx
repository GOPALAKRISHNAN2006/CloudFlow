import {
  Archive,
  CheckCircle2,
  Eye,
  MoreHorizontal,
  Pencil,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import {
  Avatar,
  Dropdown,
  Table,
  type DropdownItem,
  type TableColumn,
} from "@/components/common";
import { ProjectPriorityBadge } from "@/components/projects/ProjectPriorityBadge";
import { ProjectProgress } from "@/components/projects/ProjectProgress";
import { ProjectStatusBadge } from "@/components/projects/ProjectStatusBadge";
import type { Project, ProjectStatus } from "@/types/project.types";

export interface ProjectTableProps {
  projects: Project[];
  loading?: boolean;
  showOrganization?: boolean;
  canEditProject: (project: Project) => boolean;
  onRequestStatusChange: (project: Project, nextStatus: ProjectStatus) => void;
}

export function ProjectTable({
  projects,
  loading = false,
  showOrganization = false,
  canEditProject,
  onRequestStatusChange,
}: ProjectTableProps) {
  const navigate = useNavigate();

  const columns: TableColumn<Project>[] = [
    {
      key: "project",
      header: "Project",
      render: (project) => (
        <div className="min-w-[210px] max-w-xs">
          <div className="flex items-center gap-2">
            <span className="rounded bg-brand-50 px-1.5 py-0.5 font-mono text-xs font-semibold text-brand-700">
              {project.key}
            </span>
            <span className="truncate font-medium text-ink-primary">
              {project.name}
            </span>
          </div>
          <p className="mt-0.5 truncate text-xs text-ink-muted">
            {project.description}
          </p>
        </div>
      ),
    },
    ...(showOrganization
      ? [
          {
            key: "organization",
            header: "Organization",
            render: (project: Project) => (
              <span className="text-xs font-medium text-ink-secondary whitespace-nowrap">
                {project.organizationName}
              </span>
            ),
          },
        ]
      : []),
    {
      key: "ownerTeam",
      header: "Owner & Team",
      render: (project) => (
        <div className="flex items-center gap-2.5 min-w-[160px]">
          <Avatar name={project.ownerName} size="xs" />
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-ink-primary">
              {project.ownerName}
            </p>
            <p className="truncate text-2xs text-ink-muted">
              {project.teamName}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "statusPriority",
      header: "Status & Priority",
      render: (project) => (
        <div className="flex flex-col items-start gap-1">
          <ProjectStatusBadge status={project.status} />
          <ProjectPriorityBadge priority={project.priority} />
        </div>
      ),
    },
    {
      key: "dates",
      header: "Timeline",
      render: (project) => (
        <div className="text-xs tabular-nums whitespace-nowrap">
          <p className="text-ink-primary">
            {project.startDate} → {project.dueDate}
          </p>
          <p className="text-2xs text-ink-muted">
            Created {project.createdAt}
          </p>
        </div>
      ),
    },
    {
      key: "completion",
      header: "Completion",
      render: (project) => (
        <div className="w-28">
          <ProjectProgress value={project.completionPercentage} compact />
        </div>
      ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      render: (project) => {
        const editable = canEditProject(project);
        const items: DropdownItem[] = [
          {
            id: "view",
            label: "View details",
            icon: <Eye className="h-4 w-4" />,
            onClick: () => navigate(`/projects/${project.id}`),
          },
        ];

        if (editable) {
          items.push({
            id: "edit",
            label: "Edit project",
            icon: <Pencil className="h-4 w-4" />,
            onClick: () => navigate(`/projects/${project.id}/edit`),
          });

          if (project.status !== "COMPLETED") {
            items.push({
              id: "complete",
              label: "Mark completed",
              icon: <CheckCircle2 className="h-4 w-4" />,
              dividerBefore: true,
              onClick: () => onRequestStatusChange(project, "COMPLETED"),
            });
          }

          if (project.status !== "ARCHIVED") {
            items.push({
              id: "archive",
              label: "Archive project",
              icon: <Archive className="h-4 w-4" />,
              danger: true,
              dividerBefore: project.status === "COMPLETED",
              onClick: () => onRequestStatusChange(project, "ARCHIVED"),
            });
          } else {
            items.push({
              id: "reopen",
              label: "Reactivate project",
              icon: <CheckCircle2 className="h-4 w-4" />,
              dividerBefore: true,
              onClick: () => onRequestStatusChange(project, "ACTIVE"),
            });
          }
        }

        return (
          <div onClick={(e) => e.stopPropagation()}>
            <Dropdown
              label={`Actions for ${project.name}`}
              align="right"
              trigger={
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-muted hover:bg-surface-subtle hover:text-ink-primary">
                  <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                </span>
              }
              items={items}
            />
          </div>
        );
      },
    },
  ];

  return (
    <Table
      columns={columns}
      data={projects}
      rowKey={(row) => String(row.id)}
      loading={loading}
      skeletonRows={5}
      onRowClick={(row) => navigate(`/projects/${row.id}`)}
    />
  );
}
