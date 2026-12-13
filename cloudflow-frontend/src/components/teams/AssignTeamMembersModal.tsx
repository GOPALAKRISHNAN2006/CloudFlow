import { useEffect, useRef, useState } from "react";

import { Avatar, Button, Modal } from "@/components/common";
import { formatRoleLabel } from "@/types/roles";
import type { ManagedUser } from "@/types/user.types";

export interface AssignTeamMembersModalProps {
  open: boolean;
  onClose: () => void;
  teamName: string;
  managerId: number;
  availableUsers: ManagedUser[];
  initialMemberIds: number[];
  loading?: boolean;
  onSave: (memberIds: number[]) => Promise<void>;
}

export function AssignTeamMembersModal({
  open,
  onClose,
  teamName,
  managerId,
  availableUsers,
  initialMemberIds,
  loading = false,
  onSave,
}: AssignTeamMembersModalProps) {
  const [selectedIds, setSelectedIds] = useState<number[]>(initialMemberIds);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setSelectedIds(Array.from(new Set([managerId, ...initialMemberIds])));
    }
    wasOpenRef.current = open;
  }, [initialMemberIds, managerId, open]);

  const toggleUser = (userId: number) => {
    if (userId === managerId) return;
    setSelectedIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Assign Members · ${teamName}`}
      description="Select organization members belonging to this team. The team manager remains assigned."
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            loading={loading}
            onClick={() => void onSave(selectedIds)}
          >
            Save Members
          </Button>
        </>
      }
    >
      <div className="space-y-2">
        {availableUsers.length === 0 ? (
          <p className="py-4 text-center text-sm text-ink-muted">
            No users found in this organization.
          </p>
        ) : (
          availableUsers.map((member) => {
            const isManager = member.id === managerId;
            const checked = selectedIds.includes(member.id);

            return (
              <label
                key={member.id}
                className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-surface-border px-3 py-2.5 hover:bg-surface-subtle/60"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={isManager}
                    onChange={() => toggleUser(member.id)}
                    className="h-4 w-4 rounded border-surface-border-strong text-brand-500 focus:ring-brand-500"
                  />
                  <Avatar name={member.fullName} size="sm" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-ink-primary">
                      {member.fullName}
                      {isManager && (
                        <span className="ml-2 text-2xs font-normal text-brand-600">
                          (Manager)
                        </span>
                      )}
                    </span>
                    <span className="block truncate text-xs text-ink-muted">
                      {member.email}
                    </span>
                  </span>
                </span>
                <span className="text-xs text-ink-secondary shrink-0">
                  {formatRoleLabel(member.role)}
                </span>
              </label>
            );
          })
        )}
      </div>
    </Modal>
  );
}
