import { ApiClientError } from "@/api/client";
import { recordAuditEvent } from "@/mocks/auditEvents";
import type {
  CreateOrganizationPayload,
  Organization,
  OrganizationListParams,
  OrganizationStatus,
  PaginatedResult,
  UpdateOrganizationPayload,
} from "@/types/organization.types";
import { ROLES } from "@/types/roles";

const SEED_ORGANIZATIONS: Organization[] = [
  {
    id: 1,
    name: "Acme Cloud Corp",
    slug: "acme-cloud",
    description:
      "Primary enterprise cloud engineering and SRE operations workspace.",
    contactEmail: "ops@acmecloud.io",
    status: "Active",
    createdAt: "2026-01-12",
    userCount: 6,
    projectCount: 14,
    teamCount: 3,
  },
  {
    id: 2,
    name: "Northstar Systems",
    slug: "northstar-systems",
    description:
      "Distributed telemetry and incident response platform tenant.",
    contactEmail: "platform@northstar.dev",
    status: "Active",
    createdAt: "2026-02-04",
    userCount: 3,
    projectCount: 9,
    teamCount: 2,
  },
  {
    id: 3,
    name: "Vertex Digital",
    slug: "vertex-digital",
    description: "Product delivery and change-approval sandbox organization.",
    contactEmail: "admin@vertexdigital.co",
    status: "Pending",
    createdAt: "2026-03-19",
    userCount: 2,
    projectCount: 6,
    teamCount: 1,
  },
  {
    id: 4,
    name: "BluePeak Labs",
    slug: "bluepeak-labs",
    description: "Automated QA and compliance workflow workspace.",
    contactEmail: "security@bluepeaklabs.com",
    status: "Active",
    createdAt: "2026-04-08",
    userCount: 18,
    projectCount: 7,
    teamCount: 2,
  },
  {
    id: 5,
    name: "Helios Security",
    slug: "helios-security",
    description: "SOC2 incident response and vulnerability tracking tenant.",
    contactEmail: "soc@heliossec.io",
    status: "Suspended",
    createdAt: "2026-05-02",
    userCount: 11,
    projectCount: 4,
    teamCount: 2,
  },
  {
    id: 6,
    name: "Nimbus Ops",
    slug: "nimbus-ops",
    description: "Managed Kubernetes operations and SLA escalation desk.",
    contactEmail: "sre@nimbusops.net",
    status: "Active",
    createdAt: "2026-06-15",
    userCount: 27,
    projectCount: 11,
    teamCount: 3,
  },
];

let organizationsStore: Organization[] = SEED_ORGANIZATIONS.map((org) => ({
  ...org,
}));
let nextOrganizationId = 7;

export function resetOrganizationMocks(): void {
  organizationsStore = SEED_ORGANIZATIONS.map((org) => ({ ...org }));
  nextOrganizationId = 7;
}

export function getMockOrganizationSnapshot(): Organization[] {
  return organizationsStore.map((org) => ({ ...org }));
}

export function mockListOrganizations(
  params: OrganizationListParams = {}
): PaginatedResult<Organization> {
  const search = (params.search ?? "").trim().toLowerCase();
  const status = params.status ?? "all";
  const pageSize = Math.max(1, params.pageSize ?? 5);

  const filtered = organizationsStore.filter((org) => {
    const matchesStatus = status === "all" || org.status === status;
    const matchesSearch =
      !search ||
      org.name.toLowerCase().includes(search) ||
      org.slug.toLowerCase().includes(search) ||
      org.contactEmail.toLowerCase().includes(search);
    return matchesStatus && matchesSearch;
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, params.page ?? 1), totalPages);
  const start = (page - 1) * pageSize;

  return {
    items: filtered.slice(start, start + pageSize).map((org) => ({ ...org })),
    total,
    page,
    pageSize,
    totalPages,
  };
}

export function mockGetOrganizationById(id: number): Organization {
  const found = organizationsStore.find((org) => org.id === id);
  if (!found) {
    throw new ApiClientError({
      message: "Organization not found.",
      statusCode: 404,
      code: "ORGANIZATION_NOT_FOUND",
    });
  }
  return { ...found };
}

