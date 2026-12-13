import { Navigate, Outlet, useLocation } from "react-router-dom";

import { LoadingIndicator } from "@/components/common";
import { useAuth } from "@/hooks/useAuth";

export function ProtectedRoute() {
  const { isLoading, isAuthenticated, sessionExpired } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-canvas">
        <LoadingIndicator label="Checking authentication..." size="lg" />
      </div>
    );
  }

  if (sessionExpired) {
    return (
      <Navigate
        to="/session-expired"
        replace
        state={{ from: location }}
      />
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    );
  }

  return <Outlet />;
}
