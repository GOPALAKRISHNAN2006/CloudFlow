import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";

import { Button, Input, Select } from "@/components/common";
import { TASK_STATUS_LABELS, type TaskStatus } from "@/types/task.types";
import {
  WORKFLOW_STAGE_COLOR_LABELS,
  type WorkflowStage,
  type WorkflowStageColor,
} from "@/types/workflow.types";

const ALL_TASK_STATUSES: TaskStatus[] = [
  "TODO",
  "IN_PROGRESS",
  "IN_REVIEW",
  "BLOCKED",
  "DONE",
  "CANCELLED",
];

export interface WorkflowStageEditorProps {
  stages: WorkflowStage[];
  onChange: (stages: WorkflowStage[]) => void;
  stageErrors?: Record<number, { name?: string; description?: string; taskStatus?: string }>;
}

export function WorkflowStageEditor({
  stages,
  onChange,
  stageErrors = {},
}: WorkflowStageEditorProps) {
  const usedStatuses = new Set(stages.map((s) => s.taskStatus));
  const unusedStatuses = ALL_TASK_STATUSES.filter((s) => !usedStatuses.has(s));

  const reindex = (list: WorkflowStage[]) =>
    list.map((s, idx) => ({ ...s, order: idx + 1 }));

  const updateStage = (idx: number, patch: Partial<WorkflowStage>) => {
    const next = stages.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    onChange(next);
  };

  const moveStage = (idx: number, direction: -1 | 1) => {
    const target = idx + direction;
    if (target < 0 || target >= stages.length) return;
    const copy = [...stages];
    const current = copy[idx];
    const swap = copy[target];
    if (!current || !swap) return;
    copy[idx] = swap;
    copy[target] = current;
    onChange(reindex(copy));
  };

  const addStage = () => {
    const nextStatus = unusedStatuses[0] ?? "TODO";
    const created: WorkflowStage = {
      id: `stage-${Date.now()}-${stages.length + 1}`,
      name: TASK_STATUS_LABELS[nextStatus],
      description: `Stage mapped to ${nextStatus} status.`,
      order: stages.length + 1,
      color: "blue",
      taskStatus: nextStatus,
      isTerminal: nextStatus === "DONE" || nextStatus === "CANCELLED",
    };
    onChange(reindex([...stages, created]));
  };

  const removeStage = (idx: number) => {
    if (stages.length <= 1) return;
    onChange(reindex(stages.filter((_, i) => i !== idx)));
  };

  const statusOptions = ALL_TASK_STATUSES.map((s) => ({
    value: s,
    label: `${TASK_STATUS_LABELS[s]} (${s})`,
  }));

  const colorOptions = (
    Object.keys(WORKFLOW_STAGE_COLOR_LABELS) as WorkflowStageColor[]
  ).map((color) => ({
    value: color,
    label: WORKFLOW_STAGE_COLOR_LABELS[color],
  }));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-ink-primary">
            Workflow Stages ({stages.length})
          </h3>
          <p className="text-xs text-ink-secondary">
            Each stage must map to a unique underlying TaskStatus so Kanban
            columns and tasks stay compatible.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          leftIcon={<Plus className="h-3.5 w-3.5" />}
          disabled={unusedStatuses.length === 0}
          onClick={addStage}
        >
          Add Stage
        </Button>
      </div>

      <div className="space-y-3">
        {stages.map((stage, idx) => {
          const rowErr = stageErrors[idx];
          return (
            <div
              key={stage.id}
              className="rounded-lg border border-surface-border bg-surface-subtle/40 p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-ink-muted">
                  Stage #{idx + 1} · {stage.id}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={`Move stage ${stage.name} up`}
                    disabled={idx === 0}
                    onClick={() => moveStage(idx, -1)}
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={`Move stage ${stage.name} down`}
                    disabled={idx === stages.length - 1}
                    onClick={() => moveStage(idx, 1)}
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={`Remove stage ${stage.name}`}
                    disabled={stages.length <= 1}
                    onClick={() => removeStage(idx)}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-status-danger-text" />
                  </Button>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                <Input
                  label="Display Name"
                  required
                  value={stage.name}
                  error={rowErr?.name}
                  onChange={(e) => updateStage(idx, { name: e.target.value })}
                />

                <Select
                  label="Mapped TaskStatus"
                  required
                  value={stage.taskStatus}
                  options={statusOptions}
                  error={rowErr?.taskStatus}
                  onChange={(e) =>
                    updateStage(idx, {
                      taskStatus: e.target.value as TaskStatus,
                    })
                  }
                />

                <Select
                  label="Stage Color"
                  value={stage.color}
                  options={colorOptions}
                  onChange={(e) =>
                    updateStage(idx, {
                      color: e.target.value as WorkflowStageColor,
                    })
                  }
                />
              </div>

              <div className="grid gap-3 md:grid-cols-4 md:items-end">
                <div className="md:col-span-3">
                  <Input
                    label="Stage Description"
                    required
                    value={stage.description}
                    error={rowErr?.description}
                    onChange={(e) =>
                      updateStage(idx, { description: e.target.value })
                    }
                  />
                </div>

                <label className="flex h-9 cursor-pointer items-center gap-2 rounded-md border border-surface-border bg-surface-card px-3 text-xs font-medium text-ink-primary">
                  <input
                    type="checkbox"
                    checked={stage.isTerminal}
                    onChange={(e) =>
                      updateStage(idx, { isTerminal: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-surface-border-strong text-brand-500"
                  />
                  Terminal stage
                </label>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
