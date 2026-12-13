import { Archive, ExternalLink, FolderKanban, MoreHorizontal } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Avatar,
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  Dropdown,
  Pagination,
  Select,
  Table,
  type TableColumn,
} from "@/components/common";
import { RECENT_PROJECTS, type ProjectSummary } from "@/data/dashboardMock";
import { useToast } from "@/hooks/useToast";
import type { SemanticVariant } from "@/types/design";

const STATUS_VARIANT: Record<ProjectSummary["status"], SemanticVariant> = {
  Active: "success",
  "On Hold": "warning",
  Planned: "info",
  Completed: "brand",
};

const PAGE_SIZE = 4;

export function RecentProjectsTable({
  searchQuery,
  projects: projectRows = RECENT_PROJECTS,
}: {
  searchQuery: string;
  projects?: ProjectSummary[];
}) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [archivedIds, setArchivedIds] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [archiveTarget, setArchiveTarget] = useState<ProjectSummary | null>(null);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projectRows.filter((proj) => !archivedIds.includes(proj.id)).filter((proj) => {
      const matchesStatus =
        statusFilter === "all" || proj.status === statusFilter;
      const matchesSearch =
        !q ||
        proj.key.toLowerCase().includes(q) ||
        proj.name.toLowerCase().includes(q) ||
        proj.team.toLowerCase().includes(q) ||
        proj.lead.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [archivedIds, projectRows, searchQuery, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredProjects.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRows = filteredProjects.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const columns: TableColumn<ProjectSummary>[] = [
    {
      key: "project",
      header: "Project",
      render: (row) => (
        <div className="flex items-center gap-3">
          <span className="rounded bg-brand-50 px-2 py-0.5 font-mono text-xs font-semibold text-brand-700">
            {row.key}
          </span>
          <div>
            <p className="font-medium text-ink-primary">{row.name}</p>
            <p className="text-xs text-ink-muted">{row.team}</p>
          </div>
        </div>
      ),
    },
    {
      key: "lead",
      header: "Lead",
      render: (row) => (
        <div className="flex items-center gap-2">
          <Avatar name={row.lead} size="xs" />
          <span className="text-sm text-ink-secondary">{row.lead}</span>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge variant={STATUS_VARIANT[row.status]} dot size="sm">
          {row.status}
        </Badge>
      ),
    },
    {
      key: "workload",
      header: "Tasks / Incidents",
      render: (row) => (
        <div className="flex items-center gap-2 text-xs tabular-nums">
          <span className="text-ink-primary font-medium">
            {row.openTasks} tasks
          </span>
          <span className="text-ink-muted">·</span>
          <span
            className={
              row.openIncidents > 0
                ? "font-semibold text-status-danger-text"
                : "text-ink-muted"
            }
          >
            {row.openIncidents} inc
          </span>
        </div>
      ),
    },
    {
      key: "sla",
      header: "SLA Health",
      render: (row) => (
        <span className="font-mono text-xs font-medium text-ink-primary tabular-nums">
          {row.slaHealth}
        </span>
      ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      render: (row) => (
        <Dropdown
          label={`Actions for ${row.name}`}
          align="right"
          trigger={
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-muted hover:bg-surface-subtle hover:text-ink-primary">
              <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
            </span>
          }
          items={[
            {
              id: "open",
              label: "Open project view",
              icon: <ExternalLink className="h-4 w-4" />,
              onClick: () => navigate("/projects"),
            },
            {
              id: "archive",
              label: "Archive project",
              icon: <Archive className="h-4 w-4" />,
              danger: true,
              dividerBefore: true,
              onClick: () => setArchiveTarget(row),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <>
      <Card>
        <CardHeader
          action={
            <div className="w-40">
              <Select
                aria-label="Filter projects by status"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                options={[
                  { value: "all", label: "All Statuses" },
                  { value: "Active", label: "Active" },
                  { value: "On Hold", label: "On Hold" },
                  { value: "Planned", label: "Planned" },
                  { value: "Completed", label: "Completed" },
                ]}
              />
            </div>
          }
        >
          <CardTitle>Recent Projects</CardTitle>
          <CardDescription>
            Active delivery initiatives and linked incident SLA compliance
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <Table
            columns={columns}
            data={paginatedRows}
            rowKey={(row) => row.id}
            onRowClick={(row) => navigate(`/projects?project=${encodeURIComponent(row.id)}`)}
            emptyIcon={<FolderKanban className="h-6 w-6" />}
            emptyTitle="No matching projects"
            emptyDescription="No sample projects matched the current search or status filter."
          />

          <Pagination
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={filteredProjects.length}
            pageSize={PAGE_SIZE}
            onPageChange={setCurrentPage}
          />
        </CardContent>
      </Card>

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        onConfirm={() => {
          if (!archiveTarget) return;
          setArchivedIds((prev) => [...prev, archiveTarget.id]);
          showToast({
            title: `Archived ${archiveTarget.key}`,
            description: `${archiveTarget.name} removed from the active demo table.`,
            variant: "warning",
          });
          setArchiveTarget(null);
        }}
        title="Archive project?"
        description={
          archiveTarget
            ? `Are you sure you want to archive ${archiveTarget.name} (${archiveTarget.key})? This demo action updates local UI state only.`
            : ""
        }
        confirmLabel="Archive"
        variant="danger"
      />
    </>
  );
}
