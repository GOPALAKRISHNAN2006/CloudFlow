import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";

import { LoadingIndicator } from "@/components/common";
import {
  AccessDeniedPage,
  AuthNotFoundPage,
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
  ResetPasswordPage,
  SessionExpiredPage,
  VerifyEmailPage,
} from "@/pages/auth";
import {
  ProtectedRoute,
  PublicOnlyRoute,
  RoleProtectedRoute,
} from "@/routes";
import { ALL_ROLES, ROLES } from "@/types/roles";
import { MODULE_ROLE_ACCESS, SIDEBAR_NAV_ITEMS } from "@/utils/navigation";

const DashboardPage = lazy(() =>
  import("@/pages/DashboardPage").then((mod) => ({
    default: mod.DashboardPage,
  }))
);

const ModulePlaceholderPage = lazy(() =>
  import("@/pages/ModulePlaceholderPage").then((mod) => ({
    default: mod.ModulePlaceholderPage,
  }))
);

const OrganizationsPage = lazy(() =>
  import("@/pages/organizations").then((mod) => ({
    default: mod.OrganizationsPage,
  }))
);
const OrganizationDetailsPage = lazy(() =>
  import("@/pages/organizations").then((mod) => ({
    default: mod.OrganizationDetailsPage,
  }))
);
const OrganizationFormPage = lazy(() =>
  import("@/pages/organizations").then((mod) => ({
    default: mod.OrganizationFormPage,
  }))
);

const UsersPage = lazy(() =>
  import("@/pages/users").then((mod) => ({
    default: mod.UsersPage,
  }))
);
const UserDetailsPage = lazy(() =>
  import("@/pages/users").then((mod) => ({
    default: mod.UserDetailsPage,
  }))
);
const InviteUserPage = lazy(() =>
  import("@/pages/users").then((mod) => ({
    default: mod.InviteUserPage,
  }))
);

const TeamsPage = lazy(() =>
  import("@/pages/teams").then((mod) => ({
    default: mod.TeamsPage,
  }))
);
const TeamDetailsPage = lazy(() =>
  import("@/pages/teams").then((mod) => ({
    default: mod.TeamDetailsPage,
  }))
);
const TeamFormPage = lazy(() =>
  import("@/pages/teams").then((mod) => ({
    default: mod.TeamFormPage,
  }))
);
const UsersAndTeamsPage = lazy(() =>
  import("@/pages/teams").then((mod) => ({
    default: mod.UsersAndTeamsPage,
  }))
);

const ProjectsPage = lazy(() =>
  import("@/pages/projects").then((mod) => ({
    default: mod.ProjectsPage,
  }))
);
const ProjectDetailsPage = lazy(() =>
  import("@/pages/projects").then((mod) => ({
    default: mod.ProjectDetailsPage,
  }))
);
const ProjectFormPage = lazy(() =>
  import("@/pages/projects").then((mod) => ({
    default: mod.ProjectFormPage,
  }))
);

const TasksPage = lazy(() =>
  import("@/pages/tasks").then((mod) => ({
    default: mod.TasksPage,
  }))
);
const TaskBoardPage = lazy(() =>
  import("@/pages/tasks").then((mod) => ({
    default: mod.TaskBoardPage,
  }))
);
const TaskDetailsPage = lazy(() =>
  import("@/pages/tasks").then((mod) => ({
    default: mod.TaskDetailsPage,
  }))
);
const TaskFormPage = lazy(() =>
  import("@/pages/tasks").then((mod) => ({
    default: mod.TaskFormPage,
  }))
);

