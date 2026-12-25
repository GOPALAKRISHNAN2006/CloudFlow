import { getMockProjectsSnapshot, canViewProject } from "@/mocks/projectMock";
import { getMockTasksSnapshot, canViewTask } from "@/mocks/taskMock";
import { getMockIncidentsSnapshot, canViewIncident } from "@/mocks/incidentMock";
import { getMockUsersSnapshot } from "@/mocks/userMock";
import { getMockTeamsSnapshot } from "@/mocks/teamMock";
import { getMockFilesSnapshot, canViewFile } from "@/mocks/fileMock";
import { getMockWorkflowsSnapshot } from "@/mocks/workflowMock";
import type { SearchActorContext, SearchPage, SearchParams, SearchResult } from "@/types/search.types";
import { ROLES } from "@/types/roles";

function score(title: string, description: string, id: string | number, query: string): number {
  const q = query.toLowerCase().trim();
  const hayTitle = title.toLowerCase().trim();
  const hayDescription = description.toLowerCase().trim();
  const hayId = String(id).toLowerCase().trim();
  if (!q) return 0;
  if (hayTitle === q) return 100;
  if (hayTitle.startsWith(q)) return 85;
  if (hayTitle.includes(q)) return 70;
  if (hayId === q) return 65;
  if (hayId.includes(q)) return 50;
  if (hayDescription.includes(q)) return 35;
  const words = q.split(/\s+/).filter(Boolean);
  if (words.length > 1 && words.every((word) => `${hayTitle} ${hayDescription}`.includes(word))) return 30;
  return 0;
}

export function searchRelevance(title: string, description: string, id: string | number, query: string): number {
  return score(title, description, id, query);
}

export function mockSearch(actor: SearchActorContext, params: SearchParams): SearchPage {
  const query = params.query.trim().toLowerCase();
  const candidates: SearchResult[] = [];
  const role = actor.role;
  const orgId = actor.organizationId;

  const sameOrg = (entityOrg: unknown) => role === ROLES.SUPER_ADMIN || entityOrg === orgId;

  for (const p of getMockProjectsSnapshot()) {
    if (canViewProject(p, { userId: actor.userId, role: actor.role, organizationId: actor.organizationId })) {
      candidates.push({ id: `PROJECT-${p.id}`, entityType: "PROJECT", entityId: p.id, title: p.name, description: p.description, organizationId: p.organizationId, organizationName: p.organizationName, status: p.status, category: p.priority, url: `/projects/${p.id}`, updatedAt: p.updatedAt, metadata: { key: p.key } });
    }
  }
  for (const t of getMockTasksSnapshot()) {
    if (canViewTask(t, { userId: actor.userId, role: actor.role, organizationId: actor.organizationId })) {
      candidates.push({ id: `TASK-${t.id}`, entityType: "TASK", entityId: t.id, title: t.title, description: t.description, organizationId: t.organizationId, projectId: t.projectId, projectName: t.projectName, status: t.status, category: t.taskType, url: `/tasks/${t.id}`, updatedAt: t.updatedAt, metadata: { key: t.key } });
    }
  }
  for (const i of getMockIncidentsSnapshot()) {
    if (canViewIncident(i, { userId: actor.userId, role: actor.role, organizationId: actor.organizationId })) {
      candidates.push({ id: `INCIDENT-${i.id}`, entityType: "INCIDENT", entityId: i.id, title: i.title, description: i.description, organizationId: i.organizationId, organizationName: i.organizationName, projectId: i.projectId, status: i.status, category: i.category, url: `/incidents/${i.id}`, updatedAt: i.updatedAt, metadata: { number: i.incidentNumber } });
    }
  }
  if (role === ROLES.SUPER_ADMIN || role === ROLES.ORG_ADMIN) {
    for (const u of getMockUsersSnapshot()) {
      if (sameOrg(u.organizationId)) candidates.push({ id: `USER-${u.id}`, entityType: "USER", entityId: u.id, title: u.fullName, description: u.email, organizationId: u.organizationId, organizationName: u.organizationName, status: u.accountStatus, url: `/users/${u.id}`, updatedAt: u.joinedAt });
    }
  }
  for (const team of getMockTeamsSnapshot()) {
    const visible = sameOrg(team.organizationId) && (role === ROLES.SUPER_ADMIN || role === ROLES.ORG_ADMIN || role === ROLES.MANAGER || (role === ROLES.EMPLOYEE && team.members.some((m) => m.userId === actor.userId)));
    if (visible) candidates.push({ id: `TEAM-${team.id}`, entityType: "TEAM", entityId: team.id, title: team.name, description: team.description, organizationId: team.organizationId, organizationName: team.organizationName, url: `/teams/${team.id}`, updatedAt: team.createdAt });
  }
  for (const f of getMockFilesSnapshot()) {
    if (canViewFile(f, { userId: actor.userId, role: actor.role, organizationId: actor.organizationId })) {
      candidates.push({ id: `FILE-${f.id}`, entityType: "FILE", entityId: f.id, title: f.displayName, description: f.description, organizationId: f.organizationId, organizationName: f.organizationName, status: f.visibility, category: f.category, url: `/files/${f.id}`, updatedAt: f.updatedAt });
    }
  }
  for (const w of getMockWorkflowsSnapshot()) {
    if (sameOrg(w.organizationId)) candidates.push({ id: `WORKFLOW-${w.id}`, entityType: "WORKFLOW", entityId: w.id, title: w.name, description: w.description, organizationId: w.organizationId, organizationName: w.organizationName, status: w.isActive ? "ACTIVE" : "INACTIVE", url: `/workflows/${w.id}`, updatedAt: w.updatedAt });
  }

  const types = params.filters?.entityTypes;
  const filtered = candidates
    .filter((r) => !types?.length || types.includes(r.entityType))
    .map((r) => ({ ...r, relevance: score(r.title, r.description, r.metadata?.key ?? r.entityId, params.query) }))
    .filter((r) => !query || r.relevance > 0)
    .filter((r) => !params.filters?.status || r.status?.toLowerCase() === params.filters.status.toLowerCase())
    .sort((a, b) => {
      if (params.sort === "updated") return Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
      return (b.relevance ?? 0) - (a.relevance ?? 0) || Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
    });

  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, params.pageSize ?? 20));
  const start = (page - 1) * pageSize;
  return { items: filtered.slice(start, start + pageSize), total: filtered.length, page, pageSize };
}

