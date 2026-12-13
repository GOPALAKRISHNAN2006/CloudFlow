import type { UserRole } from "@/types/roles";

export type FileCategory =
  | "DOCUMENT"
  | "IMAGE"
  | "SPREADSHEET"
  | "PRESENTATION"
  | "ARCHIVE"
  | "OTHER";

export type FileStatus = "ACTIVE" | "ARCHIVED";

export type FileVisibility = "ORGANIZATION" | "PROJECT" | "PRIVATE";

export type FileEntityType = "NONE" | "PROJECT" | "TASK" | "INCIDENT";

export type FileSortField = "uploadedAt" | "displayName" | "sizeBytes" | "category";

export type FileSortOrder = "asc" | "desc";

export interface FileEntityReference {
  entityType: FileEntityType;
  entityId: number | null;
  entityKey?: string | null;
  entityLabel?: string | null;
}

export interface ManagedFile {
  id: string;
  organizationId: number;
  organizationName: string;
  uploadedByUserId: number;
  uploadedByName: string;
  uploadedByEmail: string;
  originalFilename: string;
  displayName: string;
  mimeType: string;
  extension: string;
  sizeBytes: number;
  category: FileCategory;
  description: string;
  visibility: FileVisibility;
  relatedEntityType: FileEntityType;
  relatedEntityId: number | null;
  relatedEntityKey: string | null;
  relatedEntityLabel: string | null;
  uploadedAt: string;
  updatedAt: string;
  /** Internal simulated reference only; never exposed as a public download URL. */
  mockStorageRef: string;
  status: FileStatus;
  /** True only when a local browser File object preview was created in this session. */
  isPreviewAvailable: boolean;
  localPreviewUrl?: string;
}

export interface FileListParams {
  search?: string;
  category?: FileCategory | "all";
  visibility?: FileVisibility | "all";
  uploadedByUserId?: number | "all";
  entityType?: FileEntityType | "all";
  entityId?: number;
  uploadedAfter?: string;
  sortBy?: FileSortField;
  sortOrder?: FileSortOrder;
  page?: number;
  pageSize?: number;
}

export interface FileUploadPayload {
  originalFilename: string;
  displayName: string;
  mimeType: string;
  extension: string;
  sizeBytes: number;
  category: FileCategory;
  description: string;
  visibility: FileVisibility;
  relatedEntityType: FileEntityType;
  relatedEntityId: number | null;
  localPreviewUrl?: string;
}

export interface FileUpdatePayload {
  displayName?: string;
  description?: string;
  category?: FileCategory;
  visibility?: FileVisibility;
}

export interface FilePermissions {
  canView: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canChangeVisibility: boolean;
}

export interface FileMetrics {
  totalFiles: number;
  totalSizeBytes: number;
  byCategory: Array<{ category: FileCategory; count: number; sizeBytes: number }>;
  byOrganization: Array<{
    organizationId: number;
    organizationName: string;
    count: number;
    sizeBytes: number;
  }>;
  recentUploads: ManagedFile[];
  isSimulated: true;
}

export interface FileActorContext {
  userId: number | null;
  role: UserRole | null;
  organizationId: number | null;
  fullName?: string | null;
  email?: string | null;
}

export const FILE_CATEGORY_LABELS: Record<FileCategory, string> = {
  DOCUMENT: "Document",
  IMAGE: "Image",
  SPREADSHEET: "Spreadsheet",
  PRESENTATION: "Presentation",
  ARCHIVE: "Archive",
  OTHER: "Other",
};

export const FILE_VISIBILITY_LABELS: Record<FileVisibility, string> = {
  ORGANIZATION: "Organization",
  PROJECT: "Entity / Project Team",
  PRIVATE: "Private (Uploader & Admin)",
};

export const FILE_ENTITY_TYPE_LABELS: Record<FileEntityType, string> = {
  NONE: "Organization Library",
  PROJECT: "Project",
  TASK: "Task",
  INCIDENT: "Incident",
};
