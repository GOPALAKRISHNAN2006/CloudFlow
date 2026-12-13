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
  normalizeTaskKeyInput,
  taskFormSchema,
  type TaskFormValues,
} from "@/schemas/task.schema";
import type { Project } from "@/types/project.types";
import {
  TASK_ALLOWED_TRANSITIONS,
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
  TASK_TYPE_LABELS,
  type Task,
  type TaskStatus,
} from "@/types/task.types";
import type { Team } from "@/types/team.types";
import type { ManagedUser } from "@/types/user.types";

export interface TaskFormProps {
  mode: "create" | "edit";
  initialTask?: Task;
  defaultProjectId?: number;
  defaultReporterId?: number;
  projects: Project[];
  teams: Team[];
  organizationUsers: ManagedUser[];
  submitting: boolean;
  onSubmit: (values: TaskFormValues) => Promise<void>;
  onCancel: () => void;
}

export function TaskForm({
  mode,
  initialTask,
  defaultProjectId,
  defaultReporterId,
  projects,
  teams,
  organizationUsers,
  submitting,
  onSubmit,
  onCancel,
}: TaskFormProps) {
  const isEdit = mode === "edit";

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    setError,
    formState: { errors },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: {
      title: initialTask?.title ?? "",
      key: initialTask?.key ?? "",
      description: initialTask?.description ?? "",
      projectId: initialTask?.projectId ?? defaultProjectId ?? projects[0]?.id ?? 0,
      assigneeId: initialTask?.assigneeId ?? null,
      reporterId: initialTask?.reporterId ?? defaultReporterId ?? organizationUsers[0]?.id ?? 0,
      teamId: initialTask?.teamId ?? projects[0]?.teamId ?? 0,
      priority: initialTask?.priority ?? "MEDIUM",
      taskType: initialTask?.taskType ?? "FEATURE",
      status: initialTask?.status ?? "TODO",
      startDate: initialTask?.startDate ?? "2026-06-15",
      dueDate: initialTask?.dueDate ?? "2026-06-30",
      estimatedHours: initialTask?.estimatedHours ?? 8,
    },
  });

  useEffect(() => {
    if (isEdit && initialTask) {
      reset({
        title: initialTask.title,
        key: initialTask.key,
        description: initialTask.description,
        projectId: initialTask.projectId,
        assigneeId: initialTask.assigneeId,
        reporterId: initialTask.reporterId,
        teamId: initialTask.teamId,
        priority: initialTask.priority,
        taskType: initialTask.taskType,
        status: initialTask.status,
        startDate: initialTask.startDate,
        dueDate: initialTask.dueDate,
        estimatedHours: initialTask.estimatedHours,
      });
    }
  }, [initialTask, isEdit, reset]);

  const watchedProjectId = Number(watch("projectId")) || 0;
  const selectedProject = projects.find((p) => p.id === watchedProjectId);

  useEffect(() => {
    if (!isEdit && selectedProject) {
      setValue("teamId", selectedProject.teamId);
    }
  }, [isEdit, selectedProject, setValue]);

  const eligibleOrgId = selectedProject?.organizationId;
  const eligibleTeams = eligibleOrgId
    ? teams.filter((t) => t.organizationId === eligibleOrgId)
    : teams;
  const eligibleReporters = eligibleOrgId
    ? organizationUsers.filter((u) => u.organizationId === eligibleOrgId)
    : organizationUsers;
  const eligibleAssignees = selectedProject?.members ?? [];

  const projectOptions = [
    { value: "0", label: "Select project..." },
    ...projects.map((p) => ({
      value: String(p.id),
      label: `${p.key} · ${p.name}`,
    })),
  ];

  const assigneeOptions = [
    { value: "", label: "Unassigned" },
    ...eligibleAssignees.map((m) => ({
      value: String(m.userId),
      label: `${m.fullName} (${m.projectRole})`,
    })),
  ];

  const reporterOptions = [
    { value: "0", label: "Select reporter..." },
    ...eligibleReporters.map((u) => ({
      value: String(u.id),
      label: `${u.fullName} (${u.email})`,
    })),
  ];

  const teamOptions = [
    { value: "0", label: "Select team..." },
    ...eligibleTeams.map((t) => ({
      value: String(t.id),
      label: t.name,
    })),
  ];

  const priorityOptions = (["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const).map(
    (p) => ({
      value: p,
      label: TASK_PRIORITY_LABELS[p],
    })
  );

  const typeOptions = (
    ["FEATURE", "BUG", "IMPROVEMENT", "MAINTENANCE", "SUPPORT"] as const
  ).map((t) => ({
    value: t,
    label: TASK_TYPE_LABELS[t],
  }));

  const statusChoices: TaskStatus[] =
    isEdit && initialTask
      ? [initialTask.status, ...TASK_ALLOWED_TRANSITIONS[initialTask.status]]
      : ["TODO", "IN_PROGRESS", "BLOCKED"];

  const statusOptions = Array.from(new Set(statusChoices)).map((s) => ({
    value: s,
    label: TASK_STATUS_LABELS[s],
  }));

  const handleFormSubmit = async (values: TaskFormValues) => {
    try {
      await onSubmit(values);
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.code === "DUPLICATE_TASK_KEY") {
          setError("key", { type: "manual", message: error.message });
          return;
        }
        if (error.code === "INVALID_DATE_RANGE") {
          setError("dueDate", { type: "manual", message: error.message });
          return;
        }
        if (error.code === "INVALID_EFFORT") {
          setError("estimatedHours", { type: "manual", message: error.message });
          return;
        }
        if (error.code === "INVALID_STATUS_TRANSITION") {
          setError("status", { type: "manual", message: error.message });
          return;
        }
        if (
          error.code === "ASSIGNEE_NOT_PROJECT_MEMBER" ||
          error.code === "CROSS_ORG_ASSIGNEE"
        ) {
          setError("assigneeId", { type: "manual", message: error.message });
          return;
        }
        if (error.code === "INVALID_TASK_TEAM") {
          setError("teamId", { type: "manual", message: error.message });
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
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <Input
                label="Task Title"
                required
                placeholder="e.g. Harden JWT organization claim check"
                error={errors.title?.message}
                {...register("title")}
              />
            </div>

            <Input
              label="Task Key"
              required
              disabled={isEdit}
              placeholder="e.g. CORE-210"
              helperText={
                isEdit
                  ? "Task key cannot be changed after creation."
                  : "Unique within the selected project."
              }
              error={errors.key?.message}
              {...register("key", {
                onChange: (e) => {
                  if (!isEdit) {
                    setValue("key", normalizeTaskKeyInput(e.target.value), {
                      shouldValidate: false,
                    });
                  }
                },
              })}
            />
          </div>

          <Textarea
            label="Description"
            required
            rows={4}
            placeholder="Describe acceptance criteria, affected services, and verification steps..."
            error={errors.description?.message}
            {...register("description")}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Project"
              required
              disabled={isEdit}
              options={projectOptions}
              error={errors.projectId?.message}
              {...register("projectId")}
            />

            <Select
              label="Assigned Team"
              required
              options={teamOptions}
              error={errors.teamId?.message}
              {...register("teamId")}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Assignee"
              options={assigneeOptions}
              helperText="Must be a member of the selected project."
              error={errors.assigneeId?.message}
              {...register("assigneeId")}
            />

            <Select
              label="Reporter"
              required
              options={reporterOptions}
              error={errors.reporterId?.message}
              {...register("reporterId")}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Select
              label="Priority"
              required
              options={priorityOptions}
              error={errors.priority?.message}
              {...register("priority")}
            />

            <Select
              label="Task Type"
              required
              options={typeOptions}
              error={errors.taskType?.message}
              {...register("taskType")}
            />

            <Select
              label="Status"
              required
              options={statusOptions}
              error={errors.status?.message}
              {...register("status")}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Start Date"
              type="date"
              required
              error={errors.startDate?.message}
              {...register("startDate")}
            />

            <Input
              label="Due Date"
              type="date"
              required
              error={errors.dueDate?.message}
              {...register("dueDate")}
            />

            <Input
              label="Estimated Effort (hrs)"
              type="number"
              min={0.5}
              step={0.5}
              required
              error={errors.estimatedHours?.message}
              {...register("estimatedHours")}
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
              {isEdit ? "Save Changes" : "Create Task"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
