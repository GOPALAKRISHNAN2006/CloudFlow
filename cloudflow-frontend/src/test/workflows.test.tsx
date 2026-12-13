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
import { resetTaskMocks } from "@/mocks/taskMock";
import { resetTeamMocks } from "@/mocks/teamMock";
import { resetUserMocks } from "@/mocks/userMock";
import { resetWorkflowMocks } from "@/mocks/workflowMock";
import { authService } from "@/services/auth.service";
import { taskService } from "@/services/task.service";
import { workflowService } from "@/services/workflow.service";
import type { AuthUser } from "@/types/auth.types";
import { ROLES, type UserRole } from "@/types/roles";

interface RenderWorkflowAppOptions {
  path: string;
  role?: UserRole;
  userId?: number;
  organizationId?: number | null;
  fullName?: string;
  email?: string;
}

function renderWorkflowApp({
  path,
  role = ROLES.ORG_ADMIN,
  userId = 1,
  organizationId = 1,
  fullName = "Aarav Mehta",
  email = "aarav.mehta@acmecloud.io",
}: RenderWorkflowAppOptions) {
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
    access_token: "task9-test-token",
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

describe("CloudFlow Task 9 – Dynamic Workflow Management", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    clearAccessToken();
    resetOrganizationMocks();
    resetUserMocks();
    resetTeamMocks();
    resetProjectMocks();
    resetTaskMocks();
    resetWorkflowMocks();
  });

  it("supports workflow creation validation, duplicate TaskStatus rejection, same-stage transition prevention, and editing", async () => {
    const { queryClient } = renderWorkflowApp({
      path: "/workflows/new",
      role: ROLES.ORG_ADMIN,
      userId: 1,
      organizationId: 1,
    });
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    expect(
      await screen.findByRole("heading", { level: 1, name: /create workflow/i })
    ).toBeInTheDocument();

    // Prevent same-stage transition in TransitionEditor
    const destSelect = screen.getByLabelText(/destination stage/i);
    fireEvent.change(destSelect, { target: { value: "stage-todo" } });
    fireEvent.click(
      screen.getByRole("button", { name: /add transition rule/i })
    );
    expect(
      await screen.findByText(/source and destination stages cannot be the same/i)
    ).toBeInTheDocument();

    // Duplicate TaskStatus mapping rejected on submit
    fireEvent.change(screen.getByLabelText(/workflow name/i), {
      target: { value: "Hotfix Expedited Flow" },
    });
    fireEvent.change(
      screen.getByPlaceholderText(/explain when teams should assign/i),
      {
        target: {
          value: "Expedited hotfix delivery with peer review and confirmation.",
        },
      }
    );
    const statusSelects = screen.getAllByLabelText(/mapped taskstatus/i);
    fireEvent.change(statusSelects[1]!, { target: { value: "TODO" } });
    fireEvent.click(screen.getByRole("button", { name: /create workflow/i }));

    expect(
      await screen.findByText(/already mapped to another stage/i)
    ).toBeInTheDocument();

    // Restore unique TaskStatus mapping, reorder a stage, and submit cleanly
    fireEvent.change(statusSelects[1]!, { target: { value: "IN_PROGRESS" } });
    fireEvent.click(
      screen.getByRole("button", { name: /move stage in progress up/i })
    );
    fireEvent.click(screen.getByRole("button", { name: /create workflow/i }));

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /hotfix expedited flow/i,
      })
    ).toBeInTheDocument();
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["workflows"] });

    // Edit existing workflow bumps version and invalidates projects & tasks too
    cleanup();
    const editRun = renderWorkflowApp({
      path: "/workflows/1/edit",
      role: ROLES.ORG_ADMIN,
      userId: 1,
      organizationId: 1,
    });
    const editInvalidate = vi.spyOn(editRun.queryClient, "invalidateQueries");
    await waitFor(() => {
      expect(screen.getByLabelText(/workflow name/i)).toHaveValue(
        "Standard Engineering Delivery"
      );
    });
    fireEvent.change(screen.getByLabelText(/workflow name/i), {
      target: { value: "Standard Engineering Delivery v4" },
    });
    fireEvent.click(screen.getByRole("button", { name: /save workflow/i }));

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /standard engineering delivery v4/i,
      })
    ).toBeInTheDocument();
    expect(editInvalidate).toHaveBeenCalledWith({ queryKey: ["projects"] });
    expect(editInvalidate).toHaveBeenCalledWith({ queryKey: ["tasks"] });
  });

  it("enforces workflow assignment, cross-org rejection, inactive rejection, deactivation protection, and cache invalidation", async () => {
    const org1Admin = { userId: 1, role: ROLES.ORG_ADMIN, organizationId: 1 };

    // Default workflow resolution on Project 1 vs explicit override on Project 2
    const p1Eff = await workflowService.getEffectiveProjectWorkflow(1, org1Admin);
    expect(p1Eff.source).toBe("organization_default");
    expect(p1Eff.workflow.name).toBe("Standard Engineering Delivery");

    const p2Eff = await workflowService.getEffectiveProjectWorkflow(2, org1Admin);
    expect(p2Eff.source).toBe("project");
    expect(p2Eff.workflow.name).toBe("Strict Production & SRE Flow");

    // Cross-organization & inactive workflow rejections
    await expect(
      workflowService.assignProjectWorkflow(
        { projectId: 1, workflowId: 4 },
        org1Admin
      )
    ).rejects.toThrow(/another organization/i);

    await expect(
      workflowService.assignProjectWorkflow(
        { projectId: 1, workflowId: 3 },
        org1Admin
      )
    ).rejects.toThrow(/only active workflows/i);

    // Deactivation blocked while workflow is default (id=1) or assigned to PAY-FAIL (id=2)
    await expect(
      workflowService.setWorkflowActive(1, false, org1Admin)
    ).rejects.toThrow(/default workflow/i);

    await expect(
      workflowService.setWorkflowActive(2, false, org1Admin)
    ).rejects.toThrow(/PAY-FAIL/i);

    // Assign custom workflow via ProjectDetailsPage UI and verify cache invalidation
    const { queryClient } = renderWorkflowApp({
      path: "/projects/1",
      role: ROLES.ORG_ADMIN,
      userId: 1,
      organizationId: 1,
    });
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    const wfSelect = await screen.findByLabelText(
      /project workflow assignment/i
    );
    fireEvent.change(wfSelect, { target: { value: "2" } });

    await waitFor(() => {
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["workflows"] });
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["projects"] });
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["tasks"] });
    });
    expect(await screen.findByText("Project Override")).toBeInTheDocument();
  });

  it("enforces role permissions, required fields, confirmation dialogs, and invalid transitions on Tasks and Kanban", async () => {
    const employeeActor = {
      userId: 5,
      role: ROLES.EMPLOYEE,
      organizationId: 1,
    };
    const managerActor = {
      userId: 3,
      role: ROLES.MANAGER,
      organizationId: 1,
    };

    // Unassigned task in Project 2 (Strict Production & SRE Flow) fails IN_PROGRESS -> IN_REVIEW due to required assigneeId
    const unassignedTask = await taskService.createTask(
      {
        title: "Prepare standby failover scripts",
        key: "PAY-301",
        description: "Verify automated DNS failover checklist in staging.",
        projectId: 2,
        assigneeId: null,
        reporterId: 3,
        teamId: 2,
        priority: "HIGH",
        taskType: "MAINTENANCE",
        status: "IN_PROGRESS",
        startDate: "2026-06-15",
        dueDate: "2026-06-25",
        estimatedHours: 4,
      },
      managerActor
    );

    const missingAssigneeValidation = await workflowService.validateTransition(
      unassignedTask,
      "IN_REVIEW",
      managerActor
    );
    expect(missingAssigneeValidation.allowed).toBe(false);
    expect(missingAssigneeValidation.code).toBe(
      "WORKFLOW_REQUIRED_FIELD_MISSING"
    );
    await expect(
      taskService.updateTaskStatus(unassignedTask.id, "IN_REVIEW", managerActor)
    ).rejects.toThrow(/Assigned Member/i);

    // Move Task 3 (PAY-087, assigned to Sneha) TODO -> IN_PROGRESS -> IN_REVIEW
    await taskService.updateTaskStatus(3, "IN_PROGRESS", employeeActor);
    await taskService.updateTaskStatus(3, "IN_REVIEW", employeeActor);

    // EMPLOYEE cannot approve IN_REVIEW -> DONE
    const empApprovalCheck = await workflowService.validateTransition(
      await taskService.getTask(3, employeeActor),
      "DONE",
      employeeActor
    );
    expect(empApprovalCheck.allowed).toBe(false);
    expect(empApprovalCheck.code).toBe("WORKFLOW_ROLE_FORBIDDEN");
    await expect(
      taskService.updateTaskStatus(3, "DONE", employeeActor)
    ).rejects.toThrow(/not authorized/i);

    // MANAGER on TaskDetailsPage gets ConfirmDialog for Strict Flow IN_REVIEW -> DONE (requireConfirmation: true)
    renderWorkflowApp({
      path: "/tasks/3",
      role: ROLES.MANAGER,
      userId: 3,
      organizationId: 1,
      fullName: "Rohan Kapoor",
      email: "rohan.kapoor@acmecloud.io",
    });

    const statusSelect = await screen.findByLabelText(/update task status/i);
    fireEvent.change(statusSelect, { target: { value: "DONE" } });

    const confirmModal = await screen.findByRole("dialog");
    expect(
      within(confirmModal).getByText(/requires confirmation/i)
    ).toBeInTheDocument();
    fireEvent.click(
      within(confirmModal).getByRole("button", { name: /confirm transition/i })
    );

    expect(
      await screen.findByText(/status updated to done/i)
    ).toBeInTheDocument();
  });

  it("enforces workflow RBAC, cross-organization isolation, and Kanban compatibility", async () => {
    // 1. SUPER_ADMIN sees workflows read-only across Org 1 & Org 2, blocked from /workflows/new
    renderWorkflowApp({
      path: "/workflows",
      role: ROLES.SUPER_ADMIN,
      userId: 99,
      organizationId: null,
      fullName: "Platform Super Admin",
      email: "super@cloudflow.io",
    });
    expect(
      await screen.findByText("Standard Engineering Delivery")
    ).toBeInTheDocument();
    expect(screen.getByText("Northstar Telemetry Flow")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /create workflow/i })
    ).not.toBeInTheDocument();
    cleanup();

    renderWorkflowApp({
      path: "/workflows/new",
      role: ROLES.SUPER_ADMIN,
      userId: 99,
      organizationId: null,
    });
    expect(
      await screen.findByText(/http 403 · access denied/i)
    ).toBeInTheDocument();
    cleanup();

    // 2. MANAGER views /workflows read-only and cannot access /workflows/new
    renderWorkflowApp({
      path: "/workflows/new",
      role: ROLES.MANAGER,
      userId: 2,
      organizationId: 1,
    });
    expect(
      await screen.findByText(/http 403 · access denied/i)
    ).toBeInTheDocument();
    cleanup();

    // 3. ORG_ADMIN in Org 1 blocked from Org 2 workflow details (/workflows/4)
    renderWorkflowApp({
      path: "/workflows/4",
      role: ROLES.ORG_ADMIN,
      userId: 1,
      organizationId: 1,
    });
    expect(
      await screen.findByText(/workflow unavailable/i)
    ).toBeInTheDocument();
    cleanup();

    // 4. Kanban board filters to Project 2 and shows customized workflow stage names
    renderWorkflowApp({
      path: "/tasks/board?projectId=2",
      role: ROLES.MANAGER,
      userId: 3,
      organizationId: 1,
    });
    expect(
      await screen.findByText(/strict production & sre flow/i)
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", { name: /intake queue/i })
    ).toBeInTheDocument();
  });
});
