import { ApiClientError } from "@/api/client";
import { recordAuditEvent } from "@/mocks/auditEvents";
import { canViewIncident, getMockIncidentsSnapshot } from "@/mocks/incidentMock";
import {
  canEditProject,
  canViewProject,
  getMockProjectsSnapshot,
} from "@/mocks/projectMock";
import { canViewTask, getMockTasksSnapshot } from "@/mocks/taskMock";
import { getMockTeamsSnapshot } from "@/mocks/teamMock";
import { getMockUsersSnapshot } from "@/mocks/userMock";
import type {
  FileActorContext,
  FileCategory,
  FileEntityType,
  FileListParams,
  FileMetrics,
  FilePermissions,
  FileUpdatePayload,
  FileUploadPayload,
  FileVisibility,
  ManagedFile,
} from "@/types/file.types";
import type { PaginatedResult } from "@/types/organization.types";
import { ROLES } from "@/types/roles";

const ALL_CATEGORIES: FileCategory[] = [
  "DOCUMENT",
  "IMAGE",
  "SPREADSHEET",
  "PRESENTATION",
  "ARCHIVE",
  "OTHER",
];

const SEED_FILES: ManagedFile[] = [
  {
    id: "file-1",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    uploadedByUserId: 2,
    uploadedByName: "Priya Nair",
    uploadedByEmail: "priya.nair@acmecloud.io",
    originalFilename: "core-api-gateway-architecture-v3.pdf",
    displayName: "Core API Gateway v3 Architecture Spec",
    mimeType: "application/pdf",
    extension: "pdf",
    sizeBytes: 2450120,
    category: "DOCUMENT",
    description:
      "Reviewed routing topology, rate-limiting tiers, and ALB edge failover spec for CORE-API.",
    visibility: "PROJECT",
    relatedEntityType: "PROJECT",
    relatedEntityId: 1,
    relatedEntityKey: "CORE-API",
    relatedEntityLabel: "Core API Gateway v3",
    uploadedAt: "2026-06-10T09:15:00Z",
    updatedAt: "2026-06-12T14:20:00Z",
    mockStorageRef: "mock://org-1/projects/1/core-api-gateway-architecture-v3.pdf",
    status: "ACTIVE",
    isPreviewAvailable: false,
  },
  {
    id: "file-2",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    uploadedByUserId: 4,
    uploadedByName: "Riya Sharma",
    uploadedByEmail: "riya.sharma@acmecloud.io",
    originalFilename: "rds-iam-rotation-sequence.png",
    displayName: "RDS IAM Token Rotation Sequence Diagram",
    mimeType: "image/png",
    extension: "png",
    sizeBytes: 842560,
    category: "IMAGE",
    description:
      "Diagram capturing short-lived credential refresh flow for CORE-142.",
    visibility: "PROJECT",
    relatedEntityType: "TASK",
    relatedEntityId: 1,
    relatedEntityKey: "CORE-142",
    relatedEntityLabel: "Rotate RDS IAM authentication policy",
    uploadedAt: "2026-06-11T11:30:00Z",
    updatedAt: "2026-06-11T11:30:00Z",
    mockStorageRef: "mock://org-1/tasks/1/rds-iam-rotation-sequence.png",
    status: "ACTIVE",
    isPreviewAvailable: false,
  },
  {
    id: "file-3",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    uploadedByUserId: 3,
    uploadedByName: "Rohan Kapoor",
    uploadedByEmail: "rohan.kapoor@acmecloud.io",
    originalFilename: "rds-replica-lag-trace.json",
    displayName: "RDS Read-Replica Lag Trace Snapshot",
    mimeType: "application/json",
    extension: "json",
    sizeBytes: 42180,
    category: "OTHER",
    description:
      "Telemetry trace captured during Checkout API read-replica latency spike (INC-2026-0001).",
    visibility: "PROJECT",
    relatedEntityType: "INCIDENT",
    relatedEntityId: 1,
    relatedEntityKey: "INC-2026-0001",
    relatedEntityLabel: "Checkout API read-replica lag spike",
    uploadedAt: "2026-06-15T08:30:00Z",
    updatedAt: "2026-06-15T08:30:00Z",
    mockStorageRef: "mock://org-1/incidents/1/rds-replica-lag-trace.json",
    status: "ACTIVE",
    isPreviewAvailable: false,
  },
  {
    id: "file-4",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    uploadedByUserId: 1,
    uploadedByName: "Aarav Mehta",
    uploadedByEmail: "aarav.mehta@acmecloud.io",
    originalFilename: "acme-q3-sla-targets-matrix.xlsx",
    displayName: "Acme Cloud Q3 SLA Targets Matrix",
    mimeType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    extension: "xlsx",
    sizeBytes: 318400,
    category: "SPREADSHEET",
    description:
      "Approved severity-to-target SLA breakdown shared across Acme Cloud Corp.",
    visibility: "ORGANIZATION",
    relatedEntityType: "NONE",
    relatedEntityId: null,
    relatedEntityKey: null,
    relatedEntityLabel: null,
    uploadedAt: "2026-06-05T10:00:00Z",
    updatedAt: "2026-06-05T10:00:00Z",
    mockStorageRef: "mock://org-1/library/acme-q3-sla-targets-matrix.xlsx",
    status: "ACTIVE",
    isPreviewAvailable: false,
  },
  {
    id: "file-5",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    uploadedByUserId: 1,
    uploadedByName: "Aarav Mehta",
    uploadedByEmail: "aarav.mehta@acmecloud.io",
    originalFilename: "q2-operational-review-deck.pptx",
    displayName: "Q2 Incident & Uptime Executive Deck",
    mimeType:
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    extension: "pptx",
    sizeBytes: 5124000,
    category: "PRESENTATION",
    description: "Quarterly reliability review slides for leadership briefing.",
    visibility: "ORGANIZATION",
    relatedEntityType: "NONE",
    relatedEntityId: null,
    relatedEntityKey: null,
    relatedEntityLabel: null,
    uploadedAt: "2026-06-08T15:45:00Z",
    updatedAt: "2026-06-08T15:45:00Z",
    mockStorageRef: "mock://org-1/library/q2-operational-review-deck.pptx",
    status: "ACTIVE",
    isPreviewAvailable: false,
  },
  {
    id: "file-6",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    uploadedByUserId: 1,
    uploadedByName: "Aarav Mehta",
    uploadedByEmail: "aarav.mehta@acmecloud.io",
    originalFilename: "soc2-fy25-evidence-bundle.zip",
    displayName: "SOC2 FY25 Compliance Evidence Bundle",
    mimeType: "application/zip",
    extension: "zip",
    sizeBytes: 8912300,
    category: "ARCHIVE",
    description:
      "Archived RBAC and audit trail export bundle linked to SOC2-ARC.",
    visibility: "PROJECT",
    relatedEntityType: "PROJECT",
    relatedEntityId: 6,
    relatedEntityKey: "SOC2-ARC",
    relatedEntityLabel: "Compliance Evidence Archive",
    uploadedAt: "2026-05-28T13:10:00Z",
    updatedAt: "2026-05-28T13:10:00Z",
    mockStorageRef: "mock://org-1/projects/6/soc2-fy25-evidence-bundle.zip",
    status: "ACTIVE",
    isPreviewAvailable: false,
  },
  {
    id: "file-7",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    uploadedByUserId: 5,
    uploadedByName: "Sneha Verma",
    uploadedByEmail: "sneha.verma@acmecloud.io",
    originalFilename: "dlq-replay-runbook.md",
    displayName: "SQS DLQ Safe Replay Runbook",
    mimeType: "text/markdown",
    extension: "md",
    sizeBytes: 18400,
    category: "DOCUMENT",
    description:
      "Step-by-step webhook DLQ replay and idempotency verification instructions for PAY-087.",
    visibility: "PROJECT",
    relatedEntityType: "TASK",
    relatedEntityId: 3,
    relatedEntityKey: "PAY-087",
    relatedEntityLabel: "Dead-letter queue replay worker hardening",
    uploadedAt: "2026-06-14T09:40:00Z",
    updatedAt: "2026-06-14T09:40:00Z",
    mockStorageRef: "mock://org-1/tasks/3/dlq-replay-runbook.md",
    status: "ACTIVE",
    isPreviewAvailable: false,
  },
  {
    id: "file-8",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    uploadedByUserId: 4,
    uploadedByName: "Riya Sharma",
    uploadedByEmail: "riya.sharma@acmecloud.io",
    originalFilename: "eu-cluster-jwt-p99-graph.png",
    displayName: "EU Cluster JWT Verification p99 Latency Graph",
    mimeType: "image/png",
    extension: "png",
    sizeBytes: 615400,
    category: "IMAGE",
    description:
      "CloudWatch p99 latency screenshot before and after JWKS TTL rollback (INC-2026-0002).",
    visibility: "PROJECT",
    relatedEntityType: "INCIDENT",
    relatedEntityId: 2,
    relatedEntityKey: "INC-2026-0002",
    relatedEntityLabel: "Elevated JWT verification latency in EU cluster",
    uploadedAt: "2026-06-14T16:20:00Z",
    updatedAt: "2026-06-14T16:20:00Z",
    mockStorageRef: "mock://org-1/incidents/2/eu-cluster-jwt-p99-graph.png",
    status: "ACTIVE",
    isPreviewAvailable: false,
  },
  {
    id: "file-9",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    uploadedByUserId: 2,
    uploadedByName: "Priya Nair",
    uploadedByEmail: "priya.nair@acmecloud.io",
    originalFilename: "eu-alb-health-check-log.txt",
    displayName: "EU ALB Edge Health Check Log",
    mimeType: "text/plain",
    extension: "txt",
    sizeBytes: 94120,
    category: "DOCUMENT",
    description: "Trimmed edge target 5xx probe log from eu-west-1.",
    visibility: "PROJECT",
    relatedEntityType: "INCIDENT",
    relatedEntityId: 2,
    relatedEntityKey: "INC-2026-0002",
    relatedEntityLabel: "Elevated JWT verification latency in EU cluster",
    uploadedAt: "2026-06-14T14:35:00Z",
    updatedAt: "2026-06-14T14:35:00Z",
    mockStorageRef: "mock://org-1/incidents/2/eu-alb-health-check-log.txt",
    status: "ACTIVE",
    isPreviewAvailable: false,
  },
  {
    id: "file-10",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    uploadedByUserId: 3,
    uploadedByName: "Rohan Kapoor",
    uploadedByEmail: "rohan.kapoor@acmecloud.io",
    originalFilename: "checkout-failover-capacity-model.csv",
    displayName: "Checkout Failover Regional Capacity Model",
    mimeType: "text/csv",
    extension: "csv",
    sizeBytes: 128900,
    category: "SPREADSHEET",
    description:
      "Multi-region throughput targets and connection pool sizing for PAY-FAIL.",
    visibility: "PROJECT",
    relatedEntityType: "PROJECT",
    relatedEntityId: 2,
    relatedEntityKey: "PAY-FAIL",
    relatedEntityLabel: "Checkout Failover Engine",
    uploadedAt: "2026-06-09T12:15:00Z",
    updatedAt: "2026-06-09T12:15:00Z",
    mockStorageRef: "mock://org-1/projects/2/checkout-failover-capacity-model.csv",
    status: "ACTIVE",
    isPreviewAvailable: false,
  },
  {
    id: "file-11",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    uploadedByUserId: 5,
    uploadedByName: "Sneha Verma",
    uploadedByEmail: "sneha.verma@acmecloud.io",
    originalFilename: "webhook-dlq-sample-payloads.json",
    displayName: "Webhook DLQ Sample Failed Payloads",
    mimeType: "application/json",
    extension: "json",
    sizeBytes: 31500,
    category: "OTHER",
    description: "Sanitized sample DLQ messages from INC-2026-0003.",
    visibility: "PROJECT",
    relatedEntityType: "INCIDENT",
    relatedEntityId: 3,
    relatedEntityKey: "INC-2026-0003",
    relatedEntityLabel: "Unassigned webhook retry dead-letter backlog",
    uploadedAt: "2026-06-15T10:15:00Z",
    updatedAt: "2026-06-15T10:15:00Z",
    mockStorageRef: "mock://org-1/incidents/3/webhook-dlq-sample-payloads.json",
    status: "ACTIVE",
    isPreviewAvailable: false,
  },
  {
    id: "file-12",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    uploadedByUserId: 6,
    uploadedByName: "Vikram Joshi",
    uploadedByEmail: "vikram.joshi@acmecloud.io",
    originalFilename: "vikram-rbac-audit-draft-notes.md",
    displayName: "Private RBAC Verification Draft Notes",
    mimeType: "text/markdown",
    extension: "md",
    sizeBytes: 12450,
    category: "DOCUMENT",
    description:
      "Personal working notes for IAM role permission export validation.",
    visibility: "PRIVATE",
    relatedEntityType: "NONE",
    relatedEntityId: null,
    relatedEntityKey: null,
    relatedEntityLabel: null,
    uploadedAt: "2026-06-11T16:00:00Z",
    updatedAt: "2026-06-11T16:00:00Z",
    mockStorageRef: "mock://org-1/private/6/vikram-rbac-audit-draft-notes.md",
    status: "ACTIVE",
    isPreviewAvailable: false,
  },
  {
    id: "file-13",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    uploadedByUserId: 2,
    uploadedByName: "Priya Nair",
    uploadedByEmail: "priya.nair@acmecloud.io",
    originalFilename: "zero-trust-iam-policy-diff.pdf",
    displayName: "Zero-Trust RBAC Policy Diff Review",
    mimeType: "application/pdf",
    extension: "pdf",
    sizeBytes: 1420000,
    category: "DOCUMENT",
    description: "Signed policy diff for IAM-ZERO compliance sign-off.",
    visibility: "PROJECT",
    relatedEntityType: "PROJECT",
    relatedEntityId: 3,
    relatedEntityKey: "IAM-ZERO",
    relatedEntityLabel: "Zero-Trust RBAC Rollout",
    uploadedAt: "2026-06-07T10:25:00Z",
    updatedAt: "2026-06-07T10:25:00Z",
    mockStorageRef: "mock://org-1/projects/3/zero-trust-iam-policy-diff.pdf",
    status: "ACTIVE",
    isPreviewAvailable: false,
  },
  {
    id: "file-14",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    uploadedByUserId: 1,
    uploadedByName: "Aarav Mehta",
    uploadedByEmail: "aarav.mehta@acmecloud.io",
    originalFilename: "cloudtrail-assumerole-alert.json",
    displayName: "CloudTrail AssumeRole Security Event",
    mimeType: "application/json",
    extension: "json",
    sizeBytes: 19200,
    category: "OTHER",
    description:
      "Redacted CloudTrail security event snippet for INC-2026-0004.",
    visibility: "PROJECT",
    relatedEntityType: "INCIDENT",
    relatedEntityId: 4,
    relatedEntityKey: "INC-2026-0004",
    relatedEntityLabel: "Suspicious IAM role assumption attempt from legacy CI key",
    uploadedAt: "2026-06-15T07:08:00Z",
    updatedAt: "2026-06-15T07:08:00Z",
    mockStorageRef: "mock://org-1/incidents/4/cloudtrail-assumerole-alert.json",
    status: "ACTIVE",
    isPreviewAvailable: false,
  },
  {
    id: "file-15",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    uploadedByUserId: 4,
    uploadedByName: "Riya Sharma",
    uploadedByEmail: "riya.sharma@acmecloud.io",
    originalFilename: "fargate-blue-green-rollback.png",
    displayName: "ECS Fargate Target Group Health Screenshot",
    mimeType: "image/png",
    extension: "png",
    sizeBytes: 512000,
    category: "IMAGE",
    description:
      "Target group grace period verification screenshot for INC-2026-0005.",
    visibility: "PROJECT",
    relatedEntityType: "INCIDENT",
    relatedEntityId: 5,
    relatedEntityKey: "INC-2026-0005",
    relatedEntityLabel:
      "ECS Fargate container rolling deployment health-check timeout",
    uploadedAt: "2026-06-12T13:15:00Z",
    updatedAt: "2026-06-12T13:15:00Z",
    mockStorageRef: "mock://org-1/incidents/5/fargate-blue-green-rollback.png",
    status: "ACTIVE",
    isPreviewAvailable: false,
  },
  {
    id: "file-16",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    uploadedByUserId: 4,
    uploadedByName: "Riya Sharma",
    uploadedByEmail: "riya.sharma@acmecloud.io",
    originalFilename: "aurora-partition-cutover-checklist.xlsx",
    displayName: "Aurora MySQL Partition Cutover Verification Sheet",
    mimeType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    extension: "xlsx",
    sizeBytes: 264500,
    category: "SPREADSHEET",
    description: "Partition row-count reconciliation sheet for RDS-MIG.",
    visibility: "PROJECT",
    relatedEntityType: "PROJECT",
    relatedEntityId: 5,
    relatedEntityKey: "RDS-MIG",
    relatedEntityLabel: "Aurora MySQL Partitioning",
    uploadedAt: "2026-04-28T17:10:00Z",
    updatedAt: "2026-04-28T17:10:00Z",
    mockStorageRef: "mock://org-1/projects/5/aurora-partition-cutover-checklist.xlsx",
    status: "ACTIVE",
    isPreviewAvailable: false,
  },
  {
    id: "file-17",
    organizationId: 1,
    organizationName: "Acme Cloud Corp",
    uploadedByUserId: 4,
    uploadedByName: "Riya Sharma",
    uploadedByEmail: "riya.sharma@acmecloud.io",
    originalFilename: "riya-1on1-notes.txt",
    displayName: "Private Engineering Retro Notes",
    mimeType: "text/plain",
    extension: "txt",
    sizeBytes: 4200,
    category: "DOCUMENT",
    description: "Personal sprint retrospective notes.",
    visibility: "PRIVATE",
    relatedEntityType: "NONE",
    relatedEntityId: null,
    relatedEntityKey: null,
    relatedEntityLabel: null,
    uploadedAt: "2026-06-13T18:00:00Z",
    updatedAt: "2026-06-13T18:00:00Z",
    mockStorageRef: "mock://org-1/private/4/riya-1on1-notes.txt",
    status: "ACTIVE",
    isPreviewAvailable: false,
  },
  {
    id: "file-18",
    organizationId: 2,
    organizationName: "Northstar Systems",
    uploadedByUserId: 7,
    uploadedByName: "Elena Vance",
    uploadedByEmail: "elena@northstar.dev",
    originalFilename: "northstar-telemetry-pipeline-spec.pdf",
    displayName: "Northstar Edge Collector Pipeline Spec",
    mimeType: "application/pdf",
    extension: "pdf",
    sizeBytes: 1840000,
    category: "DOCUMENT",
    description:
      "Ingestion topology and zstd compression benchmark specification for NS-TELEM.",
    visibility: "PROJECT",
    relatedEntityType: "PROJECT",
    relatedEntityId: 7,
    relatedEntityKey: "NS-TELEM",
    relatedEntityLabel: "Edge Telemetry Collector",
    uploadedAt: "2026-06-04T09:00:00Z",
    updatedAt: "2026-06-04T09:00:00Z",
    mockStorageRef: "mock://org-2/projects/7/northstar-telemetry-pipeline-spec.pdf",
    status: "ACTIVE",
    isPreviewAvailable: false,
  },
  {
    id: "file-19",
    organizationId: 2,
    organizationName: "Northstar Systems",
    uploadedByUserId: 8,
    uploadedByName: "Marcus Cole",
    uploadedByEmail: "marcus@northstar.dev",
    originalFilename: "kafka-rebalance-heap-dump.zip",
    displayName: "Kafka Consumer Rebalance Thread & Heap Archive",
    mimeType: "application/zip",
    extension: "zip",
    sizeBytes: 6420000,
    category: "ARCHIVE",
    description: "Diagnostic archive attached to INC-2026-0009.",
    visibility: "PROJECT",
    relatedEntityType: "INCIDENT",
    relatedEntityId: 9,
    relatedEntityKey: "INC-2026-0009",
    relatedEntityLabel: "Northstar Kafka partition consumer rebalance stall",
    uploadedAt: "2026-06-15T06:25:00Z",
    updatedAt: "2026-06-15T06:25:00Z",
    mockStorageRef: "mock://org-2/incidents/9/kafka-rebalance-heap-dump.zip",
    status: "ACTIVE",
    isPreviewAvailable: false,
  },
  {
    id: "file-20",
    organizationId: 2,
    organizationName: "Northstar Systems",
    uploadedByUserId: 8,
    uploadedByName: "Marcus Cole",
    uploadedByEmail: "marcus@northstar.dev",
    originalFilename: "zstd-compression-benchmarks.csv",
    displayName: "Edge Collector Zstd Egress Benchmarks",
    mimeType: "text/csv",
    extension: "csv",
    sizeBytes: 88200,
    category: "SPREADSHEET",
    description: "Benchmark comparison linked to NS-412.",
    visibility: "PROJECT",
    relatedEntityType: "TASK",
    relatedEntityId: 7,
    relatedEntityKey: "NS-412",
    relatedEntityLabel: "Optimize Edge Collector batch compression",
    uploadedAt: "2026-06-11T15:10:00Z",
    updatedAt: "2026-06-11T15:10:00Z",
    mockStorageRef: "mock://org-2/tasks/7/zstd-compression-benchmarks.csv",
    status: "ACTIVE",
    isPreviewAvailable: false,
  },
  {
    id: "file-21",
    organizationId: 2,
    organizationName: "Northstar Systems",
    uploadedByUserId: 7,
    uploadedByName: "Elena Vance",
    uploadedByEmail: "elena@northstar.dev",
    originalFilename: "northstar-oncall-handbook.pptx",
    displayName: "Northstar On-Call Escalation Deck",
    mimeType:
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    extension: "pptx",
    sizeBytes: 3120000,
    category: "PRESENTATION",
    description: "Company-wide SRE escalation procedures for Northstar Systems.",
    visibility: "ORGANIZATION",
    relatedEntityType: "NONE",
    relatedEntityId: null,
    relatedEntityKey: null,
    relatedEntityLabel: null,
    uploadedAt: "2026-05-30T11:00:00Z",
    updatedAt: "2026-05-30T11:00:00Z",
    mockStorageRef: "mock://org-2/library/northstar-oncall-handbook.pptx",
    status: "ACTIVE",
    isPreviewAvailable: false,
  },
  {
    id: "file-22",
    organizationId: 2,
    organizationName: "Northstar Systems",
    uploadedByUserId: 7,
    uploadedByName: "Elena Vance",
    uploadedByEmail: "elena@northstar.dev",
    originalFilename: "northstar-private-vendor-quotes.pdf",
    displayName: "Private Cloud Vendor Contract Notes",
    mimeType: "application/pdf",
    extension: "pdf",
    sizeBytes: 412000,
    category: "DOCUMENT",
    description: "Confidential renewal pricing notes for Northstar leadership.",
    visibility: "PRIVATE",
    relatedEntityType: "NONE",
    relatedEntityId: null,
    relatedEntityKey: null,
    relatedEntityLabel: null,
    uploadedAt: "2026-06-02T14:00:00Z",
    updatedAt: "2026-06-02T14:00:00Z",
    mockStorageRef: "mock://org-2/private/7/northstar-private-vendor-quotes.pdf",
    status: "ACTIVE",
    isPreviewAvailable: false,
  },
];

