import { cn } from "@/utils/cn";

export interface ProjectProgressProps {
  value: number;
  label?: string;
  showPercentage?: boolean;
  compact?: boolean;
  className?: string;
}

export function ProjectProgress({
  value,
  label = "Project completion",
  showPercentage = true,
  compact = false,
  className,
}: ProjectProgressProps) {
  const clamped = Math.min(100, Math.max(0, Math.round(value)));
  const fillClass =
    clamped === 100
      ? "bg-emerald-500"
      : clamped >= 50
        ? "bg-brand-500"
        : "bg-amber-500";

  return (
    <div className={cn("w-full space-y-1", className)}>
      {(showPercentage || !compact) && (
        <div className="flex items-center justify-between text-xs">
          {!compact && <span className="text-ink-secondary">{label}</span>}
          {showPercentage && (
            <span className="font-mono font-medium tabular-nums text-ink-primary">
              {clamped}%
            </span>
          )}
        </div>
      )}
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        className={cn(
          "w-full overflow-hidden rounded-full bg-surface-subtle",
          compact ? "h-1.5" : "h-2"
        )}
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-normal",
            fillClass
          )}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
