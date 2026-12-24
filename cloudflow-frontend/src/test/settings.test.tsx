import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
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
import { settingsKeys } from "@/hooks/useSettings";
import {
  getMockAuditLogsSnapshot,
  resetAuditMocks,
} from "@/mocks/auditEvents";
import { resetEscalationMocks } from "@/mocks/escalationMock";
import { getMockFilesSnapshot, resetFileMocks } from "@/mocks/fileMock";
import { resetIncidentMocks } from "@/mocks/incidentMock";
import { resetNotificationMocks } from "@/mocks/notificationMock";
import {
  mockGetOrganizationById,
  resetOrganizationMocks,
} from "@/mocks/organizationMock";
import { resetProjectMocks } from "@/mocks/projectMock";
import { mockEvaluateIncidentSla, resetSlaMocks } from "@/mocks/slaMock";
import { resetTaskMocks } from "@/mocks/taskMock";
import { resetTeamMocks } from "@/mocks/teamMock";
import { resetUserMocks } from "@/mocks/userMock";
import {
  getMockWorkflowsSnapshot,
  resetWorkflowMocks,
} from "@/mocks/workflowMock";
import { validateLocalFileForUpload } from "@/schemas/file.schema";
import { authService } from "@/services/auth.service";
import {
  getActiveOrgUploadConstraints,
  mockGetOrganizationSettings,
  mockGetSlaConfigurationSettings,
  mockGetSystemPreferences,
  mockUpdateFileManagementSettings,
  mockUpdateOrganizationSettings,
  mockUpdateProfileSettings,
  mockUpdateSlaConfigurationSettings,
  mockUpdateWorkflowDefaultSettings,
  resetSettingsMocks,
} from "@/services/mock/settingsMock";
import { notificationService } from "@/services/notification.service";
import type { AuthUser } from "@/types/auth.types";
import { ROLES } from "@/types/roles";
import type { SettingsActorContext } from "@/types/settings.types";

