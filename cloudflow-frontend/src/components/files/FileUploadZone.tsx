import {
  AlertCircle,
  CheckCircle2,
  RotateCcw,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { useEffect, useRef, useState, type DragEvent } from "react";

import {
  Badge,
  Button,
  Input,
  Select,
  Textarea,
} from "@/components/common";
import { useAuth } from "@/hooks/useAuth";
import { useUploadFileMetadata } from "@/hooks/useFiles";
import { useIncidentsList } from "@/hooks/useIncidents";
import { useProjectsList } from "@/hooks/useProjects";
import { useTasksList } from "@/hooks/useTasks";
import { useToast } from "@/hooks/useToast";
import {
  extractFileExtension,
  formatFileSize,
  inferFileCategory,
  validateLocalFileForUpload,
} from "@/schemas/file.schema";
import { getActiveOrgUploadConstraints } from "@/services/mock/settingsMock";
import {
  FILE_CATEGORY_LABELS,
  FILE_VISIBILITY_LABELS,
  type FileCategory,
  type FileEntityType,
  type FileVisibility,
  type ManagedFile,
} from "@/types/file.types";
import { cn } from "@/utils/cn";

type QueueStatus = "QUEUED" | "UPLOADING" | "COMPLETED" | "FAILED";

interface QueuedFileItem {
  queueId: string;
  file: File;
  displayName: string;
  extension: string;
  category: FileCategory;
  progress: number;
  status: QueueStatus;
  errorMessage?: string;
}

export interface FileUploadZoneProps {
  defaultEntityType?: FileEntityType;
  defaultEntityId?: number | null;
  lockEntity?: boolean;
  onUploaded?: (files: ManagedFile[], hasFailures: boolean) => void;
}

const PREVIEWABLE_IMAGE_EXTS = new Set(["png", "jpg", "jpeg", "webp", "gif", "svg"]);

function buildLocalPreviewUrl(file: File, extension: string): string | undefined {
  const isImage =
    file.type.startsWith("image/") || PREVIEWABLE_IMAGE_EXTS.has(extension);
  const isPdf = file.type === "application/pdf" || extension === "pdf";
  if (!isImage && !isPdf) return undefined;
  if (
    typeof URL !== "undefined" &&
    typeof URL.createObjectURL === "function"
  ) {
    try {
      return URL.createObjectURL(file);
    } catch {
      return undefined;
    }
  }
  return undefined;
}

export function FileUploadZone({
  defaultEntityType = "NONE",
  defaultEntityId = null,
  lockEntity = false,
  onUploaded,
}: FileUploadZoneProps) {
  const { showToast } = useToast();
  const { organization } = useAuth();
  const orgConstraints = getActiveOrgUploadConstraints(organization.id);
  const uploadMutation = useUploadFileMetadata();

  const projectsQuery = useProjectsList({ pageSize: 50 });
  const tasksQuery = useTasksList({ pageSize: 50 });
  const incidentsQuery = useIncidentsList({ pageSize: 50 });

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  const [dragOver, setDragOver] = useState(false);
  const [queue, setQueue] = useState<QueuedFileItem[]>([]);
  const [description, setDescription] = useState("");
  const [categoryOverride, setCategoryOverride] = useState<FileCategory | "auto">(
    "auto"
  );
  const [visibility, setVisibility] = useState<FileVisibility>(
    defaultEntityType !== "NONE" ? "PROJECT" : orgConstraints.defaultVisibility
  );
  const [entityType, setEntityType] = useState<FileEntityType>(defaultEntityType);
  const [entityId, setEntityId] = useState<number | null>(defaultEntityId);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortControllerRef.current?.abort();
    };
  }, []);

  const enqueueFiles = (selected: FileList | File[]) => {
    const incoming = Array.from(selected);
    const nextItems: QueuedFileItem[] = incoming.map((file, idx) => {
      const check = validateLocalFileForUpload(file, orgConstraints);
      const extension = extractFileExtension(file.name);
      const inferredCategory = inferFileCategory(extension, file.type);
      const baseName = file.name.replace(/\.[^.]+$/, "") || file.name;

      return {
        queueId: `q-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        file,
        displayName: baseName,
        extension,
        category: inferredCategory,
        progress: 0,
        status: check.valid ? "QUEUED" : "FAILED",
        errorMessage: check.valid ? undefined : check.error,
      };
    });

    setQueue((prev) => [...prev, ...nextItems]);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragOver(false);
    if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
      enqueueFiles(event.dataTransfer.files);
    }
  };

  const handleRemoveQueueItem = (queueId: string) => {
    setQueue((prev) => prev.filter((item) => item.queueId !== queueId));
  };

  const handleUpdateDisplayName = (queueId: string, displayName: string) => {
    setQueue((prev) =>
      prev.map((item) =>
        item.queueId === queueId ? { ...item, displayName } : item
      )
    );
  };

  const handleRetryItem = (queueId: string) => {
    setQueue((prev) =>
      prev.map((item) => {
        if (item.queueId !== queueId) return item;
        const check = validateLocalFileForUpload(item.file, orgConstraints);
        return check.valid
          ? { ...item, status: "QUEUED", progress: 0, errorMessage: undefined }
          : { ...item, status: "FAILED", errorMessage: check.error };
      })
    );
  };

  const stepUploadProgress = async (
    queueId: string,
    signal: AbortSignal
  ): Promise<void> => {
    for (const pct of [35, 70, 100]) {
      if (signal.aborted || !mountedRef.current) {
        throw new Error("Upload cancelled");
      }
      setQueue((prev) =>
        prev.map((q) =>
          q.queueId === queueId ? { ...q, status: "UPLOADING", progress: pct } : q
        )
      );
      await Promise.resolve();
    }
  };

  const handleUploadQueued = async () => {
    const eligible = queue.filter((q) => q.status === "QUEUED");
    if (eligible.length === 0) return;

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    setUploading(true);

    const createdRecords: ManagedFile[] = [];
    let hadFailure = queue.some((q) => q.status === "FAILED");

    try {
      for (const item of eligible) {
        if (controller.signal.aborted || !mountedRef.current) break;

        try {
          if (item.file.name.toLowerCase().includes("simulate-fail")) {
            throw new Error("Simulated local upload error (retryable).");
          }

          await stepUploadProgress(item.queueId, controller.signal);

          const chosenCategory =
            categoryOverride === "auto" ? item.category : categoryOverride;
          const localPreviewUrl = buildLocalPreviewUrl(item.file, item.extension);

          const record = await uploadMutation.mutateAsync({
            originalFilename: item.file.name,
            displayName: item.displayName.trim() || item.file.name,
            mimeType: item.file.type || "application/octet-stream",
            extension: item.extension || "bin",
            sizeBytes: item.file.size,
            category: chosenCategory,
            description,
            visibility,
            relatedEntityType: entityType,
            relatedEntityId: entityType === "NONE" ? null : entityId,
            localPreviewUrl,
          });

          if (!mountedRef.current) break;
          createdRecords.push(record);
          setQueue((prev) =>
            prev.map((q) =>
              q.queueId === item.queueId
                ? { ...q, status: "COMPLETED", progress: 100 }
                : q
            )
          );
        } catch (err) {
          if (!mountedRef.current || controller.signal.aborted) break;
          hadFailure = true;
          setQueue((prev) =>
            prev.map((q) =>
              q.queueId === item.queueId
                ? {
                    ...q,
                    status: "FAILED",
                    errorMessage:
                      err instanceof Error
                        ? err.message
                        : "Simulated upload failed.",
                  }
                : q
            )
          );
        }
      }

      if (mountedRef.current && createdRecords.length > 0) {
        showToast({
          title: `${createdRecords.length} file metadata record(s) saved`,
          description:
            "Simulated upload complete in local mock storage (no data sent to Amazon S3).",
          variant: "success",
        });
        onUploaded?.(createdRecords, hadFailure);
      }
    } finally {
      if (mountedRef.current) {
        setUploading(false);
      }
    }
  };

  const projects = projectsQuery.data?.items ?? [];
  const tasks = tasksQuery.data?.items ?? [];
  const incidents = incidentsQuery.data?.items ?? [];

  const entityOptions =
    entityType === "PROJECT"
      ? projects.map((p) => ({ value: String(p.id), label: `${p.key} · ${p.name}` }))
      : entityType === "TASK"
        ? tasks.map((t) => ({ value: String(t.id), label: `${t.key} · ${t.title}` }))
        : entityType === "INCIDENT"
          ? incidents.map((i) => ({
              value: String(i.id),
              label: `${i.incidentNumber} · ${i.title}`,
            }))
          : [];

  const queuedCount = queue.filter((q) => q.status === "QUEUED").length;

  return (
    <div className="space-y-5">
      <div
        role="note"
        className="rounded-lg border border-status-warning-border bg-status-warning-bg px-4 py-2.5 text-xs text-status-warning-text"
      >
        <strong>Simulated Storage Mode:</strong> Local browser files are validated
        and recorded as mock metadata in memory. No files are uploaded to Amazon
        S3 or external storage.
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={cn(
          "flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition-colors",
          dragOver
            ? "border-brand-500 bg-brand-50/40"
            : "border-surface-border-strong bg-surface-subtle/30"
        )}
      >
        <UploadCloud
          className="h-9 w-9 text-brand-500"
          aria-hidden="true"
        />
        <p className="mt-2 text-sm font-semibold text-ink-primary">
          Drag and drop files here, or browse from device
        </p>
        <p className="mt-1 text-xs text-ink-muted">
          Allowed extensions:{" "}
          {orgConstraints.allowedExtensions
            .slice(0, 6)
            .map((ext) => `.${ext}`)
            .join(", ")}
          {orgConstraints.allowedExtensions.length > 6
            ? ` (+${orgConstraints.allowedExtensions.length - 6} more)`
            : ""}{" "}
          up to {(orgConstraints.maxUploadSizeBytes / (1024 * 1024)).toFixed(0)}{" "}
          MB each.
        </p>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          aria-label="Select files to upload"
          className="sr-only"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              enqueueFiles(e.target.files);
              e.target.value = "";
            }
          }}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-4"
          onClick={() => fileInputRef.current?.click()}
        >
          Choose Files
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Category"
          value={categoryOverride}
          options={[
            { value: "auto", label: "Auto-detect from file type" },
            ...(Object.keys(FILE_CATEGORY_LABELS) as FileCategory[]).map(
              (cat) => ({
                value: cat,
                label: FILE_CATEGORY_LABELS[cat],
              })
            ),
          ]}
          onChange={(e) =>
            setCategoryOverride(e.target.value as FileCategory | "auto")
          }
        />

        <Select
          label="Visibility"
          value={visibility}
          options={(
            ["ORGANIZATION", "PROJECT", "PRIVATE"] as FileVisibility[]
          ).map((vis) => ({
            value: vis,
            label: FILE_VISIBILITY_LABELS[vis],
          }))}
          onChange={(e) => setVisibility(e.target.value as FileVisibility)}
        />
      </div>

      {!lockEntity && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Related Entity Type"
            value={entityType}
            options={[
              { value: "NONE", label: "Organization Library (Standalone)" },
              { value: "PROJECT", label: "Project" },
              { value: "TASK", label: "Task" },
              { value: "INCIDENT", label: "Incident" },
            ]}
            onChange={(e) => {
              const nextType = e.target.value as FileEntityType;
              setEntityType(nextType);
              setEntityId(null);
            }}
          />

          {entityType !== "NONE" && (
            <Select
              label={`Select ${entityType.toLowerCase()}`}
              value={entityId !== null ? String(entityId) : ""}
              options={[
                { value: "", label: "Choose target record..." },
                ...entityOptions,
              ]}
              onChange={(e) =>
                setEntityId(e.target.value ? Number(e.target.value) : null)
              }
            />
          )}
        </div>
      )}

      <Textarea
        label="Description (Optional)"
        rows={2}
        placeholder="Describe context, runbook usage, or diagnostic notes..."
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />

      {queue.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Upload Queue ({queue.length})
            </h3>
            <Button
              type="button"
              size="sm"
              loading={uploading}
              disabled={queuedCount === 0}
              onClick={() => void handleUploadQueued()}
            >
              Simulate Upload ({queuedCount})
            </Button>
          </div>

          <ul className="space-y-2">
            {queue.map((item) => (
              <li
                key={item.queueId}
                className="rounded-lg border border-surface-border bg-surface-card p-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0 flex-1 space-y-1">
                    <Input
                      aria-label={`Display name for ${item.file.name}`}
                      value={item.displayName}
                      disabled={item.status === "COMPLETED"}
                      onChange={(e) =>
                        handleUpdateDisplayName(item.queueId, e.target.value)
                      }
                    />
                    <p className="text-2xs text-ink-muted">
                      Original: <span className="font-mono">{item.file.name}</span>{" "}
                      · {formatFileSize(item.file.size)} ·{" "}
                      {FILE_CATEGORY_LABELS[item.category]}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        item.status === "COMPLETED"
                          ? "success"
                          : item.status === "FAILED"
                            ? "danger"
                            : item.status === "UPLOADING"
                              ? "brand"
                              : "neutral"
                      }
                      size="sm"
                    >
                      {item.status === "COMPLETED" && (
                        <CheckCircle2 className="mr-1 h-3 w-3" />
                      )}
                      {item.status === "FAILED" && (
                        <AlertCircle className="mr-1 h-3 w-3" />
                      )}
                      {item.status} ({item.progress}%)
                    </Badge>

                    {item.status === "FAILED" && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        leftIcon={<RotateCcw className="h-3 w-3" />}
                        onClick={() => handleRetryItem(item.queueId)}
                      >
                        Retry
                      </Button>
                    )}

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`Remove ${item.file.name} from queue`}
                      onClick={() => handleRemoveQueueItem(item.queueId)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                {item.errorMessage && (
                  <p role="alert" className="mt-1.5 text-2xs text-status-danger-text">
                    {item.errorMessage}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
