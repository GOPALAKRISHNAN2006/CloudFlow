import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import App from "@/App";
import { clearAccessToken } from "@/api/tokenStore";
import { ToastContainer } from "@/components/common";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { ToastProvider } from "@/context/ToastContext";
import { analyticsKeys } from "@/hooks/useAnalytics";
import {
  mockBuildAnalyticsReport,
  mockGetAnalyticsDashboard,
} from "@/mocks/analyticsMock";
import { resetEscalationMocks } from "@/mocks/escalationMock";
import { resetIncidentMocks } from "@/mocks/incidentMock";
import { resetOrganizationMocks } from "@/mocks/organizationMock";
import { resetProjectMocks } from "@/mocks/projectMock";
import { resetSlaMocks } from "@/mocks/slaMock";
import { resetTaskMocks } from "@/mocks/taskMock";
import { resetTeamMocks } from "@/mocks/teamMock";
import { resetUserMocks } from "@/mocks/userMock";
import { resetWorkflowMocks } from "@/mocks/workflowMock";
import { analyticsDateRangeSchema } from "@/schemas/analytics.schema";
import { analyticsService } from "@/services/analytics.service";
import { authService } from "@/services/auth.service";
import type {
  AnalyticsActorContext,
  AnalyticsFilters,
  AnalyticsQueryParams,
} from "@/types/analytics.types";
import type { AuthUser } from "@/types/auth.types";
import { ROLES, type UserRole } from "@/types/roles";
import { aggregateAnalyticsFromRecords } from "@/utils/analyticsCalculator";
import { isDateInRange, resolveDateRangeWindow } from "@/utils/analyticsDates";
import { buildCsvContent, escapeCsvValue } from "@/utils/csvExport";

const DEFAULT_FILTERS: AnalyticsFilters = {
  organizationId: "all",
  projectId: "all",
  teamId: "all",
  taskStatus: "all",
  taskPriority: "all",
  incidentSeverity: "all",
  incidentStatus: "all",
};

