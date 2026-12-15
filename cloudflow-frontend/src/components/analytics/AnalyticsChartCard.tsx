import type { ReactNode } from "react";

import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
} from "@/components/common";
import { useTheme } from "@/hooks/useTheme";
import type { SemanticVariant } from "@/types/design";

export function useAnalyticsChartTheme() {
  const { theme } = useTheme();
  return {
    grid: theme === "dark" ? "#273449" : "#e2e8f0",
    tick: theme === "dark" ? "#94a3b8" : "#64748b",
    tooltipBg: theme === "dark" ? "#172033" : "#ffffff",
    tooltipBorder: theme === "dark" ? "#334155" : "#e2e8f0",
  };
}

export interface AnalyticsChartCardProps {
  title: string;
  description: string;
  ariaLabel: string;
  badgeText?: string;
  badgeVariant?: SemanticVariant;
  isEmpty?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  heightClass?: string;
  children: ReactNode;
}

export function AnalyticsChartCard({
  title,
  description,
  ariaLabel,
  badgeText,
  badgeVariant = "neutral",
  isEmpty = false,
  emptyTitle = "No chart data in selected scope",
  emptyDescription = "Adjust the date range or filters to inspect matching records.",
  heightClass = "h-64",
  children,
}: AnalyticsChartCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 pb-3">
        <div>
          <CardTitle className="text-sm">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        {badgeText && <Badge variant={badgeVariant}>{badgeText}</Badge>}
      </CardHeader>
      <CardContent>
        {isEmpty ? (
          <EmptyState
            title={emptyTitle}
            description={emptyDescription}
            className="py-8"
          />
        ) : (
          <div className={`${heightClass} w-full`} role="img" aria-label={ariaLabel}>
            {children}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
