import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { Badge, Button, EmptyState } from "@/components/common";
import { PageHeader } from "@/components/layout";
import { useAuth } from "@/hooks/useAuth";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { SIDEBAR_NAV_ITEMS } from "@/utils/navigation";

export function ModulePlaceholderPage({ moduleId }: { moduleId: string }) {
  const navigate = useNavigate();
  const { organization } = useAuth();
  const navItem = SIDEBAR_NAV_ITEMS.find((item) => item.id === moduleId);
  const title = navItem?.label ?? "Workspace Module";
  const Icon = navItem?.icon;
  const orgLabel =
    organization.name ??
    (organization.id !== null ? `Organization #${organization.id}` : "CloudFlow");

  return (
    <DashboardLayout
      breadcrumbs={[
        { label: orgLabel, href: "/dashboard" },
        { label: title },
      ]}
    >
      <PageHeader
        title={title}
        description="Layout shell verified. Detailed interactive module views will be implemented in Tasks 5–7."
        badge={<Badge variant="brand">Planned Module</Badge>}
        actions={
          <Button
            variant="outline"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            onClick={() => navigate("/dashboard")}
          >
            Back to Dashboard
          </Button>
        }
      />

      <EmptyState
        icon={Icon ? <Icon className="h-6 w-6" /> : undefined}
        title={`${title} interface ready for integration`}
        description="Navigation, breadcrumbs, theme tokens, and responsive shell are active. Proceed with Tasks 5–7 to populate this module with live FastAPI data."
        actionLabel="Return to Dashboard"
        onAction={() => navigate("/dashboard")}
      />
    </DashboardLayout>
  );
}