export function mockCreateOrganization(
  payload: CreateOrganizationPayload
): Organization {
  const normalizedSlug = payload.slug.trim().toLowerCase();
  const slugTaken = organizationsStore.some(
    (org) => org.slug.toLowerCase() === normalizedSlug
  );
  if (slugTaken) {
    throw new ApiClientError({
      message: `Organization slug "${normalizedSlug}" is already in use.`,
      statusCode: 409,
      code: "DUPLICATE_SLUG",
    });
  }

  const created: Organization = {
    id: nextOrganizationId++,
    name: payload.name.trim(),
    slug: normalizedSlug,
    description: payload.description.trim(),
    contactEmail: payload.contactEmail.trim().toLowerCase(),
    status: payload.status,
    createdAt: new Date().toISOString().slice(0, 10),
    userCount: 0,
    projectCount: 0,
    teamCount: 0,
  };

  organizationsStore = [created, ...organizationsStore];
  recordAuditEvent(
    {
      organizationId: created.id,
      organizationName: created.name,
      action: "CREATED",
      category: "ORGANIZATION",
      entityType: "ORGANIZATION",
      entityId: created.id,
      entityDisplayName: created.name,
      description: `Created organization "${created.name}" (${created.slug}).`,
      severity: "MEDIUM",
      source: "USER_ACTION",
      changes: [{ field: "status", before: null, after: created.status }],
      metadata: { slug: created.slug },
    },
    {
      userId: null,
      role: ROLES.SUPER_ADMIN,
      organizationId: created.id,
      fullName: "Platform Super Admin",
    }
  );
  return { ...created };
}

export function mockUpdateOrganization(
  id: number,
  payload: UpdateOrganizationPayload
): Organization {
  const index = organizationsStore.findIndex((org) => org.id === id);
  if (index === -1) {
    throw new ApiClientError({
      message: "Organization not found.",
      statusCode: 404,
      code: "ORGANIZATION_NOT_FOUND",
    });
  }

  const normalizedSlug = payload.slug.trim().toLowerCase();
  const duplicateSlug = organizationsStore.some(
    (org) => org.id !== id && org.slug.toLowerCase() === normalizedSlug
  );
  if (duplicateSlug) {
    throw new ApiClientError({
      message: `Organization slug "${normalizedSlug}" is already in use.`,
      statusCode: 409,
      code: "DUPLICATE_SLUG",
    });
  }

  const existing = organizationsStore[index]!;
  const updated: Organization = {
    ...existing,
    name: payload.name.trim(),
    slug: normalizedSlug,
    description: payload.description.trim(),
    contactEmail: payload.contactEmail.trim().toLowerCase(),
    status: payload.status,
  };

  organizationsStore = organizationsStore.map((org) =>
    org.id === id ? updated : org
  );
  recordAuditEvent(
    {
      organizationId: updated.id,
      organizationName: updated.name,
      action: "CONFIGURATION_CHANGED",
      category: "ORGANIZATION",
      entityType: "ORGANIZATION",
      entityId: updated.id,
      entityDisplayName: updated.name,
      description: `Updated settings for organization "${updated.name}".`,
      severity: "MEDIUM",
      source: "USER_ACTION",
      changes: [
        ...(existing.name !== updated.name
          ? [{ field: "name", before: existing.name, after: updated.name }]
          : []),
        ...(existing.status !== updated.status
          ? [{ field: "status", before: existing.status, after: updated.status }]
          : []),
        ...(existing.contactEmail !== updated.contactEmail
          ? [
              {
                field: "contactEmail",
                before: existing.contactEmail,
                after: updated.contactEmail,
              },
            ]
          : []),
      ],
      metadata: { slug: updated.slug },
    },
    {
      userId: null,
      role: ROLES.SUPER_ADMIN,
      organizationId: updated.id,
      fullName: "Platform Administrator",
    }
  );
  return { ...updated };
}

export function mockUpdateOrganizationStatus(
  id: number,
  status: OrganizationStatus
): Organization {
  const existing = mockGetOrganizationById(id);
  const updated: Organization = { ...existing, status };
  organizationsStore = organizationsStore.map((org) =>
    org.id === id ? updated : org
  );
  recordAuditEvent(
    {
      organizationId: updated.id,
      organizationName: updated.name,
      action: "STATUS_CHANGED",
      category: "ORGANIZATION",
      entityType: "ORGANIZATION",
      entityId: updated.id,
      entityDisplayName: updated.name,
      description: `Changed organization "${updated.name}" status from ${existing.status} to ${status}.`,
      severity: status === "Suspended" ? "HIGH" : "MEDIUM",
      source: "USER_ACTION",
      changes: [{ field: "status", before: existing.status, after: status }],
    },
    {
      userId: null,
      role: ROLES.SUPER_ADMIN,
      organizationId: updated.id,
      fullName: "Platform Super Admin",
    }
  );
  return { ...updated };
}
