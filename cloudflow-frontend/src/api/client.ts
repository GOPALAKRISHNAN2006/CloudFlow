import axios, {
  AxiosError,
  AxiosHeaders,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from "axios";

import { clearAccessToken, getAccessToken, setAccessToken } from "@/api/tokenStore";
import type { ErrorResponse } from "@/types/api";
import { env } from "@/utils/env";

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

interface AuthInterceptorHandlers {
  refreshAccessToken: () => Promise<string | null>;
  onSessionExpired: () => void;
}

const PUBLIC_AUTH_PATHS = [
  "/auth/login",
  "/auth/register",
  "/auth/forgot-password",
  "/auth/reset-password",
  "/auth/verify-email",
  "/auth/resend-verification",
  "/auth/refresh",
] as const;

const NO_REFRESH_PATHS = [...PUBLIC_AUTH_PATHS, "/auth/logout"] as const;

let registeredHandlers: AuthInterceptorHandlers | null = null;
let activeRefreshPromise: Promise<string | null> | null = null;

export function registerAuthInterceptorHandlers(
  handlers: AuthInterceptorHandlers
): () => void {
  registeredHandlers = handlers;
  return () => {
    if (registeredHandlers === handlers) {
      registeredHandlers = null;
    }
  };
}

function isMatchingPath(url: string | undefined, paths: readonly string[]): boolean {
  if (!url) return false;
  const pathname = (url.split("?")[0]?.split("#")[0] ?? "").replace(/\/+$/, "");
  return paths.some((path) => pathname === path || pathname.endsWith(path));
}

function formatFieldName(rawLoc: unknown): string | null {
  if (!Array.isArray(rawLoc) || rawLoc.length === 0) return null;

  const filtered = rawLoc
    .map((segment) => String(segment).trim())
    .filter(
      (segment) =>
        segment.length > 0 &&
        segment !== "body" &&
        segment !== "query" &&
        segment !== "path"
    );

  if (filtered.length === 0) return null;

  const last = filtered[filtered.length - 1]!;
  return last
    .replace(/_/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

/**
 * Safely extract user-friendly field validation messages from FastAPI 422
 * `error.details` arrays without exposing internal tracebacks or raw inputs.
 */
export function extractValidationDetails(details: unknown): string[] {
  if (!Array.isArray(details)) return [];

  const messages: string[] = [];
  for (const entry of details) {
    if (!entry || typeof entry !== "object") continue;
    const record = entry as Record<string, unknown>;
    const rawMsg = typeof record.msg === "string" ? record.msg.trim() : "";
    if (!rawMsg) continue;

    const cleanMsg = rawMsg.replace(/^Value error,\s*/i, "");
    const fieldName = formatFieldName(record.loc);
    const formatted = fieldName ? `${fieldName}: ${cleanMsg}` : cleanMsg;

    if (!messages.includes(formatted)) {
      messages.push(formatted);
    }
    if (messages.length >= 6) break;
  }

  return messages;
}

export class ApiClientError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly details?: unknown;
  readonly validationErrors: string[];
  readonly requestId: string | null;
  readonly isNetworkError: boolean;

  constructor(params: {
    message: string;
    statusCode: number;
    code: string;
    details?: unknown;
    validationErrors?: string[];
    requestId?: string | null;
    isNetworkError?: boolean;
  }) {
    super(params.message);
    this.name = "ApiClientError";
    this.statusCode = params.statusCode;
    this.code = params.code;
    this.details = params.details;
    this.validationErrors =
      params.validationErrors ?? extractValidationDetails(params.details);
    this.requestId = params.requestId ?? null;
    this.isNetworkError = params.isNetworkError ?? false;
  }
}

/**
 * Centralized Axios instance configured for FastAPI backend integration.
 * Uses withCredentials: true so HttpOnly, Secure, SameSite refresh-token
 * cookies (and CSRF tokens when enabled) are sent automatically.
 */
export const apiClient: AxiosInstance = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 15_000,
  withCredentials: true,
  xsrfCookieName: "XSRF-TOKEN",
  xsrfHeaderName: "X-CSRF-Token",
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  const isPublicAuth = isMatchingPath(config.url, PUBLIC_AUTH_PATHS);

  if (token && !isPublicAuth) {
    const headers = AxiosHeaders.from(config.headers);
    if (!headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    config.headers = headers;
  }

  config.withCredentials = true;
  return config;
});

async function runSingleFlightRefresh(): Promise<string | null> {
  if (!registeredHandlers) {
    return null;
  }

  if (!activeRefreshPromise) {
    activeRefreshPromise = registeredHandlers
      .refreshAccessToken()
      .catch(() => null)
      .finally(() => {
        activeRefreshPromise = null;
      });
  }

  return activeRefreshPromise;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ErrorResponse>) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;
    const status = error.response?.status;

    if (
      status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      isMatchingPath(originalRequest.url, NO_REFRESH_PATHS)
    ) {
      return Promise.reject(error);
    }

    if (!registeredHandlers) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    const refreshedToken = await runSingleFlightRefresh();
    if (!refreshedToken) {
      clearAccessToken();
      registeredHandlers.onSessionExpired();
      return Promise.reject(error);
    }

    setAccessToken(refreshedToken);
    const headers = AxiosHeaders.from(originalRequest.headers);
    headers.set("Authorization", `Bearer ${refreshedToken}`);
    originalRequest.headers = headers;

    return apiClient(originalRequest);
  }
);

export function parseApiError(error: unknown): ApiClientError {
  if (error instanceof ApiClientError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<ErrorResponse>;
    if (!axiosError.response) {
      return new ApiClientError({
        message:
          "Unable to reach the CloudFlow backend server. Verify the API service is running.",
        statusCode: 0,
        code: "NETWORK_ERROR",
        isNetworkError: true,
      });
    }

    const status = axiosError.response.status;
    const payload = axiosError.response.data;

    if (payload && typeof payload === "object" && "error" in payload && payload.error) {
      const validationErrors = extractValidationDetails(payload.error.details);
      const safeMessage =
        status >= 500
          ? "An unexpected server error occurred. Please try again shortly."
          : payload.error.message || "Request failed.";

      return new ApiClientError({
        message: safeMessage,
        statusCode: status,
        code: payload.error.code || `HTTP_${status}`,
        details: payload.error.details,
        validationErrors,
        requestId: payload.error.request_id ?? null,
      });
    }

    return new ApiClientError({
      message:
        status >= 500
          ? "An unexpected server error occurred. Please try again shortly."
          : axiosError.message || `Request failed with status ${status}.`,
      statusCode: status,
      code: `HTTP_${status}`,
    });
  }

  if (error instanceof Error) {
    return new ApiClientError({
      message: error.message,
      statusCode: 500,
      code: "UNKNOWN_ERROR",
    });
  }

  return new ApiClientError({
    message: "An unexpected error occurred.",
    statusCode: 500,
    code: "UNKNOWN_ERROR",
  });
}
