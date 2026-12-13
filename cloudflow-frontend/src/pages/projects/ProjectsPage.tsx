import { useQuery } from "@tanstack/react-query";
import { AlertCircle, Plus, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  Pagination,
  Skeleton,
} from "@/components/common";
import { PageHeader } from "@/components/layout";
import { ProjectCard } from "@/components/projects/ProjectCard";
import { ProjectEmptyState } from "@/components/projects/ProjectEmptyState";
import { ProjectFilters } from "@/components/projects/ProjectFilters";
import { ProjectStatsCards } from "@/components/projects/ProjectStatsCards";
import { ProjectTable } from "@/components/projects/ProjectTable";
import { useAuth } from "@/hooks/useAuth";
import {
  useProjectActor,
  useProjectsList,
  useUpdateProjectStatus,
} from "@/hooks/useProjects";
import { useToast } from "@/hooks/useToast";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { canCreateProject, canEditProject } from "@/mocks/projectMock";
import { PROJECT_DATA_MODE } from "@/services/project.service";
import { teamService } from "@/services/team.service";
import {
  PROJECT_STATUS_LABELS,
  type Project,
  type ProjectPriority,
  type ProjectSortField,
  type ProjectStatus,
  type SortDirection,
} from "@/types/project.types";
import { ROLES } from "@/types/roles";

const PAGE_SIZE = 5;