function cloneFile(f: ManagedFile): ManagedFile {
  return { ...f };
}

let filesStore: ManagedFile[] = SEED_FILES.map(cloneFile);
let nextFileSeq = 23;

function revokePreviewIfPresent(url?: string): void {
  if (
    url &&
    url.startsWith("blob:") &&
    typeof URL !== "undefined" &&
    typeof URL.revokeObjectURL === "function"
  ) {
    try {
      URL.revokeObjectURL(url);
    } catch {
      // Ignore cleanup errors in headless DOM environments
    }
  }
}

export function resetFileMocks(): void {
  filesStore.forEach((f) => revokePreviewIfPresent(f.localPreviewUrl));
  filesStore = SEED_FILES.map(cloneFile);
  nextFileSeq = 23;
}

export function getMockFilesSnapshot(): ManagedFile[] {
  return filesStore.map(cloneFile);
}

function canManagerManageEntity(
  entityType: FileEntityType,
  entityId: number | null,
  fileOrgId: number,
  actor: FileActorContext
): boolean {
  if (actor.role !== ROLES.MANAGER || actor.userId === null) return false;
  if (actor.organizationId !== fileOrgId) return false;

  if (entityType === "PROJECT" && entityId !== null) {
    const project = getMockProjectsSnapshot().find((p) => p.id === entityId);
    if (!project) return false;
    return canEditProject(project, {
      userId: actor.userId,
      role: actor.role,
      organizationId: actor.organizationId,
    });
  }

  if (entityType === "TASK" && entityId !== null) {
    const task = getMockTasksSnapshot().find((t) => t.id === entityId);
    if (!task) return false;
    const teams = getMockTeamsSnapshot();
    const leadsTeam = teams.some(
      (t) => t.id === task.teamId && t.managerId === actor.userId
    );
    return (
      leadsTeam ||
      task.reporterId === actor.userId ||
      task.assigneeId === actor.userId
    );
  }

  if (entityType === "INCIDENT" && entityId !== null) {
    const incident = getMockIncidentsSnapshot().find((i) => i.id === entityId);
    if (!incident) return false;
    return canViewIncident(incident, {
      userId: actor.userId,
      role: actor.role,
      organizationId: actor.organizationId,
    });
  }

  return true;
}

