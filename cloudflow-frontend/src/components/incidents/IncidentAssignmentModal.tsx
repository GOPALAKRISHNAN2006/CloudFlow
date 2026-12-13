import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import { ApiClientError } from "@/api/client";
import { Button, Modal, Select } from "@/components/common";
import {
  assignIncidentSchema,
  type AssignIncidentFormValues,
} from "@/schemas/incident.schema";
import type { AssignIncidentPayload, Incident } from "@/types/incident.types";
import type { Team } from "@/types/team.types";
import type { ManagedUser } from "@/types/user.types";

export interface IncidentAssignmentModalProps {
  open: boolean;
  onClose: () => void;
  incident: Incident;
  organizationUsers: ManagedUser[];
  organizationTeams: Team[];
  loading?: boolean;
  onAssign: (payload: AssignIncidentPayload) => Promise<void>;
}

export function IncidentAssignmentModal({
  open,
  onClose,
  incident,
  organizationUsers,
  organizationTeams,
  loading = false,
  onAssign,
}: IncidentAssignmentModalProps) {
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AssignIncidentFormValues>({
    resolver: zodResolver(assignIncidentSchema),
    defaultValues: {
      assigneeId: incident.assigneeId ?? null,
      teamId: incident.teamId,
    },
  });

  useEffect(() => {
    if (open) {
      setFormError(null);
      reset({
        assigneeId: incident.assigneeId ?? null,
        teamId: incident.teamId,
      });
    }
  }, [incident.assigneeId, incident.teamId, open, reset]);

  const userOptions = [
    { value: "", label: "Unassigned" },
    ...organizationUsers
      .filter((u) => u.organizationId === incident.organizationId)
      .map((u) => ({
        value: String(u.id),
        label: `${u.fullName} (${u.email})`,
      })),
  ];

  const teamOptions = organizationTeams
    .filter((t) => t.organizationId === incident.organizationId)
    .map((t) => ({
      value: String(t.id),
      label: t.name,
    }));

  const submit = async (values: AssignIncidentFormValues) => {
    setFormError(null);
    try {
      await onAssign({
        assigneeId: values.assigneeId,
        teamId: values.teamId,
      });
      onClose();
    } catch (error) {
      setFormError(
        error instanceof ApiClientError || error instanceof Error
          ? error.message
          : "Assignment failed."
      );
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Assign Incident · ${incident.incidentNumber}`}
      description={`Select a responder and team inside ${incident.organizationName}.`}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="assign-incident-form"
            loading={loading}
          >
            Save Assignment
          </Button>
        </>
      }
    >
      <form
        id="assign-incident-form"
        onSubmit={handleSubmit((values) => void submit(values))}
        noValidate
        className="space-y-4"
      >
        {formError && (
          <div
            role="alert"
            className="rounded-lg border border-status-danger-border bg-status-danger-bg px-3 py-2 text-xs text-status-danger-text"
          >
            {formError}
          </div>
        )}

        <Select
          label="Assigned Team"
          required
          options={teamOptions}
          error={errors.teamId?.message}
          {...register("teamId")}
        />

        <Select
          label="Assigned Responder"
          options={userOptions}
          helperText="Leave unassigned to place in team triage queue."
          error={errors.assigneeId?.message}
          {...register("assigneeId")}
        />
      </form>
    </Modal>
  );
}
