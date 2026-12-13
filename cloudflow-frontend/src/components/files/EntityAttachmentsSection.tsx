import { ExternalLink, Paperclip, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  EmptyState,
  LoadingIndicator,
  Modal,
} from "@/components/common";
import { FileCategoryIcon } from "@/components/files/FileCategoryIcon";
import { FileUploadZone } from "@/components/files/FileUploadZone";
import { FileVisibilityBadge } from "@/components/files/FileVisibilityBadge";
import {
  useDeleteFile,
  useFileActor,
  useIncidentFiles,
  useProjectFiles,
  useTaskFiles,
} from "@/hooks/useFiles";
import { useToast } from "@/hooks/useToast";
import { canDeleteFile, canUploadFileToEntity } from "@/mocks/fileMock";
import { formatFileSize } from "@/schemas/file.schema";
import type { FileEntityType, ManagedFile } from "@/types/file.types";

export interface EntityAttachmentsSectionProps {
  entityType: Exclude<FileEntityType, "NONE">;
  entityId: number;
  entityLabel: string;
}

export function EntityAttachmentsSection({
  entityType,
  entityId,
  entityLabel,
}: EntityAttachmentsSectionProps) {
  const actor = useFileActor();
  const { showToast } = useToast();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<ManagedFile | null>(null);

  const projectQuery = useProjectFiles(entityType === "PROJECT" ? entityId : 0);
  const taskQuery = useTaskFiles(entityType === "TASK" ? entityId : 0);
  const incidentQuery = useIncidentFiles(
    entityType === "INCIDENT" ? entityId : 0
  );
  const deleteMutation = useDeleteFile();

  const activeQuery =
    entityType === "PROJECT"
      ? projectQuery
      : entityType === "TASK"
        ? taskQuery
        : incidentQuery;

  const files = activeQuery.data ?? [];
  const canUpload = canUploadFileToEntity(entityType, entityId, actor);

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    try {
      await deleteMutation.mutateAsync(confirmDelete.id);
      showToast({
        title: "Attachment removed",
        description: `${confirmDelete.displayName} deleted from local mock store.`,
        variant: "info",
      });
      setConfirmDelete(null);
    } catch (error) {
      showToast({
        title: "Could not delete attachment",
        description:
          error instanceof Error ? error.message : "Permission denied.",
        variant: "danger",
      });
      setConfirmDelete(null);
    }
  };

  return (
    <>
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Paperclip className="h-4 w-4 text-brand-500" aria-hidden="true" />
              Attachments · {entityLabel}
              <Badge variant="neutral" size="sm">
                {files.length}
              </Badge>
            </CardTitle>
            <CardDescription>
              Simulated local file metadata linked to this{" "}
              {entityType.toLowerCase()} (no Amazon S3 storage used).
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/files">
              <Button
                variant="outline"
                size="sm"
                rightIcon={<ExternalLink className="h-3.5 w-3.5" />}
              >
                Files Library
              </Button>
            </Link>
            {canUpload && (
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={() => setUploadOpen(true)}
              >
                Attach Files
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent>
          {activeQuery.isLoading ? (
            <LoadingIndicator label="Loading attachments..." />
          ) : files.length === 0 ? (
            <EmptyState
              icon={<Paperclip className="h-5 w-5" />}
              title="No attachments linked"
              description={`Attach diagrams, logs, or supporting specifications to ${entityLabel}.`}
              actionLabel={canUpload ? "Attach Files" : undefined}
              onAction={canUpload ? () => setUploadOpen(true) : undefined}
            />
          ) : (
            <ul className="space-y-2.5">
              {files.map((file) => {
                const deletable = canDeleteFile(file, actor);
                return (
                  <li
                    key={file.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-surface-border bg-surface-subtle/40 px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <FileCategoryIcon category={file.category} size="sm" />
                      <div className="min-w-0">
                        <Link
                          to={`/files/${file.id}`}
                          className="block truncate font-semibold text-brand-600 hover:underline"
                        >
                          {file.displayName}
                        </Link>
                        <p className="truncate text-2xs text-ink-muted">
                          <span className="font-mono">
                            {file.originalFilename}
                          </span>{" "}
                          · {formatFileSize(file.sizeBytes)} ·{" "}
                          {file.uploadedByName} · {file.uploadedAt.slice(0, 10)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <FileVisibilityBadge visibility={file.visibility} />
                      {deletable && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-label={`Delete ${file.displayName}`}
                          onClick={() => setConfirmDelete(file)}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-status-danger-text" />
                        </Button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title={`Attach Files to ${entityLabel}`}
        description="Files stay inside your browser session; metadata is stored in local mock memory."
      >
        <FileUploadZone
          defaultEntityType={entityType}
          defaultEntityId={entityId}
          lockEntity
          onUploaded={(_files, hasFailures) => {
            if (!hasFailures) setUploadOpen(false);
          }}
        />
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        loading={deleteMutation.isPending}
        variant="danger"
        title="Delete attachment?"
        description={
          confirmDelete
            ? `Remove "${confirmDelete.displayName}" (${confirmDelete.originalFilename}) from local mock storage?`
            : ""
        }
        confirmLabel="Delete Attachment"
        onConfirm={() => void handleConfirmDelete()}
      />
    </>
  );
}
