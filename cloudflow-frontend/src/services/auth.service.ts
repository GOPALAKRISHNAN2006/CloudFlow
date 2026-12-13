import { ApiClientError, apiClient, parseApiError } from "@/api/client";
import type { APIResponse } from "@/types/api";
import type {
  AuthMessageData,
  AuthSessionData,
  AuthUser,
  ForgotPasswordPayload,
  LoginPayload,
  RegisterPayload,
  ResendVerificationPayload,
  ResetPasswordPayload,
  VerifyEmailPayload,
} from "@/types/auth.types";

/**
 * Auth API endpoints aligned with Phase 1 Section 16 API Module Planning.
 * Note: FastAPI Backend currently exposes /api/v1/health/live (Backend Task 1).
 * Auth endpoints (/api/v1/auth/*) will be connected in Backend Task 3.
 */
export const AUTH_ENDPOINTS = {
  login: "/auth/login",
  register: "/auth/register",
  forgotPassword: "/auth/forgot-password",
  resetPassword: "/auth/reset-password",
  verifyEmail: "/auth/verify-email",
  resendVerification: "/auth/resend-verification",
  refresh: "/auth/refresh",
  me: "/auth/me",
  logout: "/auth/logout",
} as const;

function normalizeAuthTransportError(error: unknown, operation: string): never {
  const parsed = parseApiError(error);

  if (parsed.isNetworkError || parsed.statusCode === 404 || parsed.statusCode === 405) {
    throw new ApiClientError({
      message: `${operation} is not connected yet because the FastAPI authentication endpoint is unavailable (${parsed.code}). Implement Backend Task 3 to enable live authentication.`,
      statusCode: parsed.statusCode,
      code: "AUTH_BACKEND_NOT_CONNECTED",
      requestId: parsed.requestId,
      isNetworkError: parsed.isNetworkError,
    });
  }

  throw parsed;
}

export const authService = {
  async login(payload: LoginPayload): Promise<AuthSessionData> {
    try {
      const response = await apiClient.post<APIResponse<AuthSessionData>>(
        AUTH_ENDPOINTS.login,
        payload
      );
      return response.data.data;
    } catch (error) {
      normalizeAuthTransportError(error, "Sign-in");
    }
  },

  async register(payload: RegisterPayload): Promise<AuthMessageData> {
    try {
      const response = await apiClient.post<APIResponse<AuthMessageData>>(
        AUTH_ENDPOINTS.register,
        payload
      );
      return response.data.data;
    } catch (error) {
      normalizeAuthTransportError(error, "Organization registration");
    }
  },

  async forgotPassword(payload: ForgotPasswordPayload): Promise<AuthMessageData> {
    try {
      const response = await apiClient.post<APIResponse<AuthMessageData>>(
        AUTH_ENDPOINTS.forgotPassword,
        payload
      );
      return response.data.data;
    } catch (error) {
      normalizeAuthTransportError(error, "Password reset request");
    }
  },

  async resetPassword(payload: ResetPasswordPayload): Promise<AuthMessageData> {
    try {
      const response = await apiClient.post<APIResponse<AuthMessageData>>(
        AUTH_ENDPOINTS.resetPassword,
        payload
      );
      return response.data.data;
    } catch (error) {
      normalizeAuthTransportError(error, "Password reset");
    }
  },

  async verifyEmail(payload: VerifyEmailPayload): Promise<AuthMessageData> {
    try {
      const response = await apiClient.post<APIResponse<AuthMessageData>>(
        AUTH_ENDPOINTS.verifyEmail,
        payload
      );
      return response.data.data;
    } catch (error) {
      normalizeAuthTransportError(error, "Email verification");
    }
  },

  async resendVerification(
    payload: ResendVerificationPayload
  ): Promise<AuthMessageData> {
    try {
      const response = await apiClient.post<APIResponse<AuthMessageData>>(
        AUTH_ENDPOINTS.resendVerification,
        payload
      );
      return response.data.data;
    } catch (error) {
      normalizeAuthTransportError(error, "Resend verification email");
    }
  },

  async refreshSession(): Promise<AuthSessionData> {
    try {
      const response = await apiClient.post<APIResponse<AuthSessionData>>(
        AUTH_ENDPOINTS.refresh
      );
      return response.data.data;
    } catch (error) {
      normalizeAuthTransportError(error, "Session refresh");
    }
  },

  async getCurrentUser(): Promise<AuthUser> {
    try {
      const response = await apiClient.get<APIResponse<AuthUser>>(
        AUTH_ENDPOINTS.me
      );
      return response.data.data;
    } catch (error) {
      normalizeAuthTransportError(error, "Fetch current user");
    }
  },

  async logout(): Promise<void> {
    try {
      await apiClient.post(AUTH_ENDPOINTS.logout);
    } catch (error) {
      normalizeAuthTransportError(error, "Sign-out");
    }
  },
};
