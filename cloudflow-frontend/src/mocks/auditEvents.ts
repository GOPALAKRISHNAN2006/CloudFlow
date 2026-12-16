import { ApiClientError } from "@/api/client";
import { isValidCategoryAction } from "@/schemas/audit.schema";
import type {
  AuditActorContext,
  AuditChange,
  AuditLog,
  AuditMetadata,
  RecordAuditEventPayload,
} from "@/types/audit.types";
import { ROLES } from "@/types/roles";
import { toUtcDateString } from "@/utils/analyticsDates";

export interface SimulatedAuditEvent {
  type: "AUDIT_RECORDED";
  auditId: string;
  organizationId: number | null;
  category: AuditLog["category"];
  timestamp: string;
}

type AuditEventListener = (event: SimulatedAuditEvent) => void;

const auditListeners = new Set<AuditEventListener>();
const recordedDedupeKeys = new Map<string, string>();

const SENSITIVE_KEY_PATTERN =
  /password|passwd|secret|token|cookie|authorization|auth_header|api_key|apikey|private_key|credential|storageRef|localPreviewUrl|fileContent|base64/i;

function sanitizePrimitive(
  value: unknown
): string | number | boolean | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "boolean" || typeof value === "number") {
    return Number.isFinite(value as number) || typeof value === "boolean"
      ? value
      : null;
  }
  const str = String(value).trim();
  // Redact JWTs or Bearer strings if accidentally passed inside scalar metadata
  if (/^Bearer\s+/i.test(str) || /^eyJ[A-Za-z0-9_-]+\./.test(str)) {
    return "[REDACTED]";
  }
  return str.slice(0, 240);
}

export function sanitizeAuditMetadata(
  raw?: Record<string, unknown>
): AuditMetadata {
  if (!raw) return {};
  const result: AuditMetadata = {};
  for (const [key, val] of Object.entries(raw)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      result[key] = "[REDACTED]";
      continue;
    }
    if (Array.isArray(val) || (val && typeof val === "object")) {
      result[key] = "[OBJECT]";
      continue;
    }
    result[key] = sanitizePrimitive(val);
  }
  return result;
}

export function sanitizeAuditChanges(changes?: AuditChange[]): AuditChange[] {
  if (!changes || changes.length === 0) return [];
  return changes.map((c) => {
    if (SENSITIVE_KEY_PATTERN.test(c.field)) {
      return {
        field: c.field,
        before: "[REDACTED]",
        after: "[REDACTED]",
      };
    }
    return {
      field: c.field,
      before: sanitizePrimitive(c.before),
      after: sanitizePrimitive(c.after),
    };
  });
}

function getTodayIsoAt(hourUtc: string): string {
  return `${toUtcDateString(new Date())}T${hourUtc}:00Z`;
}

