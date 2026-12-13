import {
  File,
  FileArchive,
  FileImage,
  FileSpreadsheet,
  FileText,
  Presentation,
} from "lucide-react";

import type { FileCategory } from "@/types/file.types";
import { cn } from "@/utils/cn";

const CATEGORY_CONFIG: Record<
  FileCategory,
  { icon: typeof FileText; tone: string }
> = {
  DOCUMENT: {
    icon: FileText,
    tone: "bg-brand-50 text-brand-600",
  },
  IMAGE: {
    icon: FileImage,
    tone: "bg-status-success-bg text-status-success-text",
  },
  SPREADSHEET: {
    icon: FileSpreadsheet,
    tone: "bg-status-info-bg text-status-info-text",
  },
  PRESENTATION: {
    icon: Presentation,
    tone: "bg-status-warning-bg text-status-warning-text",
  },
  ARCHIVE: {
    icon: FileArchive,
    tone: "bg-surface-subtle text-ink-primary",
  },
  OTHER: {
    icon: File,
    tone: "bg-surface-subtle text-ink-secondary",
  },
};

export function FileCategoryIcon({
  category,
  size = "md",
}: {
  category: FileCategory;
  size?: "sm" | "md";
}) {
  const { icon: Icon, tone } = CATEGORY_CONFIG[category] ?? {
    icon: File,
    tone: "bg-surface-subtle text-ink-secondary",
  };

  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-lg",
        size === "sm" ? "h-8 w-8" : "h-10 w-10",
        tone
      )}
    >
      <Icon
        className={size === "sm" ? "h-4 w-4" : "h-5 w-5"}
        aria-hidden="true"
      />
    </span>
  );
}
