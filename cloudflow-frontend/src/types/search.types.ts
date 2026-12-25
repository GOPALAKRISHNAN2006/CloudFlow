import type { UserRole } from "@/types/roles";

export type SearchEntityType = "PROJECT" | "TASK" | "INCIDENT" | "USER" | "TEAM" | "FILE" | "WORKFLOW";

export interface SearchActorContext {
  userId: number | null;
  role: UserRole | null;
  organizationId: number | null;
}

export interface SearchResult {
  id: string;
  entityType: SearchEntityType;
  entityId: number | string;
  title: string;
  description: string;
  organizationId: number | null;
  organizationName?: string;
  projectId?: number | null;
  projectName?: string;
  status?: string;
  category?: string;
  url: string;
  updatedAt: string;
  metadata?: Record<string, string>;
  relevance?: number;
}

export interface SearchFilters {
  entityTypes?: SearchEntityType[];
  status?: string;
  from?: string;
  to?: string;
}

export interface SearchParams {
  query: string;
  filters?: SearchFilters;
  page?: number;
  pageSize?: number;
  sort?: "relevance" | "updated";
}

export interface SearchPage {
  items: SearchResult[];
  total: number;
  page: number;
  pageSize: number;
}

export interface SearchResultGroup {
  entityType: SearchEntityType;
  label: string;
  items: SearchResult[];
}

export interface SearchSuggestion {
  id: string;
  label: string;
  query: string;
  entityType?: SearchEntityType;
}

export interface RecentSearch {
  id: string;
  query: string;
  searchedAt: string;
}

export interface CommandItem {
  id: string;
  label: string;
  category: "Navigation" | "Quick Actions";
  url?: string;
  shortcut?: string;
  action?: () => void;
}
