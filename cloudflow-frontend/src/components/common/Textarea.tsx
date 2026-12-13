import { forwardRef, useId, type TextareaHTMLAttributes } from "react";

import { cn } from "@/utils/cn";

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helperText?: string;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea(
    {
      id,
      label,
      helperText,
      error,
      required,
      disabled,
      rows = 4,
      className,
      ...props
    },
    ref
  ) {
    const generatedId = useId();
    const textareaId = id ?? generatedId;
    const feedbackId = `${textareaId}-feedback`;
    const hasError = Boolean(error);

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={textareaId}
            className="block text-sm font-medium text-ink-primary"
          >
            {label}
            {required && <span className="ml-1 text-red-500" aria-hidden="true">*</span>}
          </label>
        )}
        <textarea
          ref={ref}
          id={textareaId}
          rows={rows}
          required={required}
          disabled={disabled}
          aria-invalid={hasError || undefined}
          aria-describedby={error || helperText ? feedbackId : undefined}
          className={cn(
            "w-full rounded-md border bg-surface-card px-3 py-2 text-sm text-ink-primary placeholder:text-ink-muted",
            "transition-colors duration-fast",
            "focus:outline-none focus:ring-2 focus:ring-brand-500/25 focus:border-brand-500",
            "disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:opacity-70",
            hasError
              ? "border-red-500 focus:border-red-500 focus:ring-red-500/25"
              : "border-surface-border-strong",
            className
          )}
          {...props}
        />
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
  }
);
