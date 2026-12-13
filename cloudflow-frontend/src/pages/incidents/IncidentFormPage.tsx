import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";

import { Button, Card, LoadingIndicator } from "@/components/common";
import { PageHeader } from "@/components/layout";
import { IncidentForm } from "@/components/incidents/IncidentForm";
import { useAuth } from "@/hooks/useAuth";
import {
  useCreateIncident,
  useIncidentActor,
  useIncidentDetails,
  useUpdateIncident,
} from "@/hooks/useIncidents";
import { useProjectsList } from "@/hooks/useProjects";
import { useTasksList } from "@/hooks/useTasks";
import { useToast } from "@/hooks/useToast";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { canCreateIncident, canEditIncident } from "@/mocks/incidentMock";
import type { IncidentFormValues } from "@/schemas/incident.schema";
import { teamService } from "@/services/team.service";
import { userService } from "@/services/user.service";

export function IncidentFormPage() {
  const { incidentId } = useParams();
  const [searchParams] = useSearchParams();
  const isEdit = Boolean(incidentId);
  const numericId = Number(incidentId);
  const navigate = useNavigate();
  const { role, organization } = useAuth();
  const actor = useIncidentActor();
  const { showToast } = useToast();

  const existingQuery = useIncidentDetails(isEdit ? numericId : 0);
  const createMutation = useCreateIncident();
  const updateMutation = useUpdateIncident(numericId);

  const targetOrgId = isEdit
    ? existingQuery.data?.organizationId ?? organization.id
    : organization.id;

  const usersQuery = useQuery({
    queryKey: ["users", "incident-form", targetOrgId, role],
    queryFn: () =>
      userService.listUsers(
        { organizationId: targetOrgId ?? "all", pageSize: 50 },
        { role, organizationId: targetOrgId }
      ),
    enabled: targetOrgId !== null,
  });

  const teamsQuery = useQuery({
    queryKey: ["teams", "incident-form", targetOrgId, role],
    queryFn: () =>
      teamService.listTeams(
        { organizationId: targetOrgId ?? "all", pageSize: 50 },
        { role, organizationId: targetOrgId }
      ),
    enabled: targetOrgId !== null,
  });

  const projectsQuery = useProjectsList({ pageSize: 50 });
  const tasksQuery = useTasksList({ pageSize: 100 });

  const orgProjects = (projectsQuery.data?.items ?? []).filter(
    (p) => targetOrgId === null || p.organizationId === targetOrgId
  );
  const orgTasks = (tasksQuery.data?.items ?? []).filter(
    (t) => targetOrgId === null || t.organizationId === targetOrgId
  );

  const paramProjectId = Number(searchParams.get("projectId"));
  const defaultProjectId =
    Number.isFinite(paramProjectId) &&
    orgProjects.some((p) => p.id === paramProjectId)
      ? paramProjectId
      : null;

  const forbiddenOnCreate = !isEdit && !canCreateIncident(actor);
  const forbiddenOnEdit =
    isEdit &&
    existingQuery.data &&
    !canEditIncident(existingQuery.data, actor);

  const handleSubmit = async (values: IncidentFormValues) => {
    if (isEdit) {
      const updated = await updateMutation.mutateAsync({
        title: values.title,
        description: values.description,
        severity: values.severity,
        priority: values.priority,
        category: values.category,
        assigneeId: values.assigneeId,
        teamId: values.teamId,
        projectId: values.projectId,
        relatedTaskId: values.relatedTaskId,
      });
      showToast({
        title: "Incident updated",
        description: `${updated.incidentNumber} saved (local mock state).`,
        variant: "success",
      });
      navigate(`/incidents/${updated.id}`);
      return;
    }

    const created = await createMutation.mutateAsync({
      title: values.title,
      description: values.description,
      severity: values.severity,
      priority: values.priority,
      category: values.category,
      assigneeId: values.assigneeId,
      teamId: values.teamId,
      projectId: values.projectId,
      relatedTaskId: values.relatedTaskId,
    });
    showToast({
      title: `Incident ${created.incidentNumber} reported`,
      description: `${created.title} logged (local mock state).`,
      variant: "success",
    });
    navigate(`/incidents/${created.id}`);
  };

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: "Incidents", href: "/incidents" },
        {
          label: isEdit
            ? existingQuery.data?.incidentNumber ?? "Edit Incident"
            : "Report Incident",
        },
      ]}
    >
      <div className="space-y-6">
        <PageHeader
          title={isEdit ? "Edit Incident" : "Report Incident"}
          description={
            isEdit
              ? "Update severity, priority, category, responder assignment, or linked resources."
              : "Log a new incident scoped to your organization's teams, projects, and tasks."
          }
          actions={
            <Button
              variant="outline"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              onClick={() =>
                navigate(isEdit ? `/incidents/${numericId}` : "/incidents")
              }
            >
              Back
            </Button>
          }
        />

        {isEdit && existingQuery.isLoading ? (
          <LoadingIndicator label="Loading incident..." fullHeight />
        ) : isEdit && (existingQuery.isError || !existingQuery.data) ? (
          <Card className="p-8 text-center">
            <h2 className="text-base font-semibold text-ink-primary">
              Incident not found
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              {existingQuery.error instanceof Error
                ? existingQuery.error.message
                : "Incident unavailable."}
            </p>
            <Button
              className="mt-4"
              variant="outline"
              onClick={() => navigate("/incidents")}
            >
              Back to Incidents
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
              {isEdit ? "edit this incident" : "report incidents"}.
            </p>
            <Button
              className="mt-4"
              variant="outline"
              onClick={() => navigate("/incidents")}
            >
              Return to Incidents
            </Button>
          </Card>
        ) : (
          <IncidentForm
            mode={isEdit ? "edit" : "create"}
            initialIncident={existingQuery.data}
            defaultProjectId={defaultProjectId}
            organizationUsers={usersQuery.data?.items ?? []}
            organizationTeams={teamsQuery.data?.items ?? []}
            organizationProjects={orgProjects}
            organizationTasks={orgTasks}
            submitting={createMutation.isPending || updateMutation.isPending}
            onSubmit={handleSubmit}
            onCancel={() =>
              navigate(isEdit ? `/incidents/${numericId}` : "/incidents")
            }
          />
        )}
      </div>
    </DashboardLayout>
  );
}

export const CreateIncidentPage = IncidentFormPage;
export const EditIncidentPage = IncidentFormPage;
