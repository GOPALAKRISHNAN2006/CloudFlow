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
import { resetEscalationMocks } from "@/mocks/escalationMock";
import { resetIncidentMocks } from "@/mocks/incidentMock";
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
import { slaService } from "@/services/sla.service";
import type { AuthUser } from "@/types/auth.types";
import type { Incident } from "@/types/incident.types";
import { ROLES, type UserRole } from "@/types/roles";
import type { BusinessHoursConfig, SlaPolicy } from "@/types/sla.types";
import {
  calculateBusinessMinutes,
  calculateDeadline,
  evaluateOverallSla,
  evaluateResolutionSla,
  evaluateResponseSla,
  getSlaRemainingMinutes,
  getSlaStatus,
} from "@/utils/slaCalculator";

interface RenderSlaAppOptions {
  path: string;
  role?: UserRole;
  userId?: number;
  organizationId?: number | null;
  fullName?: string;
  email?: string;
}

function renderSlaApp({
  path,
  role = ROLES.ORG_ADMIN,
  userId = 1,
  organizationId = 1,
  fullName = "Aarav Mehta",
  email = "aarav.mehta@acmecloud.io",
}: RenderSlaAppOptions) {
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
    access_token: "task11-test-token",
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

describe("CloudFlow Task 11 – SLA Management & Escalation", () => {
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
  });

  it("calculates 24/7, business hours, weekend exclusions, holidays, and deadlines deterministically across time zones", () => {
    const cfg24x7: BusinessHoursConfig = {
      timezone: "UTC",
      workingDays: [0, 1, 2, 3, 4, 5, 6],
      startTime: "00:00",
      endTime: "23:59",
      holidayDates: [],
      is24x7: true,
    };

    expect(
      calculateBusinessMinutes(
        "2026-06-12T10:00:00Z",
        "2026-06-12T12:30:00Z",
        cfg24x7
      )
    ).toBe(150);
    expect(calculateDeadline("2026-06-12T10:00:00Z", 90, cfg24x7)).toBe(
      "2026-06-12T11:30:00.000Z"
    );

    // Mon-Fri 09:00-17:00 America/New_York (EDT = UTC-4 in June/July)
    const nyHours: BusinessHoursConfig = {
      timezone: "America/New_York",
      workingDays: [1, 2, 3, 4, 5],
      startTime: "09:00",
      endTime: "17:00",
      holidayDates: ["2026-07-03"], // Friday holiday
      is24x7: false,
    };

    // Friday 2026-06-12 16:00 EDT (= 20:00 UTC) -> Monday 2026-06-15 10:00 EDT (= 14:00 UTC)
    // Weekend (Sat 13, Sun 14) excluded -> 60m Fri + 60m Mon = 120 business minutes
    expect(
      calculateBusinessMinutes(
        "2026-06-12T20:00:00Z",
        "2026-06-15T14:00:00Z",
        nyHours
      )
    ).toBe(120);

    // Holiday exclusion: Thursday 2026-07-02 16:00 EDT (= 20:00 UTC) + 120 business minutes
    // Skips Friday holiday 2026-07-03 and Sat/Sun -> lands Monday 2026-07-06 10:00 EDT (= 14:00 UTC)
    expect(calculateDeadline("2026-07-02T20:00:00Z", 120, nyHours)).toBe(
      "2026-07-06T14:00:00.000Z"
    );
  });

  it("evaluates response, resolution, NOT_STARTED, AT_RISK, BREACHED, MET, and missing timestamps cleanly", () => {
    const policy: SlaPolicy = {
      id: 1,
      organizationId: 1,
      organizationName: "Acme Cloud Corp",
      name: "Test Policy",
      description: "Test policy",
      status: "ACTIVE",
      isDefault: true,
      applicableSeverities: ["SEV1", "SEV2", "SEV3", "SEV4"],
      targets: {
        SEV1: { severity: "SEV1", responseTargetMinutes: 20, resolutionTargetMinutes: 100, enabled: true },
        SEV2: { severity: "SEV2", responseTargetMinutes: 30, resolutionTargetMinutes: 480, enabled: true },
        SEV3: { severity: "SEV3", responseTargetMinutes: 120, resolutionTargetMinutes: 1440, enabled: true },
        SEV4: { severity: "SEV4", responseTargetMinutes: 240, resolutionTargetMinutes: 4320, enabled: true },
      },
      businessHours: {
        timezone: "UTC",
        workingDays: [0, 1, 2, 3, 4, 5, 6],
        startTime: "00:00",
        endTime: "23:59",
        holidayDates: [],
        is24x7: true,
      },
      applicableProjectIds: [],
      escalationPolicyId: null,
      escalationPolicyName: null,
      createdBy: 1,
      createdByName: "Aarav Mehta",
      createdAt: "2026-06-01",
      updatedAt: "2026-06-01",
    };

    const openIncident: Incident = {
      id: 50,
      incidentNumber: "INC-2026-0050",
      organizationId: 1,
      organizationName: "Acme Cloud Corp",
      title: "Synthetic SLA check",
      description: "Testing SLA evaluation",
      severity: "SEV1",
      priority: "P1",
      status: "OPEN",
      category: "Infrastructure",
      reporterId: 1,
      reporterName: "Aarav Mehta",
      assigneeId: null,
      assigneeName: null,
      assigneeEmail: null,
      teamId: 1,
      teamName: "Platform Engineering",
      projectId: 1,
      projectKey: "CORE-API",
      projectName: "Core API Gateway v3",
      relatedTaskId: null,
      relatedTaskKey: null,
      createdAt: "2026-06-15T10:00:00Z",
      updatedAt: "2026-06-15T10:00:00Z",
      acknowledgedAt: null,
      resolvedAt: null,
      closedAt: null,
      dueAt: null,
      resolutionSummary: null,
    };

    // Before incident createdAt -> NOT_STARTED
    expect(
      getSlaStatus(0, 20, false, false)
    ).toBe("NOT_STARTED");
    const preStart = evaluateOverallSla(
      openIncident,
      policy,
      Date.parse("2026-06-15T09:50:00Z")
    );
    expect(preStart.overallStatus).toBe("NOT_STARTED");

    // 10m elapsed, unacknowledged (target 20m -> 50% < 75%) -> WITHIN_TARGET
    const within = evaluateOverallSla(
      openIncident,
      policy,
      Date.parse("2026-06-15T10:10:00Z")
    );
    expect(within.isSimulated).toBe(true);
    expect(within.responseStatus).toBe("WITHIN_TARGET");
    expect(within.responseRemainingMinutes).toBe(10);

    // 16m elapsed, unacknowledged (>= 75% of 20m) -> AT_RISK
    const respAtRisk = evaluateResponseSla(
      openIncident,
      policy,
      Date.parse("2026-06-15T10:16:00Z")
    );
    expect(respAtRisk.status).toBe("AT_RISK");
    expect(getSlaRemainingMinutes(20, 16)).toBe(4);

    // 25m elapsed with missing acknowledgedAt -> BREACHED
    const respBreached = evaluateResponseSla(
      openIncident,
      policy,
      Date.parse("2026-06-15T10:25:00Z")
    );
    expect(respBreached.status).toBe("BREACHED");
    expect(respBreached.remainingMinutes).toBe(0);

    // Acknowledged at 10m, resolved at 80m -> both MET
    const resolvedWithin = evaluateOverallSla(
      {
        ...openIncident,
        status: "RESOLVED",
        acknowledgedAt: "2026-06-15T10:10:00Z",
        resolvedAt: "2026-06-15T11:20:00Z",
      },
      policy,
      Date.parse("2026-06-15T12:00:00Z")
    );
    expect(resolvedWithin.responseStatus).toBe("MET");
    expect(resolvedWithin.resolutionStatus).toBe("MET");
    expect(resolvedWithin.overallStatus).toBe("MET");

    const resAtRisk = evaluateResolutionSla(
      openIncident,
      policy,
      Date.parse("2026-06-15T11:20:00Z") // 80 / 100 = 80%
    );
    expect(resAtRisk.status).toBe("AT_RISK");
  });

  it("supports SLA policy listing, search/filter, creation, editing, and invalid/cross-org/inactive guards", async () => {
    const { queryClient } = renderSlaApp({
      path: "/sla",
      role: ROLES.ORG_ADMIN,
      userId: 1,
      organizationId: 1,
    });
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /sla management & tracking/i,
      })
    ).toBeInTheDocument();
    expect(
      await screen.findByText(/enterprise 24\/7 production sla/i)
    ).toBeInTheDocument();
    // Tenant isolation: Org 2 policy must not appear
    expect(
      screen.queryByText(/northstar telemetry 24\/7 sla/i)
    ).not.toBeInTheDocument();

    // Navigate to /sla/new and create a new SLA policy
    fireEvent.click(
      screen.getByRole("button", { name: /create sla policy/i })
    );
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /create sla policy/i,
      })
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/policy name/i), {
      target: { value: "Zero-Downtime Tier 0 SLA" },
    });
    fireEvent.change(screen.getByLabelText(/description/i), {
      target: {
        value:
          "Strict response and resolution commitments for Tier 0 services.",
      },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /create sla policy/i })
    );

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /zero-downtime tier 0 sla/i,
      })
    ).toBeInTheDocument();
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["sla"] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["projects"] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["incidents"] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["dashboard"] });

    // Edit the created policy
    fireEvent.click(screen.getByRole("button", { name: /edit policy/i }));
    const nameInput = await screen.findByLabelText(/policy name/i);
    await waitFor(() => {
      expect((nameInput as HTMLInputElement).value).toMatch(
        /zero-downtime tier 0 sla/i
      );
    });
    fireEvent.change(nameInput, {
      target: { value: "Zero-Downtime Tier 0 SLA v2" },
    });
    fireEvent.click(screen.getByRole("button", { name: /save sla policy/i }));
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /zero-downtime tier 0 sla v2/i,
      })
    ).toBeInTheDocument();

    // Service validations: resolution < response, cross-org project, cross-org policy, inactive assignment
    const org1Admin = { role: ROLES.ORG_ADMIN, userId: 1, organizationId: 1 };

    await expect(
      slaService.createSlaPolicy(
        {
          name: "Broken Target SLA",
          description: "Resolution shorter than response target must fail.",
          status: "ACTIVE",
          applicableSeverities: ["SEV1"],
          targets: {
            SEV1: {
              severity: "SEV1",
              responseTargetMinutes: 60,
              resolutionTargetMinutes: 30,
              enabled: true,
            },
            SEV2: {
              severity: "SEV2",
              responseTargetMinutes: 60,
              resolutionTargetMinutes: 120,
              enabled: false,
            },
            SEV3: {
              severity: "SEV3",
              responseTargetMinutes: 120,
              resolutionTargetMinutes: 240,
              enabled: false,
            },
            SEV4: {
              severity: "SEV4",
              responseTargetMinutes: 240,
              resolutionTargetMinutes: 480,
              enabled: false,
            },
          },
          businessHours: {
            timezone: "UTC",
            workingDays: [1, 2, 3, 4, 5],
            startTime: "09:00",
            endTime: "17:00",
            holidayDates: [],
            is24x7: true,
          },
          applicableProjectIds: [],
          escalationPolicyId: null,
        },
        org1Admin
      )
    ).rejects.toMatchObject({ statusCode: 422, code: "INVALID_SLA_TARGET" });

    // Cross-org project rejected (Project 7 belongs to Org 2)
    await expect(
      slaService.createSlaPolicy(
        {
          name: "Cross Org Project SLA",
          description: "Attempting to link project 7 from Org 2.",
          status: "ACTIVE",
          applicableSeverities: ["SEV1"],
          targets: {
            SEV1: { severity: "SEV1", responseTargetMinutes: 15, resolutionTargetMinutes: 60, enabled: true },
            SEV2: { severity: "SEV2", responseTargetMinutes: 30, resolutionTargetMinutes: 120, enabled: true },
            SEV3: { severity: "SEV3", responseTargetMinutes: 60, resolutionTargetMinutes: 240, enabled: true },
            SEV4: { severity: "SEV4", responseTargetMinutes: 120, resolutionTargetMinutes: 480, enabled: true },
          },
          businessHours: {
            timezone: "UTC",
            workingDays: [0, 1, 2, 3, 4, 5, 6],
            startTime: "00:00",
            endTime: "23:59",
            holidayDates: [],
            is24x7: true,
          },
          applicableProjectIds: [7],
          escalationPolicyId: null,
        },
        org1Admin
      )
    ).rejects.toMatchObject({ statusCode: 400, code: "CROSS_ORG_PROJECT" });

    // Inactive policy #3 cannot be assigned to project or incident
    await expect(
      slaService.assignProjectSlaPolicy(1, 3, org1Admin)
    ).rejects.toMatchObject({ statusCode: 422, code: "INACTIVE_SLA_POLICY" });
    await expect(
      slaService.assignIncidentSlaPolicy(1, 3, org1Admin)
    ).rejects.toMatchObject({ statusCode: 422, code: "INACTIVE_SLA_POLICY" });

    // Tenant isolation fetching Org 2 SLA policy #4
    await expect(
      slaService.getSlaPolicy(4, org1Admin)
    ).rejects.toMatchObject({ statusCode: 404, code: "SLA_POLICY_NOT_FOUND" });
  });

  it("manages escalation policies, validates thresholds/targets, and prevents duplicate escalations", async () => {
    renderSlaApp({
      path: "/escalation-policies",
      role: ROLES.ORG_ADMIN,
      userId: 1,
      organizationId: 1,
    });

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /escalation policies/i,
      })
    ).toBeInTheDocument();
    expect(
      await screen.findByText(/production critical escalation chain/i)
    ).toBeInTheDocument();

    // Create a new escalation policy
    fireEvent.click(
      screen.getByRole("button", { name: /create escalation policy/i })
    );
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /create escalation policy/i,
      })
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/escalation policy name/i), {
      target: { value: "Database On-Call Escalation" },
    });
    fireEvent.change(
      screen.getByPlaceholderText(
        /describe escalation cadence and who receives threshold alerts/i
      ),
      {
        target: {
          value: "Escalates database latency SLA alerts across engineering leads.",
        },
      }
    );
    fireEvent.click(
      screen.getByRole("button", { name: /create escalation policy/i })
    );

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /database on-call escalation/i,
      })
    ).toBeInTheDocument();

    const org1Admin = { role: ROLES.ORG_ADMIN, userId: 1, organizationId: 1 };

    // Reject invalid threshold (<50% on approaching) & cross-org target user #7
    await expect(
      escalationService.createEscalationPolicy(
        {
          name: "Bad Threshold Chain",
          description: "Invalid approaching percentage should fail.",
          status: "ACTIVE",
          levels: [
            {
              id: "l1",
              levelNumber: 1,
              triggerCondition: "RESPONSE_APPROACHING",
              triggerThresholdPercentage: 25,
              targetType: "ASSIGNEE",
              targetUserId: null,
              targetTeamId: null,
              notificationDescription: "Too early trigger.",
            },
          ],
        },
        org1Admin
      )
    ).rejects.toMatchObject({
      statusCode: 422,
      code: "INVALID_ESCALATION_THRESHOLD",
    });

    await expect(
      escalationService.createEscalationPolicy(
        {
          name: "Cross Org Target Chain",
          description: "Targeting user #7 from Org 2 should fail.",
          status: "ACTIVE",
          levels: [
            {
              id: "l1",
              levelNumber: 1,
              triggerCondition: "RESPONSE_BREACHED",
              triggerThresholdPercentage: 100,
              targetType: "ORG_ADMIN",
              targetUserId: 7,
              targetTeamId: null,
              notificationDescription: "Invalid cross-org user.",
            },
          ],
        },
        org1Admin
      )
    ).rejects.toMatchObject({
      statusCode: 400,
      code: "CROSS_ORG_ESCALATION_TARGET",
    });

    // Duplicate escalation prevention: incident #3 (OPEN, created 2026-06-15T10:10:00Z)
    // Evaluating far after response breach triggers Level 2 (RESPONSE_BREACHED),
    // and repeating the exact evaluation must NOT create duplicate events!
    const evalTimeMs = Date.parse("2026-06-15T11:30:00Z");
    const firstEval = await escalationService.evaluateIncidentEscalations(
      3,
      org1Admin,
      evalTimeMs
    );
    expect(firstEval.triggeredEvents.length).toBeGreaterThan(0);

    const secondEval = await escalationService.evaluateIncidentEscalations(
      3,
      org1Admin,
      evalTimeMs + 60000
    );
    expect(secondEval.triggeredEvents).toHaveLength(0);
  });

  it("integrates SLA policy assignment into IncidentDetailsPage without rewriting incident activity", async () => {
    renderSlaApp({
      path: "/incidents/2",
      role: ROLES.ORG_ADMIN,
      userId: 1,
      organizationId: 1,
    });

    expect(
      await screen.findByText(/sla compliance & targets/i)
    ).toBeInTheDocument();

    const activityBefore = await incidentService.getIncidentActivity(2, {
      role: ROLES.ORG_ADMIN,
      userId: 1,
      organizationId: 1,
    });

    const select = await screen.findByLabelText(
      /incident sla policy assignment/i
    );
    fireEvent.change(select, { target: { value: "1" } });

    expect(
      await screen.findByText(/incident override/i)
    ).toBeInTheDocument();

    const activityAfter = await incidentService.getIncidentActivity(2, {
      role: ROLES.ORG_ADMIN,
      userId: 1,
      organizationId: 1,
    });
    expect(activityAfter.length).toBe(activityBefore.length);
  });

  it("integrates SLA policy override into ProjectDetailsPage and preserves incident statuses", async () => {
    renderSlaApp({
      path: "/projects/1",
      role: ROLES.ORG_ADMIN,
      userId: 1,
      organizationId: 1,
    });

    expect(
      await screen.findByText(/assigned sla policy/i)
    ).toBeInTheDocument();

    const slaSelect = await screen.findByLabelText(
      /project sla policy assignment/i
    );
    fireEvent.change(slaSelect, { target: { value: "1" } });

    await waitFor(async () => {
      const effective = await slaService.getEffectiveProjectSlaPolicy(1, {
        role: ROLES.ORG_ADMIN,
        userId: 1,
        organizationId: 1,
      });
      expect(effective.policy?.id).toBe(1);
      expect(effective.source).toBe("project");
    });

    // Existing incident linked to project 1 keeps its MITIGATED status
    const inc2 = await incidentService.getIncidentById(2, {
      role: ROLES.ORG_ADMIN,
      userId: 1,
      organizationId: 1,
    });
    expect(inc2.status).toBe("MITIGATED");
  });

  it("renders SLA & Escalation Overview on dashboard and enforces RBAC for SUPER_ADMIN, MANAGER, and EMPLOYEE", async () => {
    renderSlaApp({
      path: "/dashboard",
      role: ROLES.ORG_ADMIN,
      userId: 1,
      organizationId: 1,
    });

    expect(
      await screen.findByRole("heading", {
        level: 2,
        name: /sla & escalation overview/i,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /manage sla policies/i })
    ).toHaveAttribute("href", "/sla");

    cleanup();

    // SUPER_ADMIN cannot create SLA policies (/sla/new -> 403 Access Denied)
    renderSlaApp({
      path: "/sla/new",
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

    // MANAGER can assign SLA on authorized project 1, but cannot create/edit SLA or escalation policies
    const managerActor = { role: ROLES.MANAGER, userId: 2, organizationId: 1 };
    await expect(
      slaService.assignProjectSlaPolicy(1, 1, managerActor)
    ).resolves.toMatchObject({ projectId: 1 });
    await expect(
      slaService.toggleSlaPolicyStatus(1, "INACTIVE", managerActor)
    ).rejects.toMatchObject({ statusCode: 403 });
    await expect(
      escalationService.toggleEscalationPolicyStatus(1, "INACTIVE", managerActor)
    ).rejects.toMatchObject({ statusCode: 403 });

    // EMPLOYEE cannot assign SLA policies or mutate policies
    const employeeActor = { role: ROLES.EMPLOYEE, userId: 4, organizationId: 1 };
    await expect(
      slaService.assignProjectSlaPolicy(1, 1, employeeActor)
    ).rejects.toMatchObject({ statusCode: 403 });
    await expect(
      slaService.assignIncidentSlaPolicy(2, 1, employeeActor)
    ).rejects.toMatchObject({ statusCode: 403 });
  });
});
