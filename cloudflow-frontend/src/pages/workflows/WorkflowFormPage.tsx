import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Save, ShieldAlert } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";

import { ApiClientError } from "@/api/client";
import {
  Button,
  Card,
  CardContent,
  Input,
  LoadingIndicator,
  Textarea,
} from "@/components/common";
import { PageHeader } from "@/components/layout";
import { WorkflowPreview } from "@/components/workflows/WorkflowPreview";
import { WorkflowStageEditor } from "@/components/workflows/WorkflowStageEditor";
import { WorkflowTransitionEditor } from "@/components/workflows/WorkflowTransitionEditor";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import {
  useCreateWorkflow,
  useUpdateWorkflow,
  useWorkflowDetails,
} from "@/hooks/useWorkflows";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { canManageWorkflows } from "@/mocks/workflowMock";
import {
  buildDefaultStagesTemplate,
  buildDefaultTransitionsTemplate,
  workflowFormSchema,
  type WorkflowFormValues,
} from "@/schemas/workflow.schema";

export function WorkflowFormPage() {
  const { workflowId } = useParams();
  const isEdit = Boolean(workflowId);
  const numericId = Number(workflowId);
  const navigate = useNavigate();
  const { role } = useAuth();
  const { showToast } = useToast();

  const canManage = canManageWorkflows(role);
  const existingQuery = useWorkflowDetails(isEdit ? numericId : 0);
  const createMutation = useCreateWorkflow();
  const updateMutation = useUpdateWorkflow(numericId);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<WorkflowFormValues>({
    resolver: zodResolver(workflowFormSchema),
    defaultValues: {
      name: "",
      description: "",
      isActive: true,
      isDefault: false,
      stages: buildDefaultStagesTemplate(),
      transitions: buildDefaultTransitionsTemplate(),
    },
  });

  useEffect(() => {
    if (isEdit && existingQuery.data) {
      reset({
        name: existingQuery.data.name,
        description: existingQuery.data.description,
        isActive: existingQuery.data.isActive,
        isDefault: existingQuery.data.isDefault,
        stages: existingQuery.data.stages,
        transitions: existingQuery.data.transitions,
      });
    }
  }, [existingQuery.data, isEdit, reset]);

  const stages = watch("stages");
  const transitions = watch("transitions");
  const workflowName = watch("name");

  const stageErrors: Record<
    number,
    { name?: string; description?: string; taskStatus?: string }
  > = {};
  if (Array.isArray(errors.stages)) {
    errors.stages.forEach((item, idx) => {
      if (item) {
        stageErrors[idx] = {
          name: item.name?.message,
          description: item.description?.message,
          taskStatus: item.taskStatus?.message,
        };
      }
    });
  }

  const onSubmit = async (values: WorkflowFormValues) => {
    try {
      if (isEdit) {
        const updated = await updateMutation.mutateAsync(values);
        showToast({
          title: "Workflow updated",
          description: `${updated.name} v${updated.version} saved (local mock state).`,
          variant: "success",
        });
        navigate(`/workflows/${updated.id}`);
      } else {
        const created = await createMutation.mutateAsync(values);
        showToast({
          title: "Workflow created",
          description: `${created.name} created (local mock state).`,
          variant: "success",
        });
        navigate(`/workflows/${created.id}`);
      }
    } catch (error) {
      showToast({
        title: "Could not save workflow",
        description:
          error instanceof ApiClientError || error instanceof Error
            ? error.message
            : "Validation or permission error.",
        variant: "danger",
      });
    }
  };

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: "Workflows", href: "/workflows" },
        {
          label: isEdit
            ? existingQuery.data?.name ?? "Edit Workflow"
            : "New Workflow",
        },
      ]}
    >
      <div className="space-y-6">
        <PageHeader
          title={isEdit ? "Edit Workflow" : "Create Workflow"}
          description="Customize stage names, colors, order, TaskStatus mappings, and role transition rules."
          actions={
            <Button
              variant="outline"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              onClick={() =>
                navigate(isEdit ? `/workflows/${numericId}` : "/workflows")
              }
            >
              Back
            </Button>
          }
        />

        {!canManage ? (
          <Card className="p-8 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-status-danger-bg text-status-danger-text">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-3 text-base font-semibold text-ink-primary">
              HTTP 403 · Access Denied
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Only Organization Admins can create or edit workflows.
            </p>
            <Button
              className="mt-4"
              variant="outline"
              onClick={() => navigate("/workflows")}
            >
              Back to Workflows
            </Button>
          </Card>
        ) : isEdit && existingQuery.isLoading ? (
          <LoadingIndicator label="Loading workflow..." fullHeight />
        ) : isEdit && (existingQuery.isError || !existingQuery.data) ? (
          <Card className="p-8 text-center">
            <h2 className="text-base font-semibold text-ink-primary">
              Workflow not found
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              {existingQuery.error instanceof Error
                ? existingQuery.error.message
                : "Workflow unavailable."}
            </p>
          </Card>
        ) : (
          <form
            onSubmit={handleSubmit((values) => void onSubmit(values))}
            noValidate
            className="space-y-6"
          >
            <WorkflowPreview
              name={workflowName}
              stages={stages}
              transitions={transitions}
            />

            <Card>
              <CardContent className="space-y-4 pt-6">
                <Input
                  label="Workflow Name"
                  required
                  placeholder="e.g. Incident & Hotfix Approval Flow"
                  error={errors.name?.message}
                  {...register("name")}
                />

                <Textarea
                  label="Description"
                  required
                  rows={3}
                  placeholder="Explain when teams should assign this workflow and what approval gates it enforces..."
                  error={errors.description?.message}
                  {...register("description")}
                />

                <div className="flex flex-wrap gap-6 pt-1">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-ink-primary">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded text-brand-500"
                      {...register("isActive")}
                    />
                    Active workflow (available for assignment)
                  </label>

                  <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-ink-primary">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded text-brand-500"
                      {...register("isDefault")}
                    />
                    Set as organization default workflow
                  </label>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                {typeof errors.stages?.message === "string" && (
                  <div
                    role="alert"
                    className="mb-4 rounded-lg border border-status-danger-border bg-status-danger-bg px-3 py-2 text-xs text-status-danger-text"
                  >
                    {errors.stages.message}
                  </div>
                )}
                {errors.stages?.root?.message && (
                  <div
                    role="alert"
                    className="mb-4 rounded-lg border border-status-danger-border bg-status-danger-bg px-3 py-2 text-xs text-status-danger-text"
                  >
                    {errors.stages.root.message}
                  </div>
                )}

                <WorkflowStageEditor
                  stages={stages}
                  stageErrors={stageErrors}
                  onChange={(nextStages) =>
                    setValue("stages", nextStages, { shouldValidate: true })
                  }
                />
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <WorkflowTransitionEditor
                  stages={stages}
                  transitions={transitions}
                  onChange={(nextTransitions) =>
                    setValue("transitions", nextTransitions, {
                      shouldValidate: true,
                    })
                  }
                />
              </CardContent>
            </Card>

            <div className="flex flex-wrap items-center justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  navigate(isEdit ? `/workflows/${numericId}` : "/workflows")
                }
              >
                Cancel
              </Button>
              <Button
                type="submit"
                loading={createMutation.isPending || updateMutation.isPending}
                leftIcon={<Save className="h-4 w-4" />}
              >
                {isEdit ? "Save Workflow" : "Create Workflow"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </DashboardLayout>
  );
}
