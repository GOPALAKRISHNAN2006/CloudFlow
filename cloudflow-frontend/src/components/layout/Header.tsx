import { Menu, Moon, PanelLeftClose, PanelLeftOpen, Sun } from "lucide-react";
import { useEffect, useState } from "react";

import { Tooltip } from "@/components/common";
import { CommandPalette } from "@/components/command-palette/CommandPalette";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { NotificationMenu } from "@/components/layout/NotificationMenu";
import { UserMenu } from "@/components/layout/UserMenu";
import { GlobalSearch } from "@/components/search/GlobalSearch";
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
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.matches("input, textarea, [contenteditable='true']")) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandPaletteOpen(true);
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
        <input
          type="search"
          value={searchQuery}
          onChange={(event) => onSearchChange(event.target.value)}
          aria-label="Search workspace"
          className="sr-only"
        />
        <GlobalSearch />
        <CommandPalette open={commandPaletteOpen} onClose={() => setCommandPaletteOpen(false)} />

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