function canActorViewEntity(
  entityType: FileEntityType,
  entityId: number | null,
  actor: FileActorContext
): boolean {
  if (actor.role === ROLES.SUPER_ADMIN) return true;
  if (actor.role === ROLES.ORG_ADMIN) return true;
  if (entityType === "NONE" || entityId === null) return true;

  if (entityType === "PROJECT") {
    const project = getMockProjectsSnapshot().find((p) => p.id === entityId);
    return Boolean(
      project &&
        canViewProject(project, {
          userId: actor.userId,
          role: actor.role,
          organizationId: actor.organizationId,
        })
    );
  }

  if (entityType === "TASK") {
    const task = getMockTasksSnapshot().find((t) => t.id === entityId);
    return Boolean(
      task &&
        canViewTask(task, {
          userId: actor.userId,
          role: actor.role,
          organizationId: actor.organizationId,
        })
    );
  }

  if (entityType === "INCIDENT") {
    const incident = getMockIncidentsSnapshot().find((i) => i.id === entityId);
    return Boolean(
      incident &&
        canViewIncident(incident, {
          userId: actor.userId,
          role: actor.role,
          organizationId: actor.organizationId,
        })
    );
  }

  return false;
}

export function canViewFile(file: ManagedFile, actor: FileActorContext): boolean {
  if (actor.role === ROLES.SUPER_ADMIN) return true;
  if (
    actor.organizationId === null ||
    file.organizationId !== actor.organizationId
  ) {
    return false;
  }
  if (actor.role === ROLES.ORG_ADMIN) return true;

  if (file.visibility === "PRIVATE") {
    return actor.userId !== null && file.uploadedByUserId === actor.userId;
  }

  if (file.visibility === "ORGANIZATION") {
    return true;
  }

  // visibility === "PROJECT": must be authorized to view the linked entity
  if (file.relatedEntityType === "NONE" || file.relatedEntityId === null) {
    return (
      actor.role === ROLES.MANAGER ||
      (actor.userId !== null && file.uploadedByUserId === actor.userId)
    );
  }
  if (actor.userId !== null && file.uploadedByUserId === actor.userId) {
    return true;
  }
  return canActorViewEntity(file.relatedEntityType, file.relatedEntityId, actor);
}

