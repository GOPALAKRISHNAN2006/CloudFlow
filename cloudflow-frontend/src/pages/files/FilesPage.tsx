import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpDown,
  BarChart3,
  Eye,
  FolderOpen,
  LayoutGrid,
  List,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  Badge,
  Button,
  Card,
  CardContent,
  ConfirmDialog,
  Dropdown,
  EmptyState,
  Input,
  Pagination,
  Select,
  Table,
  type DropdownItem,
  type TableColumn,
} from "@/components/common";
import { FileCategoryIcon } from "@/components/files/FileCategoryIcon";
import { FileMetricsCards } from "@/components/files/FileMetricsCards";
import { FileVisibilityBadge } from "@/components/files/FileVisibilityBadge";
import { PageHeader } from "@/components/layout";
import { useAuth } from "@/hooks/useAuth";
import {
  useDeleteFile,
  useFileActor,
  useFileMetrics,
  useFilesList,
} from "@/hooks/useFiles";
import { useToast } from "@/hooks/useToast";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { canDeleteFile } from "@/mocks/fileMock";
import { formatFileSize } from "@/schemas/file.schema";
import { FILE_DATA_MODE } from "@/services/file.service";
import { userService } from "@/services/user.service";
import {
  FILE_CATEGORY_LABELS,
  FILE_ENTITY_TYPE_LABELS,
  type FileCategory,
  type FileEntityType,
  type FileSortField,
  type FileSortOrder,
  type ManagedFile,
} from "@/types/file.types";
import { ROLES } from "@/types/roles";

const PAGE_SIZE = 6;

function resolveEntityRoute(file: ManagedFile): string | null {
  if (file.relatedEntityId === null) return null;
  switch (file.relatedEntityType) {
    case "PROJECT":
      return `/projects/${file.relatedEntityId}`;
    case "TASK":
      return `/tasks/${file.relatedEntityId}`;
    case "INCIDENT":
      return `/incidents/${file.relatedEntityId}`;
    default:
      return null;
  }
}

