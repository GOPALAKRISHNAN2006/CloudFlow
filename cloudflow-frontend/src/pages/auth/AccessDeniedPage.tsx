import { ArrowLeft, LogOut, ShieldBan } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { Badge, Button, Card } from "@/components/common";
import { useAuth } from "@/hooks/useAuth";
import { formatRoleLabel, type UserRole } from "@/types/roles";

export interface AccessDeniedPageProps {
  requiredRoles?: readonly UserRole[];
}

export function AccessDeniedPage({ requiredRoles }: AccessDeniedPageProps) {
  const navigate = useNavigate();
  const { user, role, logout } = useAuth();

  const handleSwitchAccount = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-canvas px-4 py-12">
      <Card className="w-full max-w-lg p-8 text-center shadow-cf-sm">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-status-danger-bg text-status-danger-text">
          <ShieldBan className="h-6 w-6" aria-hidden="true" />
        </div>

        <Badge variant="danger" className="font-mono">
          HTTP 403 · ACCESS DENIED
        </Badge>

        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-ink-primary">
          You do not have permission to view this page
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
          {user
            ? `Your current role (${formatRoleLabel(role ?? user.role)}) does not grant access to this section.`
            : "Your account lacks the required permissions for this workspace route."}
        </p>

        {requiredRoles && requiredRoles.length > 0 && (
          <p className="mt-3 text-xs text-ink-muted">
            Required role:{" "}
            <span className="font-medium text-ink-primary">
              {requiredRoles.map((r) => formatRoleLabel(r)).join(" or ")}
            </span>
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Button
            variant="primary"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            onClick={() => navigate("/dashboard", { replace: true })}
          >
            Return to Dashboard
          </Button>
          <Button
            variant="outline"
            leftIcon={<LogOut className="h-4 w-4" />}
            onClick={() => void handleSwitchAccount()}
          >
            Sign Out
          </Button>
        </div>
      </Card>
    </div>
  );
}
