import { zodResolver } from "@hookform/resolvers/zod";
import { ShieldCheck, Trash2, UserPlus, Users } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { ApiClientError } from "@/api/client";
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  Modal,
  Select,
  Table,
  type TableColumn,
} from "@/components/common";
import { UserRoleBadge } from "@/components/users/UserStatusBadges";
import {
  addProjectMemberSchema,
  type AddProjectMemberFormValues,
} from "@/schemas/project.schema";
import {
  PROJECT_MEMBER_ROLE_LABELS,
  type AddProjectMemberPayload,
  type Project,
  type ProjectMember,
  type ProjectMemberRole,
} from "@/types/project.types";
import type { ManagedUser } from "@/types/user.types";

export interface ProjectMembersProps {
  project: Project;
  organizationUsers: ManagedUser[];
  canManage: boolean;
  addingMember: boolean;
  removingMember: boolean;
  onAddMember: (payload: AddProjectMemberPayload) => Promise<void>;
  onRemoveMember: (userId: number) => Promise<void>;
}

const PROJECT_ROLE_BADGE: Record<ProjectMemberRole, "brand" | "info" | "neutral"> = {
  LEAD: "brand",
  CONTRIBUTOR: "info",
  VIEWER: "neutral",
};

export function ProjectMembers({
  project,
  organizationUsers,
  canManage,
  addingMember,
  removingMember,
  onAddMember,
  onRemoveMember,
}: ProjectMembersProps) {
  const [addOpen, setAddOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [removeTarget, setRemoveTarget] = useState<ProjectMember | null>(null);

  const memberIds = new Set(project.members.map((m) => m.userId));
  const candidateUsers = organizationUsers.filter(
    (u) => u.organizationId === project.organizationId && !memberIds.has(u.id)
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AddProjectMemberFormValues>({
    resolver: zodResolver(addProjectMemberSchema),
    defaultValues: {
      userId: 0,
      projectRole: "CONTRIBUTOR",
    },
  });

  const openAddModal = () => {
    setFormError(null);
    reset({
      userId: candidateUsers[0]?.id ?? 0,
      projectRole: "CONTRIBUTOR",
    });
    setAddOpen(true);
  };

  const handleAssignSubmit = async (values: AddProjectMemberFormValues) => {
    setFormError(null);
    try {
      await onAddMember({
        userId: values.userId,
        projectRole: values.projectRole,
      });
      setAddOpen(false);
    } catch (error) {
      setFormError(
        error instanceof ApiClientError || error instanceof Error
          ? error.message
          : "Could not add project member."
      );
    }
  };

  const columns: TableColumn<ProjectMember>[] = [
    {
      key: "member",
      header: "Member",
      render: (m) => (
        <div className="flex items-center gap-3">
          <Avatar name={m.fullName} size="sm" />
          <div>
            <p className="font-medium text-ink-primary">
              {m.fullName}
              {m.userId === project.ownerId && (
                <Badge variant="brand" size="sm" className="ml-2">
                  Owner
                </Badge>
              )}
            </p>
            <p className="text-xs text-ink-muted">{m.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: "projectRole",
      header: "Project Role",
      render: (m) => (
        <Badge variant={PROJECT_ROLE_BADGE[m.projectRole]} size="sm">
          {PROJECT_MEMBER_ROLE_LABELS[m.projectRole]}
        </Badge>
      ),
    },
    {
      key: "orgRole",
      header: "Workspace Role",
      render: (m) => <UserRoleBadge role={m.organizationRole} />,
    },
    {
      key: "addedAt",
      header: "Assigned",
      render: (m) => (
        <span className="text-xs tabular-nums text-ink-secondary">
          {m.addedAt}
        </span>
      ),
    },
    ...(canManage
      ? [
          {
            key: "actions",
            header: "",
            align: "right" as const,
            render: (m: ProjectMember) =>
              m.userId === project.ownerId ? (
                <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Project owner
                </span>
              ) : (
                <Button
                  variant="ghost"
                  size="sm"
                  leftIcon={
                    <Trash2 className="h-3.5 w-3.5 text-status-danger-text" />
                  }
                  onClick={() => setRemoveTarget(m)}
                >
                  Remove
                </Button>
              ),
          },
        ]
      : []),
  ];

  const userOptions = [
    {
      value: "0",
      label:
        candidateUsers.length > 0
          ? "Select organization user..."
          : "All organization users already assigned",
    },
    ...candidateUsers.map((u) => ({
      value: String(u.id),
      label: `${u.fullName} (${u.email})`,
    })),
  ];

  const roleOptions = (["LEAD", "CONTRIBUTOR", "VIEWER"] as const).map(
    (role) => ({
      value: role,
      label: PROJECT_MEMBER_ROLE_LABELS[role],
    })
  );

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Project Members</CardTitle>
          <CardDescription>
            Project-level roster for {project.key}. Assigning a project member
            does not alter organization membership or workspace roles.
          </CardDescription>
        </div>
        {canManage && (
          <Button
            variant="primary"
            size="sm"
            leftIcon={<UserPlus className="h-4 w-4" />}
            onClick={openAddModal}
          >
            Add Member
          </Button>
        )}
      </CardHeader>

      <CardContent>
        <Table
          columns={columns}
          data={project.members}
          rowKey={(m) => String(m.userId)}
          emptyIcon={<Users className="h-6 w-6" />}
          emptyTitle="No project members"
          emptyDescription="Assign users from this organization to collaborate on this project."
        />
      </CardContent>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title={`Add Member · ${project.key}`}
        description={`Only active members of ${project.organizationName} can be assigned to this project.`}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setAddOpen(false)}
              disabled={addingMember}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="add-project-member-form"
              loading={addingMember}
              disabled={candidateUsers.length === 0}
            >
              Assign Member
            </Button>
          </>
        }
      >
        <form
          id="add-project-member-form"
          onSubmit={handleSubmit((values) => void handleAssignSubmit(values))}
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
            label="Organization User"
            required
            options={userOptions}
            error={errors.userId?.message}
            {...register("userId")}
          />

          <Select
            label="Project Role"
            required
            options={roleOptions}
            error={errors.projectRole?.message}
            {...register("projectRole")}
          />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(removeTarget)}
        onClose={() => setRemoveTarget(null)}
        loading={removingMember}
        variant="danger"
        title="Remove project member?"
        description={
          removeTarget
            ? `Remove ${removeTarget.fullName} from ${project.name}? They will remain a member of ${project.organizationName}.`
            : ""
        }
        confirmLabel="Remove member"
        onConfirm={() => {
          if (!removeTarget) return;
          void onRemoveMember(removeTarget.userId).then(() =>
            setRemoveTarget(null)
          );
        }}
      />
    </Card>
  );
}
