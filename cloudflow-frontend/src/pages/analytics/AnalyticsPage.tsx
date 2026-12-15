import { BarChart3, RefreshCw } from "lucide-react";
import { useMemo, useState } from "react";

import {
  AnalyticsFilterBar,
  AnalyticsReportExport,
  AnalyticsSummaryCards,
  IncidentAnalyticsSection,
  ProjectAnalyticsSection,
  SLAAnalyticsSection,
  TaskAnalyticsSection,
  TeamPerformanceTable,
} from "@/components/analytics";
import { Badge, Button, Skeleton, SkeletonCard } from "@/components/common";
import { PageHeader } from "@/components/layout/PageHeader";
import { useAnalyticsDashboard } from "@/hooks/useAnalytics";
import { useAuth } from "@/hooks/useAuth";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { ANALYTICS_DATA_MODE } from "@/services/analytics.service";
import type {
  AnalyticsDateRange,
  AnalyticsFilters,
  AnalyticsQueryParams,
} from "@/types/analytics.types";
import { ROLES, ROLE_LABELS } from "@/types/roles";
import { resolveDateRangeWindow } from "@/utils/analyticsDates";
import { cn } from "@/utils/cn";

type AnalyticsSectionTab =
  | "ALL"
  | "PROJECTS_TASKS"
  | "INCIDENTS_SLA"
  | "WORKLOAD_REPORTS";

const INITIAL_FILTERS: AnalyticsFilters = {
  organizationId: "all",
  projectId: "all",
  teamId: "all",
  taskStatus: "all",
  taskPriority: "all",
  incidentSeverity: "all",
  incidentStatus: "all",
};

export function AnalyticsPage() {
  const { role, organization } = useAuth();
  const [dateRange, setDateRange] = useState<AnalyticsDateRange>(() =>
    resolveDateRangeWindow("ALL_TIME")
  );
  const [filters, setFilters] = useState<AnalyticsFilters>(INITIAL_FILTERS);
  const [activeTab, setActiveTab] = useState<AnalyticsSectionTab>("ALL");

  const queryParams: AnalyticsQueryParams = useMemo(
    () => ({
      dateRange,
      filters,
    }),
    [dateRange, filters]
  );

  const query = useAnalyticsDashboard(queryParams);
  const data = query.data;
  const isPersonalOnly =
    data?.actorScope.isPersonalOnly ?? role === ROLES.EMPLOYEE;

  const handleReset = () => {
    setDateRange(resolveDateRangeWindow("ALL_TIME"));
    setFilters(INITIAL_FILTERS);
  };

  const tabs: Array<{ id: AnalyticsSectionTab; label: string }> = isPersonalOnly
    ? [
        { id: "ALL", label: "All Personal Views" },
        { id: "PROJECTS_TASKS", label: "My Tasks" },
        { id: "WORKLOAD_REPORTS", label: "Workload & Export" },
      ]
    : [
        { id: "ALL", label: "Overview (All)" },
        { id: "PROJECTS_TASKS", label: "Projects & Tasks" },
        { id: "INCIDENTS_SLA", label: "Incidents & SLA" },
        { id: "WORKLOAD_REPORTS", label: "Workload & Reports" },
      ];

  const effectiveTab =
    isPersonalOnly && activeTab === "INCIDENTS_SLA" ? "ALL" : activeTab;

  return (
    <DashboardLayout
      breadcrumbs={[
        {
          label:
            role === ROLES.SUPER_ADMIN
              ? "Platform"
              : organization.name ?? "Workspace",
          href: "/dashboard",
        },
        { label: "Analytics & Reporting" },
      ]}
    >
      <PageHeader
        title="Analytics & Reporting"
        description={
          data?.actorScope.scopeDescription ??
          "Role-scoped operational analytics aggregated from workspace modules."
        }
        badge={
          <div className="flex flex-wrap items-center gap-2">
            {ANALYTICS_DATA_MODE === "mock" && (
              <Badge variant="warning">Mock data · Simulated SLA</Badge>
            )}
            {role && <Badge variant="brand">{ROLE_LABELS[role]}</Badge>}
          </div>
        }
        actions={
          <Button
            variant="outline"
            size="sm"
            leftIcon={<RefreshCw className="h-4 w-4" />}
            loading={query.isFetching}
            onClick={() => void query.refetch()}
          >
            Refresh
          </Button>
        }
      />

      <div className="space-y-6">
        <AnalyticsFilterBar
          dateRange={dateRange}
          filters={filters}
          filterOptions={
            data?.filterOptions ?? {
              organizations: [],
              projects: [],
              teams: [],
            }
          }
          isPersonalOnly={isPersonalOnly}
          onDateRangeChange={setDateRange}
          onFiltersChange={setFilters}
          onReset={handleReset}
        />

        {query.isLoading ? (
          <div className="space-y-4" role="status" aria-label="Loading analytics">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
            <Skeleton className="h-64 w-full" />
            <span className="sr-only">Loading analytics data</span>
          </div>
        ) : query.isError ? (
          <div
            role="alert"
            className="rounded-lg border border-status-danger-border bg-status-danger-bg p-6"
          >
            <h2 className="font-semibold text-status-danger-text">
              Analytics could not be loaded
            </h2>
            <p className="mt-1 text-sm text-status-danger-text">
              {query.error instanceof Error
                ? query.error.message
                : "An unexpected error occurred while aggregating metrics."}
            </p>
            <Button
              className="mt-4"
              variant="danger"
              size="sm"
              onClick={() => void query.refetch()}
            >
              Retry
            </Button>
          </div>
        ) : data ? (
          <>
            <AnalyticsSummaryCards
              summary={data.summary}
              taskAnalytics={data.taskAnalytics}
              isPersonalOnly={isPersonalOnly}
            />

            <div
              role="tablist"
              aria-label="Analytics sections"
              className="flex flex-wrap gap-1.5 border-b border-surface-border pb-2"
            >
              {tabs.map((tab) => {
                const selected = effectiveTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                      selected
                        ? "bg-brand-600 text-white"
                        : "text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary"
                    )}
                  >
                    <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {!isPersonalOnly &&
              (effectiveTab === "ALL" || effectiveTab === "PROJECTS_TASKS") && (
                <ProjectAnalyticsSection data={data.projectAnalytics} />
              )}

            {(effectiveTab === "ALL" || effectiveTab === "PROJECTS_TASKS") && (
              <TaskAnalyticsSection
                data={data.taskAnalytics}
                trends={data.trends}
                workflowAnalytics={data.workflowAnalytics}
                isPersonalOnly={isPersonalOnly}
              />
            )}

            {!isPersonalOnly &&
              (effectiveTab === "ALL" || effectiveTab === "INCIDENTS_SLA") && (
                <>
                  <IncidentAnalyticsSection
                    data={data.incidentAnalytics}
                    trends={data.trends}
                  />
                  <SLAAnalyticsSection
                    data={data.slaAnalytics}
                    trends={data.trends}
                  />
                </>
              )}

            {(effectiveTab === "ALL" ||
              effectiveTab === "WORKLOAD_REPORTS") && (
              <>
                <TeamPerformanceTable
                  teams={data.teamPerformance}
                  users={data.userPerformance}
                  isPersonalOnly={isPersonalOnly}
                />
                <AnalyticsReportExport
                  queryParams={queryParams}
                  isPersonalOnly={isPersonalOnly}
                />
              </>
            )}
          </>
        ) : null}
      </div>
    </DashboardLayout>
  );
}