function renderAnalyticsApp(options: {
  path: string;
  role?: UserRole;
  userId?: number;
  organizationId?: number | null;
  fullName?: string;
  email?: string;
}) {
  const {
    path,
    role = ROLES.ORG_ADMIN,
    userId = 1,
    organizationId = 1,
    fullName = "Aarav Mehta",
    email = "aarav.mehta@acmecloud.io",
  } = options;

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
          : null,
    is_active: true,
    is_verified: true,
  };

  vi.spyOn(authService, "refreshSession").mockResolvedValue({
    access_token: "analytics-test-token",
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
              <MemoryRouter initialEntries={[path]}>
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

describe("CloudFlow Task 14 – Analytics & Reporting", () => {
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
  });

  it("computes UTC-consistent date range windows and validates schemas", () => {
    const ref = "2026-06-15";

    expect(
      resolveDateRangeWindow("LAST_7_DAYS", { referenceDate: ref })
    ).toEqual({
      preset: "LAST_7_DAYS",
      startDate: "2026-06-09",
      endDate: "2026-06-15",
    });

    expect(
      resolveDateRangeWindow("LAST_30_DAYS", { referenceDate: ref })
    ).toEqual({
      preset: "LAST_30_DAYS",
      startDate: "2026-05-17",
      endDate: "2026-06-15",
    });

    expect(
      resolveDateRangeWindow("LAST_90_DAYS", { referenceDate: ref })
    ).toEqual({
      preset: "LAST_90_DAYS",
      startDate: "2026-03-18",
      endDate: "2026-06-15",
    });

    expect(
      resolveDateRangeWindow("THIS_MONTH", { referenceDate: ref })
    ).toEqual({
      preset: "THIS_MONTH",
      startDate: "2026-06-01",
      endDate: "2026-06-15",
    });

    expect(
      resolveDateRangeWindow("LAST_MONTH", { referenceDate: "2026-03-10" })
    ).toEqual({
      preset: "LAST_MONTH",
      startDate: "2026-02-01",
      endDate: "2026-02-28",
    });

    const swapped = resolveDateRangeWindow("CUSTOM", {
      customStartDate: "2026-06-20",
      customEndDate: "2026-06-01",
    });
    expect(swapped.startDate).toBe("2026-06-01");
    expect(swapped.endDate).toBe("2026-06-20");

    expect(
      isDateInRange("2026-06-15T23:59:59Z", {
        startDate: "2026-06-01",
        endDate: "2026-06-15",
      })
    ).toBe(true);

    expect(
      analyticsDateRangeSchema.safeParse({
        preset: "CUSTOM",
        startDate: "2026-06-20",
        endDate: "2026-06-10",
      }).success
    ).toBe(false);
  });

  it("handles empty datasets cleanly and computes reliable MTTA/MTTR only from valid timestamps", () => {
    const actor: AnalyticsActorContext = {
      userId: 1,
      role: ROLES.ORG_ADMIN,
      organizationId: 1,
    };

    const empty = aggregateAnalyticsFromRecords({
      actor,
      resolvedDateRange: resolveDateRangeWindow("ALL_TIME", {
        referenceDate: "2026-06-15",
      }),
      referenceDate: "2026-06-15",
      filters: DEFAULT_FILTERS,
      organizations: [],
      projects: [],
      tasks: [],
      incidents: [],
      slaRows: [],
      escalationEvents: [],
      workflows: [],
      teams: [],
      users: [],
      filterOptions: { organizations: [], projects: [], teams: [] },
      scopeDescription: "Empty test scope",
    });

    expect(empty.summary.totalProjects).toBe(0);
    expect(empty.summary.totalTasks).toBe(0);
    expect(empty.summary.slaCompliancePercentage).toBeNull();
    expect(empty.projectAnalytics.averageCompletionPercentage).toBeNull();
    expect(empty.taskAnalytics.averageCompletionDays).toBeNull();
    expect(empty.incidentAnalytics.mttaMinutes).toBeNull();
    expect(empty.incidentAnalytics.mttrMinutes).toBeNull();
    expect(empty.slaAnalytics.metPercentage).toBeNull();
    expect(empty.trends).toHaveLength(0);

    // Org 1 mock metrics with deterministic referenceDate
    const populated = mockGetAnalyticsDashboard(
      {
        dateRange: resolveDateRangeWindow("ALL_TIME", {
          referenceDate: "2026-06-16",
        }),
        filters: DEFAULT_FILTERS,
        referenceDate: "2026-06-16",
      },
      actor
    );

    expect(populated.projectAnalytics.totalProjects).toBeGreaterThan(0);
    expect(populated.taskAnalytics.totalTasks).toBeGreaterThan(0);
    expect(populated.incidentAnalytics.mttaSampleSize).toBeGreaterThan(0);
    expect(populated.incidentAnalytics.mttaMinutes).not.toBeNull();
    expect(populated.incidentAnalytics.mttrSampleSize).toBeGreaterThan(0);
    expect(populated.incidentAnalytics.mttrMinutes).not.toBeNull();
    expect(populated.slaAnalytics.totalEvaluated).toBeGreaterThan(0);
    expect(populated.slaAnalytics.compliancePercentage).not.toBeNull();
  });

  it("enforces multi-tenant isolation and role-based analytics visibility", () => {
    const query: AnalyticsQueryParams = {
      dateRange: resolveDateRangeWindow("ALL_TIME", {
        referenceDate: "2026-06-16",
      }),
      filters: { ...DEFAULT_FILTERS, organizationId: 2 },
      referenceDate: "2026-06-16",
    };

    // ORG_ADMIN in Org 1 tries requesting organizationId: 2 — must remain isolated to Org 1
    const org1Admin = mockGetAnalyticsDashboard(query, {
      userId: 1,
      role: ROLES.ORG_ADMIN,
      organizationId: 1,
    });
    expect(org1Admin.filterOptions.organizations).toHaveLength(0);
    expect(
      org1Admin.projectAnalytics.projects.every((p) => p.organizationId === 1)
    ).toBe(true);
    expect(
      org1Admin.teamPerformance.every((t) => t.organizationId === 1)
    ).toBe(true);

    // SUPER_ADMIN requesting organizationId: 2 sees Org 2 data & organization filter choices
    const superAdminOrg2 = mockGetAnalyticsDashboard(query, {
      userId: 1,
      role: ROLES.SUPER_ADMIN,
      organizationId: 1,
    });
    expect(superAdminOrg2.filterOptions.organizations.length).toBeGreaterThanOrEqual(
      2
    );
    expect(
      superAdminOrg2.projectAnalytics.projects.every(
        (p) => p.organizationId === 2
      )
    ).toBe(true);

    // EMPLOYEE sees strictly personal tasks & own workload only
    const employeeView = mockGetAnalyticsDashboard(
      {
        dateRange: resolveDateRangeWindow("ALL_TIME", {
          referenceDate: "2026-06-16",
        }),
        filters: DEFAULT_FILTERS,
        referenceDate: "2026-06-16",
      },
      {
        userId: 4,
        role: ROLES.EMPLOYEE,
        organizationId: 1,
      }
    );
    expect(employeeView.actorScope.isPersonalOnly).toBe(true);
    expect(employeeView.projectAnalytics.projects).toHaveLength(0);
    expect(employeeView.incidentAnalytics.totalIncidents).toBe(0);
    expect(employeeView.slaAnalytics.totalEvaluated).toBe(0);
    expect(employeeView.teamPerformance).toHaveLength(0);
    expect(employeeView.userPerformance).toHaveLength(1);
    expect(employeeView.userPerformance[0]?.userId).toBe(4);

    // EMPLOYEE cannot generate organization/SLA/incident reports
    expect(() =>
      mockBuildAnalyticsReport("SLA_REPORT", query, {
        userId: 4,
        role: ROLES.EMPLOYEE,
        organizationId: 1,
      })
    ).toThrow(/employees can only export personal/i);
  });

  it("escapes CSV values properly and scopes analytics query keys by actor and filters", () => {
    expect(escapeCsvValue('Acme, "Cloud" Ops')).toBe('"Acme, ""Cloud"" Ops"');
    expect(escapeCsvValue("line1\nline2")).toBe('"line1\nline2"');
    expect(escapeCsvValue(null)).toBe("");

    const csv = buildCsvContent(
      ["Key", "Notes"],
      [["TASK-1", 'Needs "review", urgent\nASAP']]
    );
    expect(csv).toBe('Key,Notes\r\nTASK-1,"Needs ""review"", urgent\nASAP"');

    const dateRange = resolveDateRangeWindow("LAST_30_DAYS", {
      referenceDate: "2026-06-16",
    });
    const kOrg1 = analyticsKeys.dashboard(
      { userId: 1, role: ROLES.ORG_ADMIN, organizationId: 1 },
      { dateRange, filters: DEFAULT_FILTERS }
    );
    const kOrg2 = analyticsKeys.dashboard(
      { userId: 7, role: ROLES.ORG_ADMIN, organizationId: 2 },
      { dateRange, filters: DEFAULT_FILTERS }
    );
    const kPriority = analyticsKeys.dashboard(
      { userId: 1, role: ROLES.ORG_ADMIN, organizationId: 1 },
      {
        dateRange,
        filters: { ...DEFAULT_FILTERS, taskPriority: "CRITICAL" },
      }
    );

    expect(JSON.stringify(kOrg1)).not.toBe(JSON.stringify(kOrg2));
    expect(JSON.stringify(kOrg1)).not.toBe(JSON.stringify(kPriority));
  });

  it("renders AnalyticsPage for ORG_ADMIN with filters, tabs, and CSV export", async () => {
    const origCreateUrl = URL.createObjectURL;
    const origRevokeUrl = URL.revokeObjectURL;
    const createUrlMock = vi.fn().mockReturnValue("blob:mock-csv");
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
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => undefined);

    const reportSpy = vi.spyOn(analyticsService, "buildAnalyticsReport");

    try {
      renderAnalyticsApp({
        path: "/analytics",
        role: ROLES.ORG_ADMIN,
        userId: 1,
        organizationId: 1,
      });

      expect(
        await screen.findByRole("heading", { name: /analytics & reporting/i })
      ).toBeInTheDocument();
      expect(
        await screen.findByRole("heading", { name: /project analytics/i })
      ).toBeInTheDocument();
      expect(
        screen.getByRole("heading", { name: /incident operations analytics/i })
      ).toBeInTheDocument();
      expect(
        screen.getByRole("heading", { name: /sla & escalation analytics/i })
      ).toBeInTheDocument();

      // Filter combination: switch Task Priority -> CRITICAL
      fireEvent.change(screen.getByLabelText("Filter by task priority"), {
        target: { value: "CRITICAL" },
      });

      // Export CSV using selected report
      const exportBtn = await screen.findByRole("button", {
        name: /export csv/i,
      });
      fireEvent.click(exportBtn);

      await waitFor(() => {
        expect(reportSpy).toHaveBeenCalledTimes(1);
        expect(createUrlMock).toHaveBeenCalledTimes(1);
        expect(clickSpy).toHaveBeenCalledTimes(1);
        expect(revokeUrlMock).toHaveBeenCalledTimes(1);
      });
      expect(await screen.findByText(/csv export ready/i)).toBeInTheDocument();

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

  it("restricts EMPLOYEE AnalyticsPage to personal scope and integrates dashboard snapshots", async () => {
    renderAnalyticsApp({
      path: "/analytics",
      role: ROLES.EMPLOYEE,
      userId: 4,
      organizationId: 1,
      fullName: "Riya Sharma",
      email: "riya.sharma@acmecloud.io",
    });

    expect(
      await screen.findByRole("heading", { name: /analytics & reporting/i })
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", { name: /my task analytics/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /personal workload summary/i })
    ).toBeInTheDocument();

    // Org-wide sections must not render for EMPLOYEE
    expect(
      screen.queryByRole("heading", { name: /project analytics/i })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /incident operations analytics/i })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /sla & escalation analytics/i })
    ).not.toBeInTheDocument();

    cleanup();
    vi.restoreAllMocks();
    clearAccessToken();

    // Verify Dashboard integration for ORG_ADMIN includes link to /analytics
    renderAnalyticsApp({
      path: "/dashboard",
      role: ROLES.ORG_ADMIN,
      userId: 1,
      organizationId: 1,
    });

    expect(
      await screen.findByRole("heading", { name: /analytics & reporting snapshot/i })
    ).toBeInTheDocument();
    const link = screen.getByRole("link", {
      name: /open analytics & reports/i,
    });
    expect(link).toHaveAttribute("href", "/analytics");
  });
});
