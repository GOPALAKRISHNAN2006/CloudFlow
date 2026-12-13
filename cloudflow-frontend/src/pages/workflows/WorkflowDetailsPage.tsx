import {
  ArrowLeft,
  Clock,
  FolderKanban,
  GitBranch,
  Pencil,
  Power,
  Star,
} from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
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
} from "@/components/common";
import { PageHeader } from "@/components/layout";
import { ProjectStatusBadge } from "@/components/projects/ProjectStatusBadge";
import { WorkflowPreview } from "@/components/workflows/WorkflowPreview";
import { WorkflowStageList } from "@/components/workflows/WorkflowStageList";
import { WorkflowStatusBadge } from "@/components/workflows/WorkflowStatusBadge";
import { WorkflowTransitionList } from "@/components/workflows/WorkflowTransitionList";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import {
  useSetDefaultWorkflow,
  useSetWorkflowActive,
  useWorkflowDetails,
} from "@/hooks/useWorkflows";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import {
  canManageWorkflows,
  getProjectsUsingWorkflow,
} from "@/mocks/workflowMock";
import { WORKFLOW_DATA_MODE } from "@/services/workflow.service";

export function WorkflowDetailsPage() {
  const { workflowId } = useParams();
  const numericId = Number(workflowId);
  const navigate = useNavigate();
  const { role } = useAuth();
  const { showToast } = useToast();

  const [confirmToggle, setConfirmToggle] = useState(false);
  const [confirmDefault, setConfirmDefault] = useState(false);

  const workflowQuery = useWorkflowDetails(numericId);
  const workflow = workflowQuery.data;
  const setActiveMutation = useSetWorkflowActive();
  const setDefaultMutation = useSetDefaultWorkflow();

  const canManage = canManageWorkflows(role);
  const projectsUsing = workflow ? getProjectsUsingWorkflow(workflow.id) : [];

  const handleToggleConfirm = async () => {
    if (!workflow) return;
    try {
      const updated = await setActiveMutation.mutateAsync({
        id: workflow.id,
        isActive: !workflow.isActive,
      });
      showToast({
        title: `Workflow ${updated.isActive ? "activated" : "deactivated"}`,
        description: `${updated.name} updated (local mock state).`,
        variant: updated.isActive ? "success" : "warning",
      });
      setConfirmToggle(false);
    } catch (error) {
      showToast({
        title: "Cannot change workflow status",
        description:
          error instanceof Error ? error.message : "Operation blocked.",
        variant: "danger",
      });
      setConfirmToggle(false);
    }
  };

  const handleDefaultConfirm = async () => {
    if (!workflow) return;
    try {
      const updated = await setDefaultMutation.mutateAsync(workflow.id);
      showToast({
        title: "Default workflow updated",
        description: `${updated.name} is now organization default.`,
        variant: "success",
      });
      setConfirmDefault(false);
    } catch (error) {
      showToast({
        title: "Cannot set default workflow",
        description:
          error instanceof Error ? error.message : "Operation blocked.",
        variant: "danger",
      });
      setConfirmDefault(false);
    }
  };

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: "Workflows", href: "/workflows" },
        { label: workflow ? workflow.name : "Workflow Details" },
      ]}
    >
      {workflowQuery.isLoading ? (
        <LoadingIndicator label="Loading workflow details..." fullHeight />
      ) : workflowQuery.isError || !workflow ? (
        <Card className="p-8 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-status-danger-bg text-status-danger-text">
            <GitBranch className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-3 text-base font-semibold text-ink-primary">
            Workflow unavailable
          </h2>
          <p className="mt-1 text-sm text-ink-secondary">
            {workflowQuery.error instanceof Error
              ? workflowQuery.error.message
              : "Workflow not found or outside your organization scope."}
          </p>
          <Button
            className="mt-4"
            variant="outline"
            onClick={() => navigate("/workflows")}
          >
            Back to Workflows
          </Button>
        </Card>
      ) : (
        <div className="space-y-6">
          <PageHeader
            title={workflow.name}
            description={`${workflow.organizationName} · Version ${workflow.version} · Created by ${workflow.createdBy} on ${workflow.createdAt}`}
            badge={
              <div className="flex flex-wrap items-center gap-2">
                <WorkflowStatusBadge
                  isActive={workflow.isActive}
                  isDefault={workflow.isDefault}
                />
                <Badge
                  variant={WORKFLOW_DATA_MODE === "mock" ? "warning" : "success"}
                  dot
                >
                  {WORKFLOW_DATA_MODE === "mock" ? "Mock data" : "Live data"}
                </Badge>
              </div>
            }
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  leftIcon={<ArrowLeft className="h-4 w-4" />}
                  onClick={() => navigate("/workflows")}
                >
                  All Workflows
                </Button>
                {canManage && (
                  <>
                    <Button
                      variant="outline"
                      leftIcon={<Pencil className="h-4 w-4" />}
                      onClick={() => navigate(`/workflows/${workflow.id}/edit`)}
                    >
                      Edit Workflow
                    </Button>
                    {workflow.isActive && !workflow.isDefault && (
                      <Button
                        variant="outline"
                        leftIcon={<Star className="h-4 w-4" />}
                        onClick={() => setConfirmDefault(true)}
                      >
                        Set as Default
                      </Button>
                    )}
                    <Button
                      variant={workflow.isActive ? "danger" : "primary"}
                      leftIcon={<Power className="h-4 w-4" />}
                      onClick={() => setConfirmToggle(true)}
                    >
                      {workflow.isActive ? "Deactivate" : "Activate"}
                    </Button>
                  </>
                )}
              </div>
            }
          />

          <WorkflowPreview
            name={workflow.name}
            stages={workflow.stages}
            transitions={workflow.transitions}
          />

          <Card>
            <CardHeader>
              <CardTitle>Ordered Stages</CardTitle>
              <CardDescription>
                Each customized stage maps deterministically to its CloudFlow
                TaskStatus.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <WorkflowStageList stages={workflow.stages} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Transition Rules & Role Permissions</CardTitle>
              <CardDescription>
                Allowed paths, role authorization, confirmation prompts, and
                required fields.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <WorkflowTransitionList
                stages={workflow.stages}
                transitions={workflow.transitions}
              />
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <FolderKanban className="h-4 w-4 text-brand-500" />
                  Projects Using This Workflow ({projectsUsing.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {projectsUsing.length === 0 ? (
                  <EmptyState
                    icon={<FolderKanban className="h-5 w-5" />}
                    title="No projects assigned"
                    description="Assign this active workflow to a project from Project Details."
                  />
                ) : (
                  <ul className="space-y-2.5">
                    {projectsUsing.map((proj) => (
                      <li
                        key={proj.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-surface-border px-3 py-2.5 text-xs"
                      >
                        <div>
                          <Link
                            to={`/projects/${proj.id}`}
                            className="font-semibold text-brand-600 hover:underline"
                          >
                            {proj.key} · {proj.name}
                          </Link>
                          <p className="text-2xs text-ink-muted">
                            {proj.workflowId === workflow.id
                              ? "Explicit project assignment"
                              : "Inherits organization default"}
                          </p>
                        </div>
                        <ProjectStatusBadge status={proj.status} />
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Clock className="h-4 w-4 text-brand-500" />
                  Workflow Activity History
                </CardTitle>
              </CardHeader>
              <CardContent>
                {workflow.activities.length === 0 ? (
                  <p className="py-4 text-center text-xs text-ink-muted">
                    No activity recorded yet.
                  </p>
                ) : (
                  <ol className="space-y-3">
                    {workflow.activities.map((act) => (
                      <li
                        key={act.id}
                        className="border-b border-surface-border pb-2.5 text-xs last:border-b-0 last:pb-0"
                      >
                        <div className="flex justify-between gap-2">
                          <span className="font-semibold text-ink-primary">
                            {act.action}
                          </span>
                          <span className="text-ink-muted">
                            {act.timestamp}
                          </span>
                        </div>
                        <p className="mt-0.5 text-ink-secondary">
                          {act.detail}
                        </p>
                      </li>
                    ))}
                  </ol>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmToggle}
        onClose={() => setConfirmToggle(false)}
        loading={setActiveMutation.isPending}
        variant={workflow?.isActive ? "danger" : "primary"}
        title={
          workflow?.isActive ? "Deactivate workflow?" : "Activate workflow?"
        }
        description={
          workflow
            ? workflow.isActive
              ? `Deactivate "${workflow.name}"? Default workflows or workflows assigned to projects cannot be deactivated until reassigned.`
              : `Activate "${workflow.name}"?`
            : ""
        }
        confirmLabel={workflow?.isActive ? "Deactivate" : "Activate"}
        onConfirm={() => void handleToggleConfirm()}
      />

      <ConfirmDialog
        open={confirmDefault}
        onClose={() => setConfirmDefault(false)}
        loading={setDefaultMutation.isPending}
        variant="primary"
        title="Set as organization default?"
        description={
          workflow
            ? `Make "${workflow.name}" the organization default workflow?`
            : ""
        }
        confirmLabel="Set as Default"
        onConfirm={() => void handleDefaultConfirm()}
      />
    </DashboardLayout>
  );
}
