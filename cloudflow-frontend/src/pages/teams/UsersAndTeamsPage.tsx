import { Layers, Plus, UserPlus, Users } from "lucide-react";
import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { Badge, Button } from "@/components/common";
import { PageHeader } from "@/components/layout";
import { useAuth } from "@/hooks/useAuth";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { TeamsDirectoryContent } from "@/pages/teams/TeamsPage";
import { UsersDirectoryContent } from "@/pages/users/UsersPage";
import { TEAM_DATA_MODE } from "@/services/team.service";
import { ROLES } from "@/types/roles";
import { cn } from "@/utils/cn";

export function UsersAndTeamsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { role, organization } = useAuth();

  const activeTab = searchParams.get("tab") === "teams" ? "teams" : "users";
  const canInviteUsers =
    role === ROLES.SUPER_ADMIN || role === ROLES.ORG_ADMIN;

  useEffect(() => {
    if (searchParams.get("invite") === "true" && canInviteUsers) {
      navigate("/users/invite", { replace: true });
    }
  }, [canInviteUsers, navigate, searchParams]);

  const orgLabel =
    role === ROLES.SUPER_ADMIN
      ? "Platform"
      : organization.name ?? "Organization";

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: orgLabel, href: "/dashboard" },
        { label: "Users & Teams" },
      ]}
    >
      <PageHeader
        title="Users & Teams"
        description={
          role === ROLES.SUPER_ADMIN
            ? "Manage platform users, role assignments, and functional teams across organizations."
            : role === ROLES.ORG_ADMIN
              ? "Manage organization members, invitations, roles, and teams."
              : "View organization members and manage functional teams."
        }
        badge={
          <Badge
            variant={TEAM_DATA_MODE === "mock" ? "warning" : "success"}
            dot
          >
            {TEAM_DATA_MODE === "mock" ? "Mock data" : "Live data"}
          </Badge>
        }
        actions={
          <>
            <Button
              variant="outline"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => navigate("/teams/new")}
            >
              Create Team
            </Button>
            {canInviteUsers && (
              <Button
                variant="primary"
                leftIcon={<UserPlus className="h-4 w-4" />}
                onClick={() => navigate("/users/invite")}
              >
                Invite User
              </Button>
            )}
          </>
        }
      />

      <div
        role="tablist"
        aria-label="Users and teams views"
        className="mb-5 inline-flex rounded-lg border border-surface-border bg-surface-card p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "users"}
          onClick={() => setSearchParams({ tab: "users" })}
          className={cn(
            "inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors",
            activeTab === "users"
              ? "bg-brand-50 text-brand-700"
              : "text-ink-secondary hover:text-ink-primary"
          )}
        >
          <Users className="h-4 w-4" aria-hidden="true" />
          Users
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "teams"}
          onClick={() => setSearchParams({ tab: "teams" })}
          className={cn(
            "inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors",
            activeTab === "teams"
              ? "bg-brand-50 text-brand-700"
              : "text-ink-secondary hover:text-ink-primary"
          )}
        >
          <Layers className="h-4 w-4" aria-hidden="true" />
          Teams
        </button>
      </div>

      {activeTab === "users" ? (
        <UsersDirectoryContent embedded />
      ) : (
        <TeamsDirectoryContent embedded />
      )}
    </DashboardLayout>
  );
}
