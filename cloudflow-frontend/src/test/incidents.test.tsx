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
import { resetIncidentMocks } from "@/mocks/incidentMock";
import { resetOrganizationMocks } from "@/mocks/organizationMock";
import { resetProjectMocks } from "@/mocks/projectMock";
import { resetTaskMocks } from "@/mocks/taskMock";
import { resetTeamMocks } from "@/mocks/teamMock";
import { resetUserMocks } from "@/mocks/userMock";
import { resetWorkflowMocks } from "@/mocks/workflowMock";
import { authService } from "@/services/auth.service";
import { incidentService } from "@/services/incident.service";
import type { AuthUser } from "@/types/auth.types";
import type { Incident } from "@/types/incident.types";
import { ROLES, type UserRole } from "@/types/roles";
import { evaluateIncidentSla, formatDurationMinutes } from "@/utils/incidentSla";

interface RenderIncidentAppOptions {
  path: string;
  role?: UserRole;
  userId?: number;
  organizationId?: number | null;
  fullName?: string;
  email?: string;
}

function renderIncidentApp({
  path,
  role = ROLES.ORG_ADMIN,
  userId = 1,
  organizationId = 1,
  fullName = "Aarav Mehta",
  email = "aarav.mehta@acmecloud.io",
}: RenderIncidentAppOptions) {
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
    access_token: "task10-test-token",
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

describe("CloudFlow Task 10 – Incident Management Module", () => {
  beforeEach(() => {
    cleanup();
    vi.restoreAllMocks();
    clearAccessToken();
    resetOrganizationMocks();
    resetUserMocks();
    resetTeamMocks();
    resetProjectMocks();
    resetTaskMocks();
    resetWorkflowMocks();
    resetIncidentMocks();
  });

  it("lists tenant-scoped incidents with filters, sorting, and pagination", async () => {
    renderIncidentApp({ path: "/incidents" });

    expect(
      await screen.findByRole("heading", { level: 1, name: /^incidents$/i })
    ).toBeInTheDocument();

    expect(
      await screen.findByText(/checkout api read-replica lag spike/i)
    ).toBeInTheDocument();
    expect(screen.getByText("INC-2026-0001")).toBeInTheDocument();

    // Org 2 incident must not appear inside Org 1 tenant listing
    expect(screen.queryByText("INC-2026-0009")).not.toBeInTheDocument();

    // Filter by Severity = SEV1
    fireEvent.change(screen.getByLabelText(/filter incidents by severity/i), {
      target: { value: "SEV1" },
    });
    expect(
      await screen.findByText(/checkout api read-replica lag spike/i)
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/elevated jwt verification latency in eu cluster/i)
    ).not.toBeInTheDocument();

    // Reset filter and search by incident number
    fireEvent.change(screen.getByLabelText(/filter incidents by severity/i), {
      target: { value: "all" },
    });
    fireEvent.change(screen.getByLabelText(/search incidents/i), {
      target: { value: "INC-2026-0003" },
    });
    expect(
      await screen.findByText(/unassigned webhook retry dead-letter backlog/i)
    ).toBeInTheDocument();

    // Clear search and test pagination (8 seeded Org 1 incidents -> page 1 of 2 at pageSize=6)
    fireEvent.change(screen.getByLabelText(/search incidents/i), {
      target: { value: "" },
    });
    const nextPageButton = await screen.findByRole("button", { name: /^next$/i });
    fireEvent.click(nextPageButton);
    expect(
      await screen.findByRole("button", { name: "2", current: "page" })
    ).toBeInTheDocument();
  });

  it("validates incident creation form, creates a new incident, and invalidates queries", async () => {
    const { queryClient } = renderIncidentApp({
      path: "/incidents/new",
      role: ROLES.MANAGER,
      userId: 2,
      organizationId: 1,
      fullName: "Priya Nair",
      email: "priya.nair@acmecloud.io",
    });
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    expect(
      await screen.findByRole("heading", { level: 1, name: /report incident/i })
    ).toBeInTheDocument();

    // Trigger validation errors with empty submit
    fireEvent.click(screen.getByRole("button", { name: /report incident/i }));
    expect(
      await screen.findByText(/title must be at least 5 characters/i)
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/incident title/i), {
      target: { value: "Redis session cluster failover stall" },
    });
    fireEvent.change(screen.getByLabelText(/symptoms & operational impact/i), {
      target: {
        value:
          "Primary Redis shard stopped replicating to standby nodes in us-east-1.",
      },
    });
    fireEvent.change(screen.getByLabelText(/^severity/i), {
      target: { value: "SEV1" },
    });
    fireEvent.change(screen.getByLabelText(/^priority/i), {
      target: { value: "P1" },
    });
    fireEvent.change(screen.getByLabelText(/^category/i), {
      target: { value: "Infrastructure" },
    });

    fireEvent.click(screen.getByRole("button", { name: /report incident/i }));

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /redis session cluster failover stall/i,
      })
    ).toBeInTheDocument();
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["incidents"] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["projects"] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["dashboard"] });
  });

  it("edits an existing incident while keeping immutable identifiers unchanged", async () => {
    renderIncidentApp({
      path: "/incidents/1/edit",
      role: ROLES.ORG_ADMIN,
      userId: 1,
      organizationId: 1,
    });

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /^edit incident$/i,
      })
    ).toBeInTheDocument();

    const titleInput = await screen.findByLabelText(/incident title/i);
    await waitFor(() => {
      expect((titleInput as HTMLInputElement).value).toMatch(
        /checkout api read-replica lag spike/i
      );
    });
    fireEvent.change(titleInput, {
      target: { value: "Checkout API read-replica lag spike (mitigating)" },
    });
    fireEvent.click(screen.getByRole("button", { name: /save incident/i }));

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /checkout api read-replica lag spike \(mitigating\)/i,
      })
    ).toBeInTheDocument();
    expect(screen.getAllByText(/INC-2026-0001/).length).toBeGreaterThan(0);
  });

  it("enforces lifecycle transitions, resolution summary requirement, reopening, comments, and activity timeline", async () => {
    renderIncidentApp({
      path: "/incidents/2", // MITIGATED incident
      role: ROLES.ORG_ADMIN,
      userId: 1,
      organizationId: 1,
    });

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /elevated jwt verification latency in eu cluster/i,
      })
    ).toBeInTheDocument();

    // Selecting -> RESOLVED opens the resolution summary modal
    const statusSelect = screen.getByLabelText(/update incident status/i);
    fireEvent.change(statusSelect, { target: { value: "RESOLVED" } });

    const resolveModal = await screen.findByRole("dialog");
    expect(
      within(resolveModal).getByRole("heading", { name: /resolve incident/i })
    ).toBeInTheDocument();

    // Submitting without resolution summary shows validation error
    fireEvent.click(
      within(resolveModal).getByRole("button", { name: /^resolve incident$/i })
    );
    expect(
      await within(resolveModal).findByText(
        /resolution summary must be at least 10 characters/i
      )
    ).toBeInTheDocument();

    // Provide valid resolution summary
    fireEvent.change(
      within(resolveModal).getByLabelText(/resolution summary/i),
      {
        target: {
          value:
            "Rolled back JWKS cache TTL regression and verified normal p99 latency.",
        },
      }
    );
    fireEvent.click(
      within(resolveModal).getByRole("button", { name: /^resolve incident$/i })
    );

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(
      await screen.findByText(/rolled back jwks cache ttl regression/i)
    ).toBeInTheDocument();

    // Reopen the resolved incident via ConfirmDialog
    fireEvent.click(screen.getByRole("button", { name: /^reopen$/i }));
    const reopenDialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(reopenDialog).getByRole("button", { name: /reopen incident/i })
    );
    expect(await screen.findAllByText("Investigating")).not.toHaveLength(0);

    // Add comment on Comments tab and verify activity timeline updates
    fireEvent.click(screen.getByRole("tab", { name: /comments/i }));
    fireEvent.change(screen.getByLabelText(/add incident comment/i), {
      target: { value: "Reopened to monitor EU edge pod memory watermark." },
    });
    fireEvent.click(screen.getByRole("button", { name: /post comment/i }));

    expect(
      await screen.findByText(
        /reopened to monitor eu edge pod memory watermark/i
      )
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /timeline/i }));
    expect(
      await screen.findByText(/reopened inc-2026-0002 from resolved to investigating/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/added comment/i)).toBeInTheDocument();
  });

  it("supports incident assignment including unassigned state via modal", async () => {
    renderIncidentApp({
      path: "/incidents/3", // Unassigned OPEN incident
      role: ROLES.MANAGER,
      userId: 3,
      organizationId: 1,
      fullName: "Rohan Kapoor",
      email: "rohan.kapoor@acmecloud.io",
    });

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /unassigned webhook retry dead-letter backlog/i,
      })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^assign$/i }));
    const assignDialog = await screen.findByRole("dialog");
    const assigneeSelect = within(assignDialog).getByLabelText(
      /assigned responder/i
    );
    fireEvent.change(assigneeSelect, { target: { value: "3" } });
    fireEvent.click(
      within(assignDialog).getByRole("button", { name: /save assignment/i })
    );

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(await screen.findAllByText("Rohan Kapoor")).not.toHaveLength(0);

    // Unassign back to Unassigned
    fireEvent.click(screen.getByRole("button", { name: /^assign$/i }));
    const unassignDialog = await screen.findByRole("dialog");
    fireEvent.change(
      within(unassignDialog).getByLabelText(/assigned responder/i),
      { target: { value: "" } }
    );
    fireEvent.click(
      within(unassignDialog).getByRole("button", { name: /save assignment/i })
    );
    expect(await screen.findAllByText("Unassigned")).not.toHaveLength(0);
  });

  it("rejects invalid lifecycle transitions, closing unresolved incidents, resolving without summary, and cross-organization assignments/links in service layer", async () => {
    const org1Admin = {
      role: ROLES.ORG_ADMIN,
      userId: 1,
      organizationId: 1,
    };

    // 1. Invalid lifecycle transition (OPEN -> RESOLVED directly without MITIGATED)
    await expect(
      incidentService.updateIncidentStatus(
        3,
        { status: "RESOLVED", resolutionSummary: "Attempting invalid jump" },
        org1Admin
      )
    ).rejects.toMatchObject({ statusCode: 422, code: "INVALID_INCIDENT_TRANSITION" });

    // 2. Prevent closing unresolved incident (INVESTIGATING -> CLOSED)
    await expect(
      incidentService.updateIncidentStatus(
        1,
        { status: "CLOSED" },
        org1Admin
      )
    ).rejects.toMatchObject({ statusCode: 422, code: "CANNOT_CLOSE_UNRESOLVED" });

    // 3. Resolving without resolution summary (MITIGATED incident #2)
    await expect(
      incidentService.updateIncidentStatus(
        2,
        { status: "RESOLVED", resolutionSummary: "short" },
        org1Admin
      )
    ).rejects.toMatchObject({ statusCode: 422, code: "RESOLUTION_SUMMARY_REQUIRED" });

    // 4. Cross-org user assignment (user #7 belongs to Org 2)
    await expect(
      incidentService.assignIncident(
        1,
        { assigneeId: 7, teamId: 1 },
        org1Admin
      )
    ).rejects.toMatchObject({ statusCode: 400, code: "CROSS_ORG_ASSIGNEE" });

    // 5. Cross-org team assignment (team #4 belongs to Org 2)
    await expect(
      incidentService.assignIncident(
        1,
        { assigneeId: 1, teamId: 4 },
        org1Admin
      )
    ).rejects.toMatchObject({ statusCode: 400, code: "CROSS_ORG_TEAM" });

    // 6. Cross-org linked project & task on create
    await expect(
      incidentService.createIncident(
        {
          title: "Cross org project link test",
          description: "Attempting to link project from another tenant",
          severity: "SEV3",
          priority: "P3",
          category: "Application",
          teamId: 1,
          assigneeId: 1,
          projectId: 7, // Org 2 project
          relatedTaskId: null,
        },
        org1Admin
      )
    ).rejects.toMatchObject({ statusCode: 400, code: "CROSS_ORG_PROJECT" });

    await expect(
      incidentService.createIncident(
        {
          title: "Cross org task link test",
          description: "Attempting to link task from another tenant",
          severity: "SEV3",
          priority: "P3",
          category: "Application",
          teamId: 1,
          assigneeId: 1,
          projectId: 1,
          relatedTaskId: 7, // Org 2 task
        },
        org1Admin
      )
    ).rejects.toMatchObject({ statusCode: 400, code: "CROSS_ORG_TASK" });

    // 7. Tenant isolation when fetching another org's incident
    await expect(
      incidentService.getIncidentById(9, org1Admin)
    ).rejects.toMatchObject({ statusCode: 404, code: "INCIDENT_NOT_FOUND" });
  });

  it("enforces role-based permissions for SUPER_ADMIN and EMPLOYEE", async () => {
    // SUPER_ADMIN cannot create incidents directly (blocked via RoleProtectedRoute -> 403 Access Denied)
    renderIncidentApp({
      path: "/incidents/new",
      role: ROLES.SUPER_ADMIN,
      userId: 100,
      organizationId: null,
      fullName: "Platform Super Admin",
      email: "root@cloudflow.io",
    });
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /you do not have permission to view this page/i,
      })
    ).toBeInTheDocument();

    cleanup();

    // EMPLOYEE viewing incident #2 (assigned to Riya & project member) has no Assign/Edit buttons
    renderIncidentApp({
      path: "/incidents/2", // Reported by Priya (2), assigned to Riya (4)
      role: ROLES.EMPLOYEE,
      userId: 4,
      organizationId: 1,
      fullName: "Riya Sharma",
      email: "riya.sharma@acmecloud.io",
    });

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /elevated jwt verification latency in eu cluster/i,
      })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /^assign$/i })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /^edit$/i })
    ).not.toBeInTheDocument();

    // Service-level guards prevent EMPLOYEE from assigning or resolving incidents,
    // and isolate unrelated incidents outside their assigned/project scope.
    const employeeActor = { role: ROLES.EMPLOYEE, userId: 4, organizationId: 1 };
    await expect(
      incidentService.assignIncident(2, { assigneeId: 4, teamId: 1 }, employeeActor)
    ).rejects.toMatchObject({ statusCode: 403 });
    await expect(
      incidentService.updateIncidentStatus(
        2,
        { status: "RESOLVED", resolutionSummary: "Employee unauthorized resolve" },
        employeeActor
      )
    ).rejects.toMatchObject({ statusCode: 403 });
    await expect(
      incidentService.getIncidentById(1, employeeActor)
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it("evaluates simulated SLA targets accurately across status states", () => {
    const baseIncident: Incident = {
      id: 99,
      incidentNumber: "INC-2026-0099",
      organizationId: 1,
      organizationName: "Acme Cloud Corp",
      title: "Synthetic SLA evaluation check",
      description: "Verifying deterministic SLA calculations",
      severity: "SEV1", // Ack target 15m, resolution target 240m
      priority: "P1",
      status: "INVESTIGATING",
      category: "Infrastructure",
      reporterId: 1,
      reporterName: "Aarav Mehta",
      assigneeId: 1,
      assigneeName: "Aarav Mehta",
      assigneeEmail: "aarav.mehta@acmecloud.io",
      teamId: 1,
      teamName: "Platform Engineering",
      projectId: 1,
      projectKey: "CORE-API",
      projectName: "Core API Gateway v3",
      relatedTaskId: null,
      relatedTaskKey: null,
      createdAt: "2026-06-15T08:00:00Z",
      updatedAt: "2026-06-15T09:00:00Z",
      acknowledgedAt: "2026-06-15T08:10:00Z", // 10m -> <= 15m
      resolvedAt: null,
      closedAt: null,
      dueAt: "2026-06-15T12:00:00Z",
      resolutionSummary: null,
    };

    const within = evaluateIncidentSla(
      baseIncident,
      Date.parse("2026-06-15T09:00:00Z")
    );
    expect(within.isSimulated).toBe(true);
    expect(within.acknowledgementDurationMinutes).toBe(10);
    expect(within.resolutionDurationMinutes).toBe(60);
    expect(within.slaStatus).toBe("WITHIN_TARGET");

    const atRisk = evaluateIncidentSla(
      baseIncident,
      Date.parse("2026-06-15T11:30:00Z") // 210m elapsed (>= 75% of 240m)
    );
    expect(atRisk.slaStatus).toBe("AT_RISK");

    const breached = evaluateIncidentSla(
      { ...baseIncident, acknowledgedAt: null },
      Date.parse("2026-06-15T13:00:00Z") // 300m elapsed (> 240m & unacknowledged > 15m)
    );
    expect(breached.slaStatus).toBe("BREACHED");
    expect(formatDurationMinutes(125)).toBe("2h 5m");
  });

  it("renders dashboard Incident Overview metrics widget for ORG_ADMIN", async () => {
    renderIncidentApp({
      path: "/dashboard",
      role: ROLES.ORG_ADMIN,
      userId: 1,
      organizationId: 1,
    });

    expect(
      await screen.findByRole("heading", { level: 2, name: /incident overview/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /open incident console/i })
    ).toHaveAttribute("href", "/incidents");
    expect(screen.getAllByText(/total incidents/i).length).toBeGreaterThan(0);
  });
});