const WorkflowsPage = lazy(() =>
  import("@/pages/workflows").then((mod) => ({
    default: mod.WorkflowsPage,
  }))
);
const WorkflowDetailsPage = lazy(() =>
  import("@/pages/workflows").then((mod) => ({
    default: mod.WorkflowDetailsPage,
  }))
);
const WorkflowFormPage = lazy(() =>
  import("@/pages/workflows").then((mod) => ({
    default: mod.WorkflowFormPage,
  }))
);
const IncidentsPage = lazy(() =>
  import("@/pages/incidents").then((mod) => ({
    default: mod.IncidentsPage,
  }))
);
const IncidentDetailsPage = lazy(() =>
  import("@/pages/incidents").then((mod) => ({
    default: mod.IncidentDetailsPage,
  }))
);
const IncidentFormPage = lazy(() =>
  import("@/pages/incidents").then((mod) => ({
    default: mod.IncidentFormPage,
  }))
);
const SlaPoliciesPage = lazy(() =>
  import("@/pages/sla").then((mod) => ({
    default: mod.SlaPoliciesPage,
  }))
);
const SlaPolicyDetailsPage = lazy(() =>
  import("@/pages/sla").then((mod) => ({
    default: mod.SlaPolicyDetailsPage,
  }))
);
const SlaPolicyFormPage = lazy(() =>
  import("@/pages/sla").then((mod) => ({
    default: mod.SlaPolicyFormPage,
  }))
);
const EscalationPoliciesPage = lazy(() =>
  import("@/pages/escalations").then((mod) => ({
    default: mod.EscalationPoliciesPage,
  }))
);
const EscalationPolicyDetailsPage = lazy(() =>
  import("@/pages/escalations").then((mod) => ({
    default: mod.EscalationPolicyDetailsPage,
  }))
);
const EscalationPolicyFormPage = lazy(() =>
  import("@/pages/escalations").then((mod) => ({
    default: mod.EscalationPolicyFormPage,
  }))
);
const NotificationsPage = lazy(() =>
  import("@/pages/notifications").then((mod) => ({
    default: mod.NotificationsPage,
  }))
);
const NotificationPreferencesPage = lazy(() =>
  import("@/pages/notifications").then((mod) => ({
    default: mod.NotificationPreferencesPage,
  }))
);
const FilesPage = lazy(() =>
  import("@/pages/files").then((mod) => ({
    default: mod.FilesPage,
  }))
);
const FileUploadPage = lazy(() =>
  import("@/pages/files").then((mod) => ({
    default: mod.FileUploadPage,
  }))
);
const FileDetailsPage = lazy(() =>
  import("@/pages/files").then((mod) => ({
    default: mod.FileDetailsPage,
  }))
);
const AnalyticsPage = lazy(() =>
  import("@/pages/analytics").then((mod) => ({
    default: mod.AnalyticsPage,
  }))
);
const AuditLogsPage = lazy(() =>
  import("@/pages/audit").then((mod) => ({
    default: mod.AuditLogsPage,
  }))
);
const SearchResultsPage = lazy(() =>
  import("@/pages/search/SearchResultsPage").then((mod) => ({
    default: mod.SearchResultsPage,
  }))
);
const SettingsPage = lazy(() =>
  import("@/pages/settings").then((mod) => ({
    default: mod.SettingsPage,
  }))
);
const SettingsDefaultRedirect = lazy(() =>
  import("@/pages/settings").then((mod) => ({
    default: mod.SettingsDefaultRedirect,
  }))
);
const ProfileSettingsPage = lazy(() =>
  import("@/pages/settings").then((mod) => ({
    default: mod.ProfileSettingsPage,
  }))
);
const OrganizationSettingsPage = lazy(() =>
  import("@/pages/settings").then((mod) => ({
    default: mod.OrganizationSettingsPage,
  }))
);
const SecuritySettingsPage = lazy(() =>
  import("@/pages/settings").then((mod) => ({
    default: mod.SecuritySettingsPage,
  }))
);
const NotificationSettingsPage = lazy(() =>
  import("@/pages/settings").then((mod) => ({
    default: mod.NotificationSettingsPage,
  }))
);
const WorkflowSettingsPage = lazy(() =>
  import("@/pages/settings").then((mod) => ({
    default: mod.WorkflowSettingsPage,
  }))
);
const SLASettingsPage = lazy(() =>
  import("@/pages/settings").then((mod) => ({
    default: mod.SLASettingsPage,
  }))
);
const FileSettingsPage = lazy(() =>
  import("@/pages/settings").then((mod) => ({
    default: mod.FileSettingsPage,
  }))
);
const SystemSettingsPage = lazy(() =>
  import("@/pages/settings").then((mod) => ({
    default: mod.SystemSettingsPage,
  }))
);

const IMPLEMENTED_MODULE_IDS = new Set([
  "dashboard",
  "organizations",
  "users-teams",
  "projects",
  "tasks",
  "workflows",
  "incidents",
  "sla-tracking",
  "notifications",
  "analytics",
  "audit-logs",
  "settings",
]);

function RouteLoadingFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-canvas">
      <LoadingIndicator label="Loading workspace..." size="lg" />
    </div>
  );
}

