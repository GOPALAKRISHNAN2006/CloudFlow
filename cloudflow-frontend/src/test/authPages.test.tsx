import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import App from "@/App";
import { ApiClientError, extractValidationDetails } from "@/api/client";
import { clearAccessToken } from "@/api/tokenStore";
import { ToastContainer } from "@/components/common";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { ToastProvider } from "@/context/ToastContext";
import { authService } from "@/services/auth.service";

function LocationTracker() {
  const location = useLocation();
  return (
    <output data-testid="location-tracker">
      {`${location.pathname}${location.search}`}
    </output>
  );
}

function renderAppAt(initialPath: string) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <MemoryRouter initialEntries={[initialPath]}>
              <LocationTracker />
              <App />
              <ToastContainer />
            </MemoryRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

describe("CloudFlow Task 3 – Authentication Pages & Hardening", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    clearAccessToken();
    window.localStorage.clear();
    document.documentElement.classList.remove("dark");

    vi.spyOn(authService, "refreshSession").mockRejectedValue(
      new ApiClientError({
        message: "No active session",
        statusCode: 401,
        code: "HTTP_401",
      })
    );
  });

  it("validates LoginPage required/invalid email, password toggle, loading state, and API error", async () => {
    let rejectLogin!: (err: unknown) => void;
    vi.spyOn(authService, "login").mockImplementationOnce(
      () =>
        new Promise((_, reject) => {
          rejectLogin = reject;
        })
    );

    renderAppAt("/login");

    const signInBtn = await screen.findByRole("button", { name: /^sign in$/i });
    fireEvent.click(signInBtn);
    expect(
      await screen.findByText(/work email is required/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/password is required/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/work email/i), {
      target: { value: "invalid-email" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^sign in$/i }));
    expect(
      await screen.findByText(/enter a valid email address/i)
    ).toBeInTheDocument();

    const passwordInput = screen.getByLabelText(/^password/i);
    expect(passwordInput).toHaveAttribute("type", "password");
    fireEvent.click(screen.getByRole("button", { name: /show password/i }));
    expect(passwordInput).toHaveAttribute("type", "text");

    fireEvent.change(screen.getByLabelText(/work email/i), {
      target: { value: "aarav@acmecloud.io" },
    });
    fireEvent.change(passwordInput, { target: { value: "SecretPass123!" } });
    fireEvent.click(screen.getByRole("button", { name: /^sign in$/i }));

    await waitFor(() => {
      const submitBtn = screen.getByRole("button", { name: /^sign in$/i });
      expect(submitBtn).toBeDisabled();
      expect(submitBtn).toHaveAttribute("aria-busy", "true");
    });

    rejectLogin(
      new ApiClientError({
        message: "Sign-in is not connected yet.",
        statusCode: 404,
        code: "AUTH_BACKEND_NOT_CONNECTED",
      })
    );

    expect(
      await screen.findByText(/sign-in is not connected yet/i)
    ).toBeInTheDocument();
  });

  it("validates weak passwords, live strength updates, mismatch, and terms on RegisterPage", async () => {
    renderAppAt("/register");

    const passwordInput = await screen.findByLabelText(/^password/i);

    fireEvent.change(passwordInput, { target: { value: "abc" } });
    expect(screen.getByText(/weak/i)).toBeInTheDocument();
    expect(passwordInput).toHaveAttribute("aria-describedby");

    fireEvent.change(passwordInput, { target: { value: "StrongPass123!" } });
    expect(screen.getByText(/strong/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/organization name/i), {
      target: { value: "Acme Cloud" },
    });
    fireEvent.change(screen.getByLabelText(/full name/i), {
      target: { value: "Aarav Mehta" },
    });
    fireEvent.change(screen.getByLabelText(/work email/i), {
      target: { value: "bad-email" },
    });
    fireEvent.change(passwordInput, { target: { value: "short" } });
    fireEvent.change(screen.getByLabelText(/confirm password/i), {
      target: { value: "DifferentPass123!" },
    });

    fireEvent.click(screen.getByRole("button", { name: /create account/i }));

    expect(
      await screen.findByText(/enter a valid work email address/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/password must be at least 10 characters long/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
    expect(
      screen.getByText(/you must accept the terms of service/i)
    ).toBeInTheDocument();
  });

  it("handles RegisterPage success via router state without exposing email in URL, and renders API 422 details", async () => {
    vi.spyOn(authService, "register")
      .mockRejectedValueOnce(
        new ApiClientError({
          message: "Request validation failed.",
          statusCode: 422,
          code: "VALIDATION_ERROR",
          details: [
            {
              loc: ["body", "organization_name"],
              msg: "Organization name already exists.",
            },
          ],
        })
      )
      .mockResolvedValueOnce({ message: "Verification email sent" });

    renderAppAt("/register");

    fireEvent.change(await screen.findByLabelText(/organization name/i), {
      target: { value: "Acme Cloud" },
    });
    fireEvent.change(screen.getByLabelText(/full name/i), {
      target: { value: "Aarav Mehta" },
    });
    fireEvent.change(screen.getByLabelText(/work email/i), {
      target: { value: "aarav@acmecloud.io" },
    });
    fireEvent.change(screen.getByLabelText(/^password/i), {
      target: { value: "StrongPass123!" },
    });
    fireEvent.change(screen.getByLabelText(/confirm password/i), {
      target: { value: "StrongPass123!" },
    });
    fireEvent.click(screen.getByRole("checkbox"));

    fireEvent.click(screen.getByRole("button", { name: /create account/i }));
    expect(
      await screen.findByText(
        /organization name: organization name already exists\./i
      )
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /create account/i }));

    expect(
      await screen.findByRole("heading", { name: /email verification/i })
    ).toBeInTheDocument();
    expect(screen.getByTestId("location-tracker")).toHaveTextContent(
      "/verify-email"
    );
    expect(screen.getByTestId("location-tracker").textContent).not.toContain(
      "aarav@acmecloud.io"
    );
    expect(
      screen.getByText(/verification email dispatched/i)
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/work email/i)).toHaveValue(
      "aarav@acmecloud.io"
    );
  });

  it("handles ForgotPasswordPage invalid email, retry state reset, and neutral success", async () => {
    vi.spyOn(authService, "forgotPassword")
      .mockResolvedValueOnce({ message: "Sent" })
      .mockRejectedValueOnce(
        new ApiClientError({
          message: "Service temporarily unavailable.",
          statusCode: 503,
          code: "HTTP_503",
        })
      );

    renderAppAt("/forgot-password");

    fireEvent.change(await screen.findByLabelText(/work email/i), {
      target: { value: "invalid" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /send reset instructions/i })
    );
    expect(
      await screen.findByText(/enter a valid email address/i)
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/work email/i), {
      target: { value: "user@acmecloud.io" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /send reset instructions/i })
    );
    expect(await screen.findByText(/check your inbox/i)).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /send another request/i })
    );
    const emailInput = await screen.findByLabelText(/work email/i);
    expect(emailInput).toHaveValue("");

    fireEvent.change(emailInput, { target: { value: "other@acmecloud.io" } });
    fireEvent.click(
      screen.getByRole("button", { name: /send reset instructions/i })
    );
    expect(
      await screen.findByText(/service temporarily unavailable/i)
    ).toBeInTheDocument();
  });

  it("scrubs reset token from URL and distinguishes HTTP 400 validation errors from HTTP 410 expired tokens", async () => {
    renderAppAt("/reset-password");
    expect(
      await screen.findByRole("heading", {
        name: /invalid or expired reset link/i,
      })
    ).toBeInTheDocument();

    cleanup();

    const resetSpy = vi
      .spyOn(authService, "resetPassword")
      .mockRejectedValueOnce(
        new ApiClientError({
          message: "Password policy violation.",
          statusCode: 400,
          code: "HTTP_400",
        })
      )
      .mockRejectedValueOnce(
        new ApiClientError({
          message: "Reset link has expired.",
          statusCode: 410,
          code: "TOKEN_EXPIRED",
        })
      );

    renderAppAt("/reset-password?token=secret-reset-tok");

    await waitFor(() => {
      expect(screen.getByTestId("location-tracker")).toHaveTextContent(
        "/reset-password"
      );
      expect(screen.getByTestId("location-tracker").textContent).not.toContain(
        "secret-reset-tok"
      );
    });

    fireEvent.change(screen.getByLabelText(/^new password/i), {
      target: { value: "NewStrongPass123!" },
    });
    fireEvent.change(screen.getByLabelText(/confirm new password/i), {
      target: { value: "NewStrongPass123!" },
    });

    fireEvent.click(screen.getByRole("button", { name: /update password/i }));
    expect(
      await screen.findByText(/password policy violation/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /set a new password/i })
    ).toBeInTheDocument();
    expect(resetSpy).toHaveBeenCalledWith({
      token: "secret-reset-tok",
      new_password: "NewStrongPass123!",
    });

    fireEvent.click(screen.getByRole("button", { name: /update password/i }));
    expect(
      await screen.findByRole("heading", {
        name: /invalid or expired reset link/i,
      })
    ).toBeInTheDocument();
  });

  it("handles VerifyEmailPage missing token, URL scrubbing, retry after network error, expired token, and resend flows", async () => {
    const resendSpy = vi
      .spyOn(authService, "resendVerification")
      .mockRejectedValueOnce(
        new ApiClientError({
          message: "Rate limit exceeded.",
          statusCode: 429,
          code: "HTTP_429",
        })
      )
      .mockResolvedValueOnce({ message: "Sent" });

    renderAppAt("/verify-email");
    expect(
      await screen.findByText(/verification token required/i)
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/work email/i), {
      target: { value: "not-valid" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /resend verification email/i })
    );
    expect(
      await screen.findByText(/enter a valid email address/i)
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/work email/i), {
      target: { value: "aarav@acmecloud.io" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /resend verification email/i })
    );
    expect(await screen.findByText(/rate limit exceeded/i)).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /resend verification email/i })
    );
    expect(
      await screen.findByText(/verification email requested/i)
    ).toBeInTheDocument();
    expect(resendSpy).toHaveBeenCalledTimes(2);

    cleanup();

    const verifySpy = vi
      .spyOn(authService, "verifyEmail")
      .mockRejectedValueOnce(
        new ApiClientError({
          message: "Unable to reach backend.",
          statusCode: 0,
          code: "NETWORK_ERROR",
          isNetworkError: true,
        })
      )
      .mockResolvedValueOnce({ message: "Verified!" });

    renderAppAt("/verify-email?token=verify-tok-123");

    await waitFor(() => {
      expect(screen.getByTestId("location-tracker")).toHaveTextContent(
        "/verify-email"
      );
      expect(screen.getByTestId("location-tracker").textContent).not.toContain(
        "verify-tok-123"
      );
    });

    const retryBtn = await screen.findByRole("button", {
      name: /retry verification/i,
    });
    fireEvent.click(retryBtn);

    expect(
      await screen.findByRole("heading", { name: /email verified/i })
    ).toBeInTheDocument();
    expect(verifySpy).toHaveBeenCalledTimes(2);
    expect(verifySpy).toHaveBeenNthCalledWith(2, { token: "verify-tok-123" });

    cleanup();

    vi.spyOn(authService, "verifyEmail").mockRejectedValueOnce(
      new ApiClientError({
        message: "Verification link expired.",
        statusCode: 410,
        code: "TOKEN_EXPIRED",
      })
    );
    renderAppAt("/verify-email?token=expired-tok");
    expect(
      await screen.findByText(/invalid or expired verification token/i)
    ).toBeInTheDocument();
  });

  it("supports theme switching in AuthHeader and navigation between auth pages", async () => {
    renderAppAt("/login");

    const toggleThemeBtn = await screen.findByRole("button", {
      name: /switch to dark mode/i,
    });
    fireEvent.click(toggleThemeBtn);
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    fireEvent.click(
      screen.getByRole("link", { name: /create an organization/i })
    );
    expect(
      await screen.findByRole("heading", { name: /create your organization/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("link", { name: /sign in/i }));
    expect(
      await screen.findByRole("heading", { name: /sign in to cloudflow/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("link", { name: /forgot password\?/i }));
    expect(
      await screen.findByRole("heading", { name: /reset your password/i })
    ).toBeInTheDocument();

    cleanup();

    renderAppAt("/auth/unknown-subpage");
    expect(
      await screen.findByRole("heading", {
        name: /authentication page not found/i,
      })
    ).toBeInTheDocument();
  });

  it("safely parses malformed and nested FastAPI 422 validation details", () => {
    expect(extractValidationDetails(null)).toEqual([]);
    expect(extractValidationDetails("not-an-array")).toEqual([]);
    expect(
      extractValidationDetails([
        { loc: ["body", "new_password"], msg: "Value error, Too weak" },
        { loc: [], msg: "Invalid payload" },
        { invalid: true },
      ])
    ).toEqual(["New Password: Too weak", "Invalid payload"]);
  });
});
