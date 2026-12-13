import { Loader2 } from "lucide-react";

import { cn } from "@/utils/cn";

export type SpinnerSize = "xs" | "sm" | "md" | "lg";

const SIZE_CLASSES: Record<SpinnerSize, string> = {
  xs: "h-3.5 w-3.5",
  sm: "h-4 w-4",
  md: "h-6 w-6",
  lg: "h-8 w-8",
};

interface SpinnerProps {
  size?: SpinnerSize;
  className?: string;
  label?: string;
  decorative?: boolean;
}

export function Spinner({
  size = "md",
  className,
  label = "Loading",
  decorative = false,
}: SpinnerProps) {
  if (decorative) {
    return (
      <Loader2
        className={cn("animate-spin text-brand-500", SIZE_CLASSES[size], className)}
        aria-hidden="true"
      />
    );
  }

  return (
    <span className="inline-flex items-center justify-center" role="status" aria-label={label}>
      <Loader2
        className={cn("animate-spin text-brand-500", SIZE_CLASSES[size], className)}
        aria-hidden="true"
      />
      <span className="sr-only">{label}</span>
    </span>
  );
}

interface LoadingIndicatorProps {
  label?: string;
  size?: SpinnerSize;
  fullHeight?: boolean;
  className?: string;
}

export function LoadingIndicator({
  label = "Loading data...",
  size = "md",
  fullHeight = false,
  className,
}: LoadingIndicatorProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 py-8 text-center",
        fullHeight && "min-h-[260px]",
        className
      )}
      role="status"
      aria-live="polite"
    >
      <Spinner size={size} label={label} />
      <p className="text-sm font-medium text-ink-secondary">{label}</p>
    </div>
  );
}
