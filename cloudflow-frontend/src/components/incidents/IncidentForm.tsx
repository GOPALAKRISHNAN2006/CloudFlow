import { zodResolver } from "@hookform/resolvers/zod";
import { Save } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";

import { ApiClientError } from "@/api/client";
import {
  Button,
  Card,
  CardContent,
  Input,
  Select,
  Textarea,
} from "@/components/common";
import {
  incidentFormSchema,
  type IncidentFormValues,
} from "@/schemas/incident.schema";
import {
  INCIDENT_CATEGORIES,
  INCIDENT_PRIORITY_LABELS,
  INCIDENT_SEVERITY_LABELS,
  type Incident,
} from "@/types/incident.types";
import type { Project } from "@/types/project.types";
import type { Task } from "@/types/task.types";
import type { Team } from "@/types/team.types";
import type { ManagedUser } from "@/types/user.types";

export interface IncidentFormProps {
  mode: "create" | "edit";
  initialIncident?: Incident;
  defaultProjectId?: number | null;
  organizationUsers: ManagedUser[];
  organizationTeams: Team[];
  organizationProjects: Project[];
  organizationTasks: Task[];
  submitting: boolean;
  onSubmit: (values: IncidentFormValues) => Promise<void>;
  onCancel: () => void;
}

export function IncidentForm({
  mode,
  initialIncident,
  defaultProjectId = null,
  organizationUsers,
  organizationTeams,
  organizationProjects,
  organizationTasks,
  submitting,
  onSubmit,
  onCancel,
}: IncidentFormProps) {
  const isEdit = mode === "edit";

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    setError,
    formState: { errors },
  } = useForm<IncidentFormValues>({
    resolver: zodResolver(incidentFormSchema),
    defaultValues: {
      title: initialIncident?.title ?? "",
      description: initialIncident?.description ?? "",
      severity: initialIncident?.severity ?? "SEV2",
      priority: initialIncident?.priority ?? "P2",
      category: initialIncident?.category ?? "Application",
      assigneeId: initialIncident?.assigneeId ?? null,
      teamId: initialIncident?.teamId ?? organizationTeams[0]?.id ?? 0,
      projectId: initialIncident?.projectId ?? defaultProjectId ?? null,
      relatedTaskId: initialIncident?.relatedTaskId ?? null,
    },
  });

  const currentTeamId = watch("teamId");

  useEffect(() => {
    if (isEdit && initialIncident) {
      reset({
        title: initialIncident.title,
        description: initialIncident.description,
        severity: initialIncident.severity,
        priority: initialIncident.priority,
        category: initialIncident.category,
        assigneeId: initialIncident.assigneeId,
        teamId: initialIncident.teamId,
        projectId: initialIncident.projectId,
        relatedTaskId: initialIncident.relatedTaskId,
      });
    } else if (!isEdit && Number(currentTeamId ?? 0) === 0) {
      const firstTeam = organizationTeams[0];
      if (firstTeam) {
        setValue("teamId", firstTeam.id);
      }
    }
  }, [currentTeamId, initialIncident, isEdit, organizationTeams, reset, setValue]);

  const selectedProjectId = watch("projectId");
  const numericProjectId =
    selectedProjectId !== null && selectedProjectId !== undefined
      ? Number(selectedProjectId)
      : null;

  const eligibleTasks = numericProjectId
    ? organizationTasks.filter((t) => t.projectId === numericProjectId)
    : organizationTasks;

  const severityOptions = (["SEV1", "SEV2", "SEV3", "SEV4"] as const).map(
    (s) => ({
      value: s,
      label: INCIDENT_SEVERITY_LABELS[s],
    })
  );

  const priorityOptions = (["P1", "P2", "P3", "P4"] as const).map((p) => ({
    value: p,
    label: INCIDENT_PRIORITY_LABELS[p],
  }));

  const categoryOptions = INCIDENT_CATEGORIES.map((c) => ({
    value: c,
    label: c,
  }));

  const teamOptions = [
    { value: "0", label: "Select response team..." },
    ...organizationTeams.map((t) => ({
      value: String(t.id),
      label: t.name,
    })),
  ];

  const assigneeOptions = [
    { value: "", label: "Unassigned" },
    ...organizationUsers.map((u) => ({
      value: String(u.id),
      label: `${u.fullName} (${u.email})`,
    })),
  ];

  const projectOptions = [
    { value: "", label: "No linked project" },
    ...organizationProjects.map((p) => ({
      value: String(p.id),
      label: `${p.key} · ${p.name}`,
    })),
  ];

  const taskOptions = [
    { value: "", label: "No linked task" },
    ...eligibleTasks.map((t) => ({
      value: String(t.id),
      label: `${t.key} · ${t.title}`,
    })),
  ];

  const handleFormSubmit = async (values: IncidentFormValues) => {
    try {
      await onSubmit(values);
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.code === "CROSS_ORG_ASSIGNEE") {
          setError("assigneeId", { type: "manual", message: error.message });
          return;
        }
        if (error.code === "CROSS_ORG_TEAM") {
          setError("teamId", { type: "manual", message: error.message });
          return;
        }
        if (error.code === "CROSS_ORG_PROJECT") {
          setError("projectId", { type: "manual", message: error.message });
          return;
        }
        if (
          error.code === "CROSS_ORG_TASK" ||
          error.code === "TASK_PROJECT_MISMATCH"
        ) {
          setError("relatedTaskId", { type: "manual", message: error.message });
          return;
        }
      }
      throw error;
    }
  };

  return (
    <Card className="max-w-3xl">
      <CardContent className="pt-6">
        <form
          onSubmit={handleSubmit((values) => void handleFormSubmit(values))}
          noValidate
          className="space-y-5"
        >
          <Input
            label="Incident Title"
            required
            placeholder="e.g. Checkout API read-replica latency spike"
            error={errors.title?.message}
            {...register("title")}
          />

          <Textarea
            label="Symptoms & Operational Impact"
            required
            rows={4}
            placeholder="Describe affected services, error rates, blast radius, and initial diagnostics..."
            error={errors.description?.message}
            {...register("description")}
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <Select
              label="Severity"
              required
              options={severityOptions}
              error={errors.severity?.message}
              {...register("severity")}
            />

            <Select
              label="Priority"
              required
              options={priorityOptions}
              error={errors.priority?.message}
              {...register("priority")}
            />

            <Select
              label="Category"
              required
              options={categoryOptions}
              error={errors.category?.message}
              {...register("category")}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Response Team"
              required
              options={teamOptions}
              error={errors.teamId?.message}
              {...register("teamId")}
            />

            <Select
              label="Assignee"
              options={assigneeOptions}
              helperText="Optional responder from this organization."
              error={errors.assigneeId?.message}
              {...register("assigneeId")}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Linked Project"
              options={projectOptions}
              error={errors.projectId?.message}
              {...register("projectId", {
                onChange: () => {
                  setValue("relatedTaskId", null);
                },
              })}
            />

            <Select
              label="Related Task"
              options={taskOptions}
              error={errors.relatedTaskId?.message}
              {...register("relatedTaskId")}
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-surface-border pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              loading={submitting}
              leftIcon={<Save className="h-4 w-4" />}
            >
              {isEdit ? "Save Incident" : "Report Incident"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
