import { apiClient, parseApiError } from "@/api/client";
import {
  mockBuildAnalyticsReport,
  mockGetAnalyticsDashboard,
} from "@/mocks/analyticsMock";
import type {
  AnalyticsActorContext,
  AnalyticsDashboardData,
  AnalyticsQueryParams,
  AnalyticsReport,
  AnalyticsReportType,
} from "@/types/analytics.types";
import type { APIResponse } from "@/types/api";

// FastAPI currently exposes only /api/v1/health/live; keep mock mode explicit.
export const ANALYTICS_DATA_MODE: "mock" | "api" = "mock";

export const ANALYTICS_ENDPOINTS = {
  dashboard: "/analytics",
  report: (type: AnalyticsReportType) => `/analytics/reports/${type.toLowerCase()}`,
} as const;

export const analyticsService = {
  async getAnalyticsDashboard(
    params: AnalyticsQueryParams,
    actor: AnalyticsActorContext
  ): Promise<AnalyticsDashboardData> {
    if (ANALYTICS_DATA_MODE === "mock") {
      return mockGetAnalyticsDashboard(params, actor);
    }

    try {
      const response = await apiClient.get<APIResponse<AnalyticsDashboardData>>(
        ANALYTICS_ENDPOINTS.dashboard,
        {
          params: {
            preset: params.dateRange.preset,
            start_date: params.dateRange.startDate,
            end_date: params.dateRange.endDate,
            organization_id:
              params.filters.organizationId === "all"
                ? undefined
                : params.filters.organizationId,
            project_id:
              params.filters.projectId === "all"
                ? undefined
                : params.filters.projectId,
            team_id:
              params.filters.teamId === "all" ? undefined : params.filters.teamId,
            task_status:
              params.filters.taskStatus === "all"
                ? undefined
                : params.filters.taskStatus,
            task_priority:
              params.filters.taskPriority === "all"
                ? undefined
                : params.filters.taskPriority,
            incident_severity:
              params.filters.incidentSeverity === "all"
                ? undefined
                : params.filters.incidentSeverity,
            incident_status:
              params.filters.incidentStatus === "all"
                ? undefined
                : params.filters.incidentStatus,
          },
        }
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  async buildAnalyticsReport(
    reportType: AnalyticsReportType,
    params: AnalyticsQueryParams,
    actor: AnalyticsActorContext
  ): Promise<AnalyticsReport> {
    if (ANALYTICS_DATA_MODE === "mock") {
      return mockBuildAnalyticsReport(reportType, params, actor);
    }

    try {
      const response = await apiClient.get<APIResponse<AnalyticsReport>>(
        ANALYTICS_ENDPOINTS.report(reportType),
        { params }
      );
      return response.data.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },
};
