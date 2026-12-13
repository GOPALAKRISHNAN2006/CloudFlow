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
import { resetTeamMocks } from "@/mocks/teamMock";
import { resetUserMocks } from "@/mocks/userMock";
import { authService } from "@/services/auth.service";
import { organizationService } from "@/services/organization.service";
import { teamService } from "@/services/team.service";
import { userService } from "@/services/user.service";
import type { AuthUser } from "@/types/auth.types";
import { ROLES, type UserRole } from "@/types/roles";

function renderAt(
  path: string,
  role: UserRole = ROLES.SUPER_ADMIN,
  organizationId: number | null = 1
) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, refetchOnWindowFocus: false },
      mutations: { retry: false },
    },
  });

  const user: AuthUser = {
    id: 1,
    full_name: "Aarav Mehta",
    email: "aarav.mehta@acmecloud.io",
    role,
    organization_id: organizationId,
    organization_name: organizationId === 1 ? "Acme Cloud Corp" : "Northstar Systems",
    is_active: true,
    is_verified: true,
  };

  vi.spyOn(authService, "refreshSession").mockResolvedValue({
    access_token: "task6-test-token",
    token_type: "bearer",
    expires_in: 900,
    user,
  });
  vi.spyOn(authService, "getCurrentUser").mockResolvedValue(user);

  return render(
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
}

