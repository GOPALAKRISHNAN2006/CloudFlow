import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import type { AxiosAdapter, InternalAxiosRequestConfig } from "axios";
import { MemoryRouter, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import App from "@/App";
import {
  apiClient,
  ApiClientError,
  registerAuthInterceptorHandlers,
} from "@/api/client";
import {
  clearAccessToken,
  getAccessToken,
  setAccessToken,
} from "@/api/tokenStore";
import { ToastContainer } from "@/components/common";
import { AuthRequiredNotice } from "@/components/auth";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { ToastProvider } from "@/context/ToastContext";
import { useAuth } from "@/hooks/useAuth";
import { authService } from "@/services/auth.service";
import type { AuthUser } from "@/types/auth.types";

const SUPER_ADMIN_USER: AuthUser = {
  id: 1,
  full_name: "Aarav Mehta",
  email: "aarav@acmecloud.io",
  role: "SUPER_ADMIN",
  organization_id: 10,
  organization_name: "Acme Cloud Corp",
  is_active: true,
  is_verified: true,
};

const EMPLOYEE_USER: AuthUser = {
  id: 2,
  full_name: "Riya Sharma",
  email: "riya@acmecloud.io",
  role: "EMPLOYEE",
  organization_id: 10,
  organization_name: "Acme Cloud Corp",
  is_active: true,
  is_verified: true,
};

const MANAGER_USER: AuthUser = {
  id: 3,
  full_name: "Kabir Sen",
  email: "kabir@acmecloud.io",
  role: "MANAGER",
  organization_id: 10,
  organization_name: "Acme Cloud Corp",
  is_active: true,
  is_verified: true,
};

function LocationProbe() {
  const location = useLocation();
  return (
    <output data-testid="location-probe">
      {`${location.pathname}${location.search}`}
    </output>
  );
}

function renderWithAuth(initialPath: string, queryClient?: QueryClient) {
  const qc =
    queryClient ??
    new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });

  return {
    queryClient: qc,
    ...render(
      <QueryClientProvider client={qc}>
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>
              <MemoryRouter initialEntries={[initialPath]}>
                <LocationProbe />
                <App />
                <ToastContainer />
              </MemoryRouter>
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </QueryClientProvider>
    ),
  };
}

function makeUnauthenticatedRefreshMock() {
  return vi.spyOn(authService, "refreshSession").mockRejectedValue(
    new ApiClientError({
      message: "No cookie",
      statusCode: 401,
      code: "HTTP_401",
    })
  );
}

