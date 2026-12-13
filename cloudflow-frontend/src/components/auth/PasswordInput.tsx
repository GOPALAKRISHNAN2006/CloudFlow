import { Eye, EyeOff, Lock } from "lucide-react";
import { forwardRef, useId, useState } from "react";

import { Input, type InputProps } from "@/components/common";
import { evaluatePasswordStrength } from "@/schemas/auth.schema";
import { cn } from "@/utils/cn";

export interface PasswordInputProps
  extends Omit<InputProps, "type" | "rightElement"> {
  showStrength?: boolean;
  strengthValue?: string;
  showLeadingIcon?: boolean;
}

const STRENGTH_BAR_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: "bg-surface-border",
  1: "bg-red-500",
  2: "bg-amber-500",
  3: "bg-blue-500",
  4: "bg-emerald-500",
};

export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  function PasswordInput(
    {
      showStrength = false,
      strengthValue,
      showLeadingIcon = true,
      value,
      "aria-describedby": externalDescribedBy,
      ...props
    },
    ref
  ) {
    const [visible, setVisible] = useState(false);
    const strengthId = useId();

    const stringValue =
      typeof strengthValue === "string"
        ? strengthValue
        : typeof value === "string"
          ? value
          : "";
    const strength = showStrength
      ? evaluatePasswordStrength(stringValue)
      : null;
    const showMeter = Boolean(strength && stringValue.length > 0);
    const describedBy =
      [externalDescribedBy, showMeter ? strengthId : undefined]
        .filter(Boolean)
        .join(" ") || undefined;

    return (
      <div className="space-y-2">
        <Input
          ref={ref}
          type={visible ? "text" : "password"}
          value={value}
          aria-describedby={describedBy}
          leftIcon={
            showLeadingIcon ? (
              <Lock className="h-4 w-4" aria-hidden="true" />
            ) : undefined
          }
          rightElement={
            <button
              type="button"
              onClick={() => setVisible((prev) => !prev)}
              aria-label={visible ? "Hide password" : "Show password"}
              aria-pressed={visible}
              className="rounded p-1 text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
            >
              {visible ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          }
          {...props}
        />

        {showMeter && strength && (
          <div className="space-y-1">
            <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
              {([1, 2, 3, 4] as const).map((level) => (
                <span
                  key={level}
                  className={cn(
                    "h-1 rounded-full transition-colors",
                    strength.score >= level
                      ? STRENGTH_BAR_COLORS[strength.score]
                      : "bg-surface-subtle"
                  )}
                />
              ))}
            </div>
            <p
              id={strengthId}
              aria-live="polite"
              className="text-2xs text-ink-muted"
            >
              Password strength:{" "}
              <span className="font-medium text-ink-secondary">
                {strength.label}
              </span>
            </p>
          </div>
        )}
      </div>
    );
  }
);
