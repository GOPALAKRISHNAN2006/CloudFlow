import { ChevronDown, FolderOpen, LogOut, Settings, Shield, User } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { Avatar, ConfirmDialog, Dropdown } from "@/components/common";
import type { DropdownItem } from "@/components/common";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { formatRoleLabel } from "@/types/roles";
import { MODULE_ROLE_ACCESS } from "@/utils/navigation";

export function UserMenu() {
  const navigate = useNavigate();
  const { user, role, organization, logout } = useAuth();
  const { showToast } = useToast();
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const displayName = user?.full_name ?? "Workspace User";
  const displayEmail = user?.email ?? "";
  const displayRole = formatRoleLabel(role ?? user?.role);
  const orgBadge =
    organization.name ??
    (organization.id !== null ? `org-${organization.id}` : "workspace");

  const canAccessOrganizations =
    role !== null && Boolean(MODULE_ROLE_ACCESS.organizations?.includes(role));
  const canAccessAuditLogs =
    role !== null && Boolean(MODULE_ROLE_ACCESS["audit-logs"]?.includes(role));

  const items: DropdownItem[] = [
    {
      id: "profile",
      label: "Profile & Preferences",
      icon: <User className="h-4 w-4" />,
      onClick: () => navigate("/settings"),
    },
    {
      id: "files-library",
      label: "Files & Attachments",
      icon: <FolderOpen className="h-4 w-4" />,
      onClick: () => navigate("/files"),
    },
    ...(canAccessOrganizations
      ? [
          {
            id: "org-settings",
            label: "Organization Settings",
            icon: <Settings className="h-4 w-4" />,
            onClick: () => navigate("/organizations"),
          },
        ]
      : []),
    ...(canAccessAuditLogs
      ? [
          {
            id: "security",
            label: "Audit & Security",
            icon: <Shield className="h-4 w-4" />,
            onClick: () => navigate("/audit-logs"),
          },
        ]
      : []),
    {
      id: "logout",
      label: "Sign out",
      icon: <LogOut className="h-4 w-4" />,
      danger: true,
      dividerBefore: true,
      onClick: () => setConfirmSignOut(true),
    },
  ];

  const handleConfirmSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await logout();
      setConfirmSignOut(false);
      showToast({
        title: "Signed out",
        description: "Your CloudFlow session has been cleared.",
        variant: "info",
      });
      navigate("/login", { replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <>
      <Dropdown
        label="User account menu"
        align="right"
        menuClassName="w-60"
        trigger={
          <div className="flex items-center gap-2.5 rounded-lg border border-transparent px-2 py-1 transition-colors hover:border-surface-border hover:bg-surface-subtle">
            <Avatar name={displayName} size="sm" status="online" />
            <div className="hidden text-left md:block">
              <p className="text-xs font-semibold leading-tight text-ink-primary">
                {displayName}
              </p>
              <p className="text-2xs leading-tight text-ink-muted">
                {displayRole}
              </p>
            </div>
            <ChevronDown
              className="hidden h-3.5 w-3.5 text-ink-muted md:block"
              aria-hidden="true"
            />
          </div>
        }
      >
        <div className="border-b border-surface-border px-2.5 py-2 mb-1">
          <p className="text-xs font-semibold text-ink-primary truncate">
            {displayName}
          </p>
          {displayEmail && (
            <p className="text-2xs text-ink-muted truncate">{displayEmail}</p>
          )}
          <p className="mt-1 font-mono text-2xs text-brand-600 truncate">
            {orgBadge}
          </p>
        </div>
        {items.map((item) => (
          <div key={item.id}>
            {item.dividerBefore && (
              <div className="my-1 border-t border-surface-border" />
            )}
            <button
              type="button"
              role="menuitem"
              onClick={item.onClick}
              className={
                item.danger
                  ? "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm text-status-danger-text transition-colors hover:bg-status-danger-bg"
                  : "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm text-ink-primary transition-colors hover:bg-surface-subtle"
              }
            >
              <span className="inline-flex shrink-0 opacity-80">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          </div>
        ))}
      </Dropdown>

      <ConfirmDialog
        open={confirmSignOut}
        onClose={() => setConfirmSignOut(false)}
        onConfirm={() => void handleConfirmSignOut()}
        loading={signingOut}
        title="Sign out of CloudFlow?"
        description="Your active workspace session will end and you will be redirected to the login screen."
        confirmLabel="Sign out"
        variant="danger"
      />
    </>
  );
}
