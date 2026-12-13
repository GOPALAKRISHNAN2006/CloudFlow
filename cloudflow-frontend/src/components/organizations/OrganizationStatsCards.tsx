import { Calendar, FolderKanban, Layers, Users } from "lucide-react";

import { Card } from "@/components/common";
import type { Organization } from "@/types/organization.types";

export function OrganizationStatsCards({
  organization,
  userCountOverride,
  teamCountOverride,
}: {
  organization: Organization;
  userCountOverride?: number;
  teamCountOverride?: number;
}) {
  const items = [
    {
      label: "Total Users",
      value: String(userCountOverride ?? organization.userCount),
      icon: Users,
    },
    {
      label: "Teams",
      value: String(teamCountOverride ?? organization.teamCount),
      icon: Layers,
    },
    {
      label: "Projects",
      value: String(organization.projectCount),
      icon: FolderKanban,
    },
    {
      label: "Created Date",
      value: organization.createdAt,
      icon: Calendar,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Card key={item.label} className="p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                {item.label}
              </span>
              <Icon className="h-4 w-4 text-brand-500" aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-semibold text-ink-primary tabular-nums">
              {item.value}
            </p>
          </Card>
        );
      })}
    </div>
  );
}
