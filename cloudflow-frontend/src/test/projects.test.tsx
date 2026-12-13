import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import App from "@/App";
import { clearAccessToken } from "@/api/tokenStore";
import { ToastContainer } from "@/components/common";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { ToastProvider } from "@/context/ToastContext";
import { resetOrganizationMocks } from "@/mocks/organizationMock";
import { resetProjectMocks } from "@/mocks/projectMock";
import { resetTeamMocks } from "@/mocks/teamMock";
import { resetUserMocks } from "@/mocks/userMock";
import { authService } from "@/services/auth.service";
import { projectService } from "@/services/project.service";
import type { AuthUser } from "@/types/auth.types";
import { ROLES, type UserRole } from "@/types/roles";

interface RenderOptions {
  path: string;
  role?: UserRole;
  userId?: number;
  organizationId?: number | null;
  fullName?: string;
  email?: string;
}

function renderProjectsApp({
  path,
  role = ROLES.ORG_ADMIN,
  userId = 1,
  organizationId = 1,
  fullName = "Aarav Mehta",
  email = "aarav.mehta@acmecloud.io",
}: RenderOptions) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, refetchOnWindowFocus: false },
      mutations: { retry: false },
    },
  });

  const user: AuthUser = {
    id: userId,
    full_name: fullName,
    email,
    role,
    organization_id: organizationId,
    organization_name:
      organizationId === 1
        ? "Acme Cloud Corp"
        : organizationId === 2
          ? "Northstar Systems"
          : "CloudFlow Platform",
    is_active: true,
    is_verified: true,
  };

  vi.spyOn(authService, "refreshSession").mockResolvedValue({
    access_token: "task7-test-token",
    token_type: "bearer",
    expires_in: 900,
    user,
  });
  vi.spyOn(authService, "getCurrentUser").mockResolvedValue(user);

  const utils = render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <MemoryRouter initialEntries={[path]}>
              <App />
              <ToastContainer />
            </MemoryRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );

  return { ...utils, queryClient };
}

