import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { searchService } from "@/services/search.service";
import type { SearchParams } from "@/types/search.types";

export function useDebouncedValue<T>(value: T, delay = 250): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

export function useGlobalSearch(params: SearchParams) {
  const { user, role, organization } = useAuth();
  const debouncedQuery = useDebouncedValue(params.query);
  const actor = useMemo(() => ({ userId: user?.id ?? null, role, organizationId: organization.id }), [user?.id, role, organization.id]);
  return useQuery({
    queryKey: ["global-search", actor.userId, actor.organizationId, actor.role, debouncedQuery, params.filters, params.page, params.pageSize, params.sort],
    queryFn: () => searchService.search(actor, { ...params, query: debouncedQuery }),
    enabled: debouncedQuery.trim().length > 0,
    staleTime: 30_000,
  });
}
