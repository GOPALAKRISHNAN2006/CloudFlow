import { Building2, FolderKanban, Lock } from "lucide-react";

import { Badge } from "@/components/common";
import {
  FILE_VISIBILITY_LABELS,
  type FileVisibility,
} from "@/types/file.types";

const VISIBILITY_VARIANT: Record<
  FileVisibility,
  "brand" | "info" | "warning"
> = {
  ORGANIZATION: "brand",
  PROJECT: "info",
  PRIVATE: "warning",
};

const VISIBILITY_ICON: Record<FileVisibility, typeof Building2> = {
  ORGANIZATION: Building2,
  PROJECT: FolderKanban,
  PRIVATE: Lock,
};

export function FileVisibilityBadge({
  visibility,
  size = "sm",
}: {
  visibility: FileVisibility;
  size?: "sm" | "md";
}) {
  const Icon = VISIBILITY_ICON[visibility];
  return (
    <Badge variant={VISIBILITY_VARIANT[visibility]} size={size}>
      <Icon className="mr-1 h-3 w-3" aria-hidden="true" />
      {FILE_VISIBILITY_LABELS[visibility]}
    </Badge>
  );
}