export function App() {
  const placeholderItems = SIDEBAR_NAV_ITEMS.filter(
    (item) => !IMPLEMENTED_MODULE_IDS.has(item.id)
  );

  return (
    <Suspense fallback={<RouteLoadingFallback />}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />

        {/* Public-only authentication routes (redirect authenticated users to /dashboard) */}
        <Route element={<PublicOnlyRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        </Route>

        {/* Token & session lifecycle routes */}
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/session-expired" element={<SessionExpiredPage />} />
        <Route path="/access-denied" element={<AccessDeniedPage />} />
        <Route path="/auth/*" element={<AuthNotFoundPage />} />

        {/* Protected application routes */}
        <Route element={<ProtectedRoute />}>
          <Route
            element={
              <RoleProtectedRoute
                allowedRoles={MODULE_ROLE_ACCESS.dashboard ?? ALL_ROLES}
              />
            }
          >
            <Route path="/dashboard" element={<DashboardPage />} />
          </Route>

          {/* Organization Management (SUPER_ADMIN) */}
          <Route
            element={
              <RoleProtectedRoute
                allowedRoles={
                  MODULE_ROLE_ACCESS.organizations ?? [ROLES.SUPER_ADMIN]
                }
              />
            }
          >
            <Route path="/organizations" element={<OrganizationsPage />} />
            <Route path="/organizations/new" element={<OrganizationFormPage />} />
            <Route path="/organizations/:id" element={<OrganizationDetailsPage />} />
            <Route
              path="/organizations/:id/edit"
              element={<OrganizationFormPage />}
            />
          </Route>

          {/* User Invitation (SUPER_ADMIN, ORG_ADMIN) */}
          <Route
            element={
              <RoleProtectedRoute
                allowedRoles={
                  MODULE_ROLE_ACCESS["users-admin"] ?? [
                    ROLES.SUPER_ADMIN,
                    ROLES.ORG_ADMIN,
                  ]
                }
              />
            }
          >
            <Route path="/users/invite" element={<InviteUserPage />} />
          </Route>

          {/* Users & Teams Management (SUPER_ADMIN, ORG_ADMIN, MANAGER) */}
          <Route
            element={
              <RoleProtectedRoute
                allowedRoles={
                  MODULE_ROLE_ACCESS["users-teams"] ?? [
                    ROLES.SUPER_ADMIN,
                    ROLES.ORG_ADMIN,
                    ROLES.MANAGER,
                  ]
                }
              />
            }
          >
            <Route path="/users-teams" element={<UsersAndTeamsPage />} />
            <Route path="/users" element={<UsersPage />} />
            <Route path="/users/:id" element={<UserDetailsPage />} />
            <Route path="/teams" element={<TeamsPage />} />
            <Route path="/teams/new" element={<TeamFormPage />} />
            <Route path="/teams/:id" element={<TeamDetailsPage />} />
            <Route path="/teams/:id/edit" element={<TeamFormPage />} />
          </Route>

          {/* Project Management: Create & Edit (ORG_ADMIN, MANAGER) */}
          <Route
            element={
              <RoleProtectedRoute
                allowedRoles={
                  MODULE_ROLE_ACCESS["projects-write"] ?? [
                    ROLES.ORG_ADMIN,
                    ROLES.MANAGER,
                  ]
                }
              />
            }
          >
            <Route path="/projects/new" element={<ProjectFormPage />} />
            <Route
              path="/projects/:projectId/edit"
              element={<ProjectFormPage />}
            />
          </Route>

          {/* Project Management: Listing & Details (role & tenant scoped) */}
          <Route
            element={
              <RoleProtectedRoute
                allowedRoles={MODULE_ROLE_ACCESS.projects ?? ALL_ROLES}
              />
            }
          >
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/projects/:projectId" element={<ProjectDetailsPage />} />
          </Route>

          {/* Task Management: Create & Edit (ORG_ADMIN, MANAGER) */}
          <Route
            element={
              <RoleProtectedRoute
                allowedRoles={
                  MODULE_ROLE_ACCESS["tasks-write"] ?? [
                    ROLES.ORG_ADMIN,
                    ROLES.MANAGER,
                  ]
                }
              />
            }
          >
            <Route path="/tasks/new" element={<TaskFormPage />} />
            <Route path="/tasks/:taskId/edit" element={<TaskFormPage />} />
          </Route>

          {/* Task Management: Listing, Kanban Board & Details (role & tenant scoped) */}
          <Route
            element={
              <RoleProtectedRoute
                allowedRoles={MODULE_ROLE_ACCESS.tasks ?? ALL_ROLES}
              />
            }
          >
            <Route path="/tasks" element={<TasksPage />} />
            <Route path="/tasks/board" element={<TaskBoardPage />} />
            <Route path="/tasks/:taskId" element={<TaskDetailsPage />} />
          </Route>

          {/* Dynamic Workflow Management: Create & Edit (ORG_ADMIN only) */}
          <Route
            element={
              <RoleProtectedRoute
                allowedRoles={
                  MODULE_ROLE_ACCESS["workflows-write"] ?? [ROLES.ORG_ADMIN]
                }
              />
            }
          >
            <Route path="/workflows/new" element={<WorkflowFormPage />} />
            <Route
              path="/workflows/:workflowId/edit"
              element={<WorkflowFormPage />}
            />
          </Route>

          {/* Dynamic Workflow Management: View (SUPER_ADMIN, ORG_ADMIN, MANAGER) */}
          <Route
            element={
              <RoleProtectedRoute
                allowedRoles={
                  MODULE_ROLE_ACCESS.workflows ?? [
                    ROLES.SUPER_ADMIN,
                    ROLES.ORG_ADMIN,
                    ROLES.MANAGER,
                  ]
                }
              />
            }
          >
            <Route path="/workflows" element={<WorkflowsPage />} />
            <Route
              path="/workflows/:workflowId"
              element={<WorkflowDetailsPage />}
            />
          </Route>

          {/* Incident Management: Create (ORG_ADMIN, MANAGER, EMPLOYEE) */}
          <Route
            element={
              <RoleProtectedRoute
                allowedRoles={
                  MODULE_ROLE_ACCESS["incidents-write"] ?? [
                    ROLES.ORG_ADMIN,
                    ROLES.MANAGER,
                    ROLES.EMPLOYEE,
                  ]
                }
              />
            }
          >
            <Route path="/incidents/new" element={<IncidentFormPage />} />
          </Route>

          {/* Incident Management: View & Edit (ALL_ROLES, edit permissions checked inside page/service) */}
          <Route
            element={
              <RoleProtectedRoute
                allowedRoles={
                  MODULE_ROLE_ACCESS.incidents ?? [
                    ROLES.SUPER_ADMIN,
                    ROLES.ORG_ADMIN,
                    ROLES.MANAGER,
                    ROLES.EMPLOYEE,
                  ]
                }
              />
            }
          >
            <Route path="/incidents" element={<IncidentsPage />} />
            <Route
              path="/incidents/:incidentId"
              element={<IncidentDetailsPage />}
            />
            <Route
              path="/incidents/:incidentId/edit"
              element={<IncidentFormPage />}
            />
          </Route>

          {/* SLA Management: Create & Edit (ORG_ADMIN) */}
          <Route
            element={
              <RoleProtectedRoute
                allowedRoles={MODULE_ROLE_ACCESS["sla-write"] ?? [ROLES.ORG_ADMIN]}
              />
            }
          >
            <Route path="/sla/new" element={<SlaPolicyFormPage />} />
            <Route path="/sla/:policyId/edit" element={<SlaPolicyFormPage />} />
          </Route>

          {/* SLA Management: View (ALL_ROLES) */}
          <Route
            element={
              <RoleProtectedRoute
                allowedRoles={
                  MODULE_ROLE_ACCESS["sla-tracking"] ?? [
                    ROLES.SUPER_ADMIN,
                    ROLES.ORG_ADMIN,
                    ROLES.MANAGER,
                    ROLES.EMPLOYEE,
                  ]
                }
              />
            }
          >
            <Route path="/sla" element={<SlaPoliciesPage />} />
            <Route path="/sla-tracking" element={<Navigate to="/sla" replace />} />
            <Route path="/sla/:policyId" element={<SlaPolicyDetailsPage />} />
          </Route>

          {/* Escalation Policies: Create & Edit (ORG_ADMIN) */}
          <Route
            element={
              <RoleProtectedRoute
                allowedRoles={
                  MODULE_ROLE_ACCESS["escalation-write"] ?? [ROLES.ORG_ADMIN]
                }
              />
            }
          >
            <Route
              path="/escalation-policies/new"
              element={<EscalationPolicyFormPage />}
            />
            <Route
              path="/escalation-policies/:policyId/edit"
              element={<EscalationPolicyFormPage />}
            />
          </Route>

          {/* Escalation Policies: View (ALL_ROLES) */}
          <Route
            element={
              <RoleProtectedRoute
                allowedRoles={
                  MODULE_ROLE_ACCESS["escalation-policies"] ?? [
                    ROLES.SUPER_ADMIN,
                    ROLES.ORG_ADMIN,
                    ROLES.MANAGER,
                    ROLES.EMPLOYEE,
                  ]
                }
              />
            }
          >
            <Route
              path="/escalation-policies"
              element={<EscalationPoliciesPage />}
            />
            <Route
              path="/escalation-policies/:policyId"
              element={<EscalationPolicyDetailsPage />}
            />
          </Route>

          {/* Notification Center & Preferences (ALL_ROLES, own inbox only) */}
          <Route
            element={
              <RoleProtectedRoute
                allowedRoles={
                  MODULE_ROLE_ACCESS.notifications ?? [
                    ROLES.SUPER_ADMIN,
                    ROLES.ORG_ADMIN,
                    ROLES.MANAGER,
                    ROLES.EMPLOYEE,
                  ]
                }
              />
            }
          >
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route
              path="/notification-preferences"
              element={<NotificationPreferencesPage />}
            />
          </Route>

          {/* File & Attachment Management: Upload (ORG_ADMIN, MANAGER, EMPLOYEE) */}
          <Route
            element={
              <RoleProtectedRoute
                allowedRoles={
                  MODULE_ROLE_ACCESS["files-upload"] ?? [
                    ROLES.ORG_ADMIN,
                    ROLES.MANAGER,
                    ROLES.EMPLOYEE,
                  ]
                }
              />
            }
          >
            <Route path="/files/upload" element={<FileUploadPage />} />
          </Route>

          {/* File & Attachment Management: View & Details (ALL_ROLES) */}
          <Route
            element={
              <RoleProtectedRoute
                allowedRoles={
                  MODULE_ROLE_ACCESS.files ?? [
                    ROLES.SUPER_ADMIN,
                    ROLES.ORG_ADMIN,
                    ROLES.MANAGER,
                    ROLES.EMPLOYEE,
                  ]
                }
              />
            }
          >
            <Route path="/files" element={<FilesPage />} />
            <Route path="/files/:fileId" element={<FileDetailsPage />} />
          </Route>

          {/* Analytics & Reporting (role-scoped inside page & service) */}
          <Route
            element={
              <RoleProtectedRoute
                allowedRoles={MODULE_ROLE_ACCESS.analytics ?? ALL_ROLES}
              />
            }
          >
            <Route path="/analytics" element={<AnalyticsPage />} />
          </Route>

          {/* Audit Logs & Activity Tracking (SUPER_ADMIN, ORG_ADMIN) */}
          <Route
            element={
              <RoleProtectedRoute
                allowedRoles={
                  MODULE_ROLE_ACCESS["audit-logs"] ?? [
                    ROLES.SUPER_ADMIN,
                    ROLES.ORG_ADMIN,
                  ]
                }
              />
            }
          >
            <Route path="/audit-logs" element={<AuditLogsPage />} />
          </Route>

          {/* System Settings & Configuration: Personal sections (ALL_ROLES) */}
          <Route
            element={
              <RoleProtectedRoute
                allowedRoles={MODULE_ROLE_ACCESS.settings ?? ALL_ROLES}
              />
            }
          >
            <Route path="/settings" element={<SettingsPage />}>
              <Route index element={<SettingsDefaultRedirect />} />
              <Route path="profile" element={<ProfileSettingsPage />} />
              <Route path="security" element={<SecuritySettingsPage />} />
              <Route path="notifications" element={<NotificationSettingsPage />} />
            </Route>
          </Route>

          <Route path="/search" element={<SearchResultsPage />} />

          {/* System Settings: Workspace configuration (SUPER_ADMIN, ORG_ADMIN, MANAGER view-only) */}
          <Route
            element={
              <RoleProtectedRoute
                allowedRoles={
                  MODULE_ROLE_ACCESS["settings-workspace"] ?? [
                    ROLES.SUPER_ADMIN,
                    ROLES.ORG_ADMIN,
                    ROLES.MANAGER,
                  ]
                }
              />
            }
          >
            <Route path="/settings" element={<SettingsPage />}>
              <Route path="organization" element={<OrganizationSettingsPage />} />
              <Route path="workflows" element={<WorkflowSettingsPage />} />
              <Route path="sla" element={<SLASettingsPage />} />
              <Route path="files" element={<FileSettingsPage />} />
            </Route>
          </Route>

          {/* System Settings: Platform Preferences (SUPER_ADMIN only) */}
          <Route
            element={
              <RoleProtectedRoute
                allowedRoles={
                  MODULE_ROLE_ACCESS["settings-system"] ?? [ROLES.SUPER_ADMIN]
                }
              />
            }
          >
            <Route path="/settings" element={<SettingsPage />}>
              <Route path="system" element={<SystemSettingsPage />} />
            </Route>
          </Route>

          {placeholderItems.map((item) => (
            <Route
              key={item.id}
              element={
                <RoleProtectedRoute
                  allowedRoles={MODULE_ROLE_ACCESS[item.id] ?? item.roles}
                />
              }
            >
              <Route
                path={item.path}
                element={<ModulePlaceholderPage moduleId={item.id} />}
              />
            </Route>
          ))}
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Suspense>
  );
}

export default App;
