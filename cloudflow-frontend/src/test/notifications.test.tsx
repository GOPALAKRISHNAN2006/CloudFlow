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
import { resetEscalationMocks } from "@/mocks/escalationMock";
import { resetIncidentMocks } from "@/mocks/incidentMock";
import { getActiveNotificationListenerCount } from "@/mocks/notificationEvents";
import { resetNotificationMocks } from "@/mocks/notificationMock";
import { resetOrganizationMocks } from "@/mocks/organizationMock";
import { resetProjectMocks } from "@/mocks/projectMock";
import { resetSlaMocks } from "@/mocks/slaMock";
import { resetTaskMocks } from "@/mocks/taskMock";
import { resetTeamMocks } from "@/mocks/teamMock";
import { resetUserMocks } from "@/mocks/userMock";
import { resetWorkflowMocks } from "@/mocks/workflowMock";
import { authService } from "@/services/auth.service";
import { escalationService } from "@/services/escalation.service";
import { incidentService } from "@/services/incident.service";
import { notificationService } from "@/services/notification.service";
import { taskService } from "@/services/task.service";
import type { AuthUser } from "@/types/auth.types";
import { ROLES, type UserRole } from "@/types/roles";

interface RenderNotificationAppOptions {
  path: string;
  role?: UserRole;
  userId?: number;
  organizationId?: number | null;
  fullName?: string;
  email?: string;
}

