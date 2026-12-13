import { useState } from "react";

import { cn } from "@/utils/cn";

export type AvatarSize = "xs" | "sm" | "md" | "lg";

const SIZE_CLASSES: Record<AvatarSize, string> = {
  xs: "h-6 w-6 text-2xs",
  sm: "h-8 w-8 text-xs",
  md: "h-9 w-9 text-sm",
  lg: "h-11 w-11 text-base",
};

const TONE_CLASSES = [
  "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300",
  "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
  "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300",
  "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300",
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

function getToneClass(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) % TONE_CLASSES.length;
  }
  return TONE_CLASSES[Math.abs(hash) % TONE_CLASSES.length] ?? TONE_CLASSES[0]!;
}

export interface AvatarProps {
  name: string;
  src?: string | null;
  size?: AvatarSize;
  status?: "online" | "busy" | "offline";
  className?: string;
}

const STATUS_CLASSES: Record<"online" | "busy" | "offline", string> = {
  online: "bg-emerald-500",
  busy: "bg-amber-500",
  offline: "bg-slate-400",
};

export function Avatar({
  name,
  src,
  size = "md",
  status,
  className,
}: AvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(src) && !imgFailed;

  return (
    <span className={cn("relative inline-flex shrink-0", className)}>
      {showImage ? (
        <img
          src={src ?? undefined}
          alt={name}
          onError={() => setImgFailed(true)}
          className={cn(
            "rounded-full object-cover ring-1 ring-surface-border",
            SIZE_CLASSES[size]
          )}
        />
      ) : (
        <span
          aria-label={name}
          className={cn(
            "inline-flex items-center justify-center rounded-full font-semibold select-none ring-1 ring-inset ring-black/5 dark:ring-white/10",
            SIZE_CLASSES[size],
            getToneClass(name)
          )}
        >
          {getInitials(name)}
        </span>
      )}
      {status && (
        <span
          aria-label={`Status: ${status}`}
          className={cn(
            "absolute bottom-0 right-0 block h-2.5 w-2.5 rounded-full ring-2 ring-surface-card",
            STATUS_CLASSES[status]
          )}
        />
      )}
    </span>
  );
}
