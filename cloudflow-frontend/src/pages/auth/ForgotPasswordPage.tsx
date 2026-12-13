import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { ArrowLeft, Mail, Send } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";

import { parseApiError } from "@/api/client";
import { AuthBanner, AuthLayout } from "@/components/auth";
import { Button, Input } from "@/components/common";
import {
  forgotPasswordSchema,
  type ForgotPasswordFormValues,
} from "@/schemas/auth.schema";
import { authService } from "@/services/auth.service";

export function ForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const forgotMutation = useMutation({
    mutationFn: (values: ForgotPasswordFormValues) =>
      authService.forgotPassword({ email: values.email }),
    onSuccess: () => {
      setSubmitted(true);
    },
  });

  const apiError = forgotMutation.error
    ? parseApiError(forgotMutation.error)
    : null;

  const onSubmit = (values: ForgotPasswordFormValues) => {
    forgotMutation.reset();
    forgotMutation.mutate(values);
  };

  const handleSendAnother = () => {
    forgotMutation.reset();
    reset({ email: "" });
    setSubmitted(false);
  };

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your work email and we will send reset instructions if an account exists."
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
      {submitted ? (
        <div className="space-y-4">
          <AuthBanner
            variant="success"
            title="Check your inbox"
            message="If an account matches that email address, we have sent password reset instructions. Please check your spam folder if it does not arrive shortly."
          />
          <Button variant="outline" fullWidth onClick={handleSendAnother}>
            Send another request
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          {apiError && (
            <AuthBanner
              variant="error"
              title="Request failed"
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

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={forgotMutation.isPending}
            rightIcon={<Send className="h-4 w-4" />}
          >
            Send Reset Instructions
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
