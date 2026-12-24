import { ApiClientError } from "@/api/client";
import { recordAuditEvent } from "@/mocks/auditEvents";
import {
  mockGetOrganizationById,
  mockListOrganizations,
  mockUpdateOrganization,
} from "@/mocks/organizationMock";
import { mockListSlaPolicies, mockUpdateSlaPolicy } from "@/mocks/slaMock";
import { getMockUsersSnapshot } from "@/mocks/userMock";
import { mockListWorkflows, mockSetDefaultWorkflow } from "@/mocks/workflowMock";
import {
  ALLOWED_FILE_EXTENSIONS,
  MAX_FILE_SIZE_BYTES,
} from "@/schemas/file.schema";
import {
  fileManagementSettingsSchema,
  organizationSettingsSchema,
  securityPreferencesSchema,
  slaConfigurationSettingsSchema,
  systemPreferencesSchema,
  userProfileSettingsSchema,
  workflowDefaultSettingsSchema,
} from "@/schemas/settings.schema";
import type { FileCategory, FileVisibility } from "@/types/file.types";
import { ROLES } from "@/types/roles";
import type {
  FileManagementSettings,
  OrganizationSettings,
  SecuritySettings,
  SettingsActorContext,
  SLAConfigurationSettings,
  SystemPreferences,
  UpdateFileManagementSettingsPayload,
  UpdateOrganizationSettingsPayload,
  UpdateSecurityPreferencesPayload,
  UpdateSLAConfigurationPayload,
  UpdateSystemPreferencesPayload,
  UpdateUserProfilePayload,
  UpdateWorkflowDefaultPayload,
  UserProfileSettings,
  WorkflowDefaultSettings,
} from "@/types/settings.types";

interface OrgExtraSettings {
  contactPhone: string;
  website: string;
  defaultTimezone: string;
  defaultLanguage: "en-US" | "en-GB" | "en-IN";
  logoText: string;
  logoColor: string;
  updatedAt: string;
}

const SEED_USER_PROFILES: Record<number, UserProfileSettings> = {
  1: {
    userId: 1,
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    displayName: "Aarav Mehta",
    email: "aarav.mehta@acmecloud.io",
    role: ROLES.ORG_ADMIN,
    avatarInitials: "AM",
    avatarColor: "#4f46e5",
    jobTitle: "VP of Cloud Reliability",
    phoneNumber: "+1 415 555 0141",
    timezone: "UTC",
    language: "en-US",
    theme: "light",
    dashboardCompactMode: false,
    updatedAt: "2026-06-15T09:00:00Z",
  },
  2: {
    userId: 2,
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    displayName: "Priya Nair",
    email: "priya.nair@acmecloud.io",
    role: ROLES.MANAGER,
    avatarInitials: "PN",
    avatarColor: "#0ea5e9",
    jobTitle: "Platform Engineering Manager",
    phoneNumber: "+91 80 5550 0192",
    timezone: "Asia/Kolkata",
    language: "en-IN",
    theme: "light",
    dashboardCompactMode: false,
    updatedAt: "2026-06-14T11:20:00Z",
  },
  4: {
    userId: 4,
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    displayName: "Riya Sharma",
    email: "riya.sharma@acmecloud.io",
    role: ROLES.EMPLOYEE,
    avatarInitials: "RS",
    avatarColor: "#10b981",
    jobTitle: "Senior Backend Engineer",
    phoneNumber: "",
    timezone: "Asia/Kolkata",
    language: "en-US",
    theme: "light",
    dashboardCompactMode: false,
    updatedAt: "2026-06-14T08:00:00Z",
  },
  7: {
    userId: 7,
    organizationId: 2,
    organizationName: "Northstar Systems",
    displayName: "Elena Vance",
    email: "elena@northstar.dev",
    role: ROLES.ORG_ADMIN,
    avatarInitials: "EV",
    avatarColor: "#6366f1",
    jobTitle: "Head of Infrastructure",
    phoneNumber: "+44 20 7946 0921",
    timezone: "Europe/London",
    language: "en-GB",
    theme: "dark",
    dashboardCompactMode: true,
    updatedAt: "2026-06-15T06:55:00Z",
  },
};

const SEED_ORG_EXTRA: Record<number, OrgExtraSettings> = {
  1: {
    contactPhone: "+1 415 555 0100",
    website: "https://acmecloud.io",
    defaultTimezone: "UTC",
    defaultLanguage: "en-US",
    logoText: "ACME",
    logoColor: "#4f46e5",
    updatedAt: "2026-06-15T08:10:00Z",
  },
  2: {
    contactPhone: "+44 20 7946 0100",
    website: "https://northstar.dev",
    defaultTimezone: "Europe/London",
    defaultLanguage: "en-GB",
    logoText: "NSTR",
    logoColor: "#0ea5e9",
    updatedAt: "2026-06-12T10:00:00Z",
  },
};

