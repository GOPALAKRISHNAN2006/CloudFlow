import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import App from "@/App";
import { clearAccessToken } from "@/api/tokenStore";
import { ToastContainer } from "@/components/common";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { ToastProvider } from "@/context/ToastContext";
import { getMockDashboardData } from "@/mocks/dashboardMock";
import { authService } from "@/services/auth.service";
import { dashboardService } from "@/services/dashboard.service";
import { ROLES, type UserRole } from "@/types/roles";

function renderDashboard(role: UserRole, organizationId: number | null = 42) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, refetchOnWindowFocus: false },
      mutations: { retry: false },
    },
  });
  const user = {
    id: 8,
    full_name: "Riya Sharma",
    email: "riya@example.test",
    role,
    organization_id: organizationId,
    organization_name: organizationId === null ? null : "Acme Cloud Corp",
    is_active: true,
    is_verified: true,
  };
  vi.spyOn(authService, "refreshSession").mockResolvedValue({
    access_token: "dashboard-test-token",
    token_type: "bearer",
    expires_in: 900,
    user,
  });
  vi.spyOn(authService, "getCurrentUser").mockResolvedValue(user);

  const result = render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <MemoryRouter initialEntries={["/dashboard"]}>
              <App />
              <ToastContainer />
            </MemoryRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
  return { ...result, queryClient };
}

describe("role-based dashboards", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    clearAccessToken();
    window.localStorage.clear();
    document.documentElement.classList.remove("dark");
  });

  it.each([
    [ROLES.SUPER_ADMIN, "Total organizations"],
    [ROLES.ORG_ADMIN, "Organization users"],
    [ROLES.MANAGER, "Assigned projects"],
    [ROLES.EMPLOYEE, "My assigned tasks"],
  ] as const)("renders the %s dashboard with role-specific statistics", async (role, statLabel) => {
    renderDashboard(role);

    expect(await screen.findByText(statLabel, {}, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.getByText("Mock data")).toBeInTheDocument();
  });

  it("keeps employee quick actions and sections free of administrative controls", async () => {
    renderDashboard(ROLES.EMPLOYEE);

    expect(await screen.findByText("My assigned tasks")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "View my tasks" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Update task status" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Invite users" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Manage teams" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Create project" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "New Task" })).not.toBeInTheDocument();
  });

  it("scopes organization mock data to the authenticated organization context", () => {
    const scoped = getMockDashboardData(ROLES.ORG_ADMIN, 42, 8, "Riya Sharma");
    const withoutTenant = getMockDashboardData(ROLES.ORG_ADMIN, null);

    expect(scoped.organizationId).toBe(42);
    expect(scoped.stats).toHaveLength(5);
    expect(withoutTenant.organizationId).toBeNull();
    expect(withoutTenant.stats).toHaveLength(0);
    expect(withoutTenant.projects).toHaveLength(0);

    const employee = getMockDashboardData(ROLES.EMPLOYEE, 42, 8, "Riya Sharma");
    expect(employee.tasks.every((task) => task.assignee === "Riya Sharma")).toBe(true);
  });

  it("shows platform trend chart with data for super admins", async () => {
    renderDashboard(ROLES.SUPER_ADMIN);

    expect(await screen.findByRole("img", { name: "Organization growth chart" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "User registration trends" })).toBeInTheDocument();
  });

  it("shows loading and empty states when dashboard data is pending or tenant context is missing", async () => {
    vi.spyOn(dashboardService, "getDashboard").mockImplementation(
      () => new Promise(() => undefined)
    );
    const pending = renderDashboard(ROLES.ORG_ADMIN);
    expect(await screen.findByRole("status", { name: "Loading dashboard" })).toBeInTheDocument();
    pending.unmount();

    vi.restoreAllMocks();
    clearAccessToken();
    const empty = renderDashboard(ROLES.ORG_ADMIN, null);
    expect(await screen.findByText("Organization context required")).toBeInTheDocument();
    empty.unmount();
  });

  it("displays API errors and supports retry through the refresh control", async () => {
    const fetch = vi.spyOn(dashboardService, "getDashboard");
    fetch.mockRejectedValueOnce(new Error("Dashboard request failed"));
    renderDashboard(ROLES.ORG_ADMIN);

    expect(await screen.findByRole("alert")).toHaveTextContent("Dashboard request failed");
    fetch.mockResolvedValue(getMockDashboardData(ROLES.ORG_ADMIN, 42));
    fireEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(await screen.findByText("Organization users")).toBeInTheDocument();
  });

  it("navigates from a role-specific quick action and refreshes dashboard data", async () => {
    const fetch = vi.spyOn(dashboardService, "getDashboard");
    renderDashboard(ROLES.SUPER_ADMIN);

    expect(await screen.findByText("Total organizations")).toBeInTheDocument();
    const callsBeforeRefresh = fetch.mock.calls.length;
    fireEvent.click(screen.getByRole("button", { name: "Refresh" }));
    await waitFor(() => expect(fetch.mock.calls.length).toBeGreaterThan(callsBeforeRefresh));

    fireEvent.click(screen.getByRole("button", { name: "View organizations" }));
    expect(await screen.findByRole("heading", { name: /^organizations$/i })).toBeInTheDocument();
  });
});
