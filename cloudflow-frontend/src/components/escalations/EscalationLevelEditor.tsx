import { Plus, Trash2 } from "lucide-react";

import { Button, Card, Input, Select } from "@/components/common";
import { EscalationTargetSelector } from "@/components/escalations/EscalationTargetSelector";
import {
  ESCALATION_TRIGGER_LABELS,
  type EscalationLevel,
  type EscalationTriggerCondition,
} from "@/types/escalation.types";
import type { Team } from "@/types/team.types";
import type { ManagedUser } from "@/types/user.types";

export interface EscalationLevelEditorProps {
  levels: EscalationLevel[];
  organizationUsers: ManagedUser[];
  organizationTeams: Team[];
  onChange: (levels: EscalationLevel[]) => void;
  error?: string;
}

export function EscalationLevelEditor({
  levels,
  organizationUsers,
  organizationTeams,
  onChange,
  error,
}: EscalationLevelEditorProps) {
  const triggerOptions: Array<{
    value: EscalationTriggerCondition;
    label: string;
  }> = [
    {
      value: "RESPONSE_APPROACHING",
      label: ESCALATION_TRIGGER_LABELS.RESPONSE_APPROACHING,
    },
    {
      value: "RESPONSE_BREACHED",
      label: ESCALATION_TRIGGER_LABELS.RESPONSE_BREACHED,
    },
    {
      value: "RESOLUTION_APPROACHING",
      label: ESCALATION_TRIGGER_LABELS.RESOLUTION_APPROACHING,
    },
    {
      value: "RESOLUTION_BREACHED",
      label: ESCALATION_TRIGGER_LABELS.RESOLUTION_BREACHED,
    },
  ];

  const handleAddLevel = () => {
    const nextNumber =
      levels.length > 0
        ? Math.max(...levels.map((l) => l.levelNumber)) + 1
        : 1;
    onChange([
      ...levels,
      {
        id: `esc-lvl-${Date.now()}-${nextNumber}`,
        levelNumber: nextNumber,
        triggerCondition: "RESOLUTION_BREACHED",
        triggerThresholdPercentage: 100,
        targetType: "MANAGER",
        targetUserId: null,
        targetTeamId: null,
        notificationDescription: `Escalate Level ${nextNumber} on SLA threshold.`,
      },
    ]);
  };

  const handleRemoveLevel = (index: number) => {
    const next = levels
      .filter((_, idx) => idx !== index)
      .map((l, idx) => ({ ...l, levelNumber: idx + 1 }));
    onChange(next);
  };

  const updateLevel = (index: number, patch: Partial<EscalationLevel>) => {
    const next = levels.map((lvl, idx) =>
      idx === index ? { ...lvl, ...patch } : lvl
    );
    onChange(next);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-ink-primary">
            Escalation Levels
          </h3>
          <p className="text-xs text-ink-muted">
            Ordered rules triggered deterministically during simulated SLA evaluations.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={handleAddLevel}
        >
          Add Level
        </Button>
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-status-danger-text">
          {error}
        </p>
      )}

      <div className="space-y-3">
        {levels.map((level, index) => (
          <Card key={level.id} className="p-4 space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-surface-border pb-2.5">
              <span className="font-mono text-xs font-semibold text-brand-600">
                Level {level.levelNumber}
              </span>
              {levels.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                  onClick={() => handleRemoveLevel(index)}
                >
                  Remove
                </Button>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <Input
                label="Level Number"
                type="number"
                min={1}
                max={10}
                value={String(level.levelNumber)}
                onChange={(e) =>
                  updateLevel(index, {
                    levelNumber: Math.max(1, Number(e.target.value) || 1),
                  })
                }
              />

              <Select
                label="Trigger Condition"
                value={level.triggerCondition}
                options={triggerOptions}
                onChange={(e) => {
                  const nextTrigger = e.target.value as EscalationTriggerCondition;
                  const isApproaching =
                    nextTrigger === "RESPONSE_APPROACHING" ||
                    nextTrigger === "RESOLUTION_APPROACHING";
                  updateLevel(index, {
                    triggerCondition: nextTrigger,
                    triggerThresholdPercentage: isApproaching ? 80 : 100,
                  });
                }}
              />

              <Input
                label="Trigger Threshold (%)"
                type="number"
                min={10}
                max={200}
                value={String(level.triggerThresholdPercentage)}
                onChange={(e) =>
                  updateLevel(index, {
                    triggerThresholdPercentage: Number(e.target.value) || 100,
                  })
                }
              />
            </div>

            <EscalationTargetSelector
              targetType={level.targetType}
              targetUserId={level.targetUserId}
              targetTeamId={level.targetTeamId}
              organizationUsers={organizationUsers}
              organizationTeams={organizationTeams}
              onTargetTypeChange={(val) =>
                updateLevel(index, { targetType: val })
              }
              onTargetUserChange={(val) =>
                updateLevel(index, { targetUserId: val })
              }
              onTargetTeamChange={(val) =>
                updateLevel(index, { targetTeamId: val })
              }
            />

            <Input
              label="Notification Description"
              value={level.notificationDescription}
              onChange={(e) =>
                updateLevel(index, {
                  notificationDescription: e.target.value,
                })
              }
              placeholder="Describe who is alerted and expected action..."
            />
          </Card>
        ))}
      </div>
    </div>
  );
}