const SEED_FILE_SETTINGS: Record<number, Omit<FileManagementSettings, "canEdit">> = {
  1: {
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    maxUploadSizeBytes: MAX_FILE_SIZE_BYTES,
    allowedExtensions: [...ALLOWED_FILE_EXTENSIONS],
    allowedCategories: [
      "DOCUMENT",
      "IMAGE",
      "SPREADSHEET",
      "PRESENTATION",
      "ARCHIVE",
      "OTHER",
    ],
    defaultVisibility: "ORGANIZATION",
    restrictExternalSharing: true,
    isSimulated: true,
    updatedAt: "2026-06-10T12:00:00Z",
  },
  2: {
    organizationId: 2,
    organizationName: "Northstar Systems",
    maxUploadSizeBytes: 5 * 1024 * 1024,
    allowedExtensions: ["pdf", "txt", "md", "json", "csv", "png", "jpg"],
    allowedCategories: ["DOCUMENT", "IMAGE", "SPREADSHEET"],
    defaultVisibility: "PROJECT",
    restrictExternalSharing: true,
    isSimulated: true,
    updatedAt: "2026-06-11T15:30:00Z",
  },
};

const SEED_SYSTEM_PREFERENCES: SystemPreferences = {
  appName: "CloudFlow",
  appVersion: "0.1.0",
  environmentMode: "mock",
  maintenanceModePlanned: false,
  maintenanceBannerMessage: "",
  defaultTimezone: "UTC",
  defaultLanguage: "en-US",
  availableModules: [
    { id: "projects", label: "Project & Task Management", status: "MOCK_ONLY" },
    { id: "workflows", label: "Dynamic Workflows", status: "MOCK_ONLY" },
    { id: "incidents", label: "Incident & SLA Operations", status: "MOCK_ONLY" },
    { id: "audit-logs", label: "Audit Logs & Compliance", status: "MOCK_ONLY" },
    { id: "s3-storage", label: "Amazon S3 Attachments", status: "PLANNED" },
    { id: "sqs-events", label: "Amazon SQS Async Workers", status: "PLANNED" },
  ],
  featureIndicators: [
    {
      key: "multi_tenant_isolation",
      label: "Tenant Isolation Guardrails",
      enabled: true,
      note: "Active in frontend mock stores; production enforcement handled by FastAPI.",
    },
    {
      key: "sla_simulation",
      label: "Client-Side SLA Simulation",
      enabled: true,
      note: "Simulated business-hours calculations via slaCalculator.",
    },
    {
      key: "password_reset_api",
      label: "FastAPI Auth & Password Management",
      enabled: false,
      note: "Unavailable until Backend Task 3 auth endpoints are deployed.",
    },
  ],
  updatedAt: "2026-06-15T00:05:00Z",
};

let userProfileStore: Map<number, UserProfileSettings> = new Map();
let securityStore: Map<number, SecuritySettings> = new Map();
let orgExtraStore: Map<number, OrgExtraSettings> = new Map();
let fileSettingsStore: Map<number, Omit<FileManagementSettings, "canEdit">> =
  new Map();
let systemPreferencesStore: SystemPreferences = {
  ...SEED_SYSTEM_PREFERENCES,
  availableModules: SEED_SYSTEM_PREFERENCES.availableModules.map((m) => ({
    ...m,
  })),
  featureIndicators: SEED_SYSTEM_PREFERENCES.featureIndicators.map((f) => ({
    ...f,
  })),
};

export function resetSettingsMocks(): void {
  userProfileStore = new Map(
    Object.entries(SEED_USER_PROFILES).map(([id, prof]) => [
      Number(id),
      { ...prof },
    ])
  );
  securityStore = new Map();
  orgExtraStore = new Map(
    Object.entries(SEED_ORG_EXTRA).map(([id, ext]) => [Number(id), { ...ext }])
  );
  fileSettingsStore = new Map(
    Object.entries(SEED_FILE_SETTINGS).map(([id, cfg]) => [
      Number(id),
      {
        ...cfg,
        allowedExtensions: [...cfg.allowedExtensions],
        allowedCategories: [...cfg.allowedCategories],
      },
    ])
  );
  systemPreferencesStore = {
    ...SEED_SYSTEM_PREFERENCES,
    availableModules: SEED_SYSTEM_PREFERENCES.availableModules.map((m) => ({
      ...m,
    })),
    featureIndicators: SEED_SYSTEM_PREFERENCES.featureIndicators.map((f) => ({
      ...f,
    })),
  };
}

