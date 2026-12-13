import { Building2 } from "lucide-react";

import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/common";
import { DashboardEmptyState } from "@/components/dashboard/DashboardEmptyState";
import type { OrganizationSummary } from "@/types/dashboard.types";

export function RecentOrganizationsCard({
  organizations,
}: {
  organizations: OrganizationSummary[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recently registered organizations</CardTitle>
        <CardDescription>Latest organization onboarding activity</CardDescription>
      </CardHeader>
      <CardContent className="divide-y divide-surface-border-subtle py-1">
        {organizations.length === 0 ? (
          <DashboardEmptyState title="No organizations to show" description="New organization registrations will appear here." />
        ) : (
          organizations.map((organization) => (
            <div key={organization.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                  <Building2 className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink-primary">{organization.name}</p>
                  <p className="text-xs text-ink-muted">{organization.users} users · {organization.projects} projects · {organization.registeredAt}</p>
                </div>
              </div>
              <Badge variant={organization.status === "Active" ? "success" : organization.status === "Trial" ? "info" : "danger"} size="sm">
                {organization.status}
              </Badge>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