export function canEditFile(file: ManagedFile, actor: FileActorContext): boolean {
  if (actor.role === ROLES.SUPER_ADMIN) return false;
  if (
    actor.organizationId === null ||
    file.organizationId !== actor.organizationId
  ) {
    return false;
  }
  if (actor.role === ROLES.ORG_ADMIN) return true;
  if (actor.userId !== null && file.uploadedByUserId === actor.userId) {
    return true;
  }
  if (actor.role === ROLES.MANAGER) {
    if (file.visibility === "PRIVATE") return false;
    return canManagerManageEntity(
      file.relatedEntityType,
      file.relatedEntityId,
      file.organizationId,
      actor
    );
  }
  return false;
}

export function canDeleteFile(
  file: ManagedFile,
  actor: FileActorContext
): boolean {
  return canEditFile(file, actor);
}

export function canUploadFileToEntity(
  entityType: FileEntityType,
  entityId: number | null,
  actor: FileActorContext
): boolean {
  if (actor.role === ROLES.SUPER_ADMIN) return false;
  if (actor.organizationId === null || actor.userId === null) return false;
  if (entityType === "NONE" || entityId === null) return true;
  return canActorViewEntity(entityType, entityId, actor);
}

export function getFilePermissions(
  file: ManagedFile,
  actor: FileActorContext
): FilePermissions {
  const view = canViewFile(file, actor);
  const edit = canEditFile(file, actor);
  return {
    canView: view,
    canEdit: edit,
    canDelete: canDeleteFile(file, actor),
    canChangeVisibility: edit,
  };
}

