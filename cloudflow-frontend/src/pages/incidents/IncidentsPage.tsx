import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  BarChart3,
  Plus,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import {
  Badge,
  Button,
  Card,
  EmptyState,
  Pagination,
  Skeleton,
} from "@/components/common";
import { PageHeader } from "@/components/layout";
import { IncidentAssignmentModal } from "@/components/incidents/IncidentAssignmentModal";
import { IncidentCard } from "@/components/incidents/IncidentCard";
import { IncidentFilters } from "@/components/incidents/IncidentFilters";
import { IncidentMetricsCards } from "@/components/incidents/IncidentMetricsCards";
import { IncidentTable } from "@/components/incidents/IncidentTable";
import { useAuth } from "@/hooks/useAuth";
import {
  useAssignIncident,
  useIncidentActor,
  useIncidentMetrics,
  useIncidentsList,
} from "@/hooks/useIncidents";
import { useProjectsList } from "@/hooks/useProjects";
import { useToast } from "@/hooks/useToast";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import {
  canAssignIncident,
  canCreateIncident,
  canEditIncident,
} from "@/mocks/incidentMock";
import { INCIDENT_DATA_MODE } from "@/services/incident.service";
import { teamService } from "@/services/team.service";
import { userService } from "@/services/user.service";
import type {
  Incident,
  IncidentCategory,
  IncidentPriority,
  IncidentSeverity,
  IncidentSortField,
  IncidentStatus,
  SortDirection,
} from "@/types/incident.types";
import { ROLES } from "@/types/roles";

const IncidentMetricsCharts = lazy(() =>
  import("@/components/incidents/IncidentMetricsCharts").then((mod) => ({
    default: mod.IncidentMetricsCharts,
  }))
);

const PAGE_SIZE = 6;