const SEED_AUDIT_LOGS: AuditLog[] = [
  {
    id: "aud-1001",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    actor: { userId: 1, displayName: "Aarav Mehta", role: ROLES.ORG_ADMIN },
    action: "LOGIN",
    category: "AUTHENTICATION",
    entityType: "AUTH_SESSION",
    entityId: "sess-aarav-01",
    entityDisplayName: "Aarav Mehta Session",
    description: "Organization Admin signed in to Acme Cloud Corp workspace.",
    timestamp: getTodayIsoAt("07:15"),
    severity: "INFO",
    source: "USER_ACTION",
    changes: [],
    correlationId: "req-91a01",
    metadata: { authMethod: "password", mfaStatus: "verified" },
    isMock: true,
  },
  {
    id: "aud-1002",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    actor: { userId: null, displayName: "Unverified Login Attempt", role: "ANONYMOUS" },
    action: "LOGIN_FAILED",
    category: "AUTHENTICATION",
    entityType: "AUTH_SESSION",
    entityId: "auth-attempt-409",
    entityDisplayName: "Failed Sign-In (priya.nair@acmecloud.io)",
    description: "Failed login attempt rejected due to invalid credentials.",
    timestamp: getTodayIsoAt("07:42"),
    severity: "HIGH",
    source: "SYSTEM",
    changes: [],
    correlationId: "req-91a14",
    metadata: { reason: "INVALID_CREDENTIALS", attemptsInWindow: 3 },
    isMock: true,
  },
  {
    id: "aud-1003",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    actor: { userId: 1, displayName: "Aarav Mehta", role: ROLES.ORG_ADMIN },
    action: "CONFIGURATION_CHANGED",
    category: "ORGANIZATION",
    entityType: "ORGANIZATION",
    entityId: "1",
    entityDisplayName: "Acme Cloud Corp",
    description: "Updated organization description and support contact email.",
    timestamp: getTodayIsoAt("08:10"),
    severity: "MEDIUM",
    source: "USER_ACTION",
    changes: [
      {
        field: "contactEmail",
        before: "support@acmecloud.io",
        after: "ops@acmecloud.io",
      },
    ],
    correlationId: "req-91b02",
    metadata: { section: "organization_settings" },
    isMock: true,
  },
  {
    id: "aud-1004",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    actor: { userId: 1, displayName: "Aarav Mehta", role: ROLES.ORG_ADMIN },
    action: "INVITED",
    category: "USER_MANAGEMENT",
    entityType: "USER",
    entityId: "6",
    entityDisplayName: "Kabir Verma",
    description: "Invited Kabir Verma to Acme Cloud Corp as EMPLOYEE.",
    timestamp: "2026-06-15T16:40:00Z",
    severity: "LOW",
    source: "USER_ACTION",
    changes: [{ field: "invitationStatus", before: null, after: "Pending" }],
    correlationId: "req-89004",
    metadata: { assignedRole: "EMPLOYEE", teamId: 1 },
    isMock: true,
  },
  {
    id: "aud-1005",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    actor: { userId: 1, displayName: "Aarav Mehta", role: ROLES.ORG_ADMIN },
    action: "ROLE_CHANGED",
    category: "USER_MANAGEMENT",
    entityType: "USER",
    entityId: "2",
    entityDisplayName: "Priya Nair",
    description: "Updated workspace role for Priya Nair to MANAGER.",
    timestamp: "2026-06-15T14:20:00Z",
    severity: "HIGH",
    source: "USER_ACTION",
    changes: [{ field: "role", before: "EMPLOYEE", after: "MANAGER" }],
    correlationId: "req-88912",
    metadata: { targetTeam: "Platform Engineering" },
    isMock: true,
  },
  {
    id: "aud-1006",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    actor: { userId: 1, displayName: "Aarav Mehta", role: ROLES.ORG_ADMIN },
    action: "ASSIGNED",
    category: "TEAM_MANAGEMENT",
    entityType: "TEAM",
    entityId: "1",
    entityDisplayName: "Platform Engineering",
    description: "Updated Platform Engineering team membership roster.",
    timestamp: "2026-06-15T13:50:00Z",
    severity: "INFO",
    source: "USER_ACTION",
    changes: [{ field: "memberCount", before: 3, after: 4 }],
    correlationId: "req-88901",
    metadata: { managerName: "Priya Nair" },
    isMock: true,
  },
  {
    id: "aud-1007",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    actor: { userId: 2, displayName: "Priya Nair", role: ROLES.MANAGER },
    action: "CREATED",
    category: "PROJECT",
    entityType: "PROJECT",
    entityId: "1",
    entityDisplayName: "Core API Gateway v3",
    description: "Created project CORE-API (Core API Gateway v3).",
    timestamp: "2026-06-14T09:15:00Z",
    severity: "INFO",
    source: "USER_ACTION",
    changes: [{ field: "status", before: null, after: "ACTIVE" }],
    correlationId: "req-88100",
    metadata: { projectKey: "CORE-API", teamId: 1 },
    isMock: true,
  },
  {
    id: "aud-1008",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    actor: { userId: 3, displayName: "Rohan Kapoor", role: ROLES.MANAGER },
    action: "STATUS_CHANGED",
    category: "PROJECT",
    entityType: "PROJECT",
    entityId: "2",
    entityDisplayName: "Checkout Failover Engine",
    description: "Transitioned project PAY-FAIL status to ACTIVE.",
    timestamp: "2026-06-14T11:30:00Z",
    severity: "LOW",
    source: "USER_ACTION",
    changes: [{ field: "status", before: "PLANNING", after: "ACTIVE" }],
    correlationId: "req-88142",
    metadata: { projectKey: "PAY-FAIL" },
    isMock: true,
  },
  {
    id: "aud-1009",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    actor: { userId: 2, displayName: "Priya Nair", role: ROLES.MANAGER },
    action: "ASSIGNED",
    category: "TASK",
    entityType: "TASK",
    entityId: "1",
    entityDisplayName: "CORE-142 · Rotate RDS IAM authentication policy",
    description: "Assigned task CORE-142 to Riya Sharma.",
    timestamp: "2026-06-14T12:10:00Z",
    severity: "INFO",
    source: "USER_ACTION",
    changes: [
      { field: "assigneeName", before: "Unassigned", after: "Riya Sharma" },
    ],
    correlationId: "req-88160",
    metadata: { projectId: 1, teamId: 1, taskKey: "CORE-142" },
    isMock: true,
  },
  {
    id: "aud-1010",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    actor: { userId: 4, displayName: "Riya Sharma", role: ROLES.EMPLOYEE },
    action: "STATUS_CHANGED",
    category: "TASK",
    entityType: "TASK",
    entityId: "5",
    entityDisplayName: "CORE-118 · Harden ECS Fargate health checks",
    description: "Marked task CORE-118 as DONE after staging soak test.",
    timestamp: "2026-06-13T17:05:00Z",
    severity: "INFO",
    source: "USER_ACTION",
    changes: [{ field: "status", before: "IN_REVIEW", after: "DONE" }],
    correlationId: "req-87900",
    metadata: { projectId: 1, teamId: 1, taskKey: "CORE-118" },
    isMock: true,
  },
  {
    id: "aud-1011",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    actor: { userId: 4, displayName: "Riya Sharma", role: ROLES.EMPLOYEE },
    action: "STATUS_CHANGED",
    category: "TASK",
    entityType: "TASK",
    entityId: "1",
    entityDisplayName: "CORE-142 · Rotate RDS IAM authentication policy",
    description: "Moved task CORE-142 from TODO to IN_PROGRESS.",
    timestamp: "2026-06-13T10:15:00Z",
    severity: "INFO",
    source: "USER_ACTION",
    changes: [{ field: "status", before: "TODO", after: "IN_PROGRESS" }],
    correlationId: "req-87822",
    metadata: { projectId: 1, teamId: 1 },
    isMock: true,
  },
  {
    id: "aud-1012",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    actor: { userId: 1, displayName: "Aarav Mehta", role: ROLES.ORG_ADMIN },
    action: "CONFIGURATION_CHANGED",
    category: "WORKFLOW",
    entityType: "WORKFLOW",
    entityId: "2",
    entityDisplayName: "Strict Production & SRE Flow",
    description: "Updated transition gate requirements on Strict Production & SRE Flow.",
    timestamp: "2026-06-13T09:00:00Z",
    severity: "MEDIUM",
    source: "USER_ACTION",
    changes: [{ field: "version", before: 1, after: 2 }],
    correlationId: "req-87801",
    metadata: { workflowId: 2 },
    isMock: true,
  },
  {
    id: "aud-1013",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    actor: { userId: 3, displayName: "Rohan Kapoor", role: ROLES.MANAGER },
    action: "CREATED",
    category: "INCIDENT",
    entityType: "INCIDENT",
    entityId: "1",
    entityDisplayName: "INC-2026-0001 · Checkout API read-replica lag spike",
    description: "Reported SEV1 critical incident INC-2026-0001 under PAY-FAIL.",
    timestamp: "2026-06-15T08:15:00Z",
    severity: "CRITICAL",
    source: "USER_ACTION",
    changes: [{ field: "status", before: null, after: "OPEN" }],
    correlationId: "req-88801",
    metadata: { projectId: 2, teamId: 2, incidentSeverity: "SEV1" },
    isMock: true,
  },
  {
    id: "aud-1014",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    actor: { userId: 3, displayName: "Rohan Kapoor", role: ROLES.MANAGER },
    action: "UPDATED",
    category: "INCIDENT",
    entityType: "INCIDENT",
    entityId: "2",
    entityDisplayName: "INC-2026-0002 · JWKS token verification latency",
    description: "Escalated incident INC-2026-0002 severity from SEV3 to SEV2.",
    timestamp: "2026-06-14T15:10:00Z",
    severity: "HIGH",
    source: "USER_ACTION",
    changes: [{ field: "severity", before: "SEV3", after: "SEV2" }],
    correlationId: "req-88220",
    metadata: { projectId: 1, teamId: 1 },
    isMock: true,
  },
  {
    id: "aud-1015",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    actor: { userId: null, displayName: "SLA Evaluation Engine", role: "SYSTEM" },
    action: "ESCALATED",
    category: "SLA",
    entityType: "SLA_POLICY",
    entityId: "1",
    entityDisplayName: "INC-2026-0001 · Critical 24x7 SLA",
    description: "Simulated SLA evaluation marked INC-2026-0001 resolution target BREACHED.",
    timestamp: "2026-06-15T12:16:00Z",
    severity: "CRITICAL",
    source: "SYSTEM",
    changes: [
      { field: "overallSlaStatus", before: "AT_RISK", after: "BREACHED" },
    ],
    correlationId: "sla-sim-001",
    metadata: { incidentId: 1, policyId: 1 },
    isMock: true,
  },
  {
    id: "aud-1016",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    actor: { userId: null, displayName: "Escalation Engine (Simulated)", role: "SYSTEM" },
    action: "ESCALATED",
    category: "ESCALATION",
    entityType: "ESCALATION_POLICY",
    entityId: "1",
    entityDisplayName: "Production Critical Escalation Chain",
    description: "Triggered Level 3 escalation on INC-2026-0001 notifying Org Admin.",
    timestamp: "2026-06-15T12:16:05Z",
    severity: "HIGH",
    source: "SYSTEM",
    changes: [{ field: "escalationLevel", before: 2, after: 3 }],
    correlationId: "esc-sim-001",
    metadata: { incidentId: 1, escalationPolicyId: 1 },
    isMock: true,
  },
  {
    id: "aud-1017",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    actor: { userId: 4, displayName: "Riya Sharma", role: ROLES.EMPLOYEE },
    action: "UPLOADED",
    category: "FILE",
    entityType: "FILE",
    entityId: "1",
    entityDisplayName: "API Gateway v3 Security Architecture.pdf",
    description: "Uploaded file metadata for CORE-API architecture blueprint.",
    timestamp: "2026-06-12T10:40:00Z",
    severity: "INFO",
    source: "USER_ACTION",
    changes: [],
    correlationId: "req-87200",
    metadata: { projectId: 1, category: "DOCUMENT", visibility: "ORGANIZATION" },
    isMock: true,
  },
  {
    id: "aud-1018",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    actor: { userId: 2, displayName: "Priya Nair", role: ROLES.MANAGER },
    action: "UPDATED",
    category: "FILE",
    entityType: "FILE",
    entityId: "2",
    entityDisplayName: "IAM Token Rotation Runbook.md",
    description: "Updated file visibility from PRIVATE to TEAM.",
    timestamp: "2026-06-12T15:18:00Z",
    severity: "LOW",
    source: "USER_ACTION",
    changes: [{ field: "visibility", before: "PRIVATE", after: "TEAM" }],
    correlationId: "req-87245",
    metadata: { projectId: 1, teamId: 1 },
    isMock: true,
  },
  {
    id: "aud-1019",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    actor: { userId: 4, displayName: "Riya Sharma", role: ROLES.EMPLOYEE },
    action: "CONFIGURATION_CHANGED",
    category: "NOTIFICATION",
    entityType: "NOTIFICATION_PREFERENCES",
    entityId: "4",
    entityDisplayName: "Riya Sharma Notification Preferences",
    description: "Enabled high-priority alert filtering for SLA & Escalation notifications.",
    timestamp: "2026-06-11T16:00:00Z",
    severity: "INFO",
    source: "USER_ACTION",
    changes: [{ field: "highPriorityOnly", before: false, after: true }],
    correlationId: "req-86510",
    metadata: { userId: 4 },
    isMock: true,
  },
  {
    id: "aud-1020",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    actor: { userId: 2, displayName: "Priya Nair", role: ROLES.MANAGER },
    action: "STATUS_CHANGED",
    category: "INCIDENT",
    entityType: "INCIDENT",
    entityId: "5",
    entityDisplayName: "INC-2026-0005 · RDS connection pool exhaustion",
    description: "Resolved incident INC-2026-0005 after warm-up pool tuning.",
    timestamp: "2026-06-12T13:20:00Z",
    severity: "MEDIUM",
    source: "USER_ACTION",
    changes: [{ field: "status", before: "MITIGATED", after: "RESOLVED" }],
    correlationId: "req-87300",
    metadata: { projectId: 1, teamId: 1 },
    isMock: true,
  },
  {
    id: "aud-1021",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    actor: { userId: 1, displayName: "Aarav Mehta", role: ROLES.ORG_ADMIN },
    action: "CREATED",
    category: "SLA",
    entityType: "SLA_POLICY",
    entityId: "2",
    entityDisplayName: "Standard Business Hours SLA",
    description: "Created Standard Business Hours SLA policy for Acme Cloud Corp.",
    timestamp: "2026-06-10T11:00:00Z",
    severity: "LOW",
    source: "USER_ACTION",
    changes: [{ field: "status", before: null, after: "ACTIVE" }],
    correlationId: "req-86100",
    metadata: { isDefault: true },
    isMock: true,
  },
  {
    id: "aud-1022",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    actor: { userId: 1, displayName: "Aarav Mehta", role: ROLES.ORG_ADMIN },
    action: "LOGOUT",
    category: "AUTHENTICATION",
    entityType: "AUTH_SESSION",
    entityId: "sess-aarav-00",
    entityDisplayName: "Aarav Mehta Session",
    description: "User signed out and cleared active session token.",
    timestamp: "2026-06-14T19:45:00Z",
    severity: "INFO",
    source: "USER_ACTION",
    changes: [],
    correlationId: "req-88400",
    metadata: {},
    isMock: true,
  },
  {
    id: "aud-1023",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    actor: { userId: 5, displayName: "Devika Iyer", role: ROLES.EMPLOYEE },
    action: "LOGIN",
    category: "AUTHENTICATION",
    entityType: "AUTH_SESSION",
    entityId: "sess-devika-01",
    entityDisplayName: "Devika Iyer Session",
    description: "Employee Devika Iyer signed in from Checkout SRE team.",
    timestamp: "2026-06-14T08:05:00Z",
    severity: "INFO",
    source: "USER_ACTION",
    changes: [],
    correlationId: "req-88050",
    metadata: { teamId: 2 },
    isMock: true,
  },
  {
    id: "aud-1024",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    actor: { userId: 3, displayName: "Rohan Kapoor", role: ROLES.MANAGER },
    action: "ASSIGNED",
    category: "INCIDENT",
    entityType: "INCIDENT",
    entityId: "1",
    entityDisplayName: "INC-2026-0001 · Checkout API read-replica lag spike",
    description: "Assigned INC-2026-0001 responder ownership to Rohan Kapoor.",
    timestamp: "2026-06-15T08:23:00Z",
    severity: "HIGH",
    source: "USER_ACTION",
    changes: [
      { field: "assigneeName", before: "Unassigned", after: "Rohan Kapoor" },
    ],
    correlationId: "req-88810",
    metadata: { projectId: 2, teamId: 2 },
    isMock: true,
  },
  {
    id: "aud-1025",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    actor: { userId: 4, displayName: "Riya Sharma", role: ROLES.EMPLOYEE },
    action: "UPDATED",
    category: "TASK",
    entityType: "TASK",
    entityId: "1",
    entityDisplayName: "CORE-142 · Rotate RDS IAM authentication policy",
    description: "Completed subtask 'Generate IAM RDS policy JSON' on CORE-142.",
    timestamp: "2026-06-11T14:25:00Z",
    severity: "INFO",
    source: "USER_ACTION",
    changes: [],
    correlationId: "req-86401",
    metadata: { projectId: 1, teamId: 1 },
    isMock: true,
  },
  // Organization 2: Northstar Systems
  {
    id: "aud-2001",
    organizationId: 2,
    organizationName: "Northstar Systems",
    actor: { userId: 7, displayName: "Elena Vance", role: ROLES.ORG_ADMIN },
    action: "LOGIN",
    category: "AUTHENTICATION",
    entityType: "AUTH_SESSION",
    entityId: "sess-elena-01",
    entityDisplayName: "Elena Vance Session",
    description: "Northstar Organization Admin signed in to workspace.",
    timestamp: getTodayIsoAt("06:50"),
    severity: "INFO",
    source: "USER_ACTION",
    changes: [],
    correlationId: "req-ns-101",
    metadata: { organizationSlug: "northstar-systems" },
    isMock: true,
  },
  {
    id: "aud-2002",
    organizationId: 2,
    organizationName: "Northstar Systems",
    actor: { userId: 7, displayName: "Elena Vance", role: ROLES.ORG_ADMIN },
    action: "CREATED",
    category: "PROJECT",
    entityType: "PROJECT",
    entityId: "7",
    entityDisplayName: "Edge Telemetry Collector",
    description: "Created project NS-TELEM for regional metrics ingestion.",
    timestamp: "2026-06-14T10:00:00Z",
    severity: "INFO",
    source: "USER_ACTION",
    changes: [{ field: "status", before: null, after: "ACTIVE" }],
    correlationId: "req-ns-080",
    metadata: { projectKey: "NS-TELEM", teamId: 4 },
    isMock: true,
  },
  {
    id: "aud-2003",
    organizationId: 2,
    organizationName: "Northstar Systems",
    actor: { userId: 8, displayName: "Marcus Cole", role: ROLES.MANAGER },
    action: "CREATED",
    category: "INCIDENT",
    entityType: "INCIDENT",
    entityId: "10",
    entityDisplayName: "INC-2026-0010 · PagerDuty SQS FIFO deduplication drop",
    description: "Logged SEV2 incident INC-2026-0010 under NS-ALERT.",
    timestamp: "2026-06-15T11:00:00Z",
    severity: "HIGH",
    source: "USER_ACTION",
    changes: [{ field: "status", before: null, after: "OPEN" }],
    correlationId: "req-ns-092",
    metadata: { projectId: 8, teamId: 4, incidentSeverity: "SEV2" },
    isMock: true,
  },
  {
    id: "aud-2004",
    organizationId: 2,
    organizationName: "Northstar Systems",
    actor: { userId: 7, displayName: "Elena Vance", role: ROLES.ORG_ADMIN },
    action: "STATUS_CHANGED",
    category: "INCIDENT",
    entityType: "INCIDENT",
    entityId: "11",
    entityDisplayName: "INC-2026-0011 · TLS certificate renewal drift",
    description: "Closed incident INC-2026-0011 after ACM DNS verification.",
    timestamp: "2026-06-06T09:00:00Z",
    severity: "LOW",
    source: "USER_ACTION",
    changes: [{ field: "status", before: "RESOLVED", after: "CLOSED" }],
    correlationId: "req-ns-032",
    metadata: { projectId: 7, teamId: 4 },
    isMock: true,
  },
  {
    id: "aud-2005",
    organizationId: 2,
    organizationName: "Northstar Systems",
    actor: { userId: 7, displayName: "Elena Vance", role: ROLES.ORG_ADMIN },
    action: "CONFIGURATION_CHANGED",
    category: "SLA",
    entityType: "SLA_POLICY",
    entityId: "4",
    entityDisplayName: "Northstar Telemetry 24x7 SLA",
    description: "Updated SEV1/SEV2 resolution thresholds on Northstar Telemetry SLA.",
    timestamp: "2026-06-12T12:15:00Z",
    severity: "MEDIUM",
    source: "USER_ACTION",
    changes: [{ field: "sev2ResolutionMinutes", before: 360, after: 480 }],
    correlationId: "req-ns-065",
    metadata: { slaPolicyId: 4 },
    isMock: true,
  },
  {
    id: "aud-2006",
    organizationId: 2,
    organizationName: "Northstar Systems",
    actor: { userId: 8, displayName: "Marcus Cole", role: ROLES.MANAGER },
    action: "UPLOADED",
    category: "FILE",
    entityType: "FILE",
    entityId: "18",
    entityDisplayName: "SQS Deduplication Throughput Profile.csv",
    description: "Attached telemetry benchmark spreadsheet to NS-ALERT.",
    timestamp: "2026-06-13T16:20:00Z",
    severity: "INFO",
    source: "USER_ACTION",
    changes: [],
    correlationId: "req-ns-071",
    metadata: { projectId: 8, category: "SPREADSHEET" },
    isMock: true,
  },
  {
    id: "aud-2007",
    organizationId: 2,
    organizationName: "Northstar Systems",
    actor: { userId: 7, displayName: "Elena Vance", role: ROLES.ORG_ADMIN },
    action: "CREATED",
    category: "TEAM_MANAGEMENT",
    entityType: "TEAM",
    entityId: "4",
    entityDisplayName: "Core Telemetry",
    description: "Established Core Telemetry team led by Marcus Cole.",
    timestamp: "2026-06-05T10:30:00Z",
    severity: "INFO",
    source: "USER_ACTION",
    changes: [],
    correlationId: "req-ns-012",
    metadata: { managerId: 8 },
    isMock: true,
  },
  {
    id: "aud-2008",
    organizationId: null,
    organizationName: "Platform",
    actor: { userId: null, displayName: "CloudFlow Platform Scheduler", role: "SYSTEM" },
    action: "CONFIGURATION_CHANGED",
    category: "SYSTEM",
    entityType: "SYSTEM",
    entityId: "platform-retention",
    entityDisplayName: "Platform Audit Retention Policy (Mock)",
    description: "Verified simulated multi-tenant audit partitioning check.",
    timestamp: "2026-06-15T00:05:00Z",
    severity: "INFO",
    source: "SYSTEM",
    changes: [],
    correlationId: "sys-001",
    metadata: { environment: "mock" },
    isMock: true,
  },
];

