import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  Archive,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  CheckSquare,
  ExternalLink,
  FolderKanban,
  GitBranch,
  Kanban,
  PauseCircle,
  Pencil,
  Plus,
  ShieldAlert,
  Timer,
  Users,
} from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  EmptyState,
  LoadingIndicator,
  Select,
} from "@/components/common";
import { PageHeader } from "@/components/layout";
import { EntityAuditTimeline } from "@/components/audit/EntityAuditTimeline";
import { EntityAttachmentsSection } from "@/components/files/EntityAttachmentsSection";
import { IncidentTable } from "@/components/incidents/IncidentTable";
import { ProjectActivityTimeline } from "@/components/projects/ProjectActivityTimeline";
import { ProjectMembers } from "@/components/projects/ProjectMembers";
import { ProjectPriorityBadge } from "@/components/projects/ProjectPriorityBadge";
import { ProjectProgress } from "@/components/projects/ProjectProgress";
import { ProjectStatusBadge } from "@/components/projects/ProjectStatusBadge";
import { TaskTable } from "@/components/tasks/TaskTable";
import { useAuth } from "@/hooks/useAuth";
import { useIncidentActor, useIncidentsList } from "@/hooks/useIncidents";
import {
  useAddProjectMember,
  useProjectActor,
  useProjectDetails,
  useRemoveProjectMember,
  useUpdateProjectStatus,
} from "@/hooks/useProjects";
import {
  useDeleteTask,
  useTaskActor,
  useTasksList,
} from "@/hooks/useTasks";
import {
  useAssignProjectWorkflow,
  useEffectiveProjectWorkflow,
  useWorkflowActor,
  useWorkflowsList,
} from "@/hooks/useWorkflows";
import {
  useAssignProjectSlaPolicy,
  useEffectiveProjectSlaPolicy,
  useSlaActor,
  useSlaPolicies,
} from "@/hooks/useSla";
import { useToast } from "@/hooks/useToast";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import {
  canAssignIncident,
  canCreateIncident,
  canEditIncident,
} from "@/mocks/incidentMock";
import {
  canEditProject,
  canManageProjectMembers,
} from "@/mocks/projectMock";
import { canAssignProjectSlaPolicy } from "@/mocks/slaMock";
import {
  canCreateTask,
  canDeleteTask,
  canEditTask,
} from "@/mocks/taskMock";
import { canAssignWorkflowToProject } from "@/mocks/workflowMock";
import { PROJECT_DATA_MODE } from "@/services/project.service";
import { userService } from "@/services/user.service";
import {
  PROJECT_STATUS_LABELS,
  type ProjectStatus,
} from "@/types/project.types";
import { cn } from "@/utils/cn";

type DetailTab =
  | "overview"
  | "tasks"
  | "members"
  | "activity"
  | "incidents"
  | "attachments";

const TAB_ITEMS: Array<{ id: DetailTab; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "tasks", label: "Tasks" },
  { id: "members", label: "Members" },
  { id: "activity", label: "Activity" },
  { id: "incidents", label: "Incidents" },
  { id: "attachments", label: "Attachments" },
];