export function IncidentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { role, organization } = useAuth();
  const actor = useIncidentActor();
  const { showToast } = useToast();

  const canCreate = canCreateIncident(actor);
  const initialQuerySearch = searchParams.get("incidentId") ?? "";

  useEffect(() => {
    if (searchParams.get("create") === "true" && canCreate) {
      navigate("/incidents/new", { replace: true });
    }
  }, [canCreate, navigate, searchParams]);

  const [search, setSearch] = useState(initialQuerySearch);
  const [severity, setSeverity] = useState<IncidentSeverity | "all">("all");
  const [priority, setPriority] = useState<IncidentPriority | "all">("all");
  const [status, setStatus] = useState<IncidentStatus | "all">("all");
  const [category, setCategory] = useState<IncidentCategory | "all">("all");
  const [assigneeId, setAssigneeId] = useState<number | "all" | "unassigned">(
    "all"
  );
  const [projectId, setProjectId] = useState<number | "all">("all");
  const [sortBy, setSortBy] = useState<IncidentSortField>("createdAt");
  const [sortOrder, setSortOrder] = useState<SortDirection>("desc");
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [showCharts, setShowCharts] = useState(false);
  const [page, setPage] = useState(1);
  const [assignTarget, setAssignTarget] = useState<Incident | null>(null);

  const incidentsQuery = useIncidentsList({
    search,
    severity,
    priority,
    status,
    category,
    assigneeId,
    projectId,
    sortBy,
    sortOrder,
    page,
    pageSize: PAGE_SIZE,
  });

  const metricsQuery = useIncidentMetrics();
  const projectsQuery = useProjectsList({ pageSize: 50 });

  const usersQuery = useQuery({
    queryKey: ["users", "incident-filters", role, organization.id],
    queryFn: () =>
      userService.listUsers(
        { pageSize: 50 },
        { role, organizationId: organization.id }
      ),
  });

  const teamsQuery = useQuery({
    queryKey: ["teams", "incident-assign", role, organization.id],
    queryFn: () =>
      teamService.listTeams(
        { pageSize: 50 },
        { role, organizationId: organization.id }
      ),
  });

  const assignMutation = useAssignIncident(assignTarget?.id ?? 0);

  const hasActiveFilters =
    search.trim().length > 0 ||
    severity !== "all" ||
    priority !== "all" ||
    status !== "all" ||
    category !== "all" ||
    assigneeId !== "all" ||
    projectId !== "all";

  const resetFilters = () => {
    setSearch("");
    setSeverity("all");
    setPriority("all");
    setStatus("all");
    setCategory("all");
    setAssigneeId("all");
    setProjectId("all");
    setSortBy("createdAt");
    setSortOrder("desc");
    setPage(1);
  };

  const items = incidentsQuery.data?.items ?? [];

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: "Dashboard", href: "/dashboard" },
        { label: "Incidents" },
      ]}
    >
      <div className="space-y-6">
        <PageHeader
          title="Incidents"
          description={
            role === ROLES.SUPER_ADMIN
              ? "Platform-wide read visibility across organization incidents and simulated SLA metrics."
              : "Report, triage, assign, and resolve operational incidents inside your organization."
          }
          badge={
            <Badge
              variant={INCIDENT_DATA_MODE === "mock" ? "warning" : "success"}
              dot
            >
              {INCIDENT_DATA_MODE === "mock" ? "Mock data" : "Live data"}
            </Badge>
          }
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                leftIcon={<BarChart3 className="h-4 w-4" />}
                onClick={() => setShowCharts((prev) => !prev)}
              >
                {showCharts ? "Hide Charts" : "Incident Analytics"}
              </Button>
              {canCreate && (
                <Button
                  variant="primary"
                  leftIcon={<Plus className="h-4 w-4" />}
                  onClick={() => navigate("/incidents/new")}
                >
                  Report Incident
                </Button>
              )}
            </div>
          }
        />

        {metricsQuery.data && (
          <IncidentMetricsCards metrics={metricsQuery.data} />
        )}

        {showCharts && metricsQuery.data && (
          <Suspense fallback={<Skeleton className="h-64 w-full" />}>
            <IncidentMetricsCharts metrics={metricsQuery.data} />
          </Suspense>
        )}

        <IncidentFilters
          search={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          severity={severity}
          onSeverityChange={(v) => {
            setSeverity(v);
            setPage(1);
          }}
          priority={priority}
          onPriorityChange={(v) => {
            setPriority(v);
            setPage(1);
          }}
          status={status}
          onStatusChange={(v) => {
            setStatus(v);
            setPage(1);
          }}
          category={category}
          onCategoryChange={(v) => {
            setCategory(v);
            setPage(1);
          }}
          assigneeId={assigneeId}
          onAssigneeChange={(v) => {
            setAssigneeId(v);
            setPage(1);
          }}
          projectId={projectId}
          onProjectChange={(v) => {
            setProjectId(v);
            setPage(1);
          }}
          sortBy={sortBy}
          onSortByChange={(v) => {
            setSortBy(v);
            setPage(1);
          }}
          sortOrder={sortOrder}
          onSortOrderToggle={() => {
            setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
            setPage(1);
          }}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          projects={projectsQuery.data?.items ?? []}
          users={usersQuery.data?.items ?? []}
          hasActiveFilters={hasActiveFilters}
          onReset={resetFilters}
        />

        {incidentsQuery.isError ? (
          <Card className="p-8 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-status-danger-bg text-status-danger-text">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-3 text-base font-semibold text-ink-primary">
              Failed to load incidents
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              {incidentsQuery.error instanceof Error
                ? incidentsQuery.error.message
                : "An unexpected error occurred."}
            </p>
            <Button
              className="mt-4"
              variant="outline"
              leftIcon={<RefreshCw className="h-4 w-4" />}
              onClick={() => void incidentsQuery.refetch()}
            >
              Retry
            </Button>
          </Card>
        ) : viewMode === "grid" && incidentsQuery.isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <Card key={`inc-skel-${idx}`} className="p-5 space-y-3">
                <Skeleton className="h-5 w-28" />
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-12 w-full" />
              </Card>
            ))}
          </div>
        ) : !incidentsQuery.isLoading && items.length === 0 ? (
          <EmptyState
            icon={<ShieldAlert className="h-6 w-6" />}
            title={
              hasActiveFilters
                ? "No matching incidents"
                : "No incidents found"
            }
            description={
              hasActiveFilters
                ? "No incidents match your current search or filter settings."
                : canCreate
                  ? "Report an operational incident to begin triage and tracking."
                  : "No incidents are currently visible in your scope."
            }
            actionLabel={
              hasActiveFilters
                ? "Reset filters"
                : canCreate
                  ? "Report Incident"
                  : undefined
            }
            onAction={
              hasActiveFilters
                ? resetFilters
                : () => navigate("/incidents/new")
            }
          />
        ) : viewMode === "table" ? (
          <IncidentTable
            incidents={items}
            loading={incidentsQuery.isLoading}
            canEditIncident={(inc) => canEditIncident(inc, actor)}
            canAssignIncident={(inc) => canAssignIncident(inc, actor)}
            onRequestAssign={setAssignTarget}
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {items.map((inc) => (
              <IncidentCard
                key={inc.id}
                incident={inc}
                canEdit={canEditIncident(inc, actor)}
              />
            ))}
          </div>
        )}

        {incidentsQuery.data && incidentsQuery.data.total > 0 && (
          <Pagination
            currentPage={incidentsQuery.data.page}
            totalPages={incidentsQuery.data.totalPages}
            totalItems={incidentsQuery.data.total}
            pageSize={incidentsQuery.data.pageSize}
            onPageChange={setPage}
          />
        )}
      </div>

      {assignTarget && (
        <IncidentAssignmentModal
          open={Boolean(assignTarget)}
          onClose={() => setAssignTarget(null)}
          incident={assignTarget}
          organizationUsers={usersQuery.data?.items ?? []}
          organizationTeams={teamsQuery.data?.items ?? []}
          loading={assignMutation.isPending}
          onAssign={async (payload) => {
            const updated = await assignMutation.mutateAsync(payload);
            showToast({
              title: "Incident assignment updated",
              description: `${updated.incidentNumber} assigned to ${updated.assigneeName ?? "Unassigned"} (${updated.teamName}).`,
              variant: "success",
            });
          }}
        />
      )}
    </DashboardLayout>
  );
}