function cloneAuditLog(log: AuditLog): AuditLog {
  return {
    ...log,
    actor: { ...log.actor },
    changes: log.changes.map((c) => ({ ...c })),
    metadata: { ...log.metadata },
  };
}

let auditStore: AuditLog[] = SEED_AUDIT_LOGS.map(cloneAuditLog);
let nextAuditNumericId = 3001;

export function resetAuditMocks(): void {
  auditStore = SEED_AUDIT_LOGS.map(cloneAuditLog);
  recordedDedupeKeys.clear();
  nextAuditNumericId = 3001;
}

export function getMockAuditLogsSnapshot(): AuditLog[] {
  return auditStore.map(cloneAuditLog);
}

export function subscribeAuditUpdates(
  listener: AuditEventListener
): () => void {
  auditListeners.add(listener);
  return () => {
    auditListeners.delete(listener);
  };
}

export function getActiveAuditListenerCount(): number {
  return auditListeners.size;
}

function emitAuditEvent(event: SimulatedAuditEvent): void {
  auditListeners.forEach((listener) => {
    try {
      listener(event);
    } catch {
      // Ignore individual subscriber failures
    }
  });
}

/**
 * Centralized audit event recording helper used strictly by mock service operations.
 * Not intended for direct user-authored fabrication forms.
 */