function makeUser(overrides: Partial<AuthUser> = {}): AuthUser {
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

function renderSettingsApp(options: {
  path: string;
  user?: AuthUser;
}) {
  const user = options.user ?? makeUser();
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, refetchOnWindowFocus: false },
      mutations: { retry: false },
    },
  });

  vi.spyOn(authService, "refreshSession").mockResolvedValue({
    access_token: "settings-test-jwt",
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

describe("CloudFlow Task 16 – System Settings & Configuration Management", () => {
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
    resetSettingsMocks();
  });

  it("validates and updates user profile settings, synchronizes ThemeContext and AuthContext, and preserves role/org immutability", async () => {
    const employee = makeUser({
      id: 4,
      full_name: "Riya Sharma",
      email: "riya.sharma@acmecloud.io",
      role: ROLES.EMPLOYEE,
      organization_id: 1,
      organization_name: "Acme Cloud Corp",
    });

    renderSettingsApp({ path: "/settings", user: employee });

    // /settings redirects to /settings/profile and displays read-only role & organization
    expect(
      await screen.findByDisplayValue("Riya Sharma")
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/assigned role/i)).toBeDisabled();
    expect(screen.getByLabelText(/organization \(read-only\)/i)).toBeDisabled();

    // Unsaved changes banner triggers when editing, and warns on section switch
    const nameInput = screen.getByLabelText(/display name/i);
    fireEvent.change(nameInput, { target: { value: "Riya S." } });
    expect(
      await screen.findByText(/you have unsaved changes in this section/i)
    ).toBeInTheDocument();

    // Attempt switching to Security triggers ConfirmDialog
    fireEvent.click(screen.getByRole("button", { name: /^security$/i }));
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByText(/discard unsaved changes\?/i)
    ).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: /^cancel$/i }));

    // Switch theme preference to dark and save
    fireEvent.change(screen.getByLabelText(/theme preference/i), {
      target: { value: "dark" },
    });
    fireEvent.click(screen.getByRole("button", { name: /save profile/i }));

    expect(
      await screen.findByText(/profile settings saved/i)
    ).toBeInTheDocument();
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(screen.getAllByText("Riya S.").length).toBeGreaterThanOrEqual(1);

    // Failed profile update must NOT emit an audit log
    const beforeAuditCount = getMockAuditLogsSnapshot().length;
    expect(() =>
      mockUpdateProfileSettings(
        {
          displayName: "A",
          avatarColor: "#4f46e5",
          jobTitle: "Engineer",
          phoneNumber: "",
          timezone: "UTC",
          language: "en-US",
          theme: "light",
          dashboardCompactMode: false,
        },
        {
          userId: 4,
          role: ROLES.EMPLOYEE,
          organizationId: 1,
          fullName: "Riya S.",
        }
      )
    ).toThrow(/at least 2 characters/i);
    expect(getMockAuditLogsSnapshot().length).toBe(beforeAuditCount);
  });

  it("enforces organization settings RBAC, cross-tenant isolation, and updates underlying organization store", () => {
    const org1Admin: SettingsActorContext = {
      userId: 1,
      role: ROLES.ORG_ADMIN,
      organizationId: 1,
      fullName: "Aarav Mehta",
    };

    // Cross-tenant read & write rejected
    expect(() => mockGetOrganizationSettings(org1Admin, 2)).toThrow(
      /cross-organization settings access is forbidden/i
    );
    expect(() =>
      mockUpdateOrganizationSettings(
        {
          name: "Hack Org",
          description: "Unauthorized edit attempt",
          contactEmail: "hack@evil.io",
          contactPhone: "",
          website: "https://evil.io",
          defaultTimezone: "UTC",
          defaultLanguage: "en-US",
          logoText: "HACK",
          logoColor: "#000000",
        },
        org1Admin,
        2
      )
    ).toThrow(/cross-organization/i);

    // ORG_ADMIN updates own organization -> syncs into organizationMock + emits audit
    const updated = mockUpdateOrganizationSettings(
      {
        name: "Acme Cloud Enterprise",
        description: "Updated enterprise cloud workflow operations platform.",
        contactEmail: "ops@acmecloud.io",
        contactPhone: "+1 415 555 0199",
        website: "https://acmecloud.io",
        defaultTimezone: "America/New_York",
        defaultLanguage: "en-US",
        logoText: "ACME",
        logoColor: "#4f46e5",
      },
      org1Admin
    );
    expect(updated.name).toBe("Acme Cloud Enterprise");
    expect(mockGetOrganizationById(1).name).toBe("Acme Cloud Enterprise");
    expect(
      getMockAuditLogsSnapshot().some(
        (l) =>
          l.category === "ORGANIZATION" &&
          l.entityId === "1" &&
          l.action === "CONFIGURATION_CHANGED"
      )
    ).toBe(true);

    // MANAGER read-only & EMPLOYEE blocked
    const managerActor: SettingsActorContext = {
      userId: 2,
      role: ROLES.MANAGER,
      organizationId: 1,
    };
    expect(mockGetOrganizationSettings(managerActor).canEdit).toBe(false);
    expect(() =>
      mockUpdateOrganizationSettings(
        {
          name: "No",
          description: "Should fail permission check",
          contactEmail: "ops@acmecloud.io",
          contactPhone: "",
          website: "",
          defaultTimezone: "UTC",
          defaultLanguage: "en-US",
          logoText: "ACME",
          logoColor: "#4f46e5",
        },
        managerActor
      )
    ).toThrow(/read-only/i);

    const empActor: SettingsActorContext = {
      userId: 4,
      role: ROLES.EMPLOYEE,
      organizationId: 1,
    };
    expect(() => mockGetOrganizationSettings(empActor)).toThrow(
      /do not have permission/i
    );
  });

  it("validates workflow defaults and SLA configurations without changing historical incident SLA evaluations", () => {
    const org1Admin: SettingsActorContext = {
      userId: 1,
      role: ROLES.ORG_ADMIN,
      organizationId: 1,
      fullName: "Aarav Mehta",
    };

    // Inactive workflow (id=3 in Org 1) must be rejected as default
    const inactiveWf = getMockWorkflowsSnapshot().find(
      (w) => w.organizationId === 1 && !w.isActive
    )!;
    expect(() =>
      mockUpdateWorkflowDefaultSettings({ workflowId: inactiveWf.id }, org1Admin)
    ).toThrow(/activate this workflow before setting it as organization default/i);

    // Active workflow (id=2 in Org 1) updates cleanly
    const updatedWf = mockUpdateWorkflowDefaultSettings(
      { workflowId: 2 },
      org1Admin
    );
    expect(updatedWf.defaultWorkflowId).toBe(2);

    // Historical SLA evaluation snapshot for incident #5 (resolved) remains unaffected
    const refNow = Date.parse("2026-06-16T12:00:00Z");
    const beforeEval = mockEvaluateIncidentSla(5, org1Admin, refNow);

    const currentSla = mockGetSlaConfigurationSettings(org1Admin);
    // Reject resolution < response target and inactive policy
    expect(() =>
      mockUpdateSlaConfigurationSettings(
        {
          defaultPolicyId: currentSla.defaultPolicyId!,
          businessHours: currentSla.businessHours,
          targets: {
            ...currentSla.targets,
            SEV1: {
              severity: "SEV1",
              responseTargetMinutes: 120,
              resolutionTargetMinutes: 30,
              enabled: true,
            },
          },
        },
        org1Admin
      )
    ).toThrow(/resolution target must be greater/i);

    // Inactive policy (id=3 in Org 1) rejected
    expect(() =>
      mockUpdateSlaConfigurationSettings(
        {
          defaultPolicyId: 3,
          businessHours: currentSla.businessHours,
          targets: currentSla.targets,
        },
        org1Admin
      )
    ).toThrow(/inactive sla policies/i);

    // Valid update saves default policy & business hours cleanly
    const updatedSla = mockUpdateSlaConfigurationSettings(
      {
        defaultPolicyId: currentSla.defaultPolicyId!,
        businessHours: {
          ...currentSla.businessHours,
          timezone: "America/New_York",
        },
        targets: currentSla.targets,
      },
      org1Admin
    );
    expect(updatedSla.businessHours.timezone).toBe("America/New_York");

    // Existing incident #5 resolved status / timestamps stay consistent
    const afterEval = mockEvaluateIncidentSla(5, org1Admin, refNow);
    expect(afterEval.overallStatus).toBe(beforeEval.overallStatus);
  });

  it("enforces file management settings on future uploads without modifying existing file records", () => {
    const org1Admin: SettingsActorContext = {
      userId: 1,
      role: ROLES.ORG_ADMIN,
      organizationId: 1,
      fullName: "Aarav Mehta",
    };

    const existingCount = getMockFilesSnapshot().length;
    const existingFirst = getMockFilesSnapshot()[0]!;

    // Rejects executable extensions
    expect(() =>
      mockUpdateFileManagementSettings(
        {
          maxUploadSizeBytes: 5 * 1024 * 1024,
          allowedExtensions: ["pdf", "exe"],
          allowedCategories: ["DOCUMENT"],
          defaultVisibility: "PROJECT",
          restrictExternalSharing: true,
        },
        org1Admin
      )
    ).toThrow(/executable file extensions are prohibited/i);

    // Valid update restricts to 2 MB and pdf/txt only
    const updatedFileCfg = mockUpdateFileManagementSettings(
      {
        maxUploadSizeBytes: 2 * 1024 * 1024,
        allowedExtensions: ["pdf", "txt"],
        allowedCategories: ["DOCUMENT"],
        defaultVisibility: "PRIVATE",
        restrictExternalSharing: true,
      },
      org1Admin
    );
    expect(updatedFileCfg.defaultVisibility).toBe("PRIVATE");

    // Existing file records remain completely unchanged
    expect(getMockFilesSnapshot().length).toBe(existingCount);
    expect(getMockFilesSnapshot()[0]!.visibility).toBe(existingFirst.visibility);

    // Future upload validation obeys new org ceiling (3 MB fails, 1 MB pdf passes, png fails)
    const constraints = getActiveOrgUploadConstraints(1);
    expect(
      validateLocalFileForUpload(
        { name: "large.pdf", size: 3 * 1024 * 1024, type: "application/pdf" },
        constraints
      ).valid
    ).toBe(false);
    expect(
      validateLocalFileForUpload(
        { name: "diagram.png", size: 1024, type: "image/png" },
        constraints
      ).valid
    ).toBe(false);
    expect(
      validateLocalFileForUpload(
        { name: "notes.txt", size: 1024, type: "text/plain" },
        constraints
      ).valid
    ).toBe(true);
  });

  it("reuses the shared notification preferences store across /settings/notifications and enforces Security & System RBAC", async () => {
    const emp = makeUser({
      id: 4,
      full_name: "Riya Sharma",
      email: "riya.sharma@acmecloud.io",
      role: ROLES.EMPLOYEE,
      organization_id: 1,
    });

    // Non-SUPER_ADMIN blocked from system preferences in mock service
    expect(() =>
      mockGetSystemPreferences({
        userId: 1,
        role: ROLES.ORG_ADMIN,
        organizationId: 1,
      })
    ).toThrow(/only super administrators/i);

    // /settings/notifications shares store with notificationService
    renderSettingsApp({ path: "/settings/notifications", user: emp });
    const slaCheckbox = await screen.findByLabelText(
      /enable sla tracking notifications/i
    );
    fireEvent.click(slaCheckbox);
    fireEvent.click(screen.getByRole("button", { name: /save preferences/i }));
    expect(
      await screen.findByText(/notification preferences saved/i)
    ).toBeInTheDocument();

    const storedPrefs = await notificationService.getNotificationPreferences({
      userId: 4,
      role: ROLES.EMPLOYEE,
      organizationId: 1,
    });
    expect(storedPrefs.categories.SLA).toBe(false);

    cleanup();
    vi.restoreAllMocks();
    clearAccessToken();

    // Direct navigation to /settings/organization and /settings/system blocked for EMPLOYEE (403)
    renderSettingsApp({ path: "/settings/organization", user: emp });
    expect(
      await screen.findByText(/http 403 · access denied/i)
    ).toBeInTheDocument();

    cleanup();
    vi.restoreAllMocks();
    clearAccessToken();

    // ORG_ADMIN blocked from /settings/system (403), and /settings/security marks password change unavailable
    renderSettingsApp({ path: "/settings/system", user: makeUser() });
    expect(
      await screen.findByText(/http 403 · access denied/i)
    ).toBeInTheDocument();

    cleanup();
    vi.restoreAllMocks();
    clearAccessToken();

    renderSettingsApp({ path: "/settings/security", user: emp });
    expect(
      await screen.findByText(/backend endpoint unavailable/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/^not implemented$/i)).toBeInTheDocument();

    cleanup();
    vi.restoreAllMocks();
    clearAccessToken();

    // SUPER_ADMIN accesses /settings/system cleanly
    renderSettingsApp({
      path: "/settings/system",
      user: makeUser({ role: ROLES.SUPER_ADMIN, email: "super@cloudflow.io" }),
    });
    expect(
      await screen.findByRole("heading", { name: /platform environment overview/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/frontend mock mode/i)).toBeInTheDocument();

    // Verify query keys isolate different users and organizations
    const keyUser1 = settingsKeys.category(
      { userId: 1, role: ROLES.ORG_ADMIN, organizationId: 1 },
      "profile"
    );
    const keyUser7 = settingsKeys.category(
      { userId: 7, role: ROLES.ORG_ADMIN, organizationId: 2 },
      "profile"
    );
    expect(JSON.stringify(keyUser1)).not.toBe(JSON.stringify(keyUser7));
  });
});
