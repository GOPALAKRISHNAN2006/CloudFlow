import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { AlertTriangle, ArrowLeft, CheckCircle2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";

import { parseApiError } from "@/api/client";
import { AuthBanner, AuthLayout, PasswordInput } from "@/components/auth";
import { Button } from "@/components/common";
import {
  resetPasswordSchema,
  type ResetPasswordFormValues,
} from "@/schemas/auth.schema";
import { authService } from "@/services/auth.service";

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();

  // Capture token in state before scrubbing it from the browser address bar.
  const [token, setToken] = useState<string>(
    () => searchParams.get("token")?.trim() ?? ""
  );
  const [resetSuccess, setResetSuccess] = useState(false);

  useEffect(() => {
    const queryToken = searchParams.get("token")?.trim() ?? "";
    if (!queryToken) return;

    setToken((prev) => prev || queryToken);

    const cleanedParams = new URLSearchParams(searchParams);
    cleanedParams.delete("token");
    const nextSearch = cleanedParams.toString();
    navigate(
      `${location.pathname}${nextSearch ? `?${nextSearch}` : ""}`,
      { replace: true, state: location.state }
    );
  }, [location.pathname, location.state, navigate, searchParams]);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  });

  const passwordValue = watch("password") ?? "";

  const resetMutation = useMutation({
    mutationFn: (values: ResetPasswordFormValues) =>
      authService.resetPassword({
        token,
        new_password: values.password,
      }),
    onSuccess: () => {
      setResetSuccess(true);
    },
  });

  const apiError = resetMutation.error
    ? parseApiError(resetMutation.error)
    : null;

  // Treat explicit token error codes and HTTP 410 Gone as invalid/expired token;
  // ordinary HTTP 400 validation errors remain visible on the form.
  const isInvalidToken =
    !token ||
    apiError?.code === "INVALID_TOKEN" ||
    apiError?.code === "TOKEN_EXPIRED" ||
    apiError?.statusCode === 410;

  const onSubmit = (values: ResetPasswordFormValues) => {
    resetMutation.reset();
    resetMutation.mutate(values);
  };

  if (resetSuccess) {
    return (
      <AuthLayout
        title="Password updated"
        subtitle="Your CloudFlow credentials have been changed securely."
      >
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-status-success-bg text-status-success-text">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="text-sm text-ink-secondary">
            Your password has been reset. You can now sign in with your new
            password.
          </p>
          <Link
            to="/login"
            className="inline-flex w-full items-center justify-center rounded-md bg-brand-500 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-600"
          >
            Continue to Sign In
          </Link>
        </div>
      </AuthLayout>
    );
  }

  if (isInvalidToken) {
    return (
      <AuthLayout
        title="Invalid or expired reset link"
        subtitle="Password reset links are single-use and expire after a short period."
        footer={
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 font-medium text-brand-600 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Sign In
          </Link>
        }
      >
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-status-warning-bg text-status-warning-text">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="text-sm text-ink-secondary">
            {apiError?.message ??
              "The reset token is missing, invalid, or has expired. Request a new password reset link to continue."}
          </p>
          <Link
            to="/forgot-password"
            className="inline-flex w-full items-center justify-center rounded-md bg-brand-500 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-600"
          >
            Request New Reset Link
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Set a new password"
      subtitle="Choose a strong password for your CloudFlow account."
      footer={
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 font-medium text-brand-600 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Sign In
        </Link>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {apiError && (
          <AuthBanner
            variant="error"
            title="Unable to reset password"
            message={apiError.message}
            details={apiError.validationErrors}
          />
        )}

        <PasswordInput
          label="New Password"
          autoComplete="new-password"
          required
          placeholder="At least 10 chars with upper, lower, number & symbol"
          showStrength
          strengthValue={passwordValue}
          error={errors.password?.message}
          {...register("password")}
        />

        <PasswordInput
          label="Confirm New Password"
          autoComplete="new-password"
          required
          placeholder="Re-enter your new password"
          error={errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />

        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          loading={resetMutation.isPending}
        >
          Update Password
        </Button>
      </form>
    </AuthLayout>
  );
}
