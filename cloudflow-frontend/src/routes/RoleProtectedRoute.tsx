import type { ReactNode } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";

import { LoadingIndicator } from "@/components/common";
import { useAuth } from "@/hooks/useAuth";
import { AccessDeniedPage } from "@/pages/auth/AccessDeniedPage";
import type { UserRole } from "@/types/roles";

export interface RoleProtectedRouteProps {
  allowedRoles: readonly UserRole[];
  children?: ReactNode;
}

export function RoleProtectedRoute({
  allowedRoles,
  children,
}: RoleProtectedRouteProps) {
  const { isLoading, isAuthenticated, sessionExpired, role } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-canvas">
        <LoadingIndicator label="Verifying access..." size="lg" />
      </div>
    );
  }

  if (sessionExpired) {
    return <Navigate to="/session-expired" replace state={{ from: location }} />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (!role || !allowedRoles.includes(role)) {
    return <AccessDeniedPage requiredRoles={allowedRoles} />;
  }

  return children ? <>{children}</> : <Outlet />;
}
