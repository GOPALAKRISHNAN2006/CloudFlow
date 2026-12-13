import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from "react";

import { cn } from "@/utils/cn";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  leftIcon?: ReactNode;
  rightElement?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    id,
    label,
    helperText,
    error,
    leftIcon,
    rightElement,
    required,
    className,
    disabled,
    "aria-describedby": externalDescribedBy,
    ...props
  },
  ref
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const feedbackId = `${inputId}-feedback`;
  const hasError = Boolean(error);
  const describedBy =
    [error || helperText ? feedbackId : undefined, externalDescribedBy]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-ink-primary"
        >
          {label}
          {required && <span className="ml-1 text-red-500" aria-hidden="true">*</span>}
        </label>
      )}
      <div className="relative flex items-center">
        {leftIcon && (
          <span className="pointer-events-none absolute left-3 inline-flex text-ink-muted">
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          required={required}
          disabled={disabled}
          aria-invalid={hasError || undefined}
          aria-describedby={describedBy}
          className={cn(
            "h-9 w-full rounded-md border bg-surface-card px-3 text-sm text-ink-primary placeholder:text-ink-muted",
            "transition-colors duration-fast",
            "focus:outline-none focus:ring-2 focus:ring-brand-500/25 focus:border-brand-500",
            "disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:opacity-70",
            hasError
              ? "border-red-500 focus:border-red-500 focus:ring-red-500/25"
              : "border-surface-border-strong",
            leftIcon ? "pl-9" : "",
            rightElement ? "pr-9" : "",
            className
          )}
          {...props}
        />
        {rightElement && (
          <span className="absolute right-2.5 inline-flex items-center">
            {rightElement}
          </span>
        )}
      </div>
      {(error || helperText) && (
        <p
          id={feedbackId}
          className={cn(
            "text-xs",
            hasError ? "text-status-danger-text" : "text-ink-muted"
          )}
        >
          {error ?? helperText}
        </p>
      )}
    </div>
  );
});