export function ProjectDetailsPage() {
  const { projectId } = useParams();
  const numericId = Number(projectId);
  const navigate = useNavigate();
  const { role } = useAuth();
  const actor = useProjectActor();
  const taskActor = useTaskActor();
  const workflowActor = useWorkflowActor();
  const slaActor = useSlaActor();
  const incidentActor = useIncidentActor();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<DetailTab>("overview");
  const [confirmStatus, setConfirmStatus] = useState<ProjectStatus | null>(
    null
  );

  const projectQuery = useProjectDetails(numericId);
  const project = projectQuery.data;

  const projectTasksQuery = useTasksList({
    projectId: numericId,
    pageSize: 50,
  });
  const projectIncidentsQuery = useIncidentsList({
    projectId: numericId,
    pageSize: 50,
  });
  const deleteTaskMutation = useDeleteTask();
  const effectiveWorkflowQuery = useEffectiveProjectWorkflow(numericId);
  const orgWorkflowsQuery = useWorkflowsList({
    status: "active",
    organizationId: project?.organizationId ?? "all",
    pageSize: 50,
  });
  const assignWorkflowMutation = useAssignProjectWorkflow();

  const effectiveSlaQuery = useEffectiveProjectSlaPolicy(numericId);
  const orgSlaPoliciesQuery = useSlaPolicies({
    status: "ACTIVE",
    pageSize: 50,
  });
  const assignSlaMutation = useAssignProjectSlaPolicy();

  const usersQuery = useQuery({
    queryKey: ["users", "project-members", project?.organizationId, role],
    queryFn: () =>
      userService.listUsers(
        { organizationId: project?.organizationId ?? "all", pageSize: 50 },
        { role, organizationId: project?.organizationId ?? null }
      ),
    enabled: Boolean(project),
  });

  const statusMutation = useUpdateProjectStatus(numericId);
  const addMemberMutation = useAddProjectMember(numericId);
  const removeMemberMutation = useRemoveProjectMember(numericId);

  const editable = project ? canEditProject(project, actor) : false;
  const canManageMembers = project
    ? canManageProjectMembers(project, actor)
    : false;

  const projectTasks = projectTasksQuery.data?.items ?? [];
  const todayIso = new Date().toISOString().slice(0, 10);
  const liveTaskStats = project
    ? {
        totalTasks:
          projectTasksQuery.data !== undefined
            ? projectTasks.length
            : project.stats.totalTasks,
        completedTasks:
          projectTasksQuery.data !== undefined
            ? projectTasks.filter((t) => t.status === "DONE").length
            : project.stats.completedTasks,
        inProgressTasks:
          projectTasksQuery.data !== undefined
            ? projectTasks.filter(
                (t) =>
                  t.status === "IN_PROGRESS" ||
                  t.status === "IN_REVIEW" ||
                  t.status === "BLOCKED"
              ).length
            : project.stats.inProgressTasks,
        overdueTasks:
          projectTasksQuery.data !== undefined
            ? projectTasks.filter(
                (t) =>
                  t.status !== "DONE" &&
                  t.status !== "CANCELLED" &&
                  t.dueDate < todayIso
              ).length
            : project.stats.overdueTasks,
      }
    : null;

  const projectIncidents = projectIncidentsQuery.data?.items ?? [];
  const liveIncidentStats = project
    ? {
        openIncidents:
          projectIncidentsQuery.data !== undefined
            ? projectIncidents.filter(
                (i) => i.status !== "RESOLVED" && i.status !== "CLOSED"
              ).length
            : project.stats.openIncidents,
        criticalIncidents:
          projectIncidentsQuery.data !== undefined
            ? projectIncidents.filter(
                (i) =>
                  i.severity === "SEV1" &&
                  i.status !== "RESOLVED" &&
                  i.status !== "CLOSED"
              ).length
            : project.stats.criticalIncidents,
        resolvedIncidents:
          projectIncidentsQuery.data !== undefined
            ? projectIncidents.filter(
                (i) => i.status === "RESOLVED" || i.status === "CLOSED"
              ).length
            : project.stats.resolvedIncidents,
      }
    : null;

  const handleStatusConfirm = async () => {
    if (!project || !confirmStatus) return;
    try {
      const updated = await statusMutation.mutateAsync({
        id: project.id,
        status: confirmStatus,
      });
      showToast({
        title: `Project marked ${PROJECT_STATUS_LABELS[updated.status]}`,
        description: `${updated.key} status updated (local mock state).`,
        variant: updated.status === "ARCHIVED" ? "warning" : "success",
      });
      setConfirmStatus(null);
    } catch (error) {
      showToast({
        title: "Status update failed",
        description:
          error instanceof Error ? error.message : "Could not update status.",
        variant: "danger",
      });
      setConfirmStatus(null);
    }
  };

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: "Projects", href: "/projects" },
        { label: project ? `${project.key} · ${project.name}` : "Project Details" },
      ]}
    >
      {projectQuery.isLoading ? (
        <LoadingIndicator label="Loading project details..." fullHeight />
      ) : projectQuery.isError || !project ? (
        <Card className="p-8 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-status-danger-bg text-status-danger-text">
            <FolderKanban className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-3 text-base font-semibold text-ink-primary">
            Project unavailable
          </h2>
          <p className="mt-1 text-sm text-ink-secondary">
            {projectQuery.error instanceof Error
              ? projectQuery.error.message
              : "Project not found or outside your authorized workspace."}
          </p>
          <Button
            className="mt-4"
            variant="outline"
            onClick={() => navigate("/projects")}
          >
            Back to Projects
          </Button>
        </Card>
      ) : (
        <div className="space-y-6">
          <PageHeader
            title={project.name}
            description={`${project.key} · ${project.organizationName} · Assigned to ${project.teamName}`}
            badge={
              <div className="flex flex-wrap items-center gap-2">
                <ProjectStatusBadge status={project.status} size="md" />
                <ProjectPriorityBadge priority={project.priority} size="md" />
                <Badge
                  variant={PROJECT_DATA_MODE === "mock" ? "warning" : "success"}
                  dot
                >
                  {PROJECT_DATA_MODE === "mock" ? "Mock data" : "Live data"}
                </Badge>
              </div>
            }
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  leftIcon={<ArrowLeft className="h-4 w-4" />}
                  onClick={() => navigate("/projects")}
                >
                  All Projects
                </Button>
                {editable && (
                  <>
                    <Button
                      variant="outline"
                      leftIcon={<Pencil className="h-4 w-4" />}
                      onClick={() => navigate(`/projects/${project.id}/edit`)}
                    >
                      Edit Project
                    </Button>
                    {project.status !== "ON_HOLD" &&
                      project.status !== "ARCHIVED" && (
                        <Button
                          variant="outline"
                          leftIcon={<PauseCircle className="h-4 w-4" />}
                          onClick={() => setConfirmStatus("ON_HOLD")}
                        >
                          Put On Hold
                        </Button>
                      )}
                    {project.status !== "ARCHIVED" ? (
                      <Button
                        variant="danger"
                        leftIcon={<Archive className="h-4 w-4" />}
                        onClick={() => setConfirmStatus("ARCHIVED")}
                      >
                        Archive
                      </Button>
                    ) : (
                      <Button
                        variant="primary"
                        leftIcon={<CheckCircle2 className="h-4 w-4" />}
                        onClick={() => setConfirmStatus("ACTIVE")}
                      >
                        Reactivate
                      </Button>
                    )}
                  </>
                )}
              </div>
            }
          />

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                Project Owner
              </p>
              <div className="mt-2 flex items-center gap-2.5">
                <Avatar name={project.ownerName} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink-primary">
                    {project.ownerName}
                  </p>
                  <p className="truncate text-xs text-ink-muted">
                    {project.ownerEmail}
                  </p>
                </div>
              </div>
            </Card>

            <Card className="p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                Assigned Team
              </p>
              <p className="mt-2 text-sm font-semibold text-ink-primary">
                {project.teamName}
              </p>
              <p className="mt-0.5 text-xs text-ink-muted">
                {project.organizationName}
              </p>
            </Card>

            <Card className="p-4">
              <p className="flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-ink-muted">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                Delivery Window
              </p>
              <p className="mt-2 text-sm font-semibold tabular-nums text-ink-primary">
                {project.startDate} → {project.dueDate}
              </p>
              <p className="mt-0.5 text-xs tabular-nums text-ink-muted">
                Created {project.createdAt}
              </p>
            </Card>

            <Card className="p-4">
              <ProjectProgress
                value={project.completionPercentage}
                label="Completion Progress"
              />
              <p className="mt-2 text-xs tabular-nums text-ink-muted">
                {liveTaskStats?.completedTasks ?? project.stats.completedTasks}/
                {liveTaskStats?.totalTasks ?? project.stats.totalTasks} tasks
                done · {project.members.length} members
              </p>
            </Card>
          </div>

          <div
            role="tablist"
            aria-label="Project detail sections"
            className="flex flex-wrap gap-2 border-b border-surface-border pb-2"
          >
            {TAB_ITEMS.map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                    selected
                      ? "bg-brand-50 text-brand-700 border border-brand-200"
                      : "text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary"
                  )}
                >
                  {tab.label}
                  {tab.id === "members" && (
                    <span className="ml-1.5 rounded-full bg-surface-subtle px-1.5 py-0.5 text-2xs tabular-nums">
                      {project.members.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {activeTab === "overview" && (
            <div className="grid gap-6 lg:grid-cols-3">
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle>Project Overview</CardTitle>
                  <CardDescription>
                    Key objectives, scope, and operational telemetry for{" "}
                    {project.key}.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <p className="text-sm leading-relaxed text-ink-secondary">
                    {project.description}
                  </p>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-lg border border-surface-border bg-surface-subtle/50 p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                          Task Summary
                        </span>
                        <CheckSquare
                          className="h-4 w-4 text-brand-500"
                          aria-hidden="true"
                        />
                      </div>
                      <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <dt className="text-ink-muted">Total</dt>
                          <dd className="text-base font-bold tabular-nums text-ink-primary">
                            {liveTaskStats?.totalTasks ?? project.stats.totalTasks}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-ink-muted">Completed</dt>
                          <dd className="text-base font-bold tabular-nums text-status-success-text">
                            {liveTaskStats?.completedTasks ??
                              project.stats.completedTasks}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-ink-muted">In Progress</dt>
                          <dd className="text-base font-bold tabular-nums text-ink-primary">
                            {liveTaskStats?.inProgressTasks ??
                              project.stats.inProgressTasks}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-ink-muted">Overdue</dt>
                          <dd className="text-base font-bold tabular-nums text-status-danger-text">
                            {liveTaskStats?.overdueTasks ??
                              project.stats.overdueTasks}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <div className="rounded-lg border border-surface-border bg-surface-subtle/50 p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                          Incident Summary
                        </span>
                        <ShieldAlert
                          className="h-4 w-4 text-status-danger-text"
                          aria-hidden="true"
                        />
                      </div>
                      <dl className="mt-3 grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <dt className="text-ink-muted">Open</dt>
                          <dd className="text-base font-bold tabular-nums text-status-danger-text">
                            {liveIncidentStats?.openIncidents ?? 0}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-ink-muted">Critical</dt>
                          <dd className="text-base font-bold tabular-nums text-status-warning-text">
                            {liveIncidentStats?.criticalIncidents ?? 0}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-ink-muted">Resolved</dt>
                          <dd className="text-base font-bold tabular-nums text-status-success-text">
                            {liveIncidentStats?.resolvedIncidents ?? 0}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-sm">
                      <Users className="h-4 w-4 text-brand-500" />
                      Assigned Roster
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {project.members.slice(0, 4).map((m) => (
                      <div
                        key={m.userId}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Avatar name={m.fullName} size="xs" />
                          <span className="truncate font-medium text-ink-primary">
                            {m.fullName}
                          </span>
                        </div>
                        <Badge variant="neutral" size="sm">
                          {m.projectRole}
                        </Badge>
                      </div>
                    ))}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full"
                      onClick={() => setActiveTab("members")}
                    >
                      Manage all members
                    </Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-sm">
                      <GitBranch className="h-4 w-4 text-brand-500" />
                      Assigned Workflow
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 text-xs">
                    {effectiveWorkflowQuery.data ? (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-ink-primary">
                            {effectiveWorkflowQuery.data.workflow.name}
                          </span>
                          <Badge
                            variant={
                              effectiveWorkflowQuery.data.source === "project"
                                ? "brand"
                                : "neutral"
                            }
                            size="sm"
                          >
                            {effectiveWorkflowQuery.data.source === "project"
                              ? "Project Override"
                              : "Org Default"}
                          </Badge>
                        </div>
                        <p className="text-ink-secondary">
                          {effectiveWorkflowQuery.data.workflow.stages.length}{" "}
                          stages ·{" "}
                          {
                            effectiveWorkflowQuery.data.workflow.transitions
                              .length
                          }{" "}
                          transitions (v
                          {effectiveWorkflowQuery.data.workflow.version})
                        </p>
                        {canAssignWorkflowToProject(project, workflowActor) && (
                          <Select
                            aria-label="Project workflow assignment"
                            value={
                              project.workflowId ? String(project.workflowId) : ""
                            }
                            disabled={assignWorkflowMutation.isPending}
                            options={[
                              {
                                value: "",
                                label: "Use organization default workflow",
                              },
                              ...(orgWorkflowsQuery.data?.items ?? [])
                                .filter(
                                  (wf) =>
                                    wf.organizationId ===
                                      project.organizationId && wf.isActive
                                )
                                .map((wf) => ({
                                  value: String(wf.id),
                                  label: `${wf.name} (v${wf.version})`,
                                })),
                            ]}
                            onChange={(e) => {
                              const raw = e.target.value;
                              const nextWorkflowId = raw ? Number(raw) : null;
                              void assignWorkflowMutation
                                .mutateAsync({
                                  projectId: project.id,
                                  workflowId: nextWorkflowId,
                                })
                                .then((res) => {
                                  showToast({
                                    title: "Project workflow updated",
                                    description: `${project.key} now uses "${res.workflow.name}" (existing task statuses preserved).`,
                                    variant: "success",
                                  });
                                })
                                .catch((err) => {
                                  showToast({
                                    title: "Workflow assignment failed",
                                    description:
                                      err instanceof Error
                                        ? err.message
                                        : "Could not assign workflow.",
                                    variant: "danger",
                                  });
                                });
                            }}
                          />
                        )}
                      </>
                    ) : (
                      <p className="text-ink-muted">
                        Resolving organization workflow...
                      </p>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-sm">
                      <Timer className="h-4 w-4 text-brand-500" />
                      Assigned SLA Policy
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 text-xs">
                    {effectiveSlaQuery.data ? (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          {effectiveSlaQuery.data.policy ? (
                            <Link
                              to={`/sla/${effectiveSlaQuery.data.policy.id}`}
                              className="font-semibold text-brand-600 hover:underline"
                            >
                              {effectiveSlaQuery.data.policy.name}
                            </Link>
                          ) : (
                            <span className="font-semibold text-ink-primary">
                              Default Fallback Targets
                            </span>
                          )}
                          <Badge
                            variant={
                              effectiveSlaQuery.data.source === "project"
                                ? "brand"
                                : "neutral"
                            }
                            size="sm"
                          >
                            {effectiveSlaQuery.data.source === "project"
                              ? "Project SLA Override"
                              : effectiveSlaQuery.data.source === "org_default"
                                ? "Org Default"
                                : "Fallback"}
                          </Badge>
                        </div>
                        {effectiveSlaQuery.data.policy && (
                          <p className="text-ink-secondary">
                            {effectiveSlaQuery.data.policy.businessHours.is24x7
                              ? "24/7 UTC coverage"
                              : `${effectiveSlaQuery.data.policy.businessHours.startTime}–${effectiveSlaQuery.data.policy.businessHours.endTime} ${effectiveSlaQuery.data.policy.businessHours.timezone}`}
                          </p>
                        )}
                        {canAssignProjectSlaPolicy(project, slaActor) && (
                          <Select
                            aria-label="Project SLA policy assignment"
                            value={
                              project.slaPolicyId
                                ? String(project.slaPolicyId)
                                : ""
                            }
                            disabled={assignSlaMutation.isPending}
                            options={[
                              {
                                value: "",
                                label: "Use organization default SLA policy",
                              },
                              ...(orgSlaPoliciesQuery.data?.items ?? [])
                                .filter(
                                  (p) =>
                                    p.organizationId ===
                                      project.organizationId &&
                                    p.status === "ACTIVE"
                                )
                                .map((p) => ({
                                  value: String(p.id),
                                  label: p.name,
                                })),
                            ]}
                            onChange={(e) => {
                              const raw = e.target.value;
                              const nextPolicyId = raw ? Number(raw) : null;
                              void assignSlaMutation
                                .mutateAsync({
                                  projectId: project.id,
                                  slaPolicyId: nextPolicyId,
                                })
                                .then((res) => {
                                  showToast({
                                    title: "Project SLA policy updated",
                                    description: `${project.key} now resolves to "${res.policy?.name ?? "Default Fallback"}" (existing incident statuses unchanged).`,
                                    variant: "success",
                                  });
                                })
                                .catch((err) => {
                                  showToast({
                                    title: "SLA policy assignment failed",
                                    description:
                                      err instanceof Error
                                        ? err.message
                                        : "Could not assign SLA policy.",
                                    variant: "danger",
                                  });
                                });
                            }}
                          />
                        )}
                      </>
                    ) : (
                      <p className="text-ink-muted">
                        Resolving organization SLA policy...
                      </p>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-sm">
                      <Activity className="h-4 w-4 text-brand-500" />
                      Latest Activity
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 text-xs">
                    {project.activities.slice(0, 3).map((act) => (
                      <div key={act.id} className="space-y-0.5">
                        <p className="font-medium text-ink-primary">
                          {act.action}
                        </p>
                        <p className="text-ink-secondary">{act.detail}</p>
                        <p className="text-2xs text-ink-muted">
                          {act.actorName} · {act.timestamp}
                        </p>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {activeTab === "tasks" && (
            <Card>
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle>Project Tasks · {project.key}</CardTitle>
                  <CardDescription>
                    {liveTaskStats?.completedTasks ?? 0} of{" "}
                    {liveTaskStats?.totalTasks ?? 0} tasks completed in local
                    mock store.
                  </CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Kanban className="h-4 w-4" />}
                    onClick={() =>
                      navigate(`/tasks/board?projectId=${project.id}`)
                    }
                  >
                    Kanban Board
                  </Button>
                  {canCreateTask(taskActor) && editable && (
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<Plus className="h-4 w-4" />}
                      onClick={() =>
                        navigate(`/tasks/new?projectId=${project.id}`)
                      }
                    >
                      New Task
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <TaskTable
                  tasks={projectTasks}
                  loading={projectTasksQuery.isLoading}
                  canEditTask={(task) => canEditTask(task, taskActor)}
                  canDeleteTask={(task) => canDeleteTask(task, taskActor)}
                  onRequestDelete={(task) => {
                    void deleteTaskMutation.mutateAsync(task.id).then(() =>
                      showToast({
                        title: "Task deleted",
                        description: `${task.key} removed from local mock state.`,
                        variant: "info",
                      })
                    );
                  }}
                />
              </CardContent>
            </Card>
          )}

          {activeTab === "members" && (
            <ProjectMembers
              project={project}
              organizationUsers={usersQuery.data?.items ?? []}
              canManage={canManageMembers}
              addingMember={addMemberMutation.isPending}
              removingMember={removeMemberMutation.isPending}
              onAddMember={async (payload) => {
                const updated = await addMemberMutation.mutateAsync(payload);
                showToast({
                  title: "Project member added",
                  description: `${updated.key} roster updated (${updated.members.length} members, local mock state).`,
                  variant: "success",
                });
              }}
              onRemoveMember={async (userId) => {
                const updated =
                  await removeMemberMutation.mutateAsync(userId);
                showToast({
                  title: "Project member removed",
                  description: `${updated.key} roster updated (local mock state).`,
                  variant: "info",
                });
              }}
            />
          )}

          {activeTab === "activity" && (
            <div className="space-y-6">
              <ProjectActivityTimeline
                activities={project.activities}
                projectKey={project.key}
              />
              <EntityAuditTimeline
                entityType="PROJECT"
                entityId={project.id}
                title={`Audit Trail · ${project.key}`}
                description="Role-scoped configuration, status, and membership audit events for this project."
              />
            </div>
          )}

          {activeTab === "incidents" && (
            <Card>
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle>Project Incidents · {project.key}</CardTitle>
                  <CardDescription>
                    {liveIncidentStats?.openIncidents ?? 0} open (
                    {liveIncidentStats?.criticalIncidents ?? 0} critical),{" "}
                    {liveIncidentStats?.resolvedIncidents ?? 0} resolved in
                    local mock store.
                  </CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link to="/incidents">
                    <Button
                      variant="outline"
                      size="sm"
                      rightIcon={<ExternalLink className="h-3.5 w-3.5" />}
                    >
                      All Incidents
                    </Button>
                  </Link>
                  {canCreateIncident(incidentActor) && (
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<Plus className="h-4 w-4" />}
                      onClick={() =>
                        navigate(`/incidents/new?projectId=${project.id}`)
                      }
                    >
                      Report Incident
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {projectIncidents.length === 0 &&
                !projectIncidentsQuery.isLoading ? (
                  <EmptyState
                    icon={<ShieldAlert className="h-6 w-6" />}
                    title="No incidents linked to this project"
                    description={`All operational telemetry for ${project.key} is currently nominal in the local mock store.`}
                    secondaryAction={
                      canCreateIncident(incidentActor) ? (
                        <Button
                          variant="outline"
                          onClick={() =>
                            navigate(`/incidents/new?projectId=${project.id}`)
                          }
                        >
                          Report Incident
                        </Button>
                      ) : undefined
                    }
                  />
                ) : (
                  <IncidentTable
                    incidents={projectIncidents}
                    loading={projectIncidentsQuery.isLoading}
                    canEditIncident={(inc) =>
                      canEditIncident(inc, incidentActor)
                    }
                    canAssignIncident={(inc) =>
                      canAssignIncident(inc, incidentActor)
                    }
                    onRequestAssign={(inc) =>
                      navigate(`/incidents/${inc.id}`)
                    }
                  />
                )}
              </CardContent>
            </Card>
          )}

          {activeTab === "attachments" && (
            <EntityAttachmentsSection
              entityType="PROJECT"
              entityId={project.id}
              entityLabel={project.key}
            />
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmStatus)}
        onClose={() => setConfirmStatus(null)}
        loading={statusMutation.isPending}
        variant={confirmStatus === "ARCHIVED" ? "danger" : "warning"}
        title={
          confirmStatus
            ? `Mark project as ${PROJECT_STATUS_LABELS[confirmStatus]}?`
            : "Confirm status change"
        }
        description={
          project && confirmStatus
            ? `Transition ${project.key} (${project.name}) from ${PROJECT_STATUS_LABELS[project.status]} to ${PROJECT_STATUS_LABELS[confirmStatus]}?`
            : ""
        }
        confirmLabel={
          confirmStatus
            ? `Mark ${PROJECT_STATUS_LABELS[confirmStatus]}`
            : "Confirm"
        }
        onConfirm={() => void handleStatusConfirm()}
      />
    </DashboardLayout>
  );
}