describe("CloudFlow Task 6 – Organization, User & Team Management", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    clearAccessToken();
    resetOrganizationMocks();
    resetUserMocks();
    resetTeamMocks();
  });

  it("renders Organization listing with search, status filter, and pagination for SUPER_ADMIN", async () => {
    renderAt("/organizations", ROLES.SUPER_ADMIN);

    expect(
      await screen.findByRole("heading", { name: /^organizations$/i })
    ).toBeInTheDocument();
    expect(await screen.findByText("Acme Cloud Corp")).toBeInTheDocument();
    expect(screen.getByText("BluePeak Labs")).toBeInTheDocument();

    // Pagination next page shows page 2 items (Helios Security, Nimbus Ops)
    fireEvent.click(screen.getByRole("button", { name: /next/i }));
    expect(await screen.findByText("Nimbus Ops")).toBeInTheDocument();

    // Status filter narrows to Suspended
    fireEvent.change(
      screen.getByLabelText(/filter organizations by status/i),
      { target: { value: "Suspended" } }
    );
    expect(await screen.findByText("Helios Security")).toBeInTheDocument();
    expect(screen.queryByText("Nimbus Ops")).not.toBeInTheDocument();

    // Search filter
    fireEvent.change(
      screen.getByLabelText(/filter organizations by status/i),
      { target: { value: "all" } }
    );
    fireEvent.change(screen.getByLabelText(/search organizations/i), {
      target: { value: "northstar" },
    });
    expect(await screen.findByText("Northstar Systems")).toBeInTheDocument();
    expect(screen.queryByText("Helios Security")).not.toBeInTheDocument();
  });

  it("validates organization creation, duplicate slug rejection, and edit persistence", async () => {
    renderAt("/organizations/new", ROLES.SUPER_ADMIN);

    expect(
      await screen.findByRole("heading", { name: /create organization/i })
    ).toBeInTheDocument();

    // Required & invalid validation
    fireEvent.click(
      screen.getByRole("button", { name: /create organization/i })
    );
    expect(
      await screen.findByText(/organization name must be at least 2 characters/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/contact email is required/i)
    ).toBeInTheDocument();

    // Duplicate slug check against mock store
    fireEvent.change(screen.getByLabelText(/organization name/i), {
      target: { value: "Acme Clone" },
    });
    fireEvent.change(screen.getByLabelText(/unique organization slug/i), {
      target: { value: "acme-cloud" },
    });
    fireEvent.change(screen.getByLabelText(/contact email/i), {
      target: { value: "clone@acme.io" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /create organization/i })
    );

    expect(
      await screen.findByText(/slug "acme-cloud" is already in use/i)
    ).toBeInTheDocument();

    // Valid creation navigates to details
    fireEvent.change(screen.getByLabelText(/unique organization slug/i), {
      target: { value: "acme-clone" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /create organization/i })
    );

    expect(
      await screen.findByRole("heading", { name: /acme clone/i })
    ).toBeInTheDocument();
    expect(screen.getByText("clone@acme.io")).toBeInTheDocument();
  });

  it("handles organization status suspension & activation via ConfirmDialog", async () => {
    renderAt("/organizations/1", ROLES.SUPER_ADMIN);

    expect(
      await screen.findByRole("heading", { name: /acme cloud corp/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^suspend$/i }));
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByText(/suspend acme cloud corp\?/i)
    ).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole("button", { name: /^suspend$/i }));

    expect(
      await screen.findByRole("button", { name: /^activate$/i })
    ).toBeInTheDocument();
  });

  it("scopes User listing to ORG_ADMIN organization and supports role/status filters", async () => {
    renderAt("/users", ROLES.ORG_ADMIN, 1);

    expect(await screen.findByText("Priya Nair")).toBeInTheDocument();
    expect(screen.getByText("Riya Sharma")).toBeInTheDocument();
    // Cross-tenant Northstar Systems user must NOT appear for Org 1 ORG_ADMIN
    expect(screen.queryByText("Elena Vance")).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/filter users by role/i), {
      target: { value: ROLES.MANAGER },
    });
    expect(await screen.findByText("Priya Nair")).toBeInTheDocument();
    expect(screen.queryByText("Riya Sharma")).not.toBeInTheDocument();
  });

  it("validates user invitation form and creates pending invitation", async () => {
    renderAt("/users/invite", ROLES.ORG_ADMIN, 1);

    expect(
      await screen.findByRole("heading", { name: /invite user/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /send invitation/i }));
    expect(
      await screen.findByText(/full name must be at least 2 characters/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/email address is required/i)
    ).toBeInTheDocument();

    // ORG_ADMIN role options exclude SUPER_ADMIN
    const roleSelect = screen.getByLabelText(/assigned role/i);
    expect(
      within(roleSelect).queryByRole("option", { name: "Super Admin" })
    ).not.toBeInTheDocument();

    // Duplicate email rejected
    fireEvent.change(screen.getByLabelText(/full name/i), {
      target: { value: "New User" },
    });
    fireEvent.change(screen.getByLabelText(/work email/i), {
      target: { value: "priya.nair@acmecloud.io" },
    });
    fireEvent.click(screen.getByRole("button", { name: /send invitation/i }));
    expect(
      await screen.findByText(/already exists/i)
    ).toBeInTheDocument();

    // Valid invite succeeds and navigates to UserDetailsPage
    fireEvent.change(screen.getByLabelText(/work email/i), {
      target: { value: "ananya@acmecloud.io" },
    });
    fireEvent.click(screen.getByRole("button", { name: /send invitation/i }));

    expect(
      await screen.findByRole("heading", { level: 1, name: /new user/i })
    ).toBeInTheDocument();
    expect(screen.getAllByText("ananya@acmecloud.io").length).toBeGreaterThan(0);
    expect(screen.getByText("Pending")).toBeInTheDocument();
  });

  it("enforces role-based visibility and blocks unauthorized route access", async () => {
    // 1. MANAGER sees Users read-only (no Invite User button)
    renderAt("/users", ROLES.MANAGER, 1);
    expect(await screen.findByText("Priya Nair")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /invite user/i })
    ).not.toBeInTheDocument();
    cleanup();

    // 2. MANAGER blocked from /users/invite
    renderAt("/users/invite", ROLES.MANAGER, 1);
    expect(
      await screen.findByText(/http 403 · access denied/i)
    ).toBeInTheDocument();
    cleanup();

    // 3. ORG_ADMIN blocked from /organizations
    renderAt("/organizations", ROLES.ORG_ADMIN, 1);
    expect(
      await screen.findByText(/http 403 · access denied/i)
    ).toBeInTheDocument();
    cleanup();

    // 4. EMPLOYEE blocked from /users-teams and /teams
    renderAt("/users-teams", ROLES.EMPLOYEE, 1);
    expect(
      await screen.findByText(/http 403 · access denied/i)
    ).toBeInTheDocument();
  });

  it("validates team creation, duplicate team names, member assignment and removal", async () => {
    renderAt("/teams/new", ROLES.ORG_ADMIN, 1);

    expect(
      await screen.findByRole("heading", { name: /create team/i })
    ).toBeInTheDocument();

    // Duplicate team name within org 1 rejected
    fireEvent.change(screen.getByLabelText(/team name/i), {
      target: { value: "Platform Engineering" },
    });
    fireEvent.change(screen.getByLabelText(/description/i), {
      target: { value: "Core reliability and incident team." },
    });
    await waitFor(() => {
      expect(
        within(screen.getByLabelText(/team manager/i)).getByText(/priya nair/i)
      ).toBeInTheDocument();
    });
    fireEvent.change(screen.getByLabelText(/team manager/i), {
      target: { value: "2" },
    });
    fireEvent.click(screen.getByRole("button", { name: /create team/i }));
    expect(
      await screen.findByText(/already exists in this organization/i)
    ).toBeInTheDocument();

    // Valid unique team name creates team and navigates to TeamDetailsPage
    fireEvent.change(screen.getByLabelText(/team name/i), {
      target: { value: "Release Automation" },
    });
    fireEvent.click(screen.getByRole("button", { name: /create team/i }));

    expect(
      await screen.findByRole("heading", { name: /release automation/i })
    ).toBeInTheDocument();

    // Assign members modal
    fireEvent.click(screen.getByRole("button", { name: /assign members/i }));
    const modal = await screen.findByRole("dialog");
    const riyaCheckbox = within(modal)
      .getByText("Riya Sharma")
      .closest("label")!
      .querySelector("input[type='checkbox']") as HTMLInputElement;
    fireEvent.click(riyaCheckbox);
    fireEvent.click(within(modal).getByRole("button", { name: /save members/i }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(await screen.findByText("Riya Sharma")).toBeInTheDocument();

    // Remove member via ConfirmDialog
    fireEvent.click(screen.getByRole("button", { name: /^remove$/i }));
    const confirmModal = await screen.findByRole("dialog");
    fireEvent.click(
      within(confirmModal).getByRole("button", { name: /^remove$/i })
    );

    await waitFor(() => {
      expect(screen.queryByText("Riya Sharma")).not.toBeInTheDocument();
    });
  });

  it("renders loading, empty, and error states on directory listings", async () => {
    vi.spyOn(organizationService, "listOrganizations").mockImplementationOnce(
      () => new Promise(() => undefined)
    );
    renderAt("/organizations", ROLES.SUPER_ADMIN);
    expect(
      await screen.findByRole("heading", { name: /^organizations$/i })
    ).toBeInTheDocument();
    cleanup();

    vi.restoreAllMocks();
    clearAccessToken();

    vi.spyOn(organizationService, "listOrganizations").mockRejectedValueOnce(
      new Error("Organizations API unavailable")
    );
    renderAt("/organizations", ROLES.SUPER_ADMIN);
    expect(
      await screen.findByText(/organizations api unavailable/i)
    ).toBeInTheDocument();
    cleanup();

    vi.restoreAllMocks();
    clearAccessToken();

    vi.spyOn(teamService, "listTeams").mockResolvedValueOnce({
      items: [],
      total: 0,
      page: 1,
      pageSize: 5,
      totalPages: 1,
    });
    renderAt("/teams", ROLES.MANAGER, 1);
    expect(await screen.findByText(/no teams found/i)).toBeInTheDocument();
  });

  it("verifies mock service operations including cross-org team name allowance", async () => {
    const orgCreated = await organizationService.createOrganization({
      name: "Delta Cloud",
      slug: "delta-cloud",
      description: "Test org",
      contactEmail: "team@deltacloud.io",
      status: "Pending",
    });
    expect(orgCreated.slug).toBe("delta-cloud");

    // Same team name "Platform Engineering" IS allowed in org 2 even though it exists in org 1
    const crossOrgTeam = await teamService.createTeam(
      {
        name: "Platform Engineering",
        description: "Northstar platform squad",
        organizationId: 2,
        managerId: 8,
        memberIds: [7, 8],
      },
      { role: ROLES.ORG_ADMIN, organizationId: 2 }
    );
    expect(crossOrgTeam.organizationId).toBe(2);

    const invited = await userService.inviteUser(
      {
        fullName: "Devon Brooks",
        email: "devon@northstar.dev",
        role: ROLES.EMPLOYEE,
        organizationId: 2,
        teamId: crossOrgTeam.id,
      },
      { role: ROLES.ORG_ADMIN, organizationId: 2 }
    );
    expect(invited.invitationStatus).toBe("Pending");
    expect(invited.teamName).toBe("Platform Engineering");
  });
});