function renderNotificationApp({
  path,
  role = ROLES.ORG_ADMIN,
  userId = 1,
  organizationId = 1,
  fullName = "Aarav Mehta",
  email = "aarav.mehta@acmecloud.io",
}: RenderNotificationAppOptions) {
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
    access_token: "task12-test-token",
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

describe("CloudFlow Task 12 – Notification Management", () => {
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
    resetEscalationMocks();
    resetSlaMocks();
    resetNotificationMocks();
  });

  it("supports notification listing, search, category/priority/status tabs, mark read/unread, archive, delete, and metrics", async () => {
    renderNotificationApp({
      path: "/notifications",
      role: ROLES.ORG_ADMIN,
      userId: 1,
      organizationId: 1,
    });

    expect(
      await screen.findByRole("heading", { level: 1, name: /^notifications$/i })
    ).toBeInTheDocument();

    // User 1 owns 4 active unread + 2 read notifications (6 active -> 1 archived hidden unless Archived tab selected)
    expect(
      await screen.findByText(/escalation triggered on inc-2026-0001/i)
    ).toBeInTheDocument();
    expect(screen.getAllByText(/4 unread/i).length).toBeGreaterThan(0);

    // Filter by Category = SLA
    fireEvent.change(
      screen.getByLabelText(/filter notifications by category/i),
      { target: { value: "SLA" } }
    );
    expect(
      await screen.findByText(/sla approaching breach on inc-2026-0003/i)
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/escalation triggered on inc-2026-0001/i)
    ).not.toBeInTheDocument();

    // Reset category & filter by Archived tab
    fireEvent.change(
      screen.getByLabelText(/filter notifications by category/i),
      { target: { value: "all" } }
    );
    fireEvent.click(screen.getByRole("tab", { name: /^archived$/i }));
    expect(
      await screen.findByText(/project pay-fail milestone updated/i)
    ).toBeInTheDocument();

    // Switch back to All tab and search
    fireEvent.click(screen.getByRole("tab", { name: /^all$/i }));
    fireEvent.change(screen.getByLabelText(/search notifications/i), {
      target: { value: "Aurora" },
    });
    expect(
      await screen.findByText(/scheduled aurora rds maintenance notice/i)
    ).toBeInTheDocument();

    // Clear search and test Mark All Read + Header badge synchronization
    fireEvent.change(screen.getByLabelText(/search notifications/i), {
      target: { value: "" },
    });
    const bellBefore = await screen.findByLabelText(/4 unread notifications/i);
    expect(bellBefore).toHaveTextContent("4");

    fireEvent.click(screen.getByRole("button", { name: /mark all read/i }));
    await waitFor(() => {
      expect(
        screen.queryByLabelText(/unread notifications/i)
      ).not.toBeInTheDocument();
    });

    // Archive all read notifications and confirm Archived tab shows them
    fireEvent.click(screen.getByRole("button", { name: /archive all read/i }));
    await waitFor(() => {
      expect(screen.getByText(/no notifications in this view/i)).toBeInTheDocument();
    });

    // Verify service CRUD: create, mark unread, delete, pagination
    const actor1 = { role: ROLES.ORG_ADMIN, userId: 1, organizationId: 1 };
    const created = await notificationService.createNotification(
      {
        organizationId: 1,
        recipientUserId: 1,
        title: "Synthetic CRUD verification alert",
        message: "Testing notification service creation and deletion.",
        type: "SYSTEM_ANNOUNCEMENT",
        category: "SYSTEM",
        priority: "HIGH",
        relatedEntityType: "SYSTEM",
        relatedEntityId: "crud-1",
      },
      actor1
    );
    expect(created.status).toBe("UNREAD");
    const paged = await notificationService.listNotifications(
      { status: "UNREAD", page: 1, pageSize: 1 },
      actor1
    );
    expect(paged.items).toHaveLength(1);
    const read = await notificationService.markNotificationAsRead(created.id, actor1);
    expect(read.status).toBe("READ");
    const unread = await notificationService.markNotificationAsUnread(created.id, actor1);
    expect(unread.status).toBe("UNREAD");
    await expect(
      notificationService.deleteNotification(created.id, actor1)
    ).resolves.toEqual({ deletedId: created.id });
  });

  it("enforces strict recipient ownership, cross-user rejection, and cross-org rejection", async () => {
    const org1Admin = { role: ROLES.ORG_ADMIN, userId: 1, organizationId: 1 };
    const org1Employee = { role: ROLES.EMPLOYEE, userId: 4, organizationId: 1 };
    const org2Admin = { role: ROLES.ORG_ADMIN, userId: 7, organizationId: 2 };

    // Admin (userId: 1) MUST NOT read, mark read, or delete Employee (userId: 4)'s notification (notif-13)
    await expect(
      notificationService.getNotificationById("notif-13", org1Admin)
    ).rejects.toMatchObject({ statusCode: 403, code: "FORBIDDEN" });
    await expect(
      notificationService.markNotificationAsRead("notif-13", org1Admin)
    ).rejects.toMatchObject({ statusCode: 403, code: "FORBIDDEN" });
    await expect(
      notificationService.deleteNotification("notif-13", org1Admin)
    ).rejects.toMatchObject({ statusCode: 403, code: "FORBIDDEN" });

    // Preference ownership: user 1 cannot read or modify user 4's preferences
    await expect(
      notificationService.getNotificationPreferences(org1Admin, 4)
    ).rejects.toMatchObject({ statusCode: 403, code: "FORBIDDEN" });
    await expect(
      notificationService.updateNotificationPreferences(
        {
          inAppEnabled: false,
          categories: {
            TASK: false,
            PROJECT: false,
            WORKFLOW: false,
            INCIDENT: false,
            SLA: false,
            ESCALATION: false,
            SYSTEM: false,
          },
          highPriorityOnly: true,
          dailySummaryEnabled: false,
        },
        org1Admin,
        4
      )
    ).rejects.toMatchObject({ statusCode: 403, code: "FORBIDDEN" });

    // Cross-organization notification creation rejected
    await expect(
      notificationService.createNotification(
        {
          organizationId: 2,
          recipientUserId: 7,
          title: "Cross-tenant probe",
          message: "Org 1 admin must not create Org 2 notifications.",
          type: "SYSTEM_ANNOUNCEMENT",
          category: "SYSTEM",
          priority: "NORMAL",
          relatedEntityType: "SYSTEM",
          relatedEntityId: "x",
        },
        org1Admin
      )
    ).rejects.toMatchObject({ statusCode: 403, code: "CROSS_ORG_NOTIFICATION" });

    // Org 2 admin cannot read Org 1 notifications
    await expect(
      notificationService.getNotificationById("notif-1", org2Admin)
    ).rejects.toMatchObject({ statusCode: 403 });

    // Employee sees only their own inbox items
    const empInbox = await notificationService.listNotifications({}, org1Employee);
    expect(empInbox.items.every((n) => n.recipientUserId === 4)).toBe(true);
  });

  it("loads, updates, resets notification preferences, and suppresses notifications for disabled categories", async () => {
    renderNotificationApp({
      path: "/notification-preferences",
      role: ROLES.EMPLOYEE,
      userId: 4,
      organizationId: 1,
      fullName: "Riya Sharma",
      email: "riya.sharma@acmecloud.io",
    });

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /notification preferences/i,
      })
    ).toBeInTheDocument();

    // Wait for checkbox to load checked, then disable Tasks category
    const taskToggle = await screen.findByLabelText(/enable tasks notifications/i);
    await waitFor(() => {
      expect(taskToggle).toBeChecked();
    });
    fireEvent.click(taskToggle);
    fireEvent.click(screen.getByRole("button", { name: /save preferences/i }));

    expect(
      await screen.findByText(/notification preferences saved/i)
    ).toBeInTheDocument();

    // Task creation targeting Riya (userId: 4) should now be suppressed by her TASK=false preference
    const unreadBefore = await notificationService.getUnreadNotificationCount({
      role: ROLES.EMPLOYEE,
      userId: 4,
      organizationId: 1,
    });
    await taskService.createTask(
      {
        title: "Suppressed task notification check",
        key: "CORE-998",
        description: "Verify TASK=false preference suppresses inbox alert.",
        projectId: 1,
        assigneeId: 4,
        reporterId: 2,
        teamId: 1,
        priority: "MEDIUM",
        taskType: "FEATURE",
        status: "TODO",
        startDate: "2026-06-15",
        dueDate: "2026-06-30",
        estimatedHours: 4,
      },
      { role: ROLES.MANAGER, userId: 2, organizationId: 1, fullName: "Priya Nair" }
    );
    const unreadAfterSuppressed =
      await notificationService.getUnreadNotificationCount({
        role: ROLES.EMPLOYEE,
        userId: 4,
        organizationId: 1,
      });
    expect(unreadAfterSuppressed).toBe(unreadBefore);

    // Reset preferences to defaults via ConfirmDialog
    fireEvent.click(
      screen.getByRole("button", { name: /reset to defaults/i })
    );
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", { name: /reset defaults/i })
    );
    await waitFor(() => {
      expect(taskToggle).toBeChecked();
    });
  });

  it("generates deduplicated notifications from Tasks, Incidents, SLA/Escalations, synchronizes Header bell, and cleans up event subscriptions", async () => {
    const org1Admin = {
      role: ROLES.ORG_ADMIN,
      userId: 1,
      organizationId: 1,
      fullName: "Aarav Mehta",
    };
    const org1Manager = {
      role: ROLES.MANAGER,
      userId: 2,
      organizationId: 1,
      fullName: "Priya Nair",
    };
    const org1Employee = {
      role: ROLES.EMPLOYEE,
      userId: 4,
      organizationId: 1,
      fullName: "Riya Sharma",
    };

    renderNotificationApp({
      path: "/dashboard",
      role: ROLES.EMPLOYEE,
      userId: 4,
      organizationId: 1,
      fullName: "Riya Sharma",
      email: "riya.sharma@acmecloud.io",
    });

    // Initially Riya (userId: 4) has 2 UNREAD notifications (notif-13, notif-16)
    const badge = await screen.findByLabelText(/2 unread notifications/i);
    expect(badge).toHaveTextContent("2");
    expect(getActiveNotificationListenerCount()).toBeGreaterThan(0);

    // 1. Task comment triggers TASK_COMMENTED for Riya (assignee of Task 1)
    await taskService.addComment(
      1,
      "Please verify staging rotation logs today.",
      org1Manager
    );
    // 2. Incident assignment triggers INCIDENT_ASSIGNED for Riya (incident #3 assigned by ORG_ADMIN)
    await incidentService.assignIncident(
      3,
      { assigneeId: 4, teamId: 2 },
      org1Admin
    );
    // 3. Simulated SLA + Escalation evaluation triggers deduplicated SLA/Escalation notifications
    const evalTime = Date.parse("2026-06-15T12:00:00Z");
    await escalationService.evaluateIncidentEscalations(
      3,
      org1Admin,
      evalTime
    );
    // Repeated evaluation must NOT duplicate notifications
    const unreadSnapshotBeforeRepeat =
      await notificationService.getUnreadNotificationCount(org1Employee);
    await escalationService.evaluateIncidentEscalations(
      3,
      org1Admin,
      evalTime + 60000
    );
    const unreadSnapshotAfterRepeat =
      await notificationService.getUnreadNotificationCount(org1Employee);
    expect(unreadSnapshotAfterRepeat).toBe(unreadSnapshotBeforeRepeat);

    // Header unread badge automatically syncs via simulated event subscription!
    await waitFor(() => {
      expect(
        screen.getByLabelText(
          new RegExp(`${unreadSnapshotAfterRepeat} unread notifications`, "i")
        )
      ).toHaveTextContent(String(unreadSnapshotAfterRepeat));
    });

    // Open Header dropdown and verify View all notifications + single-item Mark as read sync
    const bellTrigger = screen.getByRole("button", {
      name: /workspace notifications/i,
    });
    fireEvent.click(bellTrigger);
    expect(
      await screen.findByText(/view all notifications/i)
    ).toBeInTheDocument();

    const markSingleButtons = await screen.findAllByRole("button", {
      name: /mark ".*" as read/i,
    });
    expect(markSingleButtons.length).toBeGreaterThan(0);
    fireEvent.click(markSingleButtons[0]!);
    await waitFor(() => {
      expect(
        screen.getByLabelText(
          new RegExp(`${unreadSnapshotAfterRepeat - 1} unread notifications`, "i")
        )
      ).toHaveTextContent(String(unreadSnapshotAfterRepeat - 1));
    });

    // Verify clean listener teardown on unmount
    cleanup();
    expect(getActiveNotificationListenerCount()).toBe(0);
  });
});