function validateAndResolveEntity(
  entityType: FileEntityType,
  entityId: number | null,
  organizationId: number,
  actor: FileActorContext
): { entityKey: string | null; entityLabel: string | null } {
  if (entityType === "NONE") {
    return { entityKey: null, entityLabel: null };
  }
  if (entityId === null) {
    throw new ApiClientError({
      message: "Select a specific project, task, or incident to attach this file.",
      statusCode: 422,
      code: "ENTITY_ID_REQUIRED",
    });
  }

  if (entityType === "PROJECT") {
    const project = getMockProjectsSnapshot().find((p) => p.id === entityId);
    if (!project) {
      throw new ApiClientError({
        message: "Target project not found.",
        statusCode: 404,
        code: "ENTITY_NOT_FOUND",
      });
    }
    if (project.organizationId !== organizationId) {
      throw new ApiClientError({
        message: "Cannot attach files to a project from another organization.",
        statusCode: 400,
        code: "CROSS_ORG_ENTITY",
      });
    }
    if (
      !canViewProject(project, {
        userId: actor.userId,
        role: actor.role,
        organizationId: actor.organizationId,
      })
    ) {
      throw new ApiClientError({
        message: "You do not have permission to attach files to this project.",
        statusCode: 403,
        code: "FORBIDDEN",
      });
    }
    return { entityKey: project.key, entityLabel: project.name };
  }

  if (entityType === "TASK") {
    const task = getMockTasksSnapshot().find((t) => t.id === entityId);
    if (!task) {
      throw new ApiClientError({
        message: "Target task not found.",
        statusCode: 404,
        code: "ENTITY_NOT_FOUND",
      });
    }
    if (task.organizationId !== organizationId) {
      throw new ApiClientError({
        message: "Cannot attach files to a task from another organization.",
        statusCode: 400,
        code: "CROSS_ORG_ENTITY",
      });
    }
    if (
      !canViewTask(task, {
        userId: actor.userId,
        role: actor.role,
        organizationId: actor.organizationId,
      })
    ) {
      throw new ApiClientError({
        message: "You do not have permission to attach files to this task.",
        statusCode: 403,
        code: "FORBIDDEN",
      });
    }
    return { entityKey: task.key, entityLabel: task.title };
  }

  if (entityType === "INCIDENT") {
    const incident = getMockIncidentsSnapshot().find((i) => i.id === entityId);
    if (!incident) {
      throw new ApiClientError({
        message: "Target incident not found.",
        statusCode: 404,
        code: "ENTITY_NOT_FOUND",
      });
    }
    if (incident.organizationId !== organizationId) {
      throw new ApiClientError({
        message: "Cannot attach files to an incident from another organization.",
        statusCode: 400,
        code: "CROSS_ORG_ENTITY",
      });
    }
    if (
      !canViewIncident(incident, {
        userId: actor.userId,
        role: actor.role,
        organizationId: actor.organizationId,
      })
    ) {
      throw new ApiClientError({
        message: "You do not have permission to attach files to this incident.",
        statusCode: 403,
        code: "FORBIDDEN",
      });
    }
    return { entityKey: incident.incidentNumber, entityLabel: incident.title };
  }

  return { entityKey: null, entityLabel: null };
}