resetSettingsMocks();

function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CF";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0]}${parts[parts.length - 1]![0]}`.toUpperCase();
}

function assertAuthenticatedActor(actor: SettingsActorContext): number {
  if (!actor.role || actor.userId === null) {
    throw new ApiClientError({
      message: "Authentication is required to access settings.",
      statusCode: 401,
      code: "UNAUTHENTICATED",
    });
  }
  return actor.userId;
}

function resolveTargetOrganizationId(
  actor: SettingsActorContext,
  requestedOrgId?: number
): number {
  assertAuthenticatedActor(actor);

  if (actor.role === ROLES.SUPER_ADMIN) {
    if (requestedOrgId !== undefined) return requestedOrgId;
    if (actor.organizationId !== null) return actor.organizationId;
    const firstOrg = mockListOrganizations({ pageSize: 1 }).items[0];
    return firstOrg?.id ?? 1;
  }

  if (actor.organizationId === null) {
    throw new ApiClientError({
      message: "Organization context is required.",
      statusCode: 403,
      code: "ORG_REQUIRED",
    });
  }

  if (
    requestedOrgId !== undefined &&
    requestedOrgId !== actor.organizationId
  ) {
    throw new ApiClientError({
      message: "Cross-organization settings access is forbidden.",
      statusCode: 403,
      code: "CROSS_TENANT_SETTINGS_FORBIDDEN",
    });
  }

  return actor.organizationId;
}

