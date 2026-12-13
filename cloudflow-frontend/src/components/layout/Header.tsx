import { Menu, Moon, PanelLeftClose, PanelLeftOpen, Search, Sun, X } from "lucide-react";
import { useEffect, useRef } from "react";

import { Tooltip } from "@/components/common";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { NotificationMenu } from "@/components/layout/NotificationMenu";
import { UserMenu } from "@/components/layout/UserMenu";
import { useTheme } from "@/hooks/useTheme";
import type { BreadcrumbItem } from "@/types/design";

export interface HeaderProps {
  breadcrumbs: BreadcrumbItem[];
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  onOpenMobileMenu: () => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
}

export function Header({
  breadcrumbs,
  sidebarCollapsed,
  onToggleSidebar,
  onOpenMobileMenu,
  searchQuery,
  onSearchChange,
}: HeaderProps) {
  const { theme, toggleTheme } = useTheme();
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-surface-border bg-surface-card/95 px-4 backdrop-blur sm:px-6">
      {/* Left: Sidebar toggle + Breadcrumbs */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation drawer"
          className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-surface-border bg-surface-card text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink-primary md:hidden"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
        </button>

        <Tooltip
          content={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          placement="bottom"
          className="hidden md:inline-flex"
        >
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden md:inline-flex h-9 w-9 items-center justify-center rounded-md border border-surface-border bg-surface-card text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink-primary"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </Tooltip>

        <Breadcrumbs items={breadcrumbs} className="hidden sm:block" />
      </div>

      {/* Right: Search + Notification + Theme + UserMenu */}
      <div className="flex items-center gap-2.5">
        <div className="relative hidden md:block md:w-64 lg:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search projects, tasks, incidents..."
            aria-label="Search workspace"
            className="h-9 w-full rounded-md border border-surface-border bg-surface-subtle/60 pl-9 pr-14 text-xs text-ink-primary placeholder:text-ink-muted transition-colors focus:border-brand-500 focus:bg-surface-card focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-ink-muted hover:text-ink-primary"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : (
            <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-surface-border bg-surface-card px-1.5 py-0.5 font-mono text-[10px] text-ink-muted">
              Ctrl K
            </kbd>
          )}
        </div>

        <NotificationMenu />

        <Tooltip
          content={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          placement="bottom"
        >
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-surface-border bg-surface-card text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink-primary"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </Tooltip>

        <UserMenu />
      </div>
    </header>
  );
}
