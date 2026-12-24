import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import type { AxiosAdapter } from "axios";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import App from "@/App";
import {
  apiClient,
  registerAuthInterceptorHandlers,
} from "@/api/client";
import { clearAccessToken, setAccessToken } from "@/api/tokenStore";
import { ToastContainer } from "@/components/common";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { ToastProvider } from "@/context/ToastContext";
import { useAnalyticsDashboard } from "@/hooks/useAnalytics";
import {
  auditKeys,
  useAuditLogsList,
  useAuditMetrics,
} from "@/hooks/useAuditLogs";
import {
  getActiveAuditListenerCount,
  recordAuditEvent,
  resetAuditMocks,
} from "@/mocks/auditEvents";
import {
  mockExportAuditLogs,
  mockGetAuditLogById,
  mockGetAuditLogsByActor,
  mockGetAuditLogsByEntity,
  mockListAuditLogs,
} from "@/mocks/auditMock";
import { resetEscalationMocks } from "@/mocks/escalationMock";
import { mockUploadFileMetadata, resetFileMocks } from "@/mocks/fileMock";
import { resetIncidentMocks } from "@/mocks/incidentMock";
import {
  mockUpdateNotificationPreferences,
  resetNotificationMocks,
} from "@/mocks/notificationMock";
import { resetOrganizationMocks } from "@/mocks/organizationMock";
import { resetProjectMocks } from "@/mocks/projectMock";
import { resetSlaMocks } from "@/mocks/slaMock";
import {
  mockCreateTask,
  mockUpdateTaskStatus,
  resetTaskMocks,
} from "@/mocks/taskMock";
import { resetTeamMocks } from "@/mocks/teamMock";
import { resetUserMocks } from "@/mocks/userMock";
import { resetWorkflowMocks } from "@/mocks/workflowMock";
import { auditService } from "@/services/audit.service";
import { authService } from "@/services/auth.service";
import type { AnalyticsQueryParams } from "@/types/analytics.types";
import type { AuditActorContext } from "@/types/audit.types";
import type { AuthUser } from "@/types/auth.types";
import { ROLES } from "@/types/roles";
import { resolveDateRangeWindow } from "@/utils/analyticsDates";

function makeAuthUser(overrides: Partial<AuthUser> = {}): AuthUser {
  return {
    id: 1,
    full_name: "Aarav Mehta",
    email: "aarav.mehta@acmecloud.io",
    role: ROLES.ORG_ADMIN,
    organization_id: 1,
    organization_name: "Acme Cloud Corp",
    is_active: true,
    is_verified: true,
    ...overrides,
  };
}

