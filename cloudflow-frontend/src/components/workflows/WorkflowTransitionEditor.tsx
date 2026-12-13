import { ArrowRight, Plus, Trash2 } from "lucide-react";
import { useState } from "react";

import { Badge, Button, Input, Select } from "@/components/common";
import { ROLES, ROLE_LABELS, type UserRole } from "@/types/roles";
import {
  WORKFLOW_REQUIRED_FIELD_LABELS,
  type WorkflowRequiredField,
  type WorkflowStage,
  type WorkflowTransition,
} from "@/types/workflow.types";

const CONFIGURABLE_ROLES: UserRole[] = [
  ROLES.ORG_ADMIN,
  ROLES.MANAGER,
  ROLES.EMPLOYEE,
];

const CONFIGURABLE_FIELDS: WorkflowRequiredField[] = [
  "assigneeId",
  "dueDate",
  "estimatedHours",
  "description",
];

export interface WorkflowTransitionEditorProps {
  stages: WorkflowStage[];
  transitions: WorkflowTransition[];
  onChange: (transitions: WorkflowTransition[]) => void;
}

export function WorkflowTransitionEditor({
  stages,
  transitions,
  onChange,
}: WorkflowTransitionEditorProps) {
  const [fromStageId, setFromStageId] = useState(stages[0]?.id ?? "");
  const [toStageId, setToStageId] = useState(
    stages[1]?.id ?? stages[0]?.id ?? ""
  );
  const [description, setDescription] = useState("");
  const [allowedRoles, setAllowedRoles] = useState<UserRole[]>([
    ROLES.ORG_ADMIN,
    ROLES.MANAGER,
  ]);
  const [requireConfirmation, setRequireConfirmation] = useState(false);
  const [requiredFields, setRequiredFields] = useState<WorkflowRequiredField[]>(
    []
  );
  const [formError, setFormError] = useState<string | null>(null);

  const stageMap = new Map(stages.map((s) => [s.id, s]));

  const toggleRole = (role: UserRole) => {
    setAllowedRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  };

  const toggleField = (field: WorkflowRequiredField) => {
    setRequiredFields((prev) =>
      prev.includes(field) ? prev.filter((f) => f !== field) : [...prev, field]
    );
  };

  const handleAddTransition = () => {
    setFormError(null);
    if (!fromStageId || !toStageId) {
      setFormError("Select both source and destination stages.");
      return;
    }
    if (fromStageId === toStageId) {
      setFormError("Source and destination stages cannot be the same.");
      return;
    }
    if (allowedRoles.length === 0) {
      setFormError("Select at least one role allowed to perform this transition.");
      return;
    }
    const exists = transitions.some(
      (t) => t.fromStageId === fromStageId && t.toStageId === toStageId
    );
    if (exists) {
      setFormError("A transition rule between those two stages already exists.");
      return;
    }

    const newRule: WorkflowTransition = {
      id: `tr-${Date.now()}-${transitions.length + 1}`,
      fromStageId,
      toStageId,
      description: description.trim() || undefined,
      allowedRoles: [...allowedRoles],
      requireConfirmation,
      requiredFields: [...requiredFields],
    };
    onChange([...transitions, newRule]);
    setDescription("");
    setRequireConfirmation(false);
    setRequiredFields([]);
  };

  const removeTransition = (id: string) => {
    onChange(transitions.filter((t) => t.id !== id));
  };

  const stageOptions = stages.map((s) => ({
    value: s.id,
    label: `${s.name} (${s.taskStatus})`,
  }));

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-sm font-semibold text-ink-primary">
          Transition Rules ({transitions.length})
        </h3>
        <p className="text-xs text-ink-secondary">
          Configure which stage-to-stage moves are permitted, role eligibility,
          confirmation prompts, and required task fields.
        </p>
      </div>

      <div className="rounded-lg border border-surface-border bg-surface-subtle/40 p-4 space-y-4">
        {formError && (
          <div
            role="alert"
            className="rounded-md border border-status-danger-border bg-status-danger-bg px-3 py-2 text-xs text-status-danger-text"
          >
            {formError}
          </div>
        )}

        <div className="grid gap-3 md:grid-cols-3">
          <Select
            label="Source Stage"
            value={fromStageId}
            options={stageOptions}
            onChange={(e) => setFromStageId(e.target.value)}
          />
          <Select
            label="Destination Stage"
            value={toStageId}
            options={stageOptions}
            onChange={(e) => setToStageId(e.target.value)}
          />
          <Input
            label="Transition Description"
            placeholder="e.g. Submit work for SRE review"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <p className="text-xs font-medium text-ink-primary">
              Allowed Roles
            </p>
            <div className="flex flex-wrap gap-2">
              {CONFIGURABLE_ROLES.map((role) => (
                <label
                  key={role}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-surface-border bg-surface-card px-2.5 py-1.5 text-xs text-ink-primary"
                >
                  <input
                    type="checkbox"
                    checked={allowedRoles.includes(role)}
                    onChange={() => toggleRole(role)}
                    className="h-3.5 w-3.5 rounded text-brand-500"
                  />
                  {ROLE_LABELS[role]}
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-ink-primary">
              Required Task Fields
            </p>
            <div className="flex flex-wrap gap-2">
              {CONFIGURABLE_FIELDS.map((field) => (
                <label
                  key={field}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-surface-border bg-surface-card px-2.5 py-1.5 text-xs text-ink-primary"
                >
                  <input
                    type="checkbox"
                    checked={requiredFields.includes(field)}
                    onChange={() => toggleField(field)}
                    className="h-3.5 w-3.5 rounded text-brand-500"
                  />
                  {WORKFLOW_REQUIRED_FIELD_LABELS[field]}
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-surface-border pt-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink-primary">
            <input
              type="checkbox"
              checked={requireConfirmation}
              onChange={(e) => setRequireConfirmation(e.target.checked)}
              className="h-4 w-4 rounded text-brand-500"
            />
            Require confirmation dialog before transition
          </label>

          <Button
            type="button"
            variant="outline"
            size="sm"
            leftIcon={<Plus className="h-3.5 w-3.5" />}
            onClick={handleAddTransition}
          >
            Add Transition Rule
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        {transitions.map((tr) => {
          const from = stageMap.get(tr.fromStageId);
          const to = stageMap.get(tr.toStageId);
          return (
            <div
              key={tr.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-surface-border bg-surface-card px-3.5 py-2.5 text-xs"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-ink-primary">
                  {from?.name ?? tr.fromStageId}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-ink-muted" />
                <span className="font-semibold text-ink-primary">
                  {to?.name ?? tr.toStageId}
                </span>
                {tr.allowedRoles.map((r) => (
                  <Badge key={r} variant="neutral" size="sm">
                    {ROLE_LABELS[r]}
                  </Badge>
                ))}
                {tr.requireConfirmation && (
                  <Badge variant="warning" size="sm">
                    Confirm
                  </Badge>
                )}
              </div>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={`Delete transition ${from?.name ?? tr.fromStageId} to ${to?.name ?? tr.toStageId}`}
                onClick={() => removeTransition(tr.id)}
              >
                <Trash2 className="h-3.5 w-3.5 text-status-danger-text" />
              </Button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