function getFileOrThrow(id: string): ManagedFile {
  const found = filesStore.find((f) => f.id === id);
  if (!found) {
    throw new ApiClientError({
      message: "File record not found.",
      statusCode: 404,
      code: "FILE_NOT_FOUND",
    });
  }
  return found;
}

function assertFileViewScope(file: ManagedFile, actor: FileActorContext): void {
  if (!canViewFile(file, actor)) {
    throw new ApiClientError({
      message: "File not found or outside your authorized workspace scope.",
      statusCode: 404,
      code: "FILE_NOT_FOUND",
    });
  }
}

export function mockListFiles(
  params: FileListParams,
  actor: FileActorContext
): PaginatedResult<ManagedFile> {
  if (actor.role !== ROLES.SUPER_ADMIN && actor.organizationId === null) {
    return {
      items: [],
      total: 0,
      page: 1,
      pageSize: params.pageSize ?? 8,
      totalPages: 1,
    };
  }

  const search = (params.search ?? "").trim().toLowerCase();
  const category = params.category ?? "all";
  const visibility = params.visibility ?? "all";
  const uploadedBy = params.uploadedByUserId ?? "all";
  const entityType = params.entityType ?? "all";
  const entityId = params.entityId;
  const uploadedAfter = (params.uploadedAfter ?? "").trim();
  const sortBy = params.sortBy ?? "uploadedAt";
  const sortOrder = params.sortOrder ?? "desc";
  const pageSize = Math.max(1, params.pageSize ?? 8);

  const filtered = filesStore.filter((file) => {
    if (!canViewFile(file, actor)) return false;
    if (category !== "all" && file.category !== category) return false;
    if (visibility !== "all" && file.visibility !== visibility) return false;
    if (uploadedBy !== "all" && file.uploadedByUserId !== uploadedBy) {
      return false;
    }
    if (entityType !== "all" && file.relatedEntityType !== entityType) {
      return false;
    }
    if (entityId !== undefined && file.relatedEntityId !== entityId) {
      return false;
    }
    if (uploadedAfter && file.uploadedAt.slice(0, 10) < uploadedAfter) {
      return false;
    }
    if (
      search &&
      !file.displayName.toLowerCase().includes(search) &&
      !file.originalFilename.toLowerCase().includes(search) &&
      !file.description.toLowerCase().includes(search) &&
      !(file.relatedEntityKey ?? "").toLowerCase().includes(search)
    ) {
      return false;
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    let cmp = 0;
    switch (sortBy) {
      case "displayName":
        cmp = a.displayName.localeCompare(b.displayName);
        break;
      case "sizeBytes":
        cmp = a.sizeBytes - b.sizeBytes;
        break;
      case "category":
        cmp = a.category.localeCompare(b.category);
        break;
      case "uploadedAt":
      default:
        cmp = a.uploadedAt.localeCompare(b.uploadedAt);
        break;
    }
    return sortOrder === "asc" ? cmp : -cmp;
  });

  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, params.page ?? 1), totalPages);
  const start = (page - 1) * pageSize;

  return {
    items: sorted.slice(start, start + pageSize).map(cloneFile),
    total,
    page,
    pageSize,
    totalPages,
  };
}

