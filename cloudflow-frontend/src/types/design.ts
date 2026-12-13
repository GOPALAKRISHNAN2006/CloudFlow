import type { ComponentType } from "react";

import type { UserRole } from "@/types/roles";

export type ThemeMode = "light" | "dark";

export type AppRole = UserRole;

export type SemanticVariant =
  | "neutral"
  | "brand"
  | "success"
  | "warning"
  | "danger"
  | "info";

export type ToastVariant = "success" | "warning" | "danger" | "info";

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
  durationMs?: number;
}

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface NavItem {
  id: string;
  label: string;
  path: string;
  icon: ComponentType<{ className?: string }>;
  section: "workspace" | "operations" | "governance";
  badge?: string | number;
  roles: readonly UserRole[];
}
