import { useMemo } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";

import { useAuth } from "@/hooks/useAuth";
import { analyticsService } from "@/services/analytics.service";
import type {
  AnalyticsActorContext,
  AnalyticsQueryParams,
  AnalyticsReportType,
} from "@/types/analytics.types";

export function buildAnalyticsActorScope(actor: AnalyticsActorContext) {
  return {
    role: actor.role ?? "anonymous",
    organizationId: actor.organizationId ?? "none",
    userId: actor.userId ?? "none",
  } as const;
}

export const analyticsKeys = {
  all: ["analytics"] as const,
  dashboard: (actor: AnalyticsActorContext, params: AnalyticsQueryParams) =>
    [
      ...analyticsKeys.all,
      "dashboard",
      buildAnalyticsActorScope(actor),
      params.dateRange,
      params.filters,
      params.referenceDate ?? "live",
    ] as const,
  report: (
    actor: AnalyticsActorContext,
    reportType: AnalyticsReportType,
    params: AnalyticsQueryParams
  ) =>
    [
      ...analyticsKeys.all,
      "report",
      buildAnalyticsActorScope(actor),
      reportType,
      params.dateRange,
      params.filters,
    ] as const,
};

export function useAnalyticsActor(): AnalyticsActorContext {
  const { user, role, organization } = useAuth();
  return useMemo(
    () => ({
      userId: user?.id ?? null,
      role,
      organizationId: organization.id,
      fullName: user?.full_name ?? null,
    }),
    [user?.id, user?.full_name, role, organization.id]
  );
}

export function useAnalyticsDashboard(params: AnalyticsQueryParams) {
  const actor = useAnalyticsActor();
  return useQuery({
    queryKey: analyticsKeys.dashboard(actor, params),
    queryFn: () => analyticsService.getAnalyticsDashboard(params, actor),
    enabled: actor.role !== null,
    placeholderData: (previousData) => {
      if (!previousData) return undefined;
      const sameActorAndOrg =
        previousData.actorScope.role === actor.role &&
        previousData.actorScope.organizationId === actor.organizationId &&
        previousData.actorScope.userId === actor.userId;
      return sameActorAndOrg ? previousData : undefined;
    },
  });
}

export function useGenerateAnalyticsReport() {
  const actor = useAnalyticsActor();
  return useMutation({
    mutationFn: ({
      reportType,
      params,
    }: {
      reportType: AnalyticsReportType;
      params: AnalyticsQueryParams;
    }) => analyticsService.buildAnalyticsReport(reportType, params, actor),
  });
}
