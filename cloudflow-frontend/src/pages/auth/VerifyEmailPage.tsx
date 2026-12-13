import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Mail,
  RefreshCw,
  Send,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";

import { parseApiError } from "@/api/client";
import { AuthBanner, AuthLayout } from "@/components/auth";
import { Button, Input, LoadingIndicator } from "@/components/common";
import {
  resendVerificationSchema,
  type ResendVerificationFormValues,
} from "@/schemas/auth.schema";
import { authService } from "@/services/auth.service";

interface VerifyEmailLocationState {
  email?: string;
  fromRegistration?: boolean;
}

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = (location.state as VerifyEmailLocationState | null) ?? null;

  const initialEmail = locationState?.email?.trim() ?? "";
  const fromRegistration = Boolean(locationState?.fromRegistration);

  // Capture verification token into state before stripping it from the URL.
  const [token, setToken] = useState<string>(
    () => searchParams.get("token")?.trim() ?? ""
  );
  const triggeredTokenRef = useRef<string | null>(null);
  const [resentSuccess, setResentSuccess] = useState(false);

  const verifyMutation = useMutation({
    mutationFn: (verificationToken: string) =>
      authService.verifyEmail({ token: verificationToken }),
  });

  useEffect(() => {
    const queryToken = searchParams.get("token")?.trim() ?? "";
    const hasEmailQuery = searchParams.has("email");

    if (queryToken) {
      setToken((prev) => prev || queryToken);
    }

    if (queryToken || hasEmailQuery) {
      const cleanedParams = new URLSearchParams(searchParams);
      cleanedParams.delete("token");
      cleanedParams.delete("email");
      const nextSearch = cleanedParams.toString();
      navigate(
        `${location.pathname}${nextSearch ? `?${nextSearch}` : ""}`,
        { replace: true, state: location.state }
      );
    }
  }, [location.pathname, location.state, navigate, searchParams]);

  useEffect(() => {
    if (token && triggeredTokenRef.current !== token) {
      triggeredTokenRef.current = token;
      verifyMutation.mutate(token);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResendVerificationFormValues>({
    resolver: zodResolver(resendVerificationSchema),
    defaultValues: { email: initialEmail },
  });

  const resendMutation = useMutation({
    mutationFn: (values: ResendVerificationFormValues) =>
      authService.resendVerification({ email: values.email }),
    onSuccess: () => {
      setResentSuccess(true);
    },
  });

  const verifyError = verifyMutation.error
    ? parseApiError(verifyMutation.error)
    : null;
  const resendError = resendMutation.error
    ? parseApiError(resendMutation.error)
    : null;

  const isTokenRejected =
    Boolean(verifyError) &&
    verifyError?.code !== "AUTH_BACKEND_NOT_CONNECTED" &&
    (verifyError?.statusCode === 410 ||
      verifyError?.code === "INVALID_TOKEN" ||
      verifyError?.code === "TOKEN_EXPIRED");

  const isTransientError =
    Boolean(token) &&
    Boolean(verifyError) &&
    !isTokenRejected &&
    (verifyError?.isNetworkError ||
      verifyError?.code === "NETWORK_ERROR" ||
      verifyError?.code === "AUTH_BACKEND_NOT_CONNECTED" ||
      (verifyError?.statusCode ?? 0) >= 500);

  const handleRetryVerification = () => {
    if (!token || verifyMutation.isPending) return;
    verifyMutation.reset();
    verifyMutation.mutate(token);
  };

  return (
    <AuthLayout
      title="Email verification"
      subtitle="Confirm your work email address to activate your CloudFlow workspace access."
      footer={
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 font-medium text-brand-600 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Return to Sign In
        </Link>
      }
    >
      {token && verifyMutation.isPending ? (
        <LoadingIndicator label="Verifying your email address..." />
      ) : token && verifyMutation.isSuccess ? (
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-status-success-bg text-status-success-text">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-ink-primary">
              Email verified
            </h2>
            <p className="text-sm text-ink-secondary">
              {verifyMutation.data.message ||
                "Your email address has been verified. You may now sign in."}
            </p>
          </div>
          <Link
            to="/login"
            className="inline-flex w-full items-center justify-center rounded-md bg-brand-500 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-600"
          >
            Continue to Sign In
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {!token && fromRegistration && (
            <AuthBanner
              variant="success"
              title="Verification email dispatched"
              message={
                initialEmail
                  ? `We sent an activation link to ${initialEmail}. Open the link in your inbox or request another copy below.`
                  : "We sent an activation link to your inbox. Open the link or request another copy below."
              }
            />
          )}

          {!token && !fromRegistration && (
            <AuthBanner
              variant="info"
              title="Verification token required"
              message="Open the verification link sent to your email, or request a new verification email below."
            />
          )}

          {isTokenRejected && verifyError && (
            <div className="flex flex-col items-center gap-2 rounded-lg border border-status-warning-border bg-status-warning-bg p-4 text-center text-xs text-status-warning-text">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              <p className="font-semibold">Invalid or expired verification token</p>
              <p>{verifyError.message}</p>
            </div>
          )}

          {verifyError && !isTokenRejected && (
            <div className="space-y-2.5">
              <AuthBanner
                variant="error"
                title="Verification failed"
                message={verifyError.message}
                details={verifyError.validationErrors}
              />
              {isTransientError && (
                <Button
                  type="button"
                  variant="outline"
                  fullWidth
                  onClick={handleRetryVerification}
                  loading={verifyMutation.isPending}
                  leftIcon={<RefreshCw className="h-4 w-4" />}
                >
                  Retry Verification
                </Button>
              )}
            </div>
          )}

          {resentSuccess && (
            <AuthBanner
              variant="success"
              title="Verification email requested"
              message="If an unverified account matches that email, a new verification link has been sent."
            />
          )}

          {resendError && (
            <AuthBanner
              variant="error"
              title="Could not resend verification email"
              message={resendError.message}
              details={resendError.validationErrors}
            />
          )}

          <form
            onSubmit={handleSubmit((values) => {
              setResentSuccess(false);
              resendMutation.reset();
              resendMutation.mutate(values);
            })}
            noValidate
            className="space-y-3"
          >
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
              loading={resendMutation.isPending}
              rightIcon={<Send className="h-4 w-4" />}
            >
              Resend Verification Email
            </Button>
          </form>
        </div>
      )}
    </AuthLayout>
  );
}
