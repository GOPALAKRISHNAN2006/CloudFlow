import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
} from "lucide-react";

import { useToast } from "@/hooks/useToast";
import type { ToastVariant } from "@/types/design";
import { cn } from "@/utils/cn";

const VARIANT_STYLES: Record<
  ToastVariant,
  { container: string; icon: typeof Info; iconClass: string }
> = {
  success: {
    container: "border-status-success-border bg-surface-elevated",
    icon: CheckCircle2,
    iconClass: "text-status-success-text",
  },
  warning: {
    container: "border-status-warning-border bg-surface-elevated",
    icon: AlertTriangle,
    iconClass: "text-status-warning-text",
  },
  danger: {
    container: "border-status-danger-border bg-surface-elevated",
    icon: AlertCircle,
    iconClass: "text-status-danger-text",
  },
  info: {
    container: "border-status-info-border bg-surface-elevated",
    icon: Info,
    iconClass: "text-status-info-text",
  },
};

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
    >
      {toasts.map((toast) => {
        const style = VARIANT_STYLES[toast.variant];
        const Icon = style.icon;

        return (
          <div
            key={toast.id}
            role="status"
            className={cn(
              "pointer-events-auto flex items-start gap-3 rounded-lg border p-3.5 shadow-cf-lg",
              style.container
            )}
          >
            <Icon
              className={cn("mt-0.5 h-4 w-4 shrink-0", style.iconClass)}
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink-primary">
                {toast.title}
              </p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-ink-secondary">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => dismissToast(toast.id)}
              className="rounded p-1 text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink-primary"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
