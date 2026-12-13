import { AlertCircle, CheckCircle2, Info } from "lucide-react";

import { cn } from "@/utils/cn";

export interface AuthBannerProps {
  variant: "error" | "success" | "info";
  title?: string;
  message: string;
  details?: string[];
}

const STYLES = {
  error: {
    box: "border-status-danger-border bg-status-danger-bg text-status-danger-text",
    icon: AlertCircle,
    role: "alert" as const,
  },
  success: {
    box: "border-status-success-border bg-status-success-bg text-status-success-text",
    icon: CheckCircle2,
    role: "status" as const,
  },
  info: {
    box: "border-status-info-border bg-status-info-bg text-status-info-text",
    icon: Info,
    role: "status" as const,
  },
};

export function AuthBanner({
  variant,
  title,
  message,
  details,
}: AuthBannerProps) {
  const cfg = STYLES[variant];
  const Icon = cfg.icon;

  return (
    <div
      role={cfg.role}
      className={cn(
        "flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-xs",
        cfg.box
      )}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1 space-y-1">
        {title && <p className="font-semibold">{title}</p>}
        <p className="leading-relaxed">{message}</p>
        {details && details.length > 0 && (
          <ul className="list-disc space-y-0.5 pl-4 pt-0.5">
            {details.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
