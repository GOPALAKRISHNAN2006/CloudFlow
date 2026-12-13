import { Building2, Clock, Files, HardDrive, Layers } from "lucide-react";
import { Link } from "react-router-dom";

import { Badge, Card, CardContent, CardHeader, CardTitle } from "@/components/common";
import { formatFileSize } from "@/schemas/file.schema";
import {
  FILE_CATEGORY_LABELS,
  type FileMetrics,
} from "@/types/file.types";

export function FileMetricsCards({
  metrics,
  showDetails = false,
}: {
  metrics: FileMetrics;
  showDetails?: boolean;
}) {
  const topCategory = [...metrics.byCategory].sort(
    (a, b) => b.count - a.count
  )[0];

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-ink-muted">Total Files</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-ink-primary">
                {metrics.totalFiles}
              </p>
            </div>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
              <Files className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-ink-muted">
                Mock Storage Used
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-ink-primary">
                {formatFileSize(metrics.totalSizeBytes)}
              </p>
            </div>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-status-info-bg text-status-info-text">
              <HardDrive className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-ink-muted">
                Top Category
              </p>
              <p className="mt-1 text-lg font-bold text-ink-primary">
                {topCategory && topCategory.count > 0
                  ? `${FILE_CATEGORY_LABELS[topCategory.category]} (${topCategory.count})`
                  : "None"}
              </p>
            </div>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-status-success-bg text-status-success-text">
              <Layers className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-ink-muted">
                Recent Uploads
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-ink-primary">
                {metrics.recentUploads.length}
              </p>
            </div>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-status-warning-bg text-status-warning-text">
              <Clock className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
        </Card>
      </div>

      {showDetails && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Storage by Category</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {metrics.byCategory.map((bucket) => (
                <Badge key={bucket.category} variant="neutral" size="sm">
                  {FILE_CATEGORY_LABELS[bucket.category]}: {bucket.count} (
                  {formatFileSize(bucket.sizeBytes)})
                </Badge>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Building2 className="h-4 w-4 text-brand-500" />
                {metrics.byOrganization.length > 1
                  ? "Storage by Organization (Simulated)"
                  : "Recent Mock Uploads"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {metrics.byOrganization.length > 1 ? (
                metrics.byOrganization.map((org) => (
                  <div
                    key={org.organizationId}
                    className="flex items-center justify-between rounded border border-surface-border px-3 py-1.5"
                  >
                    <span className="font-medium text-ink-primary">
                      {org.organizationName}
                    </span>
                    <span className="tabular-nums text-ink-secondary">
                      {org.count} files · {formatFileSize(org.sizeBytes)}
                    </span>
                  </div>
                ))
              ) : metrics.recentUploads.length === 0 ? (
                <p className="text-ink-muted">No recent uploads.</p>
              ) : (
                metrics.recentUploads.slice(0, 3).map((file) => (
                  <div
                    key={file.id}
                    className="flex items-center justify-between gap-2 rounded border border-surface-border px-3 py-1.5"
                  >
                    <Link
                      to={`/files/${file.id}`}
                      className="truncate font-medium text-brand-600 hover:underline"
                    >
                      {file.displayName}
                    </Link>
                    <span className="shrink-0 tabular-nums text-ink-muted">
                      {formatFileSize(file.sizeBytes)}
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
