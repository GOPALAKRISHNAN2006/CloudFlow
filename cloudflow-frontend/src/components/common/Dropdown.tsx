import { useEffect, useRef, useState, type ReactNode } from "react";

import { cn } from "@/utils/cn";

export interface DropdownItem {
  id: string;
  label: string;
  icon?: ReactNode;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
  dividerBefore?: boolean;
}

export interface DropdownProps {
  trigger: ReactNode;
  items?: DropdownItem[];
  children?: ReactNode;
  align?: "left" | "right";
  menuClassName?: string;
  label?: string;
}

export function Dropdown({
  trigger,
  items,
  children,
  align = "right",
  menuClassName,
  label = "Options menu",
}: DropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative inline-flex">
      <div
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setOpen((prev) => !prev);
          }
        }}
        role="button"
        tabIndex={0}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        className="inline-flex cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-md"
      >
        {trigger}
      </div>

      {open && (
        <div
          role="menu"
          className={cn(
            "absolute top-full z-40 mt-1.5 min-w-[12rem] rounded-lg border border-surface-border bg-surface-elevated p-1.5 shadow-cf-md",
            align === "right" ? "right-0" : "left-0",
            menuClassName
          )}
        >
          {items
            ? items.map((item) => (
                <div key={item.id}>
                  {item.dividerBefore && (
                    <div className="my-1 border-t border-surface-border" />
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    disabled={item.disabled}
                    onClick={() => {
                      if (!item.disabled) {
                        item.onClick();
                        setOpen(false);
                      }
                    }}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm transition-colors",
                      "disabled:cursor-not-allowed disabled:opacity-50",
                      item.danger
                        ? "text-status-danger-text hover:bg-status-danger-bg"
                        : "text-ink-primary hover:bg-surface-subtle"
                    )}
                  >
                    {item.icon && (
                      <span className="inline-flex shrink-0 text-current opacity-80">
                        {item.icon}
                      </span>
                    )}
                    <span>{item.label}</span>
                  </button>
                </div>
              ))
            : children}
        </div>
      )}
    </div>
  );
}
