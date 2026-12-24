import type { ThemeMode } from "@/types/design";
import type { FileCategory, FileVisibility } from "@/types/file.types";
import type { IncidentSeverity } from "@/types/incident.types";
import type { OrganizationStatus } from "@/types/organization.types";
import type { NotificationPreferences } from "@/types/notification.types";
import type { UserRole } from "@/types/roles";
import type {
  BusinessHoursConfig,
  SlaPolicy,
  SlaTarget,
} from "@/types/sla.types";
import type { Workflow } from "@/types/workflow.types";

export type SettingsCategory =
  | "profile"
  | "organization"
  | "security"
  | "notifications"
  | "workflows"
  | "sla"
  | "files"
  | "system";

export type SettingsLanguage = "en-US" | "en-GB" | "en-IN";

export interface SettingsActorContext {
  userId: number | null;
  role: UserRole | null;
  organizationId: number | null;
  fullName?: string | null;
  email?: string | null;
  organizationName?: string | null;
}

export interface UserProfileSettings {
  userId: number;
  organizationId: number | null;
  organizationName: string | null;
  displayName: string;
  email: string;
  role: UserRole;
  avatarInitials: string;
  avatarColor: string;
  jobTitle: string;
  phoneNumber: string;
  timezone: string;
  language: SettingsLanguage;
  theme: ThemeMode;
  dashboardCompactMode: boolean;
  updatedAt: string;
}

export interface UpdateUserProfilePayload {
  displayName: string;
  avatarColor: string;
  jobTitle: string;
  phoneNumber: string;
  timezone: string;
  language: SettingsLanguage;
  theme: ThemeMode;
  dashboardCompactMode: boolean;
}

export interface OrganizationSettings {
  organizationId: number;
  name: string;
  slug: string;
  description: string;
  contactEmail: string;
  contactPhone: string;
  website: string;
  defaultTimezone: string;
  defaultLanguage: SettingsLanguage;
  logoText: string;
  logoColor: string;
  status: OrganizationStatus;
  canEdit: boolean;
  updatedAt: string;
}

export interface UpdateOrganizationSettingsPayload {
  name: string;
  description: string;
  contactEmail: string;
  contactPhone: string;
  website: string;
  defaultTimezone: string;
  defaultLanguage: SettingsLanguage;
  logoText: string;
  logoColor: string;
}

export interface SecuritySettings {
  userId: number;
  authStatus: "AUTHENTICATED" | "UNAUTHENTICATED";
  mfaEnabled: false;
  mfaStatusNote: string;
  passwordChangeAvailable: false;
  passwordChangeNote: string;
  sessionTimeoutMinutes: number;
  requireReauthForSensitiveActions: boolean;
  loginAlertsEnabled: boolean;
  sessionStoragePolicy: string;
  updatedAt: string;
}

export interface UpdateSecurityPreferencesPayload {
  sessionTimeoutMinutes: number;
  requireReauthForSensitiveActions: boolean;
  loginAlertsEnabled: boolean;
}

export type NotificationSettings = NotificationPreferences;

export interface WorkflowDefaultSettings {
  organizationId: number;
  organizationName: string;
  defaultWorkflowId: number | null;
  workflows: Workflow[];
  canEdit: boolean;
}

export interface UpdateWorkflowDefaultPayload {
  workflowId: number;
}

export interface SLAConfigurationSettings {
  organizationId: number;
  organizationName: string;
  defaultPolicyId: number | null;
  defaultPolicyName: string | null;
  policies: SlaPolicy[];
  businessHours: BusinessHoursConfig;
  targets: Record<IncidentSeverity, SlaTarget>;
  canEdit: boolean;
}

export interface UpdateSLAConfigurationPayload {
  defaultPolicyId: number;
  businessHours: BusinessHoursConfig;
  targets: Record<IncidentSeverity, SlaTarget>;
}

export interface FileManagementSettings {
  organizationId: number;
  organizationName: string;
  maxUploadSizeBytes: number;
  allowedExtensions: string[];
  allowedCategories: FileCategory[];
  defaultVisibility: FileVisibility;
  restrictExternalSharing: boolean;
  isSimulated: true;
  canEdit: boolean;
  updatedAt: string;
}

export interface UpdateFileManagementSettingsPayload {
  maxUploadSizeBytes: number;
  allowedExtensions: string[];
  allowedCategories: FileCategory[];
  defaultVisibility: FileVisibility;
  restrictExternalSharing: boolean;
}

export interface SystemModuleAvailability {
  id: string;
  label: string;
  status: "ACTIVE" | "MOCK_ONLY" | "PLANNED";
}

export interface SystemFeatureIndicator {
  key: string;
  label: string;
  enabled: boolean;
  note: string;
}

export interface SystemPreferences {
  appName: string;
  appVersion: string;
  environmentMode: "mock";
  maintenanceModePlanned: boolean;
  maintenanceBannerMessage: string;
  defaultTimezone: string;
  defaultLanguage: SettingsLanguage;
  availableModules: SystemModuleAvailability[];
  featureIndicators: SystemFeatureIndicator[];
  updatedAt: string;
}

export interface UpdateSystemPreferencesPayload {
  maintenanceModePlanned: boolean;
  maintenanceBannerMessage: string;
  defaultTimezone: string;
  defaultLanguage: SettingsLanguage;
}

export type SettingsUpdatePayload =
  | { category: "profile"; data: UpdateUserProfilePayload }
  | {
      category: "organization";
      organizationId?: number;
      data: UpdateOrganizationSettingsPayload;
    }
  | { category: "security"; data: UpdateSecurityPreferencesPayload }
  | {
      category: "workflows";
      organizationId?: number;
      data: UpdateWorkflowDefaultPayload;
    }
  | {
      category: "sla";
      organizationId?: number;
      data: UpdateSLAConfigurationPayload;
    }
  | {
      category: "files";
      organizationId?: number;
      data: UpdateFileManagementSettingsPayload;
    }
  | { category: "system"; data: UpdateSystemPreferencesPayload };

export interface SettingsAuditMetadata {
  category: SettingsCategory;
  targetOrganizationId?: number | null;
  changedFields: string[];
}

export const SETTINGS_LANGUAGE_OPTIONS: Array<{
  value: SettingsLanguage;
  label: string;
}> = [
  { value: "en-US", label: "English (US)" },
  { value: "en-GB", label: "English (UK)" },
  { value: "en-IN", label: "English (India)" },
];

export const COMMON_TIMEZONE_OPTIONS = [
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Kolkata",
  "Asia/Singapore",
  "Asia/Tokyo",
] as const;

export const UNSUPPORTED_EXECUTABLE_EXTENSIONS = [
  "exe",
  "bat",
  "cmd",
  "sh",
  "msi",
  "dll",
  "ps1",
  "vbs",
  "scr",
] as const;