function assertCanViewOrgSection(
  actor: SettingsActorContext,
  requestedOrgId?: number
): number {
  const targetOrgId = resolveTargetOrganizationId(actor, requestedOrgId);
  if (actor.role === ROLES.EMPLOYEE) {
    throw new ApiClientError({
      message: "Employees do not have permission to view organization configuration.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }
  return targetOrgId;
}

function assertCanEditOrgSection(
  actor: SettingsActorContext,
  requestedOrgId?: number,
  allowSuperAdmin = true
): number {
  const targetOrgId = assertCanViewOrgSection(actor, requestedOrgId);
  if (actor.role === ROLES.MANAGER) {
    throw new ApiClientError({
      message: "Managers have read-only access to organization settings.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }
  if (actor.role === ROLES.SUPER_ADMIN && !allowSuperAdmin) {
    throw new ApiClientError({
      message: "Only Organization Administrators can modify tenant defaults.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }
  return targetOrgId;
}

function assertSuperAdmin(actor: SettingsActorContext): void {
  assertAuthenticatedActor(actor);
  if (actor.role !== ROLES.SUPER_ADMIN) {
    throw new ApiClientError({
      message: "Only Super Administrators can access system preferences.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }
}

function getOrInitProfile(actor: SettingsActorContext): UserProfileSettings {
  const userId = assertAuthenticatedActor(actor);
  const existing = userProfileStore.get(userId);
  if (existing) {
    return {
      ...existing,
      displayName: actor.fullName?.trim() || existing.displayName,
      role: actor.role ?? existing.role,
      organizationId: actor.organizationId,
      organizationName: actor.organizationName ?? existing.organizationName,
    };
  }

  const matched = getMockUsersSnapshot().find((u) => u.id === userId);
  const displayName =
    actor.fullName?.trim() || matched?.fullName || `User #${userId}`;
  const created: UserProfileSettings = {
    userId,
    organizationId: actor.organizationId,
    organizationName:
      actor.organizationName ?? matched?.organizationName ?? null,
    displayName,
    email: actor.email ?? matched?.email ?? `user${userId}@cloudflow.local`,
    role: actor.role ?? matched?.role ?? ROLES.EMPLOYEE,
    avatarInitials: computeInitials(displayName),
    avatarColor: "#4f46e5",
    jobTitle: matched?.teamName ? `${matched.teamName} Member` : "Workspace Member",
    phoneNumber: "",
    timezone: "UTC",
    language: "en-US",
    theme: "light",
    dashboardCompactMode: false,
    updatedAt: "2026-06-15T08:00:00Z",
  };
  userProfileStore.set(userId, created);
  return { ...created };
}

function getOrInitSecurity(actor: SettingsActorContext): SecuritySettings {
  const userId = assertAuthenticatedActor(actor);
  const existing = securityStore.get(userId);
  if (existing) {
    return { ...existing };
  }

  const initial: SecuritySettings = {
    userId,
    authStatus: "AUTHENTICATED",
    mfaEnabled: false,
    mfaStatusNote:
      "Multi-factor authentication is not implemented in the current phase.",
    passwordChangeAvailable: false,
    passwordChangeNote:
      "Password updates require FastAPI authentication endpoints (Backend Task 3) and are disabled in mock mode.",
    sessionTimeoutMinutes: 60,
    requireReauthForSensitiveActions: false,
    loginAlertsEnabled: true,
    sessionStoragePolicy:
      "Access tokens are retained in memory only; refresh tokens require HttpOnly cookies from FastAPI.",
    updatedAt: "2026-06-15T08:00:00Z",
  };
  securityStore.set(userId, initial);
  return { ...initial };
}

function getOrInitFileSettings(
  orgId: number,
  orgName: string
): Omit<FileManagementSettings, "canEdit"> {
  const existing = fileSettingsStore.get(orgId);
  if (existing) {
    return {
      ...existing,
      allowedExtensions: [...existing.allowedExtensions],
      allowedCategories: [...existing.allowedCategories],
    };
  }
  const initial: Omit<FileManagementSettings, "canEdit"> = {
    organizationId: orgId,
    organizationName: orgName,
    maxUploadSizeBytes: MAX_FILE_SIZE_BYTES,
    allowedExtensions: [...ALLOWED_FILE_EXTENSIONS],
    allowedCategories: [
      "DOCUMENT",
      "IMAGE",
      "SPREADSHEET",
      "PRESENTATION",
      "ARCHIVE",
      "OTHER",
    ],
    defaultVisibility: "ORGANIZATION",
    restrictExternalSharing: true,
    isSimulated: true,
    updatedAt: "2026-06-15T08:00:00Z",
  };
  fileSettingsStore.set(orgId, initial);
  return {
    ...initial,
    allowedExtensions: [...initial.allowedExtensions],
    allowedCategories: [...initial.allowedCategories],
  };
}

/**
 * Exposes safe upload constraints for FileUploadZone without granting
 * access to the organization File Management admin page.
 */
export function getActiveOrgUploadConstraints(organizationId: number | null): {
  maxUploadSizeBytes: number;
  allowedExtensions: readonly string[];
  allowedCategories: readonly FileCategory[];
  defaultVisibility: FileVisibility;
} {
  if (organizationId === null) {
    return {
      maxUploadSizeBytes: MAX_FILE_SIZE_BYTES,
      allowedExtensions: ALLOWED_FILE_EXTENSIONS,
      allowedCategories: [
        "DOCUMENT",
        "IMAGE",
        "SPREADSHEET",
        "PRESENTATION",
        "ARCHIVE",
        "OTHER",
      ],
      defaultVisibility: "ORGANIZATION",
    };
  }
  const cfg = getOrInitFileSettings(organizationId, `Organization #${organizationId}`);
  return {
    maxUploadSizeBytes: cfg.maxUploadSizeBytes,
    allowedExtensions: cfg.allowedExtensions,
    allowedCategories: cfg.allowedCategories,
    defaultVisibility: cfg.defaultVisibility,
  };
}

export function mockGetProfileSettings(
  actor: SettingsActorContext
): UserProfileSettings {
  return getOrInitProfile(actor);
}

export function mockUpdateProfileSettings(
  payload: UpdateUserProfilePayload,
  actor: SettingsActorContext
): UserProfileSettings {
  const existing = getOrInitProfile(actor);
  const parsed = userProfileSettingsSchema.safeParse(payload);
  if (!parsed.success) {
    throw new ApiClientError({
      message:
        parsed.error.issues[0]?.message ?? "Invalid profile settings input.",
      statusCode: 422,
      code: "VALIDATION_ERROR",
    });
  }

  const clean = parsed.data;
  const nowIso = new Date().toISOString();
  const updated: UserProfileSettings = {
    ...existing,
    displayName: clean.displayName,
    avatarInitials: computeInitials(clean.displayName),
    avatarColor: clean.avatarColor,
    jobTitle: clean.jobTitle,
    phoneNumber: clean.phoneNumber,
    timezone: clean.timezone,
    language: clean.language,
    theme: clean.theme,
    dashboardCompactMode: clean.dashboardCompactMode,
    updatedAt: nowIso,
  };

  userProfileStore.set(existing.userId, updated);

  recordAuditEvent(
    {
      organizationId: actor.organizationId,
      organizationName: actor.organizationName ?? undefined,
      action: "UPDATED",
      category: "USER_MANAGEMENT",
      entityType: "USER",
      entityId: existing.userId,
      entityDisplayName: updated.displayName,
      description: `${updated.displayName} updated personal profile and UI preferences.`,
      severity: "INFO",
      source: "USER_ACTION",
      changes: [
        ...(existing.displayName !== updated.displayName
          ? [
              {
                field: "displayName",
                before: existing.displayName,
                after: updated.displayName,
              },
            ]
          : []),
        ...(existing.timezone !== updated.timezone
          ? [{ field: "timezone", before: existing.timezone, after: updated.timezone }]
          : []),
        ...(existing.theme !== updated.theme
          ? [{ field: "theme", before: existing.theme, after: updated.theme }]
          : []),
      ],
      metadata: {
        category: "profile",
        language: updated.language,
        timezone: updated.timezone,
      },
    },
    {
      userId: existing.userId,
      role: actor.role,
      organizationId: actor.organizationId,
      fullName: updated.displayName,
    }
  );

  return { ...updated };
}

export function mockGetOrganizationSettings(
  actor: SettingsActorContext,
  requestedOrgId?: number
): OrganizationSettings {
  const targetOrgId = assertCanViewOrgSection(actor, requestedOrgId);
  const org = mockGetOrganizationById(targetOrgId);
  const extra = orgExtraStore.get(targetOrgId) ?? {
    contactPhone: "",
    website: "",
    defaultTimezone: "UTC",
    defaultLanguage: "en-US" as const,
    logoText: org.name.slice(0, 4).toUpperCase(),
    logoColor: "#4f46e5",
    updatedAt: org.createdAt,
  };

  return {
    organizationId: org.id,
    name: org.name,
    slug: org.slug,
    description: org.description,
    contactEmail: org.contactEmail,
    contactPhone: extra.contactPhone,
    website: extra.website,
    defaultTimezone: extra.defaultTimezone,
    defaultLanguage: extra.defaultLanguage,
    logoText: extra.logoText,
    logoColor: extra.logoColor,
    status: org.status,
    canEdit:
      actor.role === ROLES.SUPER_ADMIN || actor.role === ROLES.ORG_ADMIN,
    updatedAt: extra.updatedAt,
  };
}

export function mockUpdateOrganizationSettings(
  payload: UpdateOrganizationSettingsPayload,
  actor: SettingsActorContext,
  requestedOrgId?: number
): OrganizationSettings {
  const targetOrgId = assertCanEditOrgSection(actor, requestedOrgId, true);
  const parsed = organizationSettingsSchema.safeParse(payload);
  if (!parsed.success) {
    throw new ApiClientError({
      message:
        parsed.error.issues[0]?.message ??
        "Invalid organization settings input.",
      statusCode: 422,
      code: "VALIDATION_ERROR",
    });
  }

  const currentOrg = mockGetOrganizationById(targetOrgId);
  const clean = parsed.data;
  const updatedOrg = mockUpdateOrganization(targetOrgId, {
    name: clean.name,
    slug: currentOrg.slug,
    description: clean.description,
    contactEmail: clean.contactEmail,
    status: currentOrg.status,
  });

  const nowIso = new Date().toISOString();
  const nextExtra: OrgExtraSettings = {
    contactPhone: clean.contactPhone,
    website: clean.website,
    defaultTimezone: clean.defaultTimezone,
    defaultLanguage: clean.defaultLanguage,
    logoText: clean.logoText.toUpperCase(),
    logoColor: clean.logoColor,
    updatedAt: nowIso,
  };
  orgExtraStore.set(targetOrgId, nextExtra);

  recordAuditEvent(
    {
      organizationId: updatedOrg.id,
      organizationName: updatedOrg.name,
      action: "CONFIGURATION_CHANGED",
      category: "ORGANIZATION",
      entityType: "ORGANIZATION",
      entityId: updatedOrg.id,
      entityDisplayName: updatedOrg.name,
      description: `Updated organization preferences for ${updatedOrg.name}.`,
      severity: "MEDIUM",
      source: "USER_ACTION",
      metadata: {
        category: "organization",
        defaultTimezone: nextExtra.defaultTimezone,
        defaultLanguage: nextExtra.defaultLanguage,
      },
    },
    {
      userId: actor.userId,
      role: actor.role,
      organizationId: updatedOrg.id,
      fullName: actor.fullName ?? "Workspace Administrator",
    }
  );

  return mockGetOrganizationSettings(actor, targetOrgId);
}

export function mockGetSecuritySettings(
  actor: SettingsActorContext
): SecuritySettings {
  return getOrInitSecurity(actor);
}

export function mockUpdateSecurityPreferences(
  payload: UpdateSecurityPreferencesPayload,
  actor: SettingsActorContext
): SecuritySettings {
  const existing = getOrInitSecurity(actor);
  const parsed = securityPreferencesSchema.safeParse(payload);
  if (!parsed.success) {
    throw new ApiClientError({
      message:
        parsed.error.issues[0]?.message ?? "Invalid security preferences.",
      statusCode: 422,
      code: "VALIDATION_ERROR",
    });
  }

  const nowIso = new Date().toISOString();
  const updated: SecuritySettings = {
    ...existing,
    sessionTimeoutMinutes: parsed.data.sessionTimeoutMinutes,
    requireReauthForSensitiveActions:
      parsed.data.requireReauthForSensitiveActions,
    loginAlertsEnabled: parsed.data.loginAlertsEnabled,
    updatedAt: nowIso,
  };
  securityStore.set(existing.userId, updated);

  recordAuditEvent(
    {
      organizationId: actor.organizationId,
      organizationName: actor.organizationName ?? undefined,
      action: "UPDATED",
      category: "AUTHENTICATION",
      entityType: "AUTH_SESSION",
      entityId: `security-${existing.userId}`,
      entityDisplayName: `${actor.fullName ?? `User #${existing.userId}`} Security Preferences`,
      description: "Updated account session timeout and login alert preferences.",
      severity: "LOW",
      source: "USER_ACTION",
      changes: [
        ...(existing.sessionTimeoutMinutes !== updated.sessionTimeoutMinutes
          ? [
              {
                field: "sessionTimeoutMinutes",
                before: existing.sessionTimeoutMinutes,
                after: updated.sessionTimeoutMinutes,
              },
            ]
          : []),
      ],
      metadata: {
        category: "security",
        loginAlertsEnabled: updated.loginAlertsEnabled,
      },
    },
    {
      userId: existing.userId,
      role: actor.role,
      organizationId: actor.organizationId,
      fullName: actor.fullName ?? "Workspace Member",
    }
  );

  return { ...updated };
}

export function mockGetWorkflowDefaultSettings(
  actor: SettingsActorContext,
  requestedOrgId?: number
): WorkflowDefaultSettings {
  const targetOrgId = assertCanViewOrgSection(actor, requestedOrgId);
  const org = mockGetOrganizationById(targetOrgId);
  const res = mockListWorkflows(
    { organizationId: targetOrgId, pageSize: 50 },
    {
      userId: actor.userId,
      role: actor.role,
      organizationId: actor.organizationId,
      fullName: actor.fullName,
    }
  );
  const orgWorkflows = res.items.filter(
    (w) => w.organizationId === targetOrgId
  );
  const defaultWf = orgWorkflows.find((w) => w.isDefault) ?? null;

  return {
    organizationId: targetOrgId,
    organizationName: org.name,
    defaultWorkflowId: defaultWf?.id ?? null,
    workflows: orgWorkflows,
    canEdit: actor.role === ROLES.ORG_ADMIN,
  };
}

export function mockUpdateWorkflowDefaultSettings(
  payload: UpdateWorkflowDefaultPayload,
  actor: SettingsActorContext
): WorkflowDefaultSettings {
  assertCanEditOrgSection(actor, undefined, false);
  const parsed = workflowDefaultSettingsSchema.safeParse(payload);
  if (!parsed.success) {
    throw new ApiClientError({
      message: parsed.error.issues[0]?.message ?? "Invalid workflow selection.",
      statusCode: 422,
      code: "VALIDATION_ERROR",
    });
  }

  const wf = mockSetDefaultWorkflow(parsed.data.workflowId, {
    userId: actor.userId,
    role: actor.role,
    organizationId: actor.organizationId,
    fullName: actor.fullName,
  });

  recordAuditEvent(
    {
      organizationId: wf.organizationId,
      organizationName: wf.organizationName,
      action: "CONFIGURATION_CHANGED",
      category: "WORKFLOW",
      entityType: "WORKFLOW",
      entityId: wf.id,
      entityDisplayName: wf.name,
      description: `Set "${wf.name}" as organization default workflow.`,
      severity: "MEDIUM",
      source: "USER_ACTION",
      metadata: { category: "workflows", defaultWorkflowId: wf.id },
    },
    {
      userId: actor.userId,
      role: actor.role,
      organizationId: wf.organizationId,
      fullName: actor.fullName ?? "Organization Admin",
    }
  );

  return mockGetWorkflowDefaultSettings(actor, wf.organizationId);
}

export function mockGetSlaConfigurationSettings(
  actor: SettingsActorContext,
  requestedOrgId?: number
): SLAConfigurationSettings {
  const targetOrgId = assertCanViewOrgSection(actor, requestedOrgId);
  const org = mockGetOrganizationById(targetOrgId);
  const policies = mockListSlaPolicies(
    { pageSize: 50 },
    {
      userId: actor.userId,
      role: actor.role,
      organizationId: actor.organizationId,
      fullName: actor.fullName,
    }
  ).items.filter((p) => p.organizationId === targetOrgId);

  const defaultPolicy =
    policies.find((p) => p.isDefault && p.status === "ACTIVE") ??
    policies.find((p) => p.status === "ACTIVE") ??
    policies[0];

  if (!defaultPolicy) {
    throw new ApiClientError({
      message: "No SLA policy found for this organization.",
      statusCode: 404,
      code: "SLA_POLICY_NOT_FOUND",
    });
  }

  return {
    organizationId: targetOrgId,
    organizationName: org.name,
    defaultPolicyId: defaultPolicy.id,
    defaultPolicyName: defaultPolicy.name,
    policies,
    businessHours: {
      ...defaultPolicy.businessHours,
      workingDays: [...defaultPolicy.businessHours.workingDays],
      holidayDates: [...defaultPolicy.businessHours.holidayDates],
    },
    targets: {
      SEV1: { ...defaultPolicy.targets.SEV1 },
      SEV2: { ...defaultPolicy.targets.SEV2 },
      SEV3: { ...defaultPolicy.targets.SEV3 },
      SEV4: { ...defaultPolicy.targets.SEV4 },
    },
    canEdit: actor.role === ROLES.ORG_ADMIN,
  };
}

export function mockUpdateSlaConfigurationSettings(
  payload: UpdateSLAConfigurationPayload,
  actor: SettingsActorContext
): SLAConfigurationSettings {
  const targetOrgId = assertCanEditOrgSection(actor, undefined, false);
  const parsed = slaConfigurationSettingsSchema.safeParse(payload);
  if (!parsed.success) {
    throw new ApiClientError({
      message:
        parsed.error.issues[0]?.message ?? "Invalid SLA configuration settings.",
      statusCode: 422,
      code: "VALIDATION_ERROR",
    });
  }

  const policies = mockListSlaPolicies(
    { pageSize: 50 },
    {
      userId: actor.userId,
      role: actor.role,
      organizationId: actor.organizationId,
      fullName: actor.fullName,
    }
  ).items.filter((p) => p.organizationId === targetOrgId);

  const targetPolicy = policies.find(
    (p) => p.id === parsed.data.defaultPolicyId
  );
  if (!targetPolicy) {
    throw new ApiClientError({
      message: "Selected SLA policy does not belong to your organization.",
      statusCode: 403,
      code: "CROSS_ORG_SLA_POLICY",
    });
  }
  if (targetPolicy.status !== "ACTIVE") {
    throw new ApiClientError({
      message: "Inactive SLA policies cannot be set as the organization default.",
      statusCode: 422,
      code: "INACTIVE_SLA_POLICY",
    });
  }

  mockUpdateSlaPolicy(
    targetPolicy.id,
    {
      name: targetPolicy.name,
      description: targetPolicy.description,
      status: targetPolicy.status,
      isDefault: true,
      applicableSeverities: targetPolicy.applicableSeverities,
      targets: parsed.data.targets,
      businessHours: parsed.data.businessHours,
      applicableProjectIds: targetPolicy.applicableProjectIds,
      escalationPolicyId: targetPolicy.escalationPolicyId,
    },
    {
      userId: actor.userId,
      role: actor.role,
      organizationId: actor.organizationId,
      fullName: actor.fullName,
    }
  );

  return mockGetSlaConfigurationSettings(actor, targetOrgId);
}

export function mockGetFileManagementSettings(
  actor: SettingsActorContext,
  requestedOrgId?: number
): FileManagementSettings {
  const targetOrgId = assertCanViewOrgSection(actor, requestedOrgId);
  const org = mockGetOrganizationById(targetOrgId);
  const cfg = getOrInitFileSettings(targetOrgId, org.name);

  return {
    ...cfg,
    organizationName: org.name,
    canEdit:
      actor.role === ROLES.SUPER_ADMIN || actor.role === ROLES.ORG_ADMIN,
  };
}

export function mockUpdateFileManagementSettings(
  payload: UpdateFileManagementSettingsPayload,
  actor: SettingsActorContext,
  requestedOrgId?: number
): FileManagementSettings {
  const targetOrgId = assertCanEditOrgSection(actor, requestedOrgId, true);
  const normalizedPayload: UpdateFileManagementSettingsPayload = {
    ...payload,
    allowedExtensions: Array.from(
      new Set(
        payload.allowedExtensions.map((ext) =>
          ext.trim().toLowerCase().replace(/^\./, "")
        )
      )
    ),
  };

  const parsed = fileManagementSettingsSchema.safeParse(normalizedPayload);
  if (!parsed.success) {
    throw new ApiClientError({
      message:
        parsed.error.issues[0]?.message ?? "Invalid file management settings.",
      statusCode: 422,
      code: "VALIDATION_ERROR",
    });
  }

  const org = mockGetOrganizationById(targetOrgId);
  const prev = getOrInitFileSettings(targetOrgId, org.name);
  const nowIso = new Date().toISOString();
  const next: Omit<FileManagementSettings, "canEdit"> = {
    organizationId: targetOrgId,
    organizationName: org.name,
    maxUploadSizeBytes: parsed.data.maxUploadSizeBytes,
    allowedExtensions: [...parsed.data.allowedExtensions],
    allowedCategories: [...parsed.data.allowedCategories],
    defaultVisibility: parsed.data.defaultVisibility,
    restrictExternalSharing: parsed.data.restrictExternalSharing,
    isSimulated: true,
    updatedAt: nowIso,
  };

  fileSettingsStore.set(targetOrgId, next);

  recordAuditEvent(
    {
      organizationId: targetOrgId,
      organizationName: org.name,
      action: "UPDATED",
      category: "FILE",
      entityType: "ORGANIZATION",
      entityId: targetOrgId,
      entityDisplayName: `${org.name} File Policy`,
      description: `Updated simulated upload ceiling (${Math.round(
        next.maxUploadSizeBytes / (1024 * 1024)
      )} MB) and allowed file extensions.`,
      severity: "MEDIUM",
      source: "USER_ACTION",
      changes: [
        ...(prev.maxUploadSizeBytes !== next.maxUploadSizeBytes
          ? [
              {
                field: "maxUploadSizeBytes",
                before: prev.maxUploadSizeBytes,
                after: next.maxUploadSizeBytes,
              },
            ]
          : []),
        ...(prev.defaultVisibility !== next.defaultVisibility
          ? [
              {
                field: "defaultVisibility",
                before: prev.defaultVisibility,
                after: next.defaultVisibility,
              },
            ]
          : []),
      ],
      metadata: {
        category: "files",
        extensionCount: next.allowedExtensions.length,
        defaultVisibility: next.defaultVisibility,
      },
    },
    {
      userId: actor.userId,
      role: actor.role,
      organizationId: targetOrgId,
      fullName: actor.fullName ?? "Workspace Administrator",
    }
  );

  return mockGetFileManagementSettings(actor, targetOrgId);
}

export function mockGetSystemPreferences(
  actor: SettingsActorContext
): SystemPreferences {
  assertSuperAdmin(actor);
  return {
    ...systemPreferencesStore,
    availableModules: systemPreferencesStore.availableModules.map((m) => ({
      ...m,
    })),
    featureIndicators: systemPreferencesStore.featureIndicators.map((f) => ({
      ...f,
    })),
  };
}

export function mockUpdateSystemPreferences(
  payload: UpdateSystemPreferencesPayload,
  actor: SettingsActorContext
): SystemPreferences {
  assertSuperAdmin(actor);
  const parsed = systemPreferencesSchema.safeParse(payload);
  if (!parsed.success) {
    throw new ApiClientError({
      message:
        parsed.error.issues[0]?.message ?? "Invalid system preferences.",
      statusCode: 422,
      code: "VALIDATION_ERROR",
    });
  }

  const prev = systemPreferencesStore;
  const nowIso = new Date().toISOString();
  systemPreferencesStore = {
    ...prev,
    maintenanceModePlanned: parsed.data.maintenanceModePlanned,
    maintenanceBannerMessage: parsed.data.maintenanceBannerMessage,
    defaultTimezone: parsed.data.defaultTimezone,
    defaultLanguage: parsed.data.defaultLanguage,
    updatedAt: nowIso,
  };

  recordAuditEvent(
    {
      organizationId: null,
      organizationName: "Platform",
      action: "CONFIGURATION_CHANGED",
      category: "SYSTEM",
      entityType: "SYSTEM",
      entityId: "system-preferences",
      entityDisplayName: "CloudFlow Platform Preferences",
      description: "Updated platform-level default locale and planned maintenance notice.",
      severity: "MEDIUM",
      source: "USER_ACTION",
      changes: [
        ...(prev.defaultTimezone !== systemPreferencesStore.defaultTimezone
          ? [
              {
                field: "defaultTimezone",
                before: prev.defaultTimezone,
                after: systemPreferencesStore.defaultTimezone,
              },
            ]
          : []),
        ...(prev.maintenanceModePlanned !==
        systemPreferencesStore.maintenanceModePlanned
          ? [
              {
                field: "maintenanceModePlanned",
                before: prev.maintenanceModePlanned,
                after: systemPreferencesStore.maintenanceModePlanned,
              },
            ]
          : []),
      ],
      metadata: { category: "system", environmentMode: "mock" },
    },
    {
      userId: actor.userId,
      role: actor.role,
      organizationId: null,
      fullName: actor.fullName ?? "Platform Super Admin",
    }
  );

  return mockGetSystemPreferences(actor);
}