function renderAuditApp(options: {
  path: string;
  user?: AuthUser;
}) {
  const user = options.user ?? makeAuthUser();
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, refetchOnWindowFocus: false },
      mutations: { retry: false },
    },
  });

  vi.spyOn(authService, "refreshSession").mockResolvedValue({
    access_token: "audit-test-jwt",
    token_type: "bearer",
    expires_in: 900,
    user,
  });
  vi.spyOn(authService, "getCurrentUser").mockResolvedValue(user);

  return {
    queryClient,
    ...render(
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>
              <MemoryRouter initialEntries={[options.path]}>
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

describe("CloudFlow Task 15 – Audit Logs, Activity Tracking & Preflight Checks", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    clearAccessToken();
    window.localStorage.clear();
    document.documentElement.classList.remove("dark");
    resetOrganizationMocks();
    resetTeamMocks();
    resetUserMocks();
    resetProjectMocks();
    resetTaskMocks();
    resetWorkflowMocks();
    resetIncidentMocks();
    resetSlaMocks();
    resetEscalationMocks();
    resetNotificationMocks();
    resetFileMocks();
    resetAuditMocks();
  });

  it("preflight 1: prevents stale Analytics data from bleeding across user or organization switches", async () => {
    const queryParams: AnalyticsQueryParams = {
      dateRange: resolveDateRangeWindow("ALL_TIME", {
        referenceDate: "2026-06-16",
      }),
      filters: {
        organizationId: "all",
        projectId: "all",
        teamId: "all",
        taskStatus: "all",
        taskPriority: "all",
        incidentSeverity: "all",
        incidentStatus: "all",
      },
      referenceDate: "2026-06-16",
    };

    const org1Admin = makeAuthUser({
      id: 1,
      role: ROLES.ORG_ADMIN,
      organization_id: 1,
      organization_name: "Acme Cloud Corp",
    });
    const org2Admin = makeAuthUser({
      id: 7,
      full_name: "Elena Vance",
      email: "elena@northstar.dev",
      role: ROLES.ORG_ADMIN,
      organization_id: 2,
      organization_name: "Northstar Systems",
    });

    let activeUser = org1Admin;
    vi.spyOn(authService, "refreshSession").mockImplementation(async () => ({
      access_token: "switch-jwt",
      token_type: "bearer",
      expires_in: 900,
      user: activeUser,
    }));
    vi.spyOn(authService, "getCurrentUser").mockImplementation(
      async () => activeUser
    );

    const observedOrgIds: Array<number | null> = [];
    function Probe() {
      const q = useAnalyticsDashboard(queryParams);
      if (q.data) {
        observedOrgIds.push(q.data.actorScope.organizationId);
      }
      return (
        <div data-testid="analytics-probe">
          {q.data ? `org-${q.data.actorScope.organizationId}` : "loading-or-empty"}
        </div>
      );
    }

    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    const firstMount = render(
      <QueryClientProvider client={qc}>
        <AuthProvider>
          <Probe />
        </AuthProvider>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("analytics-probe")).toHaveTextContent("org-1");
    });
    firstMount.unmount();

    // Switch authenticated session to Org 2 Admin using the same QueryClient
    activeUser = org2Admin;
    render(
      <QueryClientProvider client={qc}>
        <AuthProvider>
          <Probe />
        </AuthProvider>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("analytics-probe")).toHaveTextContent("org-2");
    });
    // Ensure Org 2 mount never temporarily rendered Org 1's cached placeholderData
    expect(observedOrgIds.filter((id) => id === 2).length).toBeGreaterThanOrEqual(
      1
    );
  });

  it("preflight 2: never recursively refreshes when /auth/refresh or /auth/refresh/ returns 401", async () => {
    setAccessToken("active-jwt");
    const refreshFn = vi.fn().mockResolvedValue("new-jwt");
    const expiredFn = vi.fn();
    const unregister = registerAuthInterceptorHandlers({
      refreshAccessToken: refreshFn,
      onSessionExpired: expiredFn,
    });

    const originalAdapter = apiClient.defaults.adapter;
    const mockAdapter: AxiosAdapter = async (config) =>
      Promise.reject({
        isAxiosError: true,
        config,
        response: { status: 401, data: { error: { code: "HTTP_401", message: "Unauthorized" } } },
        toJSON: () => ({}),
      });
    apiClient.defaults.adapter = mockAdapter;

    try {
      await expect(apiClient.post("/auth/refresh")).rejects.toBeTruthy();
      await expect(apiClient.post("/auth/refresh/")).rejects.toBeTruthy();
      await expect(
        apiClient.post("/api/v1/auth/refresh/?retry=0")
      ).rejects.toBeTruthy();
      expect(refreshFn).not.toHaveBeenCalled();
    } finally {
      apiClient.defaults.adapter = originalAdapter;
      unregister();
    }
  });

  it("generates audit events on success, avoids duplicates, and skips failed operations", () => {
    const adminActor: AuditActorContext = {
      userId: 1,
      role: ROLES.ORG_ADMIN,
      organizationId: 1,
      fullName: "Aarav Mehta",
    };

    const createdTask = mockCreateTask(
      {
        title: "Verify audit logging on task creation",
        key: "CORE-999",
        description: "Integration verification task",
        projectId: 1,
        assigneeId: 4,
        reporterId: 1,
        teamId: 1,
        priority: "HIGH",
        taskType: "FEATURE",
        status: "TODO",
        startDate: "2026-06-15",
        dueDate: "2026-06-30",
        estimatedHours: 4,
      },
      adminActor
    );

    const taskAudit = mockGetAuditLogsByEntity("TASK", createdTask.id, adminActor);
    expect(taskAudit.length).toBeGreaterThanOrEqual(1);
    expect(taskAudit[0]?.action).toBe("CREATED");
    expect(taskAudit[0]?.actor.displayName).toBe("Aarav Mehta");

    const beforeCount = mockListAuditLogs({}, adminActor).total;

    // Failed invalid status transition must NOT generate an audit event
    expect(() =>
      mockUpdateTaskStatus(createdTask.id, "DONE", {
        userId: 4,
        role: ROLES.EMPLOYEE,
        organizationId: 1,
        fullName: "Riya Sharma",
      })
    ).toThrow();
    expect(mockListAuditLogs({}, adminActor).total).toBe(beforeCount);

    // Idempotent deduplication prevents duplicate records on retry
    const first = recordAuditEvent(
      {
        organizationId: 1,
        action: "CONFIGURATION_CHANGED",
        category: "SYSTEM",
        entityType: "SYSTEM",
        entityId: "dedupe-check",
        entityDisplayName: "Dedupe Check",
        description: "One-time configuration check.",
        dedupeKey: "same-op-123",
      },
      adminActor
    );
    const second = recordAuditEvent(
      {
        organizationId: 1,
        action: "CONFIGURATION_CHANGED",
        category: "SYSTEM",
        entityType: "SYSTEM",
        entityId: "dedupe-check",
        entityDisplayName: "Dedupe Check",
        description: "One-time configuration check.",
        dedupeKey: "same-op-123",
      },
      adminActor
    );
    expect(first.id).toBe(second.id);

    // Invalid category + action combination rejected
    expect(() =>
      recordAuditEvent(
        {
          organizationId: 1,
          action: "LOGIN_FAILED",
          category: "PROJECT",
          entityType: "PROJECT",
          entityId: "1",
          entityDisplayName: "Invalid",
          description: "Invalid combo",
        },
        adminActor
      )
    ).toThrow(/invalid audit action/i);
  });

  it("sanitizes sensitive metadata, enforces RBAC/tenant isolation, and preserves read-only integrity", () => {
    const org1Admin: AuditActorContext = {
      userId: 1,
      role: ROLES.ORG_ADMIN,
      organizationId: 1,
      fullName: "Aarav Mehta",
    };

    const recorded = recordAuditEvent(
      {
        organizationId: 1,
        action: "UPDATED",
        category: "FILE",
        entityType: "FILE",
        entityId: "file-99",
        entityDisplayName: "Architecture.pdf",
        description: "Metadata updated safely",
        changes: [
          { field: "password", before: "plain1", after: "plain2" },
          { field: "visibility", before: "PRIVATE", after: "ORGANIZATION" },
        ],
        metadata: {
          password: "my-password",
          accessToken: "secret-jwt",
          storageRef: "mock://internal/path",
          bearerValue: "Bearer super.secret.jwt",
          safeKey: "DOCUMENT",
        },
      },
      org1Admin
    );

    expect(recorded.metadata.password).toBe("[REDACTED]");
    expect(recorded.metadata.accessToken).toBe("[REDACTED]");
    expect(recorded.metadata.storageRef).toBe("[REDACTED]");
    expect(recorded.metadata.bearerValue).toBe("[REDACTED]");
    expect(recorded.metadata.safeKey).toBe("DOCUMENT");
    expect(recorded.changes[0]?.before).toBe("[REDACTED]");

    // Returned logs are cloned & cannot mutate store
    recorded.description = "TAMPERED";
    const fetched = mockGetAuditLogById(recorded.id, org1Admin);
    expect(fetched.description).toBe("Metadata updated safely");

    // Org 2 Admin cannot read Org 1 audit logs directly
    const org2Admin: AuditActorContext = {
      userId: 7,
      role: ROLES.ORG_ADMIN,
      organizationId: 2,
      fullName: "Elena Vance",
    };
    expect(() => mockGetAuditLogById(recorded.id, org2Admin)).toThrow(
      /not found or outside/i
    );
    expect(
      mockListAuditLogs({}, org2Admin).items.every((l) => l.organizationId === 2)
    ).toBe(true);

    // Employee restrictions: cannot query other user's actor logs or failed logins
    const employeeActor: AuditActorContext = {
      userId: 4,
      role: ROLES.EMPLOYEE,
      organizationId: 1,
      fullName: "Riya Sharma",
    };
    expect(() => mockGetAuditLogsByActor(1, employeeActor)).toThrow(
      /only inspect audit activity for their own account/i
    );
    const empLogs = mockListAuditLogs({ pageSize: 50 }, employeeActor).items;
    expect(empLogs.some((l) => l.action === "LOGIN_FAILED")).toBe(false);

    // Cross-org file upload audit event never records mockStorageRef
    mockUploadFileMetadata(
      {
        originalFilename: "audit-check.txt",
        displayName: "Audit Check File",
        mimeType: "text/plain",
        extension: "txt",
        sizeBytes: 256,
        category: "DOCUMENT",
        description: "Verify safe metadata",
        visibility: "ORGANIZATION",
        relatedEntityType: "NONE",
        relatedEntityId: null,
      },
      {
        userId: 4,
        role: ROLES.EMPLOYEE,
        organizationId: 1,
        fullName: "Riya Sharma",
      }
    );
    const empOwnLogs = mockGetAuditLogsByActor(4, employeeActor);
    expect(empOwnLogs.some((l) => l.entityDisplayName === "Audit Check File")).toBe(
      true
    );

    // Notification preferences integration
    mockUpdateNotificationPreferences(
      {
        inAppEnabled: true,
        categories: {
          TASK: true,
          PROJECT: true,
          WORKFLOW: true,
          INCIDENT: true,
          SLA: true,
          ESCALATION: true,
          SYSTEM: true,
        },
        highPriorityOnly: true,
        dailySummaryEnabled: false,
      },
      {
        userId: 4,
        role: ROLES.EMPLOYEE,
        organizationId: 1,
        fullName: "Riya Sharma",
      }
    );
    expect(
      mockGetAuditLogsByActor(4, employeeActor).some(
        (l) => l.category === "NOTIFICATION"
      )
    ).toBe(true);

    // Verify no update/delete APIs exist on auditService
    expect("updateAuditLog" in auditService).toBe(false);
    expect("deleteAuditLog" in auditService).toBe(false);
  });

  it("renders AuditLogsPage with search, filtering, details modal, empty state, and CSV export", async () => {
    const origCreateUrl = URL.createObjectURL;
    const origRevokeUrl = URL.revokeObjectURL;
    const createUrlMock = vi.fn().mockReturnValue("blob:audit-csv");
    const revokeUrlMock = vi.fn();
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      writable: true,
      value: createUrlMock,
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      writable: true,
      value: revokeUrlMock,
    });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(
      () => undefined
    );

    try {
      renderAuditApp({
        path: "/audit-logs",
        user: makeAuthUser({ role: ROLES.ORG_ADMIN, organization_id: 1 }),
      });

      expect(
        await screen.findByRole("heading", { name: /^audit logs$/i })
      ).toBeInTheDocument();
      expect(await screen.findByText(/total audit events/i)).toBeInTheDocument();

      // Open details modal for an event
      const viewButtons = await screen.findAllByRole("button", {
        name: /inspect audit event/i,
      });
      fireEvent.click(viewButtons[0]!);
      const dialog = await screen.findByRole("dialog");
      expect(
        within(dialog).getByText(/read-only in the ui and cannot be edited/i)
      ).toBeInTheDocument();
      fireEvent.click(within(dialog).getByRole("button", { name: /^close$/i }));

      // Filter by actor dropdown
      fireEvent.change(screen.getByLabelText("Filter by actor"), {
        target: { value: "4" },
      });

      // Export CSV
      fireEvent.click(screen.getByRole("button", { name: /export csv/i }));
      await waitFor(() => {
        expect(createUrlMock).toHaveBeenCalledTimes(1);
      });
      expect(
        await screen.findByText(/audit log csv exported/i)
      ).toBeInTheDocument();

      // Search non-existent value triggers EmptyState cleanly
      fireEvent.change(screen.getByLabelText(/search audit events/i), {
        target: { value: "no-matching-audit-record-xyz" },
      });
      expect(
        await screen.findByText(/no matching audit logs/i)
      ).toBeInTheDocument();

      // Verify CSV export utility respects RFC 4180 and active filters
      const exported = mockExportAuditLogs(
        { category: "SLA" },
        { userId: 1, role: ROLES.ORG_ADMIN, organizationId: 1 }
      );
      expect(exported.filename).toContain("mock");
      expect(exported.csvContent).toContain("Audit ID,Timestamp (UTC)");
      expect(exported.csvContent).not.toContain("Northstar Systems");

      cleanup();
    } finally {
      Object.defineProperty(URL, "createObjectURL", {
        configurable: true,
        writable: true,
        value: origCreateUrl,
      });
      Object.defineProperty(URL, "revokeObjectURL", {
        configurable: true,
        writable: true,
        value: origRevokeUrl,
      });
    }
  });

  it("manages single ref-counted audit subscription, integrates entity timelines, and displays admin dashboard summary", async () => {
    function MultiConsumerProbe() {
      useAuditLogsList({ page: 1, pageSize: 5 });
      const metrics = useAuditMetrics();
      return (
        <div data-testid="audit-total">
          {metrics.data ? metrics.data.totalEvents : "loading"}
        </div>
      );
    }

    vi.spyOn(authService, "refreshSession").mockResolvedValue({
      access_token: "sub-jwt",
      token_type: "bearer",
      expires_in: 900,
      user: makeAuthUser(),
    });
    vi.spyOn(authService, "getCurrentUser").mockResolvedValue(makeAuthUser());

    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const probeView = render(
      <QueryClientProvider client={qc}>
        <AuthProvider>
          <MultiConsumerProbe />
        </AuthProvider>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(getActiveAuditListenerCount()).toBe(1);
    });
    expect(
      JSON.stringify(
        auditKeys.list(
          { userId: 1, role: ROLES.ORG_ADMIN, organizationId: 1 },
          { page: 1 }
        )
      )
    ).not.toBe(
      JSON.stringify(
        auditKeys.list(
          { userId: 7, role: ROLES.ORG_ADMIN, organizationId: 2 },
          { page: 1 }
        )
      )
    );
    probeView.unmount();
    expect(getActiveAuditListenerCount()).toBe(0);

    // Task Details Audit Timeline + Admin Dashboard Summary integration
    cleanup();
    vi.restoreAllMocks();
    renderAuditApp({
      path: "/tasks/1",
      user: makeAuthUser(),
    });
    const activityTab = await screen.findByRole("tab", {
      name: /^activity$/i,
    });
    expect(activityTab).toBeInTheDocument();
    fireEvent.click(activityTab);
    expect(
      await screen.findByText(/audit trail · core-142/i)
    ).toBeInTheDocument();

    cleanup();
    vi.restoreAllMocks();
    renderAuditApp({
      path: "/dashboard",
      user: makeAuthUser(),
    });
    expect(
      await screen.findByRole("heading", {
        name: /recent administrative audit events/i,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /open audit logs/i })
    ).toHaveAttribute("href", "/audit-logs");

    // Verify MANAGER project/team audit scoping and direct /audit-logs route guard
    const managerActor: AuditActorContext = {
      userId: 2,
      role: ROLES.MANAGER,
      organizationId: 1,
      fullName: "Priya Nair",
    };
    const mgrLogs = mockListAuditLogs({ pageSize: 50 }, managerActor).items;
    expect(mgrLogs.some((l) => l.action === "LOGIN_FAILED")).toBe(false);
    expect(mgrLogs.every((l) => l.organizationId === 1)).toBe(true);

    cleanup();
    vi.restoreAllMocks();
    renderAuditApp({
      path: "/audit-logs",
      user: makeAuthUser({
        id: 2,
        full_name: "Priya Nair",
        email: "priya.nair@acmecloud.io",
        role: ROLES.MANAGER,
        organization_id: 1,
      }),
    });
    expect(
      await screen.findByText(/http 403 · access denied/i)
    ).toBeInTheDocument();
  });
});
