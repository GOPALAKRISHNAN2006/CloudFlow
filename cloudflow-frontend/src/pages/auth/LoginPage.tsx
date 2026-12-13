import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { ArrowRight, Mail } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { parseApiError } from "@/api/client";
import { AuthBanner, AuthLayout, PasswordInput } from "@/components/auth";
import { Button, Input } from "@/components/common";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { getSafeRedirectPath } from "@/routes";
import { loginSchema, type LoginFormValues } from "@/schemas/auth.schema";

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, clearSessionExpired } = useAuth();
  const { showToast } = useToast();

  const redirectTarget = getSafeRedirectPath(location.state, "/dashboard");

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
      rememberMe: false,
    },
  });

  const loginMutation = useMutation({
    mutationFn: (values: LoginFormValues) =>
      login({
        email: values.email,
        password: values.password,
        remember_me: values.rememberMe,
      }),
    onSuccess: (session) => {
      clearSessionExpired();
      showToast({
        title: `Welcome back, ${session.user.full_name}`,
        description: "Signed in securely.",
        variant: "success",
      });
      navigate(redirectTarget, { replace: true });
    },
  });

  const apiError = loginMutation.error
    ? parseApiError(loginMutation.error)
    : null;

  const onSubmit = (values: LoginFormValues) => {
    if (loginMutation.isPending) return;
    loginMutation.reset();
    loginMutation.mutate(values);
  };

  return (
    <AuthLayout
      title="Sign in to CloudFlow"
      subtitle="Access your organization's workflows, projects, and incident console."
      footer={
        <span>
          New to CloudFlow?{" "}
          <Link
            to="/register"
            className="font-semibold text-brand-600 hover:underline"
          >
            Create an organization
          </Link>
        </span>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {apiError && (
          <AuthBanner
            variant="error"
            title="Unable to sign in"
            message={apiError.message}
            details={apiError.validationErrors}
          />
        )}

        <Input
          label="Work Email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@company.com"
          leftIcon={<Mail className="h-4 w-4" aria-hidden="true" />}
          error={errors.email?.message}
          {...register("email")}
        />

        <PasswordInput
          label="Password"
          autoComplete="current-password"
          required
          placeholder="Enter your password"
          error={errors.password?.message}
          {...register("password")}
        />

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-ink-secondary">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-surface-border-strong text-brand-500 focus:ring-brand-500"
              {...register("rememberMe")}
            />
            <span>Remember me on this device</span>
          </label>

          <Link
            to="/forgot-password"
            className="text-xs font-medium text-brand-600 hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          loading={loginMutation.isPending}
          rightIcon={<ArrowRight className="h-4 w-4" />}
        >
          Sign In
        </Button>
      </form>
    </AuthLayout>
  );
}
