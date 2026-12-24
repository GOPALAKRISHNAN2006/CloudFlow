import {
  Bell,
  Building2,
  FolderCog,
  GitBranch,
  ServerCog,
  Shield,
  Timer,
  User,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
  useOutletContext,
} from "react-router-dom";

import { Badge, ConfirmDialog } from "@/components/common";
import { PageHeader } from "@/components/layout/PageHeader";
import { useAuth } from "@/hooks/useAuth";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { SETTINGS_DATA_MODE } from "@/services/settings.service";
import { ROLES, ROLE_LABELS, type UserRole } from "@/types/roles";
import type { SettingsCategory } from "@/types/settings.types";
import { cn } from "@/utils/cn";

export interface SettingsOutletContext {
  setSectionDirty: (dirty: boolean) => void;
}

export function useSettingsDirtyTracker() {
  return useOutletContext<SettingsOutletContext>();
}

interface SettingsNavEntry {
  id: SettingsCategory;
  label: string;
  path: string;
  group: "Personal" | "Workspace" | "Platform";
  icon: typeof User;
  roles: readonly UserRole[];
}

const SETTINGS_NAV: SettingsNavEntry[] = [
  {
    id: "profile",
    label: "My Profile",
    path: "/settings/profile",
    group: "Personal",
    icon: User,
    roles: [ROLES.SUPER_ADMIN, ROLES.ORG_ADMIN, ROLES.MANAGER, ROLES.EMPLOYEE],
  },
  {
    id: "security",
    label: "Security",
    path: "/settings/security",
    group: "Personal",
    icon: Shield,
    roles: [ROLES.SUPER_ADMIN, ROLES.ORG_ADMIN, ROLES.MANAGER, ROLES.EMPLOYEE],
  },
  {
    id: "notifications",
    label: "Notifications",
    path: "/settings/notifications",
    group: "Personal",
    icon: Bell,
    roles: [ROLES.SUPER_ADMIN, ROLES.ORG_ADMIN, ROLES.MANAGER, ROLES.EMPLOYEE],
  },
  {
    id: "organization",
    label: "Organization",
    path: "/settings/organization",
    group: "Workspace",
    icon: Building2,
    roles: [ROLES.SUPER_ADMIN, ROLES.ORG_ADMIN, ROLES.MANAGER],
  },
  {
    id: "workflows",
    label: "Workflow Defaults",
    path: "/settings/workflows",
    group: "Workspace",
    icon: GitBranch,
    roles: [ROLES.SUPER_ADMIN, ROLES.ORG_ADMIN, ROLES.MANAGER],
  },
  {
    id: "sla",
    label: "SLA Configuration",
    path: "/settings/sla",
    group: "Workspace",
    icon: Timer,
    roles: [ROLES.SUPER_ADMIN, ROLES.ORG_ADMIN, ROLES.MANAGER],
  },
  {
    id: "files",
    label: "File Management",
    path: "/settings/files",
    group: "Workspace",
    icon: FolderCog,
    roles: [ROLES.SUPER_ADMIN, ROLES.ORG_ADMIN, ROLES.MANAGER],
  },
  {
    id: "system",
    label: "System Preferences",
    path: "/settings/system",
    group: "Platform",
    icon: ServerCog,
    roles: [ROLES.SUPER_ADMIN],
  },
];

export function getDefaultSettingsPath(role: UserRole | null): string {
  if (role === ROLES.SUPER_ADMIN) return "/settings/profile";
  if (role === ROLES.ORG_ADMIN) return "/settings/profile";
  return "/settings/profile";
}

export function SettingsDefaultRedirect() {
  const { role } = useAuth();
  return <Navigate to={getDefaultSettingsPath(role)} replace />;
}

export function SettingsPage() {
  const { role, organization } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [isDirty, setIsDirty] = useState(false);
  const [pendingPath, setPendingPath] = useState<string | null>(null);

  const visibleItems = SETTINGS_NAV.filter(
    (item) => role !== null && item.roles.includes(role)
  );
  const activeItem =
    visibleItems.find((item) => location.pathname.startsWith(item.path)) ??
    visibleItems[0];

  useEffect(() => {
    setIsDirty(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  const handleNavigateSection = (targetPath: string) => {
    if (targetPath === location.pathname) return;
    if (isDirty) {
      setPendingPath(targetPath);
      return;
    }
    navigate(targetPath);
  };

  const setSectionDirty = useCallback((dirty: boolean) => {
    setIsDirty(dirty);
  }, []);

  const groups: Array<"Personal" | "Workspace" | "Platform"> = [
    "Personal",
    "Workspace",
    "Platform",
  ];

  return (
    <DashboardLayout
      breadcrumbs={[
        {
          label:
            role === ROLES.SUPER_ADMIN
              ? "Platform"
              : organization.name ?? "Workspace",
          href: "/dashboard",
        },
        { label: "Settings", href: "/settings/profile" },
        ...(activeItem ? [{ label: activeItem.label }] : []),
      ]}
    >
      <PageHeader
        title="Settings & Configuration"
        description="Manage personal preferences, tenant defaults, and permitted workspace rules."
        badge={
          <div className="flex flex-wrap items-center gap-2">
            {SETTINGS_DATA_MODE === "mock" && (
              <Badge variant="warning">Mock configuration store</Badge>
            )}
            {role && <Badge variant="brand">{ROLE_LABELS[role]}</Badge>}
            {isDirty && <Badge variant="warning">Unsaved changes</Badge>}
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside
          aria-label="Settings navigation"
          className="lg:col-span-3 space-y-5"
        >
          <div className="rounded-lg border border-surface-border bg-surface-card p-3 space-y-4">
            {groups.map((group) => {
              const items = visibleItems.filter((i) => i.group === group);
              if (items.length === 0) return null;
              return (
                <div key={group} className="space-y-1">
                  <p className="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    {group}
                  </p>
                  <nav aria-label={`${group} settings`} className="space-y-0.5">
                    {items.map((item) => {
                      const Icon = item.icon;
                      const active = location.pathname === item.path;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          aria-current={active ? "page" : undefined}
                          onClick={() => handleNavigateSection(item.path)}
                          className={cn(
                            "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm font-medium transition-colors",
                            active
                              ? "bg-brand-50 text-brand-700 dark:bg-brand-950/50 dark:text-brand-300"
                              : "text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary"
                          )}
                        >
                          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span className="truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </nav>
                </div>
              );
            })}
          </div>
        </aside>

        <div className="lg:col-span-9 min-w-0">
          {isDirty && (
            <div
              role="status"
              className="mb-4 rounded-lg border border-status-warning-border bg-status-warning-bg px-4 py-2.5 text-xs text-status-warning-text"
            >
              You have unsaved changes in this section. Save or discard your edits before switching sections.
            </div>
          )}

          <Outlet context={{ setSectionDirty } satisfies SettingsOutletContext} />
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(pendingPath)}
        onClose={() => setPendingPath(null)}
        variant="warning"
        title="Discard unsaved changes?"
        description="Leaving this settings section will discard edits you have not saved."
        confirmLabel="Discard Changes"
        onConfirm={() => {
          const dest = pendingPath;
          setPendingPath(null);
          setIsDirty(false);
          if (dest) navigate(dest);
        }}
      />
    </DashboardLayout>
  );
}