describe("CloudFlow Task 7 – Project Management Module", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    clearAccessToken();
    resetOrganizationMocks();
    resetUserMocks();
    resetTeamMocks();
    resetProjectMocks();
  });

  it("supports project listing, search, status/priority/team filters, sorting, pagination, and card view", async () => {
    renderProjectsApp({ path: "/projects", role: ROLES.ORG_ADMIN, userId: 1, organizationId: 1 });

    expect(
      await screen.findByRole("heading", { level: 1, name: /^projects$/i })
    ).toBeInTheDocument();
    expect(await screen.findByText("Core API Gateway v3")).toBeInTheDocument();
    expect(screen.getByText("Checkout Failover Engine")).toBeInTheDocument();

    // Pagination page 2 shows 6th project in Org 1
    fireEvent.click(screen.getByRole("button", { name: /next/i }));
    expect(
      await screen.findByText("Compliance Evidence Archive")
    ).toBeInTheDocument();

    // Switch to card layout and back
    fireEvent.click(screen.getByRole("button", { name: /card view/i }));
    expect(
      await screen.findByText("Compliance Evidence Archive")
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /table view/i }));

    // Search by key narrows results
    fireEvent.change(screen.getByLabelText(/search projects/i), {
      target: { value: "PAY-FAIL" },
    });
    expect(
      await screen.findByText("Checkout Failover Engine")
    ).toBeInTheDocument();
    expect(screen.queryByText("Core API Gateway v3")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /reset filters/i }));

    // Filter by status ON_HOLD
    fireEvent.change(screen.getByLabelText(/filter projects by status/i), {
      target: { value: "ON_HOLD" },
    });
    expect(
      await screen.findByText("CloudWatch SLA Pipeline")
    ).toBeInTheDocument();
    expect(screen.queryByText("Core API Gateway v3")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /reset filters/i }));

    // Filter by priority CRITICAL and team
    fireEvent.change(screen.getByLabelText(/filter projects by priority/i), {
      target: { value: "CRITICAL" },
    });
    expect(
      await screen.findByText("Checkout Failover Engine")
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /reset filters/i }));
    fireEvent.change(screen.getByLabelText(/filter projects by team/i), {
      target: { value: "3" },
    });
    expect(
      await screen.findByText("Zero-Trust RBAC Rollout")
    ).toBeInTheDocument();

    // Sort by name ascending
    fireEvent.click(screen.getByRole("button", { name: /reset filters/i }));
    fireEvent.change(screen.getByLabelText(/sort projects by/i), {
      target: { value: "name" },
    });
    fireEvent.click(screen.getByLabelText(/toggle sort direction/i));
    expect(
      await screen.findByText("Aurora MySQL Partitioning")
    ).toBeInTheDocument();
  });

  it("validates project creation, date ranges, duplicate org keys, and cache invalidation", async () => {
    const { queryClient } = renderProjectsApp({
      path: "/projects/new",
      role: ROLES.ORG_ADMIN,
      userId: 1,
      organizationId: 1,
    });
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    expect(
      await screen.findByRole("heading", { level: 1, name: /create project/i })
    ).toBeInTheDocument();

    // Empty submit fails required fields
    fireEvent.click(screen.getByRole("button", { name: /create project/i }));
    expect(
      await screen.findByText(/project name must be at least 3 characters/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/project key must be 2–16 uppercase characters/i)
    ).toBeInTheDocument();

    // Wait for org users and teams to populate selects
    await waitFor(() => {
      expect(
        within(screen.getByLabelText(/project owner/i)).getByText(/priya nair/i)
      ).toBeInTheDocument();
      expect(
        within(screen.getByLabelText(/assigned team/i)).getByText(
          /platform engineering/i
        )
      ).toBeInTheDocument();
    });

    // Invalid date range: due date earlier than start date
    fireEvent.change(screen.getByLabelText(/project name/i), {
      target: { value: "SLA Automation Engine" },
    });
    fireEvent.change(screen.getByLabelText(/project key/i), {
      target: { value: "CORE-API" },
    });
    fireEvent.change(screen.getByLabelText(/description/i), {
      target: { value: "Automated SLA monitoring and incident escalation." },
    });
    fireEvent.change(screen.getByLabelText(/project owner/i), {
      target: { value: "2" },
    });
    fireEvent.change(screen.getByLabelText(/assigned team/i), {
      target: { value: "1" },
    });
    fireEvent.change(screen.getByLabelText(/start date/i), {
      target: { value: "2026-08-10" },
    });
    fireEvent.change(screen.getByLabelText(/due date/i), {
      target: { value: "2026-07-01" },
    });

    fireEvent.click(screen.getByRole("button", { name: /create project/i }));
    expect(
      await screen.findByText(/due date cannot be earlier than start date/i)
    ).toBeInTheDocument();

    // Fix date range; duplicate key CORE-API in org 1 should fail
    fireEvent.change(screen.getByLabelText(/due date/i), {
      target: { value: "2026-10-15" },
    });
    fireEvent.click(screen.getByRole("button", { name: /create project/i }));
    expect(
      await screen.findByText(/already exists in this organization/i)
    ).toBeInTheDocument();

    // Unique key succeeds and invalidates project queries
    fireEvent.change(screen.getByLabelText(/project key/i), {
      target: { value: "SLA-ENG" },
    });
    fireEvent.click(screen.getByRole("button", { name: /create project/i }));

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /sla automation engine/i,
      })
    ).toBeInTheDocument();
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["projects"] });

    // Same key "CORE-API" IS allowed in Organization 2
    const crossOrgProject = await projectService.createProject(
      {
        name: "Northstar Core API",
        key: "CORE-API",
        description: "Independent tenant project sharing key.",
        organizationId: 2,
        ownerId: 8,
        teamId: 4,
        priority: "HIGH",
        startDate: "2026-06-01",
        dueDate: "2026-09-01",
      },
      { userId: 7, role: ROLES.ORG_ADMIN, organizationId: 2 }
    );
    expect(crossOrgProject.key).toBe("CORE-API");
    expect(crossOrgProject.organizationId).toBe(2);
  });

  it("supports project editing, sensitive status transitions, and detail tabs", async () => {
    const { queryClient } = renderProjectsApp({
      path: "/projects/1/edit",
      role: ROLES.ORG_ADMIN,
      userId: 1,
      organizationId: 1,
    });
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    expect(
      await screen.findByRole("heading", { level: 1, name: /edit project/i })
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByLabelText(/project name/i)).toHaveValue(
        "Core API Gateway v3"
      );
    });
    expect(screen.getByLabelText(/project key/i)).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/project name/i), {
      target: { value: "Core API Gateway v4" },
    });
    fireEvent.click(screen.getByRole("button", { name: /save changes/i }));

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /core api gateway v4/i,
      })
    ).toBeInTheDocument();
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["projects"] });

    // Check detail tabs: Tasks, Incidents, Activity
    fireEvent.click(screen.getByRole("tab", { name: /tasks/i }));
    expect(
      await screen.findByText(/rotate rds iam authentication policy/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /incidents/i }));
    expect(
      await screen.findByText(/elevated jwt verification latency in eu cluster/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /activity/i }));
    expect(
      await screen.findByText(/updated project configuration/i)
    ).toBeInTheDocument();

    // Sensitive status transition with ConfirmDialog
    fireEvent.click(screen.getByRole("button", { name: /archive/i }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", { name: /mark archived/i })
    );

    expect(await screen.findByText("Archived")).toBeInTheDocument();
  });

  it("manages project members and blocks duplicate or cross-organization member assignments", async () => {
    renderProjectsApp({
      path: "/projects/1",
      role: ROLES.ORG_ADMIN,
      userId: 1,
      organizationId: 1,
    });

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /core api gateway v3/i,
      })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /members/i }));
    const membersTable = await screen.findByRole("table");
    expect(within(membersTable).getByText("Priya Nair")).toBeInTheDocument();
    expect(within(membersTable).getByText("Riya Sharma")).toBeInTheDocument();

    // Open Add Member modal (candidates exclude existing members and cross-org users)
    fireEvent.click(screen.getByRole("button", { name: /add member/i }));
    const addDialog = await screen.findByRole("dialog");
    expect(
      within(addDialog).queryByText(/elena vance/i)
    ).not.toBeInTheDocument();

    fireEvent.change(within(addDialog).getByLabelText(/organization user/i), {
      target: { value: "5" },
    });
    fireEvent.change(within(addDialog).getByLabelText(/project role/i), {
      target: { value: "CONTRIBUTOR" },
    });
    fireEvent.click(
      within(addDialog).getByRole("button", { name: /assign member/i })
    );

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(await screen.findByText("Sneha Verma")).toBeInTheDocument();

    // Remove Sneha Verma via ConfirmDialog
    const snehaRow = screen.getByText("Sneha Verma").closest("tr")!;
    fireEvent.click(within(snehaRow).getByRole("button", { name: /remove/i }));
    const removeDialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(removeDialog).getByRole("button", { name: /remove member/i })
    );

    await waitFor(() => {
      expect(screen.queryByText("Sneha Verma")).not.toBeInTheDocument();
    });

    // Duplicate & cross-organization assignment rejections at service level
    await expect(
      projectService.addProjectMember(
        1,
        { userId: 4, projectRole: "VIEWER" },
        { userId: 1, role: ROLES.ORG_ADMIN, organizationId: 1 }
      )
    ).rejects.toThrow(/already assigned/i);

    await expect(
      projectService.addProjectMember(
        1,
        { userId: 7, projectRole: "CONTRIBUTOR" },
        { userId: 1, role: ROLES.ORG_ADMIN, organizationId: 1 }
      )
    ).rejects.toThrow(/another organization/i);
  });

  it("enforces role-based visibility and tenant isolation across SUPER_ADMIN, MANAGER, ORG_ADMIN, and EMPLOYEE", async () => {
    // 1. SUPER_ADMIN has platform-wide read visibility without create/edit access
    renderProjectsApp({
      path: "/projects",
      role: ROLES.SUPER_ADMIN,
      userId: 99,
      organizationId: null,
      fullName: "Platform Super Admin",
      email: "super@cloudflow.io",
    });
    // Page 1 shows newest projects across Org 1 & Org 2; Page 2 shows Core API Gateway v3
    expect(
      await screen.findByText("Zero-Trust RBAC Rollout")
    ).toBeInTheDocument();
    expect(screen.getByText("Edge Telemetry Collector")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /next/i }));
    expect(
      await screen.findByText("Core API Gateway v3")
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /create project/i })
    ).not.toBeInTheDocument();
    cleanup();

    // SUPER_ADMIN cannot access /projects/1/edit
    renderProjectsApp({
      path: "/projects/1/edit",
      role: ROLES.SUPER_ADMIN,
      userId: 99,
      organizationId: null,
    });
    expect(
      await screen.findByText(/http 403 · access denied/i)
    ).toBeInTheDocument();
    cleanup();

    // 2. EMPLOYEE sees only member projects (CORE-API, OBS-SLA, RDS-MIG) and no admin buttons
    renderProjectsApp({
      path: "/projects",
      role: ROLES.EMPLOYEE,
      userId: 4,
      organizationId: 1,
      fullName: "Riya Sharma",
      email: "riya.sharma@acmecloud.io",
    });
    expect(await screen.findByText("Core API Gateway v3")).toBeInTheDocument();
    expect(
      screen.queryByText("Checkout Failover Engine")
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /create project/i })
    ).not.toBeInTheDocument();
    cleanup();

    // EMPLOYEE blocked from /projects/new and /projects/1/edit
    renderProjectsApp({
      path: "/projects/new",
      role: ROLES.EMPLOYEE,
      userId: 4,
      organizationId: 1,
    });
    expect(
      await screen.findByText(/http 403 · access denied/i)
    ).toBeInTheDocument();
    cleanup();

    // 3. MANAGER Priya Nair (id=2) blocked from editing Project 2 (Checkout SRE led by Rohan)
    renderProjectsApp({
      path: "/projects/2/edit",
      role: ROLES.MANAGER,
      userId: 2,
      organizationId: 1,
      fullName: "Priya Nair",
      email: "priya.nair@acmecloud.io",
    });
    expect(
      await screen.findByRole("heading", { name: /project not found/i })
    ).toBeInTheDocument();
    cleanup();

    // 4. ORG_ADMIN in Org 1 blocked from Org 2 project detail (/projects/7)
    renderProjectsApp({
      path: "/projects/7",
      role: ROLES.ORG_ADMIN,
      userId: 1,
      organizationId: 1,
    });
    expect(
      await screen.findByText(/project unavailable/i)
    ).toBeInTheDocument();
  });

  it("renders loading, error, and empty states on Projects listing", async () => {
    vi.spyOn(projectService, "listProjects").mockImplementationOnce(
      () => new Promise(() => undefined)
    );
    renderProjectsApp({ path: "/projects", role: ROLES.ORG_ADMIN });
    expect(
      await screen.findByRole("heading", { level: 1, name: /^projects$/i })
    ).toBeInTheDocument();
    expect(document.querySelectorAll(".animate-pulse").length).toBeGreaterThan(
      0
    );
    cleanup();

    vi.restoreAllMocks();
    clearAccessToken();

    vi.spyOn(projectService, "listProjects").mockRejectedValueOnce(
      new Error("Projects service unavailable")
    );
    renderProjectsApp({ path: "/projects", role: ROLES.ORG_ADMIN });
    expect(
      await screen.findByText(/projects service unavailable/i)
    ).toBeInTheDocument();
    cleanup();

    vi.restoreAllMocks();
    clearAccessToken();

    vi.spyOn(projectService, "listProjects").mockResolvedValueOnce({
      items: [],
      total: 0,
      page: 1,
      pageSize: 5,
      totalPages: 1,
    });
    renderProjectsApp({ path: "/projects", role: ROLES.ORG_ADMIN });
    expect(await screen.findByText(/no projects found/i)).toBeInTheDocument();
  });
});