export function recordAuditEvent(
  payload: RecordAuditEventPayload,
  actorContext: AuditActorContext
): AuditLog {
  if (!isValidCategoryAction(payload.category, payload.action)) {
    throw new ApiClientError({
      message: `Invalid audit action ${payload.action} for category ${payload.category}.`,
      statusCode: 422,
      code: "INVALID_AUDIT_ACTION",
    });
  }

  if (payload.dedupeKey && recordedDedupeKeys.has(payload.dedupeKey)) {
    const existingId = recordedDedupeKeys.get(payload.dedupeKey);
    const existing = auditStore.find((entry) => entry.id === existingId);
    if (existing) {
      return cloneAuditLog(existing);
    }
  }

  const source = payload.source ?? "USER_ACTION";

  // Enforce tenant scoping: non-SUPER_ADMIN / non-SYSTEM actors cannot forge events for another org.
  let resolvedOrgId: number | null = actorContext.organizationId;
  if (actorContext.role === ROLES.SUPER_ADMIN || source === "SYSTEM") {
    resolvedOrgId =
      payload.organizationId !== undefined
        ? payload.organizationId
        : actorContext.organizationId;
  } else if (
    payload.organizationId !== undefined &&
    payload.organizationId !== null &&
    actorContext.organizationId !== null &&
    payload.organizationId !== actorContext.organizationId
  ) {
    throw new ApiClientError({
      message: "Cross-organization audit event recording is forbidden.",
      statusCode: 403,
      code: "CROSS_TENANT_AUDIT_FORBIDDEN",
    });
  } else if (resolvedOrgId === null && payload.organizationId !== undefined) {
    resolvedOrgId = payload.organizationId;
  }

  const orgName =
    payload.organizationName ??
    (resolvedOrgId === 1
      ? "Acme Cloud Corp"
      : resolvedOrgId === 2
        ? "Northstar Systems"
        : resolvedOrgId === null
          ? "Platform"
          : `Organization #${resolvedOrgId}`);

  const actor: AuditLog["actor"] =
    source === "SYSTEM" && actorContext.userId === null
      ? {
          userId: null,
          displayName: payload.systemActorName ?? "CloudFlow System",
          role:
            payload.action === "LOGIN_FAILED" ? "ANONYMOUS" : "SYSTEM",
        }
      : {
          userId: actorContext.userId,
          displayName:
            actorContext.fullName?.trim() ||
            payload.systemActorName ||
            (actorContext.role ? `${actorContext.role} Actor` : "Workspace User"),
          role: actorContext.role ?? "ANONYMOUS",
        };

  const id = `aud-${nextAuditNumericId++}`;
  const timestamp = payload.timestamp ?? new Date().toISOString();

  const record: AuditLog = {
    id,
    organizationId: resolvedOrgId,
    organizationName: orgName,
    actor,
    action: payload.action,
    category: payload.category,
    entityType: payload.entityType,
    entityId: String(payload.entityId),
    entityDisplayName: payload.entityDisplayName.trim(),
    description: payload.description.trim(),
    timestamp,
    severity: payload.severity ?? "INFO",
    source,
    changes: sanitizeAuditChanges(payload.changes),
    correlationId: payload.correlationId,
    metadata: sanitizeAuditMetadata(payload.metadata),
    isMock: true,
  };

  auditStore = [record, ...auditStore];

  if (payload.dedupeKey) {
    recordedDedupeKeys.set(payload.dedupeKey, record.id);
  }

  emitAuditEvent({
    type: "AUDIT_RECORDED",
    auditId: record.id,
    organizationId: record.organizationId,
    category: record.category,
    timestamp: record.timestamp,
  });

  return cloneAuditLog(record);
}
