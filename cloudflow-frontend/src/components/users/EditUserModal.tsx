import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";

import { Button, Input, Modal, Select } from "@/components/common";
import { editUserSchema, type EditUserFormValues } from "@/schemas/user.schema";
import { ROLE_LABELS, ROLES, type UserRole } from "@/types/roles";
import type { Team } from "@/types/team.types";
import type { ManagedUser, UpdateUserPayload } from "@/types/user.types";

export interface EditUserModalProps {
  open: boolean;
  onClose: () => void;
  user: ManagedUser | null;
  teams: Team[];
  actorRole: UserRole | null;
  loading?: boolean;
  onSubmit: (payload: UpdateUserPayload) => Promise<void>;
}

export function EditUserModal({
  open,
  onClose,
  user,
  teams,
  actorRole,
  loading = false,
  onSubmit,
}: EditUserModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditUserFormValues>({
    resolver: zodResolver(editUserSchema),
    defaultValues: {
      fullName: "",
      email: "",
      role: ROLES.EMPLOYEE,
      teamId: "",
      accountStatus: "Active",
    },
  });

  useEffect(() => {
    if (user && open) {
      reset({
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        teamId: user.teamId ? String(user.teamId) : "",
        accountStatus: user.accountStatus,
      });
    }
  }, [open, reset, user]);

  const roleOptions = (
    actorRole === ROLES.SUPER_ADMIN
      ? [ROLES.SUPER_ADMIN, ROLES.ORG_ADMIN, ROLES.MANAGER, ROLES.EMPLOYEE]
      : [ROLES.ORG_ADMIN, ROLES.MANAGER, ROLES.EMPLOYEE]
  ).map((r) => ({ value: r, label: ROLE_LABELS[r] }));

  const teamOptions = [
    { value: "", label: "Unassigned" },
    ...teams.map((t) => ({ value: String(t.id), label: t.name })),
  ];

  const handleFormSubmit = async (values: EditUserFormValues) => {
    await onSubmit({
      fullName: values.fullName,
      email: values.email,
      role: values.role,
      teamId: values.teamId ? Number(values.teamId) : null,
      accountStatus: values.accountStatus,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={user ? `Edit ${user.fullName}` : "Edit User"}
      description="Update profile details, team assignment, and organization role."
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" form="edit-user-form" loading={loading}>
            Save Changes
          </Button>
        </>
      }
    >
      <form
        id="edit-user-form"
        onSubmit={handleSubmit(handleFormSubmit)}
        noValidate
        className="space-y-4"
      >
        <Input
          label="Full Name"
          required
          error={errors.fullName?.message}
          {...register("fullName")}
        />
        <Input
          label="Email Address"
          type="email"
          required
          error={errors.email?.message}
          {...register("email")}
        />
        <Select
          label="Role"
          required
          options={roleOptions}
          error={errors.role?.message}
          {...register("role")}
        />
        <Select
          label="Assigned Team"
          options={teamOptions}
          error={errors.teamId?.message}
          {...register("teamId")}
        />
        <Select
          label="Account Status"
          required
          options={[
            { value: "Active", label: "Active" },
            { value: "Inactive", label: "Inactive" },
          ]}
          error={errors.accountStatus?.message}
          {...register("accountStatus")}
        />
      </form>
    </Modal>
  );
}
