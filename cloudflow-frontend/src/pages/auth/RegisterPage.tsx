import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { ArrowRight, Building2, Mail, User } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";

import { parseApiError } from "@/api/client";
import { AuthBanner, AuthLayout, PasswordInput } from "@/components/auth";
import { Button, Input } from "@/components/common";
import { useToast } from "@/hooks/useToast";
import { registerSchema, type RegisterFormValues } from "@/schemas/auth.schema";
import { authService } from "@/services/auth.service";

export function RegisterPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      organizationName: "",
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
      acceptTerms: false,
    },
  });

  const passwordValue = watch("password") ?? "";

  const registerMutation = useMutation({
    mutationFn: (values: RegisterFormValues) =>
      authService.register({
        organization_name: values.organizationName,
        full_name: values.fullName,
        email: values.email,
        password: values.password,
        accept_terms: values.acceptTerms,
      }),
    onSuccess: (_, variables) => {
      showToast({
        title: "Organization workspace created",
        description: "Check your inbox for your email verification link.",
        variant: "success",
      });
      navigate("/verify-email", {
        state: { email: variables.email, fromRegistration: true },
      });
    },
  });

  const apiError = registerMutation.error
    ? parseApiError(registerMutation.error)
    : null;

  const onSubmit = (values: RegisterFormValues) => {
    registerMutation.reset();
    registerMutation.mutate(values);
  };

  return (
    <AuthLayout
      title="Create your organization"
      subtitle="Set up a multi-tenant CloudFlow workspace for your engineering and operations teams."
      footer={
        <span>
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-semibold text-brand-600 hover:underline"
          >
            Sign in
          </Link>
        </span>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {apiError && (
          <AuthBanner
            variant="error"
            title="Registration failed"
            message={apiError.message}
            details={apiError.validationErrors}
          />
        )}

        <Input
          label="Organization Name"
          type="text"
          autoComplete="organization"
          required
          placeholder="Acme Cloud Corp"
          leftIcon={<Building2 className="h-4 w-4" aria-hidden="true" />}
          error={errors.organizationName?.message}
          {...register("organizationName")}
        />

        <Input
          label="Full Name"
          type="text"
          autoComplete="name"
          required
          placeholder="Aarav Mehta"
          leftIcon={<User className="h-4 w-4" aria-hidden="true" />}
          error={errors.fullName?.message}
          {...register("fullName")}
        />

        <Input
          label="Work Email"
          type="email"
          autoComplete="email"
          required
          placeholder="aarav@acmecloud.io"
          leftIcon={<Mail className="h-4 w-4" aria-hidden="true" />}
          error={errors.email?.message}
          {...register("email")}
        />

        <PasswordInput
          label="Password"
          autoComplete="new-password"
          required
          placeholder="At least 10 chars with upper, lower, number & symbol"
          showStrength
          strengthValue={passwordValue}
          error={errors.password?.message}
          {...register("password")}
        />

        <PasswordInput
          label="Confirm Password"
          autoComplete="new-password"
          required
          placeholder="Re-enter your password"
          error={errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />

        <div className="space-y-1">
          <label className="flex cursor-pointer items-start gap-2.5 text-xs text-ink-secondary">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 rounded border-surface-border-strong text-brand-500 focus:ring-brand-500"
              {...register("acceptTerms")}
            />
            <span>
              I agree to the CloudFlow{" "}
              <span className="font-medium text-ink-primary">
                Terms of Service
              </span>{" "}
              and{" "}
              <span className="font-medium text-ink-primary">
                Privacy Policy
              </span>
              .
            </span>
          </label>
          {errors.acceptTerms?.message && (
            <p className="text-xs text-status-danger-text" role="alert">
              {errors.acceptTerms.message}
            </p>
          )}
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          loading={registerMutation.isPending}
          rightIcon={<ArrowRight className="h-4 w-4" />}
        >
          Create Account
        </Button>
      </form>
    </AuthLayout>
  );
}
