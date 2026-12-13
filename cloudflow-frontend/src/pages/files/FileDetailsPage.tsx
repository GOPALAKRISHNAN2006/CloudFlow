import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  Calendar,
  EyeOff,
  FolderKanban,
  HardDrive,
  Save,
  Trash2,
  User,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  Input,
  LoadingIndicator,
  Select,
  Textarea,
} from "@/components/common";
import { FileCategoryIcon } from "@/components/files/FileCategoryIcon";
import { FileVisibilityBadge } from "@/components/files/FileVisibilityBadge";
import { PageHeader } from "@/components/layout";
import {
  useDeleteFile,
  useFileActor,
  useFileDetails,
  useUpdateFile,
} from "@/hooks/useFiles";
import { useToast } from "@/hooks/useToast";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { getFilePermissions } from "@/mocks/fileMock";
import {
  fileUpdateSchema,
  formatFileSize,
  type FileUpdateFormValues,
} from "@/schemas/file.schema";
import { FILE_DATA_MODE } from "@/services/file.service";
import {
  FILE_CATEGORY_LABELS,
  FILE_ENTITY_TYPE_LABELS,
  FILE_VISIBILITY_LABELS,
  type FileCategory,
  type FileVisibility,
} from "@/types/file.types";

export function FileDetailsPage() {
  const { fileId = "" } = useParams();
  const navigate = useNavigate();
  const actor = useFileActor();
  const { showToast } = useToast();

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const fileQuery = useFileDetails(fileId);
  const updateMutation = useUpdateFile(fileId);
  const deleteMutation = useDeleteFile();

  const file = fileQuery.data;
  const permissions = file ? getFilePermissions(file, actor) : null;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FileUpdateFormValues>({
    resolver: zodResolver(fileUpdateSchema),
    defaultValues: {
      displayName: "",
      description: "",
      category: "DOCUMENT",
      visibility: "PROJECT",
    },
  });

  useEffect(() => {
    if (file) {
      reset({
        displayName: file.displayName,
        description: file.description,
        category: file.category,
        visibility: file.visibility,
      });
    }
  }, [file, reset]);

  const onSave = async (values: FileUpdateFormValues) => {
    const updated = await updateMutation.mutateAsync(values);
    showToast({
      title: "File metadata updated",
      description: `"${updated.displayName}" updated in local mock storage.`,
      variant: "success",
    });
  };

  const handleConfirmDelete = async () => {
    if (!file) return;
    try {
      await deleteMutation.mutateAsync(file.id);
      showToast({
        title: "File deleted",
        description: `"${file.displayName}" removed from local mock storage.`,
        variant: "info",
      });
      navigate("/files");
    } catch (error) {
      showToast({
        title: "Delete failed",
        description:
          error instanceof Error ? error.message : "Could not delete file.",
        variant: "danger",
      });
      setConfirmDeleteOpen(false);
    }
  };

  const entityHref =
    file && file.relatedEntityId !== null
      ? file.relatedEntityType === "PROJECT"
        ? `/projects/${file.relatedEntityId}`
        : file.relatedEntityType === "TASK"
          ? `/tasks/${file.relatedEntityId}`
          : file.relatedEntityType === "INCIDENT"
            ? `/incidents/${file.relatedEntityId}`
            : null
      : null;

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: "Files & Attachments", href: "/files" },
        { label: file ? file.displayName : "File Details" },
      ]}
    >
      {fileQuery.isLoading ? (
        <LoadingIndicator label="Loading file metadata..." fullHeight />
      ) : fileQuery.isError || !file ? (
        <Card className="p-8 text-center">
          <p className="font-semibold text-status-danger-text">
            File unavailable
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            {fileQuery.error instanceof Error
              ? fileQuery.error.message
              : "File not found or outside your permissions."}
          </p>
          <Button
            className="mt-4"
            variant="outline"
            onClick={() => navigate("/files")}
          >
            Back to Files
          </Button>
        </Card>
      ) : (
        <div className="space-y-6">
          <PageHeader
            title={file.displayName}
            description={`${file.originalFilename} · ${file.organizationName}`}
            badge={
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="neutral" size="md">
                  {FILE_CATEGORY_LABELS[file.category]}
                </Badge>
                <FileVisibilityBadge visibility={file.visibility} size="md" />
                <Badge
                  variant={FILE_DATA_MODE === "mock" ? "warning" : "success"}
                  dot
                >
                  {FILE_DATA_MODE === "mock" ? "Mock metadata" : "Live S3"}
                </Badge>
              </div>
            }
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  leftIcon={<ArrowLeft className="h-4 w-4" />}
                  onClick={() => navigate("/files")}
                >
                  All Files
                </Button>
                {permissions?.canDelete && (
                  <Button
                    variant="danger"
                    leftIcon={<Trash2 className="h-4 w-4" />}
                    onClick={() => setConfirmDeleteOpen(true)}
                  >
                    Delete File
                  </Button>
                )}
              </div>
            }
          />

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-4">
              <p className="flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-ink-muted">
                <User className="h-3.5 w-3.5" /> Uploader
              </p>
              <p className="mt-2 text-sm font-semibold text-ink-primary">
                {file.uploadedByName}
              </p>
              <p className="text-xs text-ink-muted">{file.uploadedByEmail}</p>
            </Card>

            <Card className="p-4">
              <p className="flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-ink-muted">
                <HardDrive className="h-3.5 w-3.5" /> File Specs
              </p>
              <p className="mt-2 text-sm font-semibold tabular-nums text-ink-primary">
                {formatFileSize(file.sizeBytes)} · .{file.extension}
              </p>
              <p className="truncate font-mono text-2xs text-ink-muted">
                {file.mimeType}
              </p>
            </Card>

            <Card className="p-4">
              <p className="flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-ink-muted">
                <FolderKanban className="h-3.5 w-3.5" /> Related Entity
              </p>
              {entityHref ? (
                <Link
                  to={entityHref}
                  className="mt-2 inline-block text-sm font-semibold text-brand-600 hover:underline"
                >
                  {file.relatedEntityKey} · {file.relatedEntityLabel}
                </Link>
              ) : (
                <p className="mt-2 text-sm font-semibold text-ink-primary">
                  {FILE_ENTITY_TYPE_LABELS[file.relatedEntityType]}
                </p>
              )}
            </Card>

            <Card className="p-4">
              <p className="flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-ink-muted">
                <Calendar className="h-3.5 w-3.5" /> Timestamps
              </p>
              <p className="mt-2 text-xs tabular-nums text-ink-secondary">
                Uploaded: {file.uploadedAt.slice(0, 10)}
              </p>
              <p className="mt-0.5 text-xs tabular-nums text-ink-muted">
                Modified: {file.updatedAt.slice(0, 10)}
              </p>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <FileCategoryIcon category={file.category} size="sm" />
                  File Preview & Mock Reference
                </CardTitle>
                <CardDescription>
                  Previews are shown only for session-selected images or PDFs.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {file.isPreviewAvailable && file.localPreviewUrl ? (
                  file.category === "IMAGE" ? (
                    <img
                      src={file.localPreviewUrl}
                      alt={file.displayName}
                      className="max-h-72 w-full rounded-lg border border-surface-border object-contain bg-surface-subtle"
                    />
                  ) : (
                    <iframe
                      title={`Preview of ${file.displayName}`}
                      src={file.localPreviewUrl}
                      className="h-72 w-full rounded-lg border border-surface-border"
                    />
                  )
                ) : (
                  <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-surface-border bg-surface-subtle/40 px-4 py-10 text-center">
                    <EyeOff
                      className="h-7 w-7 text-ink-muted"
                      aria-hidden="true"
                    />
                    <p className="mt-2 text-sm font-semibold text-ink-primary">
                      Preview Unavailable (Mock Record)
                    </p>
                    <p className="mt-1 max-w-sm text-xs text-ink-muted">
                      This seeded record contains metadata only. Binary file
                      streaming via Amazon S3 pre-signed URLs is deferred to
                      backend integration.
                    </p>
                  </div>
                )}

                <div className="rounded-md border border-surface-border bg-surface-subtle/50 p-3 text-xs">
                  <p className="font-semibold text-ink-primary">
                    Internal Mock Storage Reference (Non-Public)
                  </p>
                  <p className="mt-1 break-all font-mono text-2xs text-ink-muted">
                    {file.mockStorageRef}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">
                  Metadata, Visibility & Permissions
                </CardTitle>
                <CardDescription>
                  {permissions?.canEdit
                    ? "Rename, re-categorize, or change visibility within this tenant."
                    : "Read-only metadata view based on your current role and ownership."}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={handleSubmit((vals) => void onSave(vals))}
                  noValidate
                  className="space-y-4"
                >
                  <Input
                    label="Display Name"
                    required
                    disabled={!permissions?.canEdit}
                    error={errors.displayName?.message}
                    {...register("displayName")}
                  />

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Select
                      label="Category"
                      disabled={!permissions?.canEdit}
                      options={(
                        Object.keys(FILE_CATEGORY_LABELS) as FileCategory[]
                      ).map((cat) => ({
                        value: cat,
                        label: FILE_CATEGORY_LABELS[cat],
                      }))}
                      {...register("category")}
                    />

                    <Select
                      label="Visibility"
                      disabled={!permissions?.canChangeVisibility}
                      options={(
                        [
                          "ORGANIZATION",
                          "PROJECT",
                          "PRIVATE",
                        ] as FileVisibility[]
                      ).map((vis) => ({
                        value: vis,
                        label: FILE_VISIBILITY_LABELS[vis],
                      }))}
                      {...register("visibility")}
                    />
                  </div>

                  <Textarea
                    label="Description"
                    rows={3}
                    disabled={!permissions?.canEdit}
                    error={errors.description?.message}
                    {...register("description")}
                  />

                  {permissions?.canEdit && (
                    <div className="flex justify-end">
                      <Button
                        type="submit"
                        loading={updateMutation.isPending}
                        leftIcon={<Save className="h-4 w-4" />}
                      >
                        Save Metadata
                      </Button>
                    </div>
                  )}
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        loading={deleteMutation.isPending}
        variant="danger"
        title="Delete file record?"
        description={
          file
            ? `Permanently delete "${file.displayName}" from local mock storage?`
            : ""
        }
        confirmLabel="Delete File"
        onConfirm={() => void handleConfirmDelete()}
      />
    </DashboardLayout>
  );
}