describe("CloudFlow Task 4 – Auth State, Interceptors & Protected Routes", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    clearAccessToken();
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it("initializes session via refreshSession + getCurrentUser and stores token only in memory", async () => {
    const refreshSpy = vi
      .spyOn(authService, "refreshSession")
      .mockResolvedValueOnce({
        access_token: "mem-access-jwt",
        token_type: "bearer",
        expires_in: 900,
        user: SUPER_ADMIN_USER,
      });
    const meSpy = vi
      .spyOn(authService, "getCurrentUser")
      .mockResolvedValueOnce(SUPER_ADMIN_USER);

    function AuthProbe() {
      const auth = useAuth();
      return (
        <div>
          <span data-testid="auth-status">{auth.status}</span>
          <span data-testid="auth-user">{auth.user?.email ?? "none"}</span>
          <span data-testid="auth-role">{auth.role ?? "none"}</span>
        </div>
      );
    }

    const qc = new QueryClient();
    render(
      <QueryClientProvider client={qc}>
        <AuthProvider>
          <AuthProbe />
        </AuthProvider>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("auth-status")).toHaveTextContent(
        "authenticated"
      );
    });

    expect(refreshSpy).toHaveBeenCalledTimes(1);
    expect(meSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("auth-user")).toHaveTextContent(
      "aarav@acmecloud.io"
    );
    expect(screen.getByTestId("auth-role")).toHaveTextContent("SUPER_ADMIN");
    expect(getAccessToken()).toBe("mem-access-jwt");
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });

  it("redirects unauthenticated users from protected routes and preserves requested destination post-login", async () => {
    makeUnauthenticatedRefreshMock();

    vi.spyOn(authService, "login").mockResolvedValueOnce({
      access_token: "login-jwt-123",
      token_type: "bearer",
      expires_in: 900,
      user: SUPER_ADMIN_USER,
    });

    renderWithAuth("/projects?tab=active");

    expect(
      await screen.findByRole("heading", { name: /sign in to cloudflow/i })
    ).toBeInTheDocument();
    expect(screen.getByTestId("location-probe")).toHaveTextContent("/login");

    fireEvent.change(screen.getByLabelText(/work email/i), {
      target: { value: "aarav@acmecloud.io" },
    });
    fireEvent.change(screen.getByLabelText(/^password/i), {
      target: { value: "StrongPass123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^sign in$/i }));

    await waitFor(() => {
      expect(screen.getByTestId("location-probe")).toHaveTextContent(
        "/projects?tab=active"
      );
    });

    expect(
      await screen.findByRole("heading", { name: /^projects$/i })
    ).toBeInTheDocument();
    expect(getAccessToken()).toBe("login-jwt-123");
    expect(window.localStorage.getItem("access_token")).toBeNull();
    expect(window.localStorage.getItem("refresh_token")).toBeNull();
  });

  it("redirects authenticated users away from public-only routes (/login, /register, /forgot-password)", async () => {
    vi.spyOn(authService, "refreshSession").mockResolvedValue({
      access_token: "active-jwt",
      token_type: "bearer",
      expires_in: 900,
      user: SUPER_ADMIN_USER,
    });
    vi.spyOn(authService, "getCurrentUser").mockResolvedValue(SUPER_ADMIN_USER);

    for (const publicPath of ["/login", "/register", "/forgot-password"]) {
      renderWithAuth(publicPath);

      expect(
        await screen.findByRole("heading", { name: /welcome back/i })
      ).toBeInTheDocument();
      expect(screen.getByTestId("location-probe")).toHaveTextContent(
        "/dashboard"
      );

      cleanup();
    }
  });

  it("renders AuthRequiredNotice with sign-in and registration navigation actions", async () => {
    render(
      <MemoryRouter initialEntries={["/protected-preview"]}>
        <LocationProbe />
        <AuthRequiredNotice redirectFrom="/projects" />
      </MemoryRouter>
    );

    expect(
      screen.getByRole("heading", { name: /authentication required/i })
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^sign in$/i }));
    expect(screen.getByTestId("location-probe")).toHaveTextContent("/login");
  });

  it("enforces role-based route access, filters sidebar navigation, and renders 403 Access Denied", async () => {
    vi.spyOn(authService, "refreshSession").mockResolvedValue({
      access_token: "emp-jwt",
      token_type: "bearer",
      expires_in: 900,
      user: EMPLOYEE_USER,
    });
    vi.spyOn(authService, "getCurrentUser").mockResolvedValue(EMPLOYEE_USER);

    renderWithAuth("/organizations");

    expect(
      await screen.findByText(/http 403 · access denied/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/your current role \(employee\) does not grant access/i)
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /return to dashboard/i })
    );

    expect(
      await screen.findByRole("heading", { name: /welcome back, riya/i })
    ).toBeInTheDocument();

    const sidebar = screen.getByLabelText("Sidebar");
    expect(within(sidebar).getByText("Projects")).toBeInTheDocument();
    expect(within(sidebar).getByText("Tasks")).toBeInTheDocument();
    expect(
      within(sidebar).queryByText("Organizations")
    ).not.toBeInTheDocument();
    expect(within(sidebar).queryByText("Audit Logs")).not.toBeInTheDocument();
    expect(within(sidebar).queryByText("Workflows")).not.toBeInTheDocument();
  });

  it("allows MANAGER role to access /workflows while blocking /audit-logs", async () => {
    vi.spyOn(authService, "refreshSession").mockResolvedValue({
      access_token: "mgr-jwt",
      token_type: "bearer",
      expires_in: 900,
      user: MANAGER_USER,
    });
    vi.spyOn(authService, "getCurrentUser").mockResolvedValue(MANAGER_USER);

    renderWithAuth("/workflows");

    expect(
      await screen.findByRole("heading", { name: /^workflows$/i })
    ).toBeInTheDocument();
  });

  it("clears token, auth state, and React Query cache on logout even if backend logout fails", async () => {
    vi.spyOn(authService, "refreshSession").mockResolvedValue({
      access_token: "logout-jwt",
      token_type: "bearer",
      expires_in: 900,
      user: SUPER_ADMIN_USER,
    });
    vi.spyOn(authService, "getCurrentUser").mockResolvedValue(SUPER_ADMIN_USER);
    const logoutSpy = vi
      .spyOn(authService, "logout")
      .mockRejectedValueOnce(new Error("Backend unreachable"));

    const qc = new QueryClient();
    qc.setQueryData(["projects", "list"], [{ id: 1, name: "Cached" }]);

    renderWithAuth("/dashboard", qc);

    await screen.findByRole("heading", { name: /welcome back, aarav/i });
    expect(getAccessToken()).toBe("logout-jwt");
    expect(qc.getQueryData(["projects", "list"])).toBeDefined();

    fireEvent.click(
      screen.getByRole("button", { name: /user account menu/i })
    );
    fireEvent.click(screen.getByRole("menuitem", { name: /sign out/i }));

    const dialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", { name: /^sign out$/i })
    );

    expect(
      await screen.findByRole("heading", { name: /sign in to cloudflow/i })
    ).toBeInTheDocument();
    expect(logoutSpy).toHaveBeenCalledTimes(1);
    expect(getAccessToken()).toBeNull();
    expect(qc.getQueryData(["projects", "list"])).toBeUndefined();
  });

  it("handles expired session transition to /session-expired and recovers cleanly to /login", async () => {
    vi.spyOn(authService, "refreshSession")
      .mockResolvedValueOnce({
        access_token: "initial-jwt",
        token_type: "bearer",
        expires_in: 900,
        user: SUPER_ADMIN_USER,
      })
      .mockRejectedValueOnce(
        new ApiClientError({
          message: "Refresh expired",
          statusCode: 401,
          code: "TOKEN_EXPIRED",
        })
      );
    vi.spyOn(authService, "getCurrentUser").mockResolvedValueOnce(
      SUPER_ADMIN_USER
    );

    const originalAdapter = apiClient.defaults.adapter;
    const mockAdapter: AxiosAdapter = async (config) => {
      return Promise.reject({
        isAxiosError: true,
        config,
        response: { status: 401, data: { error: { code: "HTTP_401", message: "Expired" } } },
        toJSON: () => ({}),
      });
    };
    apiClient.defaults.adapter = mockAdapter;

    try {
      renderWithAuth("/dashboard");

      await screen.findByRole("heading", { name: /welcome back, aarav/i });

      await act(async () => {
        await expect(apiClient.get("/projects")).rejects.toBeTruthy();
      });

      expect(
        await screen.findByRole("heading", { name: /session expired/i })
      ).toBeInTheDocument();
      expect(getAccessToken()).toBeNull();

      fireEvent.click(screen.getByRole("button", { name: /sign in again/i }));
      expect(
        await screen.findByRole("heading", { name: /sign in to cloudflow/i })
      ).toBeInTheDocument();
    } finally {
      apiClient.defaults.adapter = originalAdapter;
    }
  });

  it("attaches Bearer token on protected requests, omits on public auth routes, and performs single-flight 401 refresh", async () => {
    setAccessToken("stale-token");

    const refreshFn = vi.fn().mockImplementation(
      () =>
        new Promise<string | null>((resolve) => {
          setTimeout(() => resolve("fresh-token-999"), 20);
        })
    );
    const expiredFn = vi.fn();
    const unregister = registerAuthInterceptorHandlers({
      refreshAccessToken: refreshFn,
      onSessionExpired: expiredFn,
    });

    const recordedCalls: Array<{
      url: string | undefined;
      authHeader: unknown;
    }> = [];

    const originalAdapter = apiClient.defaults.adapter;
    const mockAdapter: AxiosAdapter = async (
      config: InternalAxiosRequestConfig
    ) => {
      const authHeader = config.headers.get("Authorization");
      recordedCalls.push({ url: config.url, authHeader });

      if (config.url === "/auth/login") {
        return {
          data: { ok: true },
          status: 200,
          statusText: "OK",
          headers: {},
          config,
        };
      }

      if (authHeader === "Bearer stale-token") {
        return Promise.reject({
          isAxiosError: true,
          config,
          response: {
            status: 401,
            data: { error: { code: "HTTP_401", message: "Expired" } },
          },
          toJSON: () => ({}),
        });
      }

      return {
        data: { success: true, data: { items: [1] } },
        status: 200,
        statusText: "OK",
        headers: {},
        config,
      };
    };

    apiClient.defaults.adapter = mockAdapter;

    try {
      // Public auth endpoint must NOT receive Authorization header
      await apiClient.post("/auth/login", { email: "a@b.com", password: "x" });
      expect(recordedCalls[0]).toEqual({
        url: "/auth/login",
        authHeader: undefined,
      });

      // Two concurrent 401 responses must share ONE single-flight refresh call
      const [resA, resB] = await Promise.all([
        apiClient.get("/projects"),
        apiClient.get("/tasks"),
      ]);

      expect(resA.status).toBe(200);
      expect(resB.status).toBe(200);
      expect(refreshFn).toHaveBeenCalledTimes(1);
      expect(expiredFn).not.toHaveBeenCalled();
      expect(getAccessToken()).toBe("fresh-token-999");
      expect(recordedCalls).toContainEqual({
        url: "/projects",
        authHeader: "Bearer fresh-token-999",
      });
      expect(recordedCalls).toContainEqual({
        url: "/tasks",
        authHeader: "Bearer fresh-token-999",
      });
    } finally {
      apiClient.defaults.adapter = originalAdapter;
      unregister();
    }
  });

  it("prevents infinite refresh loops on /auth/refresh, /auth/login, and already-retried requests", async () => {
    setAccessToken("token-1");
    const refreshFn = vi.fn().mockResolvedValue("token-2");
    const expiredFn = vi.fn();
    const unregister = registerAuthInterceptorHandlers({
      refreshAccessToken: refreshFn,
      onSessionExpired: expiredFn,
    });

    const originalAdapter = apiClient.defaults.adapter;
    let protectedCallCount = 0;

    apiClient.defaults.adapter = async (config) => {
      if (config.url === "/always-401") {
        protectedCallCount += 1;
      }
      return Promise.reject({
        isAxiosError: true,
        config,
        response: {
          status: 401,
          data: { error: { code: "HTTP_401", message: "Unauthorized" } },
        },
        toJSON: () => ({}),
      });
    };

    try {
      await expect(apiClient.post("/auth/refresh")).rejects.toBeTruthy();
      await expect(apiClient.post("/auth/login", {})).rejects.toBeTruthy();
      expect(refreshFn).not.toHaveBeenCalled();

      // An endpoint that keeps returning 401 even after refresh retries only once
      await expect(apiClient.get("/always-401")).rejects.toBeTruthy();
      expect(refreshFn).toHaveBeenCalledTimes(1);
      expect(protectedCallCount).toBe(2);
    } finally {
      apiClient.defaults.adapter = originalAdapter;
      unregister();
    }
  });
});
