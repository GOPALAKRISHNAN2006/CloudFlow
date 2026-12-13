import { Select } from "@/components/common";
import {
  ESCALATION_TARGET_LABELS,
  type EscalationTargetType,
} from "@/types/escalation.types";
import type { Team } from "@/types/team.types";
import type { ManagedUser } from "@/types/user.types";

export interface EscalationTargetSelectorProps {
  targetType: EscalationTargetType;
  targetUserId: number | null;
  targetTeamId: number | null;
  organizationUsers: ManagedUser[];
  organizationTeams: Team[];
  onTargetTypeChange: (val: EscalationTargetType) => void;
  onTargetUserChange: (val: number | null) => void;
  onTargetTeamChange: (val: number | null) => void;
}

export function EscalationTargetSelector({
  targetType,
  targetUserId,
  targetTeamId,
  organizationUsers,
  organizationTeams,
  onTargetTypeChange,
  onTargetUserChange,
  onTargetTeamChange,
}: EscalationTargetSelectorProps) {
  const typeOptions: Array<{ value: EscalationTargetType; label: string }> = [
    { value: "ASSIGNEE", label: ESCALATION_TARGET_LABELS.ASSIGNEE },
    { value: "TEAM_LEAD", label: ESCALATION_TARGET_LABELS.TEAM_LEAD },
    { value: "MANAGER", label: ESCALATION_TARGET_LABELS.MANAGER },
    { value: "ORG_ADMIN", label: ESCALATION_TARGET_LABELS.ORG_ADMIN },
  ];

  const userOptions = [
    { value: "", label: "Role default (dynamic lookup)" },
    ...organizationUsers.map((u) => ({
      value: String(u.id),
      label: `${u.fullName} (${u.role})`,
    })),
  ];

  const teamOptions = [
    { value: "", label: "Incident response team" },
    ...organizationTeams.map((t) => ({
      value: String(t.id),
      label: t.name,
    })),
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <Select
        label="Target Role"
        value={targetType}
        options={typeOptions}
        onChange={(e) =>
          onTargetTypeChange(e.target.value as EscalationTargetType)
        }
      />

      <Select
        label="Specific User (Optional)"
        value={targetUserId !== null ? String(targetUserId) : ""}
        options={userOptions}
        onChange={(e) =>
          onTargetUserChange(e.target.value ? Number(e.target.value) : null)
        }
      />

      <Select
        label="Specific Team (Optional)"
        value={targetTeamId !== null ? String(targetTeamId) : ""}
        options={teamOptions}
        onChange={(e) =>
          onTargetTeamChange(e.target.value ? Number(e.target.value) : null)
        }
      />
    </div>
  );
}