export function FilesPage() {
  const navigate = useNavigate();
  const { role, organization } = useAuth();
  const actor = useFileActor();
  const { showToast } = useToast();

  const canUpload = role !== ROLES.SUPER_ADMIN && organization.id !== null;

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<FileCategory | "all">("all");
  const [uploadedByUserId, setUploadedByUserId] = useState<number | "all">(
    "all"
  );
  const [entityType, setEntityType] = useState<FileEntityType | "all">("all");
  const [uploadedAfter, setUploadedAfter] = useState("");
  const [sortBy, setSortBy] = useState<FileSortField>("uploadedAt");
  const [sortOrder, setSortOrder] = useState<FileSortOrder>("desc");
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [showMetricsDetails, setShowMetricsDetails] = useState(false);
  const [page, setPage] = useState(1);
  const [confirmDelete, setConfirmDelete] = useState<ManagedFile | null>(null);

  const filesQuery = useFilesList({
    search,
    category,
    uploadedByUserId,
    entityType,
    uploadedAfter,
    sortBy,
    sortOrder,
    page,
    pageSize: PAGE_SIZE,
  });
  const metricsQuery = useFileMetrics();
  const deleteMutation = useDeleteFile();

  const usersQuery = useQuery({
    queryKey: ["users", "files-filter", organization.id, role],
    queryFn: () =>
      userService.listUsers(
        { organizationId: organization.id ?? "all", pageSize: 50 },
        { role, organizationId: organization.id }
      ),
    enabled: role !== null,
  });

  const files = filesQuery.data?.items ?? [];

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    try {
      await deleteMutation.mutateAsync(confirmDelete.id);
      showToast({
        title: "File removed",
        description: `${confirmDelete.displayName} deleted from local mock store.`,
        variant: "info",
      });
      setConfirmDelete(null);
    } catch (error) {
      showToast({
        title: "Delete failed",
        description:
          error instanceof Error ? error.message : "Could not delete file.",
        variant: "danger",
      });
      setConfirmDelete(null);
    }
  };

  const columns: TableColumn<ManagedFile>[] = [
    {
      key: "file",
      header: "File",
      render: (file) => (
        <div className="flex min-w-[220px] max-w-xs items-center gap-3">
          <FileCategoryIcon category={file.category} size="sm" />
          <div className="min-w-0">
            <p className="truncate font-semibold text-ink-primary">
              {file.displayName}
            </p>
            <p className="truncate font-mono text-2xs text-ink-muted">
              {file.originalFilename}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "category",
      header: "Category",
      render: (file) => (
        <Badge variant="neutral" size="sm">
          {FILE_CATEGORY_LABELS[file.category]}
        </Badge>
      ),
    },
    {
      key: "entity",
      header: "Related Entity",
      render: (file) => {
        const href = resolveEntityRoute(file);
        if (!href) {
          return (
            <span className="text-xs text-ink-muted">Org Library</span>
          );
        }
        return (
          <Link
            to={href}
            onClick={(e) => e.stopPropagation()}
            className="text-xs font-mono font-medium text-brand-600 hover:underline"
          >
            {file.relatedEntityKey ?? FILE_ENTITY_TYPE_LABELS[file.relatedEntityType]}
          </Link>
        );
      },
    },
    {
      key: "visibility",
      header: "Visibility",
      render: (file) => <FileVisibilityBadge visibility={file.visibility} />,
    },
    {
      key: "uploader",
      header: "Uploader",
      render: (file) => (
        <span className="text-xs text-ink-secondary">
          {file.uploadedByName}
        </span>
      ),
    },
    {
      key: "size",
      header: "Size & Date",
      render: (file) => (
        <div className="text-xs tabular-nums text-ink-muted">
          <p className="font-medium text-ink-secondary">
            {formatFileSize(file.sizeBytes)}
          </p>
          <p className="text-2xs">{file.uploadedAt.slice(0, 10)}</p>
        </div>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (file) => {
        const items: DropdownItem[] = [
          {
            id: "view",
            label: "View details",
            icon: <Eye className="h-3.5 w-3.5" />,
            onClick: () => navigate(`/files/${file.id}`),
          },
          ...(canDeleteFile(file, actor)
            ? [
                {
                  id: "delete",
                  label: "Delete file",
                  icon: <Trash2 className="h-3.5 w-3.5" />,
                  danger: true,
                  onClick: () => setConfirmDelete(file),
                },
              ]
            : []),
        ];
        return (
          <div
            onClick={(e) => e.stopPropagation()}
            className="inline-flex justify-end"
          >
            <Dropdown
              align="right"
              trigger={
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-surface-border bg-surface-card text-ink-secondary hover:bg-surface-subtle">
                  <MoreHorizontal className="h-4 w-4" />
                </span>
              }
              items={items}
            />
          </div>
        );
      },
    },
  ];

  const categoryOptions = [
    { value: "all", label: "All categories" },
    ...(Object.keys(FILE_CATEGORY_LABELS) as FileCategory[]).map((c) => ({
      value: c,
      label: FILE_CATEGORY_LABELS[c],
    })),
  ];

  const uploaderOptions = [
    { value: "all", label: "All uploaders" },
    ...(usersQuery.data?.items ?? []).map((u) => ({
      value: String(u.id),
      label: u.fullName,
    })),
  ];

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: organization.name ?? "Workspace", href: "/dashboard" },
        { label: "Files & Attachments" },
      ]}
    >
      <div className="space-y-6">
        <PageHeader
          title="Files & Attachments"
          description="Browse tenant documents, incident diagnostics, and task artifacts in simulated local storage."
          badge={
            <Badge
              variant={FILE_DATA_MODE === "mock" ? "warning" : "success"}
              dot
            >
              {FILE_DATA_MODE === "mock"
                ? "Mock storage (No S3)"
                : "Live API"}
            </Badge>
          }
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<BarChart3 className="h-3.5 w-3.5" />}
                onClick={() => setShowMetricsDetails((prev) => !prev)}
              >
                {showMetricsDetails ? "Hide Breakdown" : "Storage Breakdown"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                loading={filesQuery.isFetching}
                onClick={() => {
                  void filesQuery.refetch();
                  void metricsQuery.refetch();
                }}
              >
                Refresh
              </Button>
              {canUpload && (
                <Button
                  leftIcon={<Plus className="h-4 w-4" />}
                  onClick={() => navigate("/files/upload")}
                >
                  Upload Files
                </Button>
              )}
            </div>
          }
        />

        {metricsQuery.data && (
          <FileMetricsCards
            metrics={metricsQuery.data}
            showDetails={showMetricsDetails}
          />
        )}

        <Card className="p-4 space-y-3">
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
            <Input
              aria-label="Search files"
              placeholder="Search name, filename, or key..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />

            <Select
              aria-label="Filter files by category"
              value={category}
              options={categoryOptions}
              onChange={(e) => {
                setCategory(e.target.value as FileCategory | "all");
                setPage(1);
              }}
            />

            <Select
              aria-label="Filter files by uploader"
              value={
                uploadedByUserId === "all" ? "all" : String(uploadedByUserId)
              }
              options={uploaderOptions}
              onChange={(e) => {
                setUploadedByUserId(
                  e.target.value === "all" ? "all" : Number(e.target.value)
                );
                setPage(1);
              }}
            />

            <Select
              aria-label="Filter files by related entity"
              value={entityType}
              options={[
                { value: "all", label: "All entities" },
                { value: "NONE", label: "Org Library" },
                { value: "PROJECT", label: "Projects" },
                { value: "TASK", label: "Tasks" },
                { value: "INCIDENT", label: "Incidents" },
              ]}
              onChange={(e) => {
                setEntityType(e.target.value as FileEntityType | "all");
                setPage(1);
              }}
            />

            <Input
              aria-label="Uploaded after date"
              type="date"
              value={uploadedAfter}
              onChange={(e) => {
                setUploadedAfter(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-surface-border pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <Select
                aria-label="Sort files by"
                value={sortBy}
                options={[
                  { value: "uploadedAt", label: "Sort: Upload date" },
                  { value: "displayName", label: "Sort: File name" },
                  { value: "sizeBytes", label: "Sort: File size" },
                  { value: "category", label: "Sort: Category" },
                ]}
                onChange={(e) => {
                  setSortBy(e.target.value as FileSortField);
                  setPage(1);
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                leftIcon={<ArrowUpDown className="h-3.5 w-3.5" />}
                onClick={() =>
                  setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))
                }
              >
                {sortOrder === "desc" ? "Desc" : "Asc"}
              </Button>
            </div>

            <div className="flex items-center gap-1 rounded-md border border-surface-border p-0.5">
              <Button
                type="button"
                variant={viewMode === "table" ? "primary" : "ghost"}
                size="sm"
                aria-label="Table view"
                onClick={() => setViewMode("table")}
              >
                <List className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                variant={viewMode === "grid" ? "primary" : "ghost"}
                size="sm"
                aria-label="Grid view"
                onClick={() => setViewMode("grid")}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </Card>

        {filesQuery.isError ? (
          <Card className="p-6 text-center">
            <p className="font-semibold text-status-danger-text">
              Could not load files
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              {filesQuery.error instanceof Error
                ? filesQuery.error.message
                : "Unexpected error."}
            </p>
            <Button
              className="mt-4"
              variant="outline"
              onClick={() => void filesQuery.refetch()}
            >
              Retry
            </Button>
          </Card>
        ) : files.length === 0 && !filesQuery.isLoading ? (
          <EmptyState
            icon={<FolderOpen className="h-6 w-6" />}
            title="No files match your filters"
            description="Adjust search criteria or simulate uploading a new document or diagnostic artifact."
            actionLabel={canUpload ? "Upload Files" : undefined}
            onAction={canUpload ? () => navigate("/files/upload") : undefined}
          />
        ) : viewMode === "table" ? (
          <div className="space-y-4">
            <Table
              data={files}
              columns={columns}
              loading={filesQuery.isLoading}
              rowKey={(f) => f.id}
              onRowClick={(f) => navigate(`/files/${f.id}`)}
            />
            {filesQuery.data && filesQuery.data.total > PAGE_SIZE && (
              <Pagination
                currentPage={filesQuery.data.page}
                totalPages={filesQuery.data.totalPages}
                totalItems={filesQuery.data.total}
                pageSize={filesQuery.data.pageSize}
                onPageChange={setPage}
              />
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {files.map((file) => (
                <Card
                  key={file.id}
                  className="cursor-pointer transition-colors hover:border-brand-300"
                  onClick={() => navigate(`/files/${file.id}`)}
                >
                  <CardContent className="space-y-3 pt-5 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <FileCategoryIcon category={file.category} />
                      <FileVisibilityBadge visibility={file.visibility} />
                    </div>
                    <div>
                      <p className="truncate text-sm font-semibold text-ink-primary">
                        {file.displayName}
                      </p>
                      <p className="truncate font-mono text-2xs text-ink-muted">
                        {file.originalFilename}
                      </p>
                    </div>
                    <p className="line-clamp-2 text-ink-secondary">
                      {file.description || "No description provided."}
                    </p>
                    <div className="flex items-center justify-between border-t border-surface-border pt-2 text-2xs text-ink-muted">
                      <span>{file.uploadedByName}</span>
                      <span className="tabular-nums">
                        {formatFileSize(file.sizeBytes)} ·{" "}
                        {file.uploadedAt.slice(0, 10)}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            {filesQuery.data && filesQuery.data.total > PAGE_SIZE && (
              <Pagination
                currentPage={filesQuery.data.page}
                totalPages={filesQuery.data.totalPages}
                totalItems={filesQuery.data.total}
                pageSize={filesQuery.data.pageSize}
                onPageChange={setPage}
              />
            )}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        loading={deleteMutation.isPending}
        variant="danger"
        title="Delete file?"
        description={
          confirmDelete
            ? `Delete "${confirmDelete.displayName}" (${confirmDelete.originalFilename}) from local mock storage?`
            : ""
        }
        confirmLabel="Delete File"
        onConfirm={() => void handleConfirmDelete()}
      />
    </DashboardLayout>
  );
}
