import { Layers, X } from "lucide-react";
import { useEffect } from "react";
import { NavLink } from "react-router-dom";

import { Tooltip } from "@/components/common";
import { useAuth } from "@/hooks/useAuth";
import type { NavItem } from "@/types/design";
import { ROLES, formatRoleLabel, type UserRole } from "@/types/roles";
import { cn } from "@/utils/cn";
import { NAV_SECTION_LABELS, SIDEBAR_NAV_ITEMS } from "@/utils/navigation";

export interface SidebarProps {
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  previewRole?: UserRole;
}

const SECTIONS: NavItem["section"][] = ["workspace", "operations", "governance"];

export function Sidebar({
  collapsed,
  mobileOpen,
  onCloseMobile,
  previewRole,
}: SidebarProps) {
  const { role, organization } = useAuth();
  const effectiveRole = previewRole ?? role ?? ROLES.EMPLOYEE;
  const orgLabel =
    organization.name ??
    (organization.id !== null ? `Organization #${organization.id}` : "CloudFlow Workspace");
  const orgCode =
    organization.id !== null ? `org-${organization.id}` : "workspace";
  const orgInitials = orgLabel
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "CF";

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseMobile();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [mobileOpen, onCloseMobile]);

  const visibleItems = SIDEBAR_NAV_ITEMS.filter((item) =>
    item.roles.includes(effectiveRole)
  );

  const renderNavLinks = (isCollapsed: boolean) => (
    <nav aria-label="Primary navigation" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {SECTIONS.map((section) => {
        const sectionItems = visibleItems.filter(
          (item) => item.section === section
        );
        if (sectionItems.length === 0) return null;

        return (
          <div key={section}>
            {!isCollapsed && (
              <p className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                {NAV_SECTION_LABELS[section]}
              </p>
            )}
            <ul className="space-y-1">
              {sectionItems.map((item) => {
                const Icon = item.icon;
                const linkNode = (
                  <NavLink
                    to={item.path}
                    onClick={onCloseMobile}
                    className={({ isActive }) =>
                      cn(
                        "group flex items-center rounded-md text-sm font-medium transition-colors duration-fast",
                        isCollapsed
                          ? "justify-center px-2 py-2.5"
                          : "justify-between px-2.5 py-2",
                        isActive
                          ? "bg-brand-50 text-brand-700"
                          : "text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary"
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={cn(
                              "h-4 w-4 shrink-0",
                              isActive
                                ? "text-brand-600"
                                : "text-ink-muted group-hover:text-ink-primary"
                            )}
                          />
                          {!isCollapsed && (
                            <span className="truncate">{item.label}</span>
                          )}
                        </span>
                        {!isCollapsed && item.badge !== undefined && (
                          <span
                            className={cn(
                              "ml-2 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums",
                              isActive
                                ? "bg-brand-100 text-brand-700"
                                : "bg-surface-subtle text-ink-secondary"
                            )}
                          >
                            {item.badge}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                );

                return (
                  <li key={item.id}>
                    {isCollapsed ? (
                      <Tooltip content={item.label} placement="right">
                        {linkNode}
                      </Tooltip>
                    ) : (
                      linkNode
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );

  const brandHeader = (isCollapsed: boolean, showMobileClose = false) => (
    <div
      className={cn(
        "flex h-16 shrink-0 items-center border-b border-surface-border px-4",
        isCollapsed ? "justify-center" : "justify-between"
      )}
    >
      <NavLink
        to="/dashboard"
        className="flex items-center gap-2.5 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-md"
      >
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-500 text-white shadow-cf-xs">
          <Layers className="h-4 w-4" aria-hidden="true" />
        </div>
        {!isCollapsed && (
          <div className="min-w-0">
            <span className="block text-sm font-bold tracking-tight text-ink-primary">
              CloudFlow
            </span>
            <span className="block truncate font-mono text-[10px] text-ink-muted">
              {orgCode}
            </span>
          </div>
        )}
      </NavLink>

      {showMobileClose && (
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="rounded-md p-1.5 text-ink-muted hover:bg-surface-subtle hover:text-ink-primary"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      )}
    </div>
  );

  const footerNode = (isCollapsed: boolean) => (
    <div className="shrink-0 border-t border-surface-border p-3">
      {isCollapsed ? (
        <Tooltip content={orgLabel} placement="right">
          <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-md bg-surface-subtle font-mono text-xs font-semibold text-ink-secondary">
            {orgInitials}
          </div>
        </Tooltip>
      ) : (
        <div className="rounded-md border border-surface-border bg-surface-subtle/60 px-3 py-2">
          <p className="text-xs font-semibold text-ink-primary truncate">
            {orgLabel}
          </p>
          <p className="mt-0.5 text-2xs text-ink-muted">
            Role: {formatRoleLabel(effectiveRole)}
          </p>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop & Tablet persistent collapsible sidebar */}
      <aside
        aria-label="Sidebar"
        className={cn(
          "hidden md:flex md:flex-col md:shrink-0 border-r border-surface-border bg-surface-card transition-[width] duration-normal",
          collapsed ? "md:w-[72px]" : "md:w-64"
        )}
      >
        {brandHeader(collapsed)}
        {renderNavLinks(collapsed)}
        {footerNode(collapsed)}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-[1px]"
            aria-hidden="true"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-surface-border bg-surface-card shadow-cf-lg">
            {brandHeader(false, true)}
            {renderNavLinks(false)}
            {footerNode(false)}
          </aside>
        </div>
      )}
    </>
  );
}
