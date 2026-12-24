import { z } from "zod";

import type { FileCategory } from "@/types/file.types";

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB mock upload ceiling

export const ALLOWED_FILE_EXTENSIONS = [
  "pdf",
  "doc",
  "docx",
  "txt",
  "md",
  "json",
  "log",
  "png",
  "jpg",
  "jpeg",
  "webp",
  "gif",
  "svg",
  "csv",
  "xlsx",
  "xls",
  "ppt",
  "pptx",
  "zip",
  "tar",
  "gz",
] as const;

export const ALLOWED_MIME_PREFIXES = [
  "application/pdf",
  "application/json",
  "application/msword",
  "application/vnd.openxmlformats-officedocument",
  "application/vnd.ms-",
  "application/zip",
  "application/x-zip",
  "application/gzip",
  "text/",
  "image/",
] as const;

export function extractFileExtension(filename: string): string {
  const parts = filename.trim().toLowerCase().split(".");
  return parts.length > 1 ? (parts[parts.length - 1] ?? "") : "";
}

export function inferFileCategory(
  extension: string,
  mimeType: string
): FileCategory {
  const ext = extension.toLowerCase();
  const mime = mimeType.toLowerCase();

  if (
    mime.startsWith("image/") ||
    ["png", "jpg", "jpeg", "webp", "gif", "svg"].includes(ext)
  ) {
    return "IMAGE";
  }
  if (
    ["csv", "xlsx", "xls"].includes(ext) ||
    mime.includes("spreadsheet") ||
    mime.includes("excel") ||
    mime === "text/csv"
  ) {
    return "SPREADSHEET";
  }
  if (
    ["ppt", "pptx"].includes(ext) ||
    mime.includes("presentation") ||
    mime.includes("powerpoint")
  ) {
    return "PRESENTATION";
  }
  if (
    ["zip", "tar", "gz"].includes(ext) ||
    mime.includes("zip") ||
    mime.includes("gzip")
  ) {
    return "ARCHIVE";
  }
  if (
    ["pdf", "doc", "docx", "txt", "md", "json", "log"].includes(ext) ||
    mime === "application/pdf" ||
    mime.startsWith("text/") ||
    mime === "application/json" ||
    mime.includes("wordprocessingml")
  ) {
    return "DOCUMENT";
  }
  return "OTHER";
}

export interface FileUploadConstraints {
  maxUploadSizeBytes?: number;
  allowedExtensions?: readonly string[];
  allowedCategories?: readonly FileCategory[];
}

export function validateLocalFileForUpload(
  file: {
    name: string;
    size: number;
    type: string;
  },
  constraints?: FileUploadConstraints
): { valid: true } | { valid: false; error: string } {
  const maxSizeBytes = constraints?.maxUploadSizeBytes ?? MAX_FILE_SIZE_BYTES;
  const allowedExts = constraints?.allowedExtensions ?? ALLOWED_FILE_EXTENSIONS;
  const ext = extractFileExtension(file.name);
  const allowedExt = allowedExts.includes(ext);
  const usingCustomExtensions = Boolean(constraints?.allowedExtensions);
  const mimeAllowed =
    !usingCustomExtensions &&
    (!file.type ||
      ALLOWED_MIME_PREFIXES.some((prefix) =>
        file.type.toLowerCase().startsWith(prefix)
      ));

  if (!allowedExt && !mimeAllowed) {
    return {
      valid: false,
      error: `Unsupported file type "${ext || file.type}". Allowed extensions: ${allowedExts.join(", ")}.`,
    };
  }
  if (constraints?.allowedCategories) {
    const inferred = inferFileCategory(ext, file.type);
    if (!constraints.allowedCategories.includes(inferred)) {
      return {
        valid: false,
        error: `Category "${inferred}" is currently restricted by organization file settings.`,
      };
    }
  }
  if (file.size <= 0) {
    return {
      valid: false,
      error: "File is empty (0 bytes) and cannot be uploaded.",
    };
  }
  if (file.size > maxSizeBytes) {
    return {
      valid: false,
      error: `File exceeds the ${(maxSizeBytes / (1024 * 1024)).toFixed(0)} MB limit.`,
    };
  }
  return { valid: true };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export const fileUploadMetadataSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "Display name must be at least 2 characters.")
    .max(140, "Display name cannot exceed 140 characters."),
  description: z
    .string()
    .trim()
    .max(500, "Description cannot exceed 500 characters.")
    .default(""),
  category: z.enum([
    "DOCUMENT",
    "IMAGE",
    "SPREADSHEET",
    "PRESENTATION",
    "ARCHIVE",
    "OTHER",
  ]),
  visibility: z.enum(["ORGANIZATION", "PROJECT", "PRIVATE"]),
  relatedEntityType: z.enum(["NONE", "PROJECT", "TASK", "INCIDENT"]),
  relatedEntityId: z.preprocess(
    (val) => (val === "" || val === undefined || val === null ? null : Number(val)),
    z.number().int().positive().nullable()
  ),
});

export const fileUpdateSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "Display name must be at least 2 characters.")
    .max(140, "Display name cannot exceed 140 characters."),
  description: z
    .string()
    .trim()
    .max(500, "Description cannot exceed 500 characters.")
    .default(""),
  category: z.enum([
    "DOCUMENT",
    "IMAGE",
    "SPREADSHEET",
    "PRESENTATION",
    "ARCHIVE",
    "OTHER",
  ]),
  visibility: z.enum(["ORGANIZATION", "PROJECT", "PRIVATE"]),
});

export type FileUploadMetadataFormValues = z.infer<
  typeof fileUploadMetadataSchema
>;
export type FileUpdateFormValues = z.infer<typeof fileUpdateSchema>;
