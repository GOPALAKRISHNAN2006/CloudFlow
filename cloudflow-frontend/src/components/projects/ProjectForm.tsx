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
  normalizeProjectKeyInput,
  projectFormSchema,
  type ProjectFormValues,
} from "@/schemas/project.schema";
import {
  PROJECT_PRIORITY_LABELS,
  PROJECT_STATUS_LABELS,
  type Project,
} from "@/types/project.types";
import type { Team } from "@/types/team.types";
import type { ManagedUser } from "@/types/user.types";

export interface ProjectFormProps {
  mode: "create" | "edit";
  initialProject?: Project;
  organizationUsers: ManagedUser[];
  organizationTeams: Team[];
  submitting: boolean;
  onSubmit: (values: ProjectFormValues) => Promise<void>;
  onCancel: () => void;
}

export function ProjectForm({
  mode,
  initialProject,
  organizationUsers,
  organizationTeams,
  submitting,
  onSubmit,
  onCancel,
}: ProjectFormProps) {
  const isEdit = mode === "edit";

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    setError,
    formState: { errors },
  } = useForm<ProjectFormValues>({
    resolver: zodResolver(projectFormSchema),
    defaultValues: {
      name: initialProject?.name ?? "",
      key: initialProject?.key ?? "",
      description: initialProject?.description ?? "",
      ownerId: initialProject?.ownerId ?? 0,
      teamId: initialProject?.teamId ?? 0,
      priority: initialProject?.priority ?? "MEDIUM",
      status: initialProject?.status ?? "PLANNING",
      startDate: initialProject?.startDate ?? "2026-06-15",
      dueDate: initialProject?.dueDate ?? "2026-09-15",
    },
  });

  useEffect(() => {
    if (isEdit && initialProject) {
      reset({
        name: initialProject.name,
        key: initialProject.key,
        description: initialProject.description,
        ownerId: initialProject.ownerId,
        teamId: initialProject.teamId,
        priority: initialProject.priority,
        status: initialProject.status,
        startDate: initialProject.startDate,
        dueDate: initialProject.dueDate,
      });
    }
  }, [initialProject, isEdit, reset]);

  const ownerOptions = [
    { value: "0", label: "Select project owner..." },
    ...organizationUsers.map((u) => ({
      value: String(u.id),
      label: `${u.fullName} (${u.email})`,
    })),
  ];

  const teamOptions = [
    { value: "0", label: "Select assigned team..." },
    ...organizationTeams.map((t) => ({
      value: String(t.id),
      label: t.name,
    })),
  ];

  const priorityOptions = (
    ["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const
  ).map((p) => ({
    value: p,
    label: PROJECT_PRIORITY_LABELS[p],
  }));

  const statusOptions = (
    ["PLANNING", "ACTIVE", "ON_HOLD", "COMPLETED", "ARCHIVED"] as const
  ).map((s) => ({
    value: s,
    label: PROJECT_STATUS_LABELS[s],
  }));

  const handleFormSubmit = async (values: ProjectFormValues) => {
    try {
      await onSubmit(values);
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.code === "DUPLICATE_PROJECT_KEY") {
          setError("key", { type: "manual", message: error.message });
          return;
        }
        if (error.code === "INVALID_DATE_RANGE") {
          setError("dueDate", { type: "manual", message: error.message });
          return;
        }
        if (error.code === "INVALID_PROJECT_OWNER") {
          setError("ownerId", { type: "manual", message: error.message });
          return;
        }
        if (error.code === "INVALID_PROJECT_TEAM") {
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
                label="Project Name"
                required
                placeholder="e.g. Incident Automation Engine"
                error={errors.name?.message}
                {...register("name")}
              />
            </div>

            <Input
              label="Project Key"
              required
              disabled={isEdit}
              placeholder="e.g. INC-AUTO"
              helperText={
                isEdit
                  ? "Project key cannot be modified once created."
                  : "Uppercase letters, digits, or hyphens (unique per org)."
              }
              error={errors.key?.message}
              {...register("key", {
                onChange: (e) => {
                  if (!isEdit) {
                    setValue(
                      "key",
                      normalizeProjectKeyInput(e.target.value),
                      { shouldValidate: false }
                    );
                  }
                },
              })}
            />
          </div>

          <Textarea
            label="Description"
            required
            rows={4}
            placeholder="Describe delivery scope, SLA goals, and cloud infrastructure ownership..."
            error={errors.description?.message}
            {...register("description")}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Project Owner"
              required
              options={ownerOptions}
              error={errors.ownerId?.message}
              {...register("ownerId")}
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
              label="Priority"
              required
              options={priorityOptions}
              error={errors.priority?.message}
              {...register("priority")}
            />

            <Select
              label="Project Status"
              required
              options={statusOptions}
              error={errors.status?.message}
              {...register("status")}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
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
              {isEdit ? "Save Changes" : "Create Project"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