export function ProjectsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { role, organization } = useAuth();
  const actor = useProjectActor();
  const { showToast } = useToast();

  const canCreate = canCreateProject(role);
  const showOrganization = role === ROLES.SUPER_ADMIN;

  useEffect(() => {
    if (searchParams.get("create") === "true" && canCreate) {
      navigate("/projects/new", { replace: true });
    }
  }, [canCreate, navigate, searchParams]);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ProjectStatus | "all">("all");
  const [priority, setPriority] = useState<ProjectPriority | "all">("all");
  const [teamId, setTeamId] = useState<number | "all">("all");
  const [sortBy, setSortBy] = useState<ProjectSortField>("createdAt");
  const [sortOrder, setSortOrder] = useState<SortDirection>("desc");
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [page, setPage] = useState(1);
  const [statusTransition, setStatusTransition] = useState<{
    project: Project;
    nextStatus: ProjectStatus;
  } | null>(null);

  const projectsQuery = useProjectsList({
    search,
    status,
    priority,
    teamId,
    sortBy,
    sortOrder,
    page,
    pageSize: PAGE_SIZE,
  });

  const teamsQuery = useQuery({
    queryKey: ["teams", "project-filters", role, organization.id],
    queryFn: () =>
      teamService.listTeams(
        { pageSize: 50 },
        { role, organizationId: organization.id }
      ),
  });

  const statusMutation = useUpdateProjectStatus();

  const hasActiveFilters =
    search.trim().length > 0 ||
    status !== "all" ||
    priority !== "all" ||
    teamId !== "all";

  const resetFilters = () => {
    setSearch("");
    setStatus("all");
    setPriority("all");
    setTeamId("all");
    setSortBy("createdAt");
    setSortOrder("desc");
    setPage(1);
  };

  const handleConfirmStatus = async () => {
    if (!statusTransition) return;
    try {
      const updated = await statusMutation.mutateAsync({
        id: statusTransition.project.id,
        status: statusTransition.nextStatus,
      });
      showToast({
        title: `Project marked ${PROJECT_STATUS_LABELS[updated.status]}`,
        description: `${updated.key} · ${updated.name} updated (local mock state).`,
        variant: updated.status === "ARCHIVED" ? "warning" : "success",
      });
      setStatusTransition(null);
    } catch (error) {
      showToast({
        title: "Status update failed",
        description:
          error instanceof Error ? error.message : "Could not update project.",
        variant: "danger",
      });
      setStatusTransition(null);
    }
  };

  const items = projectsQuery.data?.items ?? [];

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: "Dashboard", href: "/dashboard" },
        { label: "Projects" },
      ]}
    >
      <div className="space-y-6">
        <PageHeader
          title="Projects"
          description={
            role === ROLES.SUPER_ADMIN
              ? "Read-only platform-wide visibility across organization projects."
              : role === ROLES.EMPLOYEE
                ? "Projects you are currently assigned to within your organization."
                : "Plan, track, and coordinate project delivery across your organization teams."
          }
          badge={
            <Badge
              variant={PROJECT_DATA_MODE === "mock" ? "warning" : "success"}
              dot
            >
              {PROJECT_DATA_MODE === "mock" ? "Mock data" : "Live data"}
            </Badge>
          }
          actions={
            canCreate ? (
              <Button
                variant="primary"
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={() => navigate("/projects/new")}
              >
                Create Project
              </Button>
            ) : undefined
          }
        />

        {!projectsQuery.isLoading && !projectsQuery.isError && (
          <ProjectStatsCards projects={items} />
        )}

        <ProjectFilters
          search={search}
          onSearchChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          status={status}
          onStatusChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
          priority={priority}
          onPriorityChange={(value) => {
            setPriority(value);
            setPage(1);
          }}
          teamId={teamId}
          onTeamChange={(value) => {
            setTeamId(value);
            setPage(1);
          }}
          teams={teamsQuery.data?.items ?? []}
          sortBy={sortBy}
          onSortByChange={(value) => {
            setSortBy(value);
            setPage(1);
          }}
          sortOrder={sortOrder}
          onSortOrderToggle={() => {
            setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
            setPage(1);
          }}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          onReset={resetFilters}
          hasActiveFilters={hasActiveFilters}
        />

        {projectsQuery.isError ? (
          <Card className="p-8 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-status-danger-bg text-status-danger-text">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-3 text-base font-semibold text-ink-primary">
              Failed to load projects
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              {projectsQuery.error instanceof Error
                ? projectsQuery.error.message
                : "An unexpected error occurred while fetching projects."}
            </p>
            <Button
              className="mt-4"
              variant="outline"
              leftIcon={<RefreshCw className="h-4 w-4" />}
              onClick={() => void projectsQuery.refetch()}
            >
              Retry
            </Button>
          </Card>
        ) : viewMode === "grid" && projectsQuery.isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <Card key={`proj-skel-${idx}`} className="p-5 space-y-3">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-2 w-full" />
              </Card>
            ))}
          </div>
        ) : !projectsQuery.isLoading && items.length === 0 ? (
          <ProjectEmptyState
            filtered={hasActiveFilters}
            canCreate={canCreate}
            onCreate={() => navigate("/projects/new")}
            onClearFilters={resetFilters}
          />
        ) : viewMode === "table" ? (
          <ProjectTable
            projects={items}
            loading={projectsQuery.isLoading}
            showOrganization={showOrganization}
            canEditProject={(proj) => canEditProject(proj, actor)}
            onRequestStatusChange={(project, nextStatus) =>
              setStatusTransition({ project, nextStatus })
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {items.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                showOrganization={showOrganization}
                canEdit={canEditProject(project, actor)}
              />
            ))}
          </div>
        )}

        {projectsQuery.data && projectsQuery.data.total > 0 && (
          <Pagination
            currentPage={projectsQuery.data.page}
            totalPages={projectsQuery.data.totalPages}
            totalItems={projectsQuery.data.total}
            pageSize={projectsQuery.data.pageSize}
            onPageChange={setPage}
          />
        )}
      </div>

      <ConfirmDialog
        open={Boolean(statusTransition)}
        onClose={() => setStatusTransition(null)}
        loading={statusMutation.isPending}
        variant={
          statusTransition?.nextStatus === "ARCHIVED" ? "danger" : "warning"
        }
        title={
          statusTransition
            ? `Change status to ${PROJECT_STATUS_LABELS[statusTransition.nextStatus]}?`
            : "Update project status?"
        }
        description={
          statusTransition
            ? statusTransition.nextStatus === "ARCHIVED"
              ? `Archive ${statusTransition.project.key} (${statusTransition.project.name})? Archived projects remain readable for audit visibility.`
              : `Update ${statusTransition.project.key} (${statusTransition.project.name}) from ${PROJECT_STATUS_LABELS[statusTransition.project.status]} to ${PROJECT_STATUS_LABELS[statusTransition.nextStatus]}?`
            : ""
        }
        confirmLabel={
          statusTransition
            ? `Mark ${PROJECT_STATUS_LABELS[statusTransition.nextStatus]}`
            : "Confirm"
        }
        onConfirm={() => void handleConfirmStatus()}
      />
    </DashboardLayout>
  );
}
