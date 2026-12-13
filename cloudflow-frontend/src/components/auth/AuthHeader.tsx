import { Layers, Moon, Sun } from "lucide-react";
import { Link } from "react-router-dom";

import { Tooltip } from "@/components/common";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/hooks/useTheme";

export function AuthHeader() {
  const { theme, toggleTheme } = useTheme();
  const { isAuthenticated } = useAuth();

  return (
    <header className="flex h-16 items-center justify-between px-4 sm:px-8">
      <Link
        to="/login"
        className="inline-flex items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
      >
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-500 text-white shadow-cf-xs">
          <Layers className="h-4 w-4" aria-hidden="true" />
        </div>
        <span className="text-base font-bold tracking-tight text-ink-primary">
          CloudFlow
        </span>
      </Link>

      <div className="flex items-center gap-3">
        {isAuthenticated && (
          <Link
            to="/dashboard"
            className="text-xs font-medium text-ink-secondary transition-colors hover:text-ink-primary"
          >
            Dashboard
          </Link>
        )}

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
      </div>
    </header>
  );
}