export function mockGetFileById(
  id: string,
  actor: FileActorContext
): ManagedFile {
  const file = getFileOrThrow(id);
  assertFileViewScope(file, actor);
  return cloneFile(file);
}

export function mockUploadFileMetadata(
  payload: FileUploadPayload,
  actor: FileActorContext
): ManagedFile {
  if (
    actor.role === ROLES.SUPER_ADMIN ||
    actor.organizationId === null ||
    actor.userId === null
  ) {
    throw new ApiClientError({
      message: "You must belong to a tenant workspace to upload file metadata.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  const orgId = actor.organizationId;
  const { entityKey, entityLabel } = validateAndResolveEntity(
    payload.relatedEntityType,
    payload.relatedEntityId,
    orgId,
    actor
  );

  const users = getMockUsersSnapshot();
  const uploader = users.find((u) => u.id === actor.userId);
  const nowIso = new Date().toISOString();
  const id = `file-${nextFileSeq++}`;
  const cleanOriginal = payload.originalFilename.trim();
  const entitySegment =
    payload.relatedEntityType === "NONE"
      ? "library"
      : `${payload.relatedEntityType.toLowerCase()}s/${payload.relatedEntityId}`;

  const created: ManagedFile = {
    id,
    organizationId: orgId,
    organizationName:
      uploader?.organizationName ??
      (orgId === 2 ? "Northstar Systems" : "Acme Cloud Corp"),
    uploadedByUserId: actor.userId,
    uploadedByName:
      uploader?.fullName ?? actor.fullName ?? "Workspace Member",
    uploadedByEmail: uploader?.email ?? actor.email ?? "member@acmecloud.io",
    originalFilename: cleanOriginal,
    displayName: payload.displayName.trim(),
    mimeType: payload.mimeType || "application/octet-stream",
    extension: payload.extension.toLowerCase(),
    sizeBytes: payload.sizeBytes,
    category: payload.category,
    description: payload.description.trim(),
    visibility: payload.visibility,
    relatedEntityType: payload.relatedEntityType,
    relatedEntityId: payload.relatedEntityId,
    relatedEntityKey: entityKey,
    relatedEntityLabel: entityLabel,
    uploadedAt: nowIso,
    updatedAt: nowIso,
    mockStorageRef: `mock://org-${orgId}/${entitySegment}/${id}-${cleanOriginal}`,
    status: "ACTIVE",
    isPreviewAvailable: Boolean(payload.localPreviewUrl),
    localPreviewUrl: payload.localPreviewUrl,
  };

  filesStore = [created, ...filesStore];
  recordAuditEvent(
    {
      organizationId: created.organizationId,
      organizationName: created.organizationName,
      action: "UPLOADED",
      category: "FILE",
      entityType: "FILE",
      entityId: created.id,
      entityDisplayName: created.displayName,
      description: `Uploaded simulated file metadata "${created.displayName}" (${created.category}).`,
      severity: "INFO",
      source: "USER_ACTION",
      metadata: {
        category: created.category,
        visibility: created.visibility,
        relatedEntityType: created.relatedEntityType,
        ...(created.relatedEntityType === "PROJECT" && created.relatedEntityId !== null
          ? { projectId: created.relatedEntityId }
          : {}),
        ...(created.relatedEntityType === "INCIDENT" && created.relatedEntityId !== null
          ? { incidentId: created.relatedEntityId }
          : {}),
      },
    },
    {
      userId: actor.userId,
      role: actor.role,
      organizationId: actor.organizationId,
      fullName: created.uploadedByName,
    }
  );
  return cloneFile(created);
}

export function mockUpdateFile(
  id: string,
  payload: FileUpdatePayload,
  actor: FileActorContext
): ManagedFile {
  const existing = getFileOrThrow(id);
  assertFileViewScope(existing, actor);
  if (!canEditFile(existing, actor)) {
    throw new ApiClientError({
      message: "You do not have permission to edit this file.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }

  const nextName =
    payload.displayName !== undefined
      ? payload.displayName.trim()
      : existing.displayName;
  if (nextName.length < 2) {
    throw new ApiClientError({
      message: "Display name must be at least 2 characters.",
      statusCode: 422,
      code: "INVALID_DISPLAY_NAME",
    });
  }

  const updated: ManagedFile = {
    ...existing,
    displayName: nextName,
    description:
      payload.description !== undefined
        ? payload.description.trim()
        : existing.description,
    category: payload.category ?? existing.category,
    visibility: payload.visibility ?? existing.visibility,
    updatedAt: new Date().toISOString(),
  };

  filesStore = filesStore.map((f) => (f.id === id ? updated : f));
  const updaterName =
    getMockUsersSnapshot().find((u) => u.id === actor.userId)?.fullName ??
    actor.fullName ??
    "Workspace Member";
  recordAuditEvent(
    {
      organizationId: updated.organizationId,
      organizationName: updated.organizationName,
      action: "UPDATED",
      category: "FILE",
      entityType: "FILE",
      entityId: updated.id,
      entityDisplayName: updated.displayName,
      description: `Updated file metadata for "${updated.displayName}".`,
      severity: existing.visibility !== updated.visibility ? "LOW" : "INFO",
      source: "USER_ACTION",
      changes: [
        ...(existing.displayName !== updated.displayName
          ? [{ field: "displayName", before: existing.displayName, after: updated.displayName }]
          : []),
        ...(existing.visibility !== updated.visibility
          ? [{ field: "visibility", before: existing.visibility, after: updated.visibility }]
          : []),
      ],
      metadata: {
        category: updated.category,
        visibility: updated.visibility,
        ...(updated.relatedEntityType === "PROJECT" && updated.relatedEntityId !== null
          ? { projectId: updated.relatedEntityId }
          : {}),
      },
    },
    {
      userId: actor.userId,
      role: actor.role,
      organizationId: actor.organizationId,
      fullName: updaterName,
    }
  );
  return cloneFile(updated);
}

export function mockRenameFile(
  id: string,
  displayName: string,
  actor: FileActorContext
): ManagedFile {
  return mockUpdateFile(id, { displayName }, actor);
}

export function mockChangeFileVisibility(
  id: string,
  visibility: FileVisibility,
  actor: FileActorContext
): ManagedFile {
  return mockUpdateFile(id, { visibility }, actor);
}

export function mockDeleteFile(
  id: string,
  actor: FileActorContext
): { deletedId: string } {
  const existing = getFileOrThrow(id);
  assertFileViewScope(existing, actor);
  if (!canDeleteFile(existing, actor)) {
    throw new ApiClientError({
      message: "You do not have permission to delete this file.",
      statusCode: 403,
      code: "FORBIDDEN",
    });
  }
  revokePreviewIfPresent(existing.localPreviewUrl);
  filesStore = filesStore.filter((f) => f.id !== id);
  const deleterName =
    getMockUsersSnapshot().find((u) => u.id === actor.userId)?.fullName ??
    actor.fullName ??
    "Workspace Member";
  recordAuditEvent(
    {
      organizationId: existing.organizationId,
      organizationName: existing.organizationName,
      action: "DELETED",
      category: "FILE",
      entityType: "FILE",
      entityId: existing.id,
      entityDisplayName: existing.displayName,
      description: `Deleted file metadata "${existing.displayName}" from local mock library.`,
      severity: "MEDIUM",
      source: "USER_ACTION",
      metadata: {
        category: existing.category,
        relatedEntityType: existing.relatedEntityType,
        ...(existing.relatedEntityType === "PROJECT" && existing.relatedEntityId !== null
          ? { projectId: existing.relatedEntityId }
          : {}),
      },
    },
    {
      userId: actor.userId,
      role: actor.role,
      organizationId: actor.organizationId,
      fullName: deleterName,
    }
  );
  return { deletedId: id };
}

export function mockGetStorageMetrics(actor: FileActorContext): FileMetrics {
  const visible = filesStore.filter((f) => canViewFile(f, actor));
  const totalSizeBytes = visible.reduce((sum, f) => sum + f.sizeBytes, 0);

  const byCategory = ALL_CATEGORIES.map((category) => {
    const subset = visible.filter((f) => f.category === category);
    return {
      category,
      count: subset.length,
      sizeBytes: subset.reduce((sum, f) => sum + f.sizeBytes, 0),
    };
  });

  const orgMap = new Map<
    number,
    { organizationId: number; organizationName: string; count: number; sizeBytes: number }
  >();
  for (const f of visible) {
    const entry = orgMap.get(f.organizationId) ?? {
      organizationId: f.organizationId,
      organizationName: f.organizationName,
      count: 0,
      sizeBytes: 0,
    };
    entry.count += 1;
    entry.sizeBytes += f.sizeBytes;
    orgMap.set(f.organizationId, entry);
  }

  const recentUploads = [...visible]
    .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt))
    .slice(0, 5)
    .map(cloneFile);

  return {
    totalFiles: visible.length,
    totalSizeBytes,
    byCategory,
    byOrganization: Array.from(orgMap.values()),
    recentUploads,
    isSimulated: true,
  };
}
