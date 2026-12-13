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
import { assertNoSubtaskCycle, resetTaskMocks } from "@/mocks/taskMock";
import { resetTeamMocks } from "@/mocks/teamMock";
import { resetUserMocks } from "@/mocks/userMock";
import { authService } from "@/services/auth.service";
import { taskService } from "@/services/task.service";
import type { AuthUser } from "@/types/auth.types";
import { ROLES, type UserRole } from "@/types/roles";

interface RenderTaskAppOptions {
  path: string;
  role?: UserRole;
  userId?: number;
  organizationId?: number | null;
  fullName?: string;
  email?: string;
}

function renderTasksApp({
  path,
  role = ROLES.ORG_ADMIN,
  userId = 1,
  organizationId = 1,
  fullName = "Aarav Mehta",
  email = "aarav.mehta@acmecloud.io",
}: RenderTaskAppOptions) {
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
    access_token: "task8-test-token",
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

describe("CloudFlow Task 8 – Task Management Module", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    clearAccessToken();
    resetOrganizationMocks();
    resetUserMocks();
    resetTeamMocks();
    resetProjectMocks();
    resetTaskMocks();
  });

  it("supports task listing, search, filters, sorting, pagination, and card view", async () => {
    renderTasksApp({
      path: "/tasks",
      role: ROLES.ORG_ADMIN,
      userId: 1,
      organizationId: 1,
    });

    expect(
      await screen.findByRole("heading", { level: 1, name: /^tasks$/i })
    ).toBeInTheDocument();

    expect(
      await screen.findByText("Rotate RDS IAM authentication policy")
    ).toBeInTheDocument();

    // Pagination next page shows 6th task in Org 1
    fireEvent.click(screen.getByRole("button", { name: /next/i }));
    expect(
      await screen.findByText("Complete Aurora MySQL partition cutover")
    ).toBeInTheDocument();

    // Toggle to Card view and back
    fireEvent.click(screen.getByRole("button", { name: /card view/i }));
    expect(
      await screen.findByText("Complete Aurora MySQL partition cutover")
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /table view/i }));

    // Search by key
    fireEvent.change(screen.getByLabelText(/search tasks/i), {
      target: { value: "PAY-087" },
    });
    expect(
      await screen.findByText("Validate payment failover runbook")
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Rotate RDS IAM authentication policy")
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /reset filters/i }));

    // Filter by status BLOCKED
    fireEvent.change(screen.getByLabelText(/filter tasks by status/i), {
      target: { value: "BLOCKED" },
    });
    expect(
      await screen.findByText("Unblock EventBridge alarm quota approval")
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /reset filters/i }));

    // Filter by type BUG
    fireEvent.change(screen.getByLabelText(/filter tasks by type/i), {
      target: { value: "BUG" },
    });
    expect(
      await screen.findByText("Validate payment failover runbook")
    ).toBeInTheDocument();

    // Sort by title ascending
    fireEvent.click(screen.getByRole("button", { name: /reset filters/i }));
    fireEvent.change(screen.getByLabelText(/sort tasks by/i), {
      target: { value: "title" },
    });
    fireEvent.click(screen.getByLabelText(/toggle sort direction/i));
    expect(
      await screen.findByText("Audit role matrix export generator")
    ).toBeInTheDocument();
  });

  it("validates task creation, unique keys per project, date/effort checks, assignee membership, and cache invalidation", async () => {
    const { queryClient } = renderTasksApp({
      path: "/tasks/new",
      role: ROLES.ORG_ADMIN,
      userId: 1,
      organizationId: 1,
    });
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    expect(
      await screen.findByRole("heading", { level: 1, name: /create task/i })
    ).toBeInTheDocument();

    // Empty submit fails required fields
    fireEvent.click(screen.getByRole("button", { name: /create task/i }));
    expect(
      await screen.findByText(/task title must be at least 3 characters/i)
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(
        within(screen.getByLabelText(/^project/i)).getByText(/CORE-API/i)
      ).toBeInTheDocument();
    });

    // Invalid date range & negative effort
    fireEvent.change(screen.getByLabelText(/task title/i), {
      target: { value: "Verify ECS Fargate graceful drain" },
    });
    fireEvent.change(screen.getByLabelText(/task key/i), {
      target: { value: "CORE-142" },
    });
    fireEvent.change(screen.getByLabelText(/description/i), {
      target: { value: "Ensure ALB target deregistration completes before SIGTERM." },
    });
    fireEvent.change(screen.getByLabelText(/^project/i), {
      target: { value: "1" },
    });
    fireEvent.change(screen.getByLabelText(/start date/i), {
      target: { value: "2026-08-20" },
    });
    fireEvent.change(screen.getByLabelText(/due date/i), {
      target: { value: "2026-08-01" },
    });
    fireEvent.change(screen.getByLabelText(/estimated effort/i), {
      target: { value: "-2" },
    });

    fireEvent.click(screen.getByRole("button", { name: /create task/i }));
    expect(
      await screen.findByText(/due date cannot be earlier than start date/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/estimated effort must be greater than 0/i)
    ).toBeInTheDocument();

    // Fix date & effort; duplicate key CORE-142 in Project 1 should fail
    fireEvent.change(screen.getByLabelText(/due date/i), {
      target: { value: "2026-08-28" },
    });
    fireEvent.change(screen.getByLabelText(/estimated effort/i), {
      target: { value: "6" },
    });
    fireEvent.click(screen.getByRole("button", { name: /create task/i }));
    expect(
      await screen.findByText(/already exists in project CORE-API/i)
    ).toBeInTheDocument();

    // Unique key succeeds and navigates to TaskDetailsPage linking to parent project
    fireEvent.change(screen.getByLabelText(/task key/i), {
      target: { value: "CORE-220" },
    });
    fireEvent.click(screen.getByRole("button", { name: /create task/i }));

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /verify ecs fargate graceful drain/i,
      })
    ).toBeInTheDocument();
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["tasks"] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["projects"] });

    // Service-level validation: reject non-member and cross-org assignees
    await expect(
      taskService.createTask(
        {
          title: "Non member assignee task",
          key: "CORE-901",
          description: "Should fail because Sneha is not a CORE-API member.",
          projectId: 1,
          assigneeId: 5,
          reporterId: 1,
          teamId: 1,
          priority: "MEDIUM",
          taskType: "FEATURE",
          status: "TODO",
          startDate: "2026-06-15",
          dueDate: "2026-06-25",
          estimatedHours: 4,
        },
        { userId: 1, role: ROLES.ORG_ADMIN, organizationId: 1 }
      )
    ).rejects.toThrow(/must be assigned as a member/i);

    await expect(
      taskService.createTask(
        {
          title: "Cross org assignee task",
          key: "CORE-902",
          description: "Should fail because Elena belongs to Org 2.",
          projectId: 1,
          assigneeId: 7,
          reporterId: 1,
          teamId: 1,
          priority: "MEDIUM",
          taskType: "FEATURE",
          status: "TODO",
          startDate: "2026-06-15",
          dueDate: "2026-06-25",
          estimatedHours: 4,
        },
        { userId: 1, role: ROLES.ORG_ADMIN, organizationId: 1 }
      )
    ).rejects.toThrow(/project's organization/i);
  });

  it("supports task editing, valid status transitions, invalid transition rejection, and Kanban drag-and-drop", async () => {
    // Reject invalid direct jump TODO -> DONE in mock service layer
    await expect(
      taskService.updateTaskStatus(3, "DONE", {
        userId: 1,
        role: ROLES.ORG_ADMIN,
        organizationId: 1,
      })
    ).rejects.toThrow(/invalid status transition/i);

    renderTasksApp({
      path: "/tasks/board",
      role: ROLES.ORG_ADMIN,
      userId: 1,
      organizationId: 1,
    });

    expect(
      await screen.findByRole("heading", { level: 1, name: /task kanban board/i })
    ).toBeInTheDocument();
    expect(
      await screen.findByText("Validate payment failover runbook")
    ).toBeInTheDocument();

    // Drag PAY-087 (id=3, TODO) and drop onto IN_PROGRESS column
    const cardTitle = screen.getByText("Validate payment failover runbook");
    const cardEl = cardTitle.closest("[draggable='true']") as HTMLElement;
    const inProgressCol = screen.getByLabelText(/in progress column/i);

    fireEvent.dragStart(cardEl);
    fireEvent.dragOver(inProgressCol);
    fireEvent.drop(inProgressCol);

    await waitFor(() => {
      expect(
        within(inProgressCol).getByText("Validate payment failover runbook")
      ).toBeInTheDocument();
    });

    // Accessible status change via card select control: IN_PROGRESS -> IN_REVIEW
    const moveSelect = within(inProgressCol).getByLabelText(
      /move PAY-087 status/i
    );
    fireEvent.change(moveSelect, { target: { value: "IN_REVIEW" } });

    const inReviewCol = screen.getByLabelText(/in review column/i);
    await waitFor(() => {
      expect(
        within(inReviewCol).getByText("Validate payment failover runbook")
      ).toBeInTheDocument();
    });
    cleanup();

    // Edit task form updates title & records activity
    renderTasksApp({
      path: "/tasks/1/edit",
      role: ROLES.ORG_ADMIN,
      userId: 1,
      organizationId: 1,
    });
    await waitFor(() => {
      expect(screen.getByLabelText(/task title/i)).toHaveValue(
        "Rotate RDS IAM authentication policy"
      );
    });
    expect(screen.getByLabelText(/task key/i)).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/task title/i), {
      target: { value: "Rotate RDS IAM policy & pool tokens" },
    });
    fireEvent.click(screen.getByRole("button", { name: /save changes/i }));

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /rotate rds iam policy & pool tokens/i,
      })
    ).toBeInTheDocument();
  });

  it("manages subtasks, checklist, comments, and circular subtask prevention", async () => {
    // Circular parent-child subtask check
    expect(() =>
      assertNoSubtaskCycle(1, 102, [
        {
          id: 101,
          parentTaskId: 102,
          title: "Loop A",
          completed: false,
          assigneeId: null,
          assigneeName: null,
          createdAt: "2026-06-01",
        },
        {
          id: 102,
          parentTaskId: 101,
          title: "Loop B",
          completed: false,
          assigneeId: null,
          assigneeName: null,
          createdAt: "2026-06-01",
        },
      ])
    ).toThrow(/circular parent-child/i);

    // Employee Riya Sharma (id=4, assigned to task 1) opens task details
    renderTasksApp({
      path: "/tasks/1",
      role: ROLES.EMPLOYEE,
      userId: 4,
      organizationId: 1,
      fullName: "Riya Sharma",
      email: "riya.sharma@acmecloud.io",
    });

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /rotate rds iam authentication policy/i,
      })
    ).toBeInTheDocument();

    // Subtasks & checklist tab
    fireEvent.click(screen.getByRole("tab", { name: /subtasks/i }));
    expect(
      await screen.findByText("Generate IAM RDS policy JSON")
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/new subtask title/i), {
      target: { value: "Run failover soak test" },
    });
    fireEvent.click(screen.getByRole("button", { name: /add subtask/i }));
    expect(
      await screen.findByText("Run failover soak test")
    ).toBeInTheDocument();

    // Toggle checklist item
    fireEvent.change(screen.getByLabelText(/new checklist item/i), {
      target: { value: "Confirm zero leaked DB connections" },
    });
    fireEvent.click(screen.getByRole("button", { name: /add item/i }));
    expect(
      await screen.findByText("Confirm zero leaked DB connections")
    ).toBeInTheDocument();

    // Comments tab: employee can add and edit/delete own comment, NOT manager's comment
    fireEvent.click(screen.getByRole("tab", { name: /comments/i }));
    expect(
      await screen.findByText(/keep fallback read-only user active/i)
    ).toBeInTheDocument();
    // Only 1 edit button (for Riya's own comment), not Priya's
    expect(screen.getAllByRole("button", { name: /edit comment/i })).toHaveLength(
      1
    );

    fireEvent.change(screen.getByLabelText(/add comment/i), {
      target: { value: "Soak test passed with zero errors." },
    });
    fireEvent.click(screen.getByRole("button", { name: /post comment/i }));
    expect(
      await screen.findByText("Soak test passed with zero errors.")
    ).toBeInTheDocument();

    // Service-level guard: employee cannot edit manager's comment (cmt-1)
    await expect(
      taskService.updateComment(1, "cmt-1", "Tampered", {
        userId: 4,
        role: ROLES.EMPLOYEE,
        organizationId: 1,
      })
    ).rejects.toThrow(/only edit your own comments/i);
  });

  it("enforces role-based permissions, tenant isolation, and loading/error/empty states", async () => {
    // 1. SUPER_ADMIN has read-only visibility across orgs, blocked from /tasks/new
    renderTasksApp({
      path: "/tasks",
      role: ROLES.SUPER_ADMIN,
      userId: 99,
      organizationId: null,
      fullName: "Platform Super Admin",
      email: "super@cloudflow.io",
    });
    expect(
      await screen.findByText("Optimize Edge Collector batch compression")
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /create task/i })
    ).not.toBeInTheDocument();
    cleanup();

    renderTasksApp({
      path: "/tasks/new",
      role: ROLES.SUPER_ADMIN,
      userId: 99,
      organizationId: null,
    });
    expect(
      await screen.findByText(/http 403 · access denied/i)
    ).toBeInTheDocument();
    cleanup();

    // 2. EMPLOYEE blocked from /tasks/new and /tasks/1/edit
    renderTasksApp({
      path: "/tasks/1/edit",
      role: ROLES.EMPLOYEE,
      userId: 4,
      organizationId: 1,
    });
    expect(
      await screen.findByText(/http 403 · access denied/i)
    ).toBeInTheDocument();
    cleanup();

    // 3. ORG_ADMIN in Org 1 blocked from Org 2 task (/tasks/7)
    renderTasksApp({
      path: "/tasks/7",
      role: ROLES.ORG_ADMIN,
      userId: 1,
      organizationId: 1,
    });
    expect(
      await screen.findByText(/task unavailable/i)
    ).toBeInTheDocument();
    cleanup();

    // 4. Error & empty states on listing
    vi.spyOn(taskService, "listTasks").mockRejectedValueOnce(
      new Error("Tasks service unreachable")
    );
    renderTasksApp({ path: "/tasks", role: ROLES.ORG_ADMIN });
    expect(
      await screen.findByText(/tasks service unreachable/i)
    ).toBeInTheDocument();
    cleanup();

    vi.restoreAllMocks();
    clearAccessToken();

    vi.spyOn(taskService, "listTasks").mockResolvedValueOnce({
      items: [],
      total: 0,
      page: 1,
      pageSize: 5,
      totalPages: 1,
    });
    renderTasksApp({ path: "/tasks", role: ROLES.ORG_ADMIN });
    expect(await screen.findByText(/no tasks found/i)).toBeInTheDocument();
  });
});
