import type { ReactNode } from "react";

import type { SemanticVariant } from "@/types/design";
import { cn } from "@/utils/cn";

export interface BadgeProps {
  children: ReactNode;
  variant?: SemanticVariant;
  size?: "sm" | "md";
  dot?: boolean;
  className?: string;
}

const VARIANT_CLASSES: Record<SemanticVariant, string> = {
  neutral:
    "bg-surface-subtle text-ink-secondary border-surface-border",
  brand:
    "bg-brand-50 text-brand-700 border-brand-200",
  success:
    "bg-status-success-bg text-status-success-text border-status-success-border",
  warning:
    "bg-status-warning-bg text-status-warning-text border-status-warning-border",
  danger:
    "bg-status-danger-bg text-status-danger-text border-status-danger-border",
  info:
    "bg-status-info-bg text-status-info-text border-status-info-border",
};

const DOT_CLASSES: Record<SemanticVariant, string> = {
  neutral: "bg-slate-400",
  brand: "bg-brand-500",
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  danger: "bg-red-500",
  info: "bg-blue-500",
};

export function Badge({
  children,
  variant = "neutral",
  size = "md",
  dot = false,
  className,
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap",
        size === "sm" ? "px-2 py-0.5 text-2xs" : "px-2.5 py-0.5 text-xs",
        VARIANT_CLASSES[variant],
        className
      )}
    >
      {dot && (
        <span
          className={cn("h-1.5 w-1.5 rounded-full", DOT_CLASSES[variant])}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
}
