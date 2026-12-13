import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import { Button, Card, LoadingIndicator } from "@/components/common";
import { PageHeader } from "@/components/layout";
import { ProjectForm } from "@/components/projects/ProjectForm";
import { useAuth } from "@/hooks/useAuth";
import {
  useCreateProject,
  useProjectActor,
  useProjectDetails,
  useUpdateProject,
} from "@/hooks/useProjects";
import { useToast } from "@/hooks/useToast";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { canCreateProject, canEditProject } from "@/mocks/projectMock";
import type { ProjectFormValues } from "@/schemas/project.schema";
import { teamService } from "@/services/team.service";
import { userService } from "@/services/user.service";

export function ProjectFormPage() {
  const { projectId } = useParams();
  const isEdit = Boolean(projectId);
  const numericId = Number(projectId);
  const navigate = useNavigate();
  const { role, organization } = useAuth();
  const actor = useProjectActor();
  const { showToast } = useToast();

  const existingQuery = useProjectDetails(isEdit ? numericId : 0);
  const createMutation = useCreateProject();
  const updateMutation = useUpdateProject(numericId);

  const targetOrgId = isEdit
    ? existingQuery.data?.organizationId ?? organization.id
    : organization.id;

  const usersQuery = useQuery({
    queryKey: ["users", "project-form", targetOrgId, role],
    queryFn: () =>
      userService.listUsers(
        { organizationId: targetOrgId ?? "all", pageSize: 50 },
        { role, organizationId: targetOrgId }
      ),
    enabled: targetOrgId !== null,
  });

  const teamsQuery = useQuery({
    queryKey: ["teams", "project-form", targetOrgId, role],
    queryFn: () =>
      teamService.listTeams(
        { organizationId: targetOrgId ?? "all", pageSize: 50 },
        { role, organizationId: targetOrgId }
      ),
    enabled: targetOrgId !== null,
  });

  const handleSubmit = async (values: ProjectFormValues) => {
    if (isEdit) {
      const updated = await updateMutation.mutateAsync({
        name: values.name,
        description: values.description,
        ownerId: values.ownerId,
        teamId: values.teamId,
        priority: values.priority,
        status: values.status,
        startDate: values.startDate,
        dueDate: values.dueDate,
      });
      showToast({
        title: "Project updated",
        description: `${updated.key} · ${updated.name} saved (local mock state).`,
        variant: "success",
      });
      navigate(`/projects/${updated.id}`);
      return;
    }

    if (organization.id === null) {
      showToast({
        title: "Organization context required",
        description: "Cannot create a project without an active organization.",
        variant: "danger",
      });
      return;
    }

    const created = await createMutation.mutateAsync({
      name: values.name,
      key: values.key,
      description: values.description,
      organizationId: organization.id,
      ownerId: values.ownerId,
      teamId: values.teamId,
      priority: values.priority,
      status: values.status,
      startDate: values.startDate,
      dueDate: values.dueDate,
    });
    showToast({
      title: "Project created",
      description: `${created.key} · ${created.name} created (local mock state).`,
      variant: "success",
    });
    navigate(`/projects/${created.id}`);
  };

  const forbiddenOnCreate = !isEdit && !canCreateProject(role);
  const forbiddenOnEdit =
    isEdit &&
    existingQuery.data &&
    !canEditProject(existingQuery.data, actor);

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: "Projects", href: "/projects" },
        {
          label: isEdit
            ? existingQuery.data?.key ?? "Edit Project"
            : "New Project",
        },
      ]}
    >
      <div className="space-y-6">
        <PageHeader
          title={isEdit ? "Edit Project" : "Create Project"}
          description={
            isEdit
              ? "Update project ownership, assigned team, priority, dates, or delivery status."
              : "Initialize a new organization project with a unique key, owner, and team assignment."
          }
          actions={
            <Button
              variant="outline"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              onClick={() =>
                navigate(isEdit ? `/projects/${numericId}` : "/projects")
              }
            >
              Back
            </Button>
          }
        />

        {isEdit && existingQuery.isLoading ? (
          <LoadingIndicator label="Loading project..." fullHeight />
        ) : isEdit && (existingQuery.isError || !existingQuery.data) ? (
          <Card className="p-8 text-center">
            <h2 className="text-base font-semibold text-ink-primary">
              Project not found
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              {existingQuery.error instanceof Error
                ? existingQuery.error.message
                : "This project is unavailable or outside your organization scope."}
            </p>
            <Button
              className="mt-4"
              variant="outline"
              onClick={() => navigate("/projects")}
            >
              Back to Projects
            </Button>
          </Card>
        ) : forbiddenOnCreate || forbiddenOnEdit ? (
          <Card className="p-8 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-status-danger-bg text-status-danger-text">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-3 text-base font-semibold text-ink-primary">
              HTTP 403 · Access Denied
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              You do not have permission to{" "}
              {isEdit ? "edit this project" : "create projects"}.
            </p>
            <Button
              className="mt-4"
              variant="outline"
              onClick={() => navigate("/projects")}
            >
              Return to Projects
            </Button>
          </Card>
        ) : (
          <ProjectForm
            mode={isEdit ? "edit" : "create"}
            initialProject={existingQuery.data}
            organizationUsers={usersQuery.data?.items ?? []}
            organizationTeams={teamsQuery.data?.items ?? []}
            submitting={createMutation.isPending || updateMutation.isPending}
            onSubmit={handleSubmit}
            onCancel={() =>
              navigate(isEdit ? `/projects/${numericId}` : "/projects")
            }
          />
        )}
      </div>
    </DashboardLayout>
  );
}
