import { ChevronDown } from "lucide-react";
import { forwardRef, useId, type SelectHTMLAttributes } from "react";

import { cn } from "@/utils/cn";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options: SelectOption[];
  placeholder?: string;
  helperText?: string;
  error?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  {
    id,
    label,
    options,
    placeholder,
    helperText,
    error,
    required,
    disabled,
    className,
    ...props
  },
  ref
) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const feedbackId = `${selectId}-feedback`;
  const hasError = Boolean(error);

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label
          htmlFor={selectId}
          className="block text-sm font-medium text-ink-primary"
        >
          {label}
          {required && <span className="ml-1 text-red-500" aria-hidden="true">*</span>}
        </label>
      )}
      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          required={required}
          disabled={disabled}
          aria-invalid={hasError || undefined}
          aria-describedby={error || helperText ? feedbackId : undefined}
          className={cn(
            "h-9 w-full appearance-none rounded-md border bg-surface-card pl-3 pr-9 text-sm text-ink-primary",
            "transition-colors duration-fast",
            "focus:outline-none focus:ring-2 focus:ring-brand-500/25 focus:border-brand-500",
            "disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:opacity-70",
            hasError
              ? "border-red-500 focus:border-red-500 focus:ring-red-500/25"
              : "border-surface-border-strong",
            className
          )}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
          aria-hidden="true"
        />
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
