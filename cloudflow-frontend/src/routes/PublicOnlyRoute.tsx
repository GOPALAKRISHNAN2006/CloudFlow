import { Navigate, Outlet, useLocation, type Location } from "react-router-dom";

import { LoadingIndicator } from "@/components/common";
import { useAuth } from "@/hooks/useAuth";

interface RedirectState {
  from?: Location;
}

export function getSafeRedirectPath(state: unknown, fallback = "/dashboard"): string {
  const from = (state as RedirectState | null)?.from;
  if (!from || typeof from.pathname !== "string") return fallback;

  const candidate = `${from.pathname}${from.search ?? ""}${from.hash ?? ""}`;
  if (!candidate.startsWith("/") || candidate.startsWith("//")) {
    return fallback;
  }
  return candidate;
}

export function PublicOnlyRoute() {
  const { isLoading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-canvas">
        <LoadingIndicator label="Checking authentication..." size="lg" />
      </div>
    );
  }

  if (isAuthenticated) {
    const target = getSafeRedirectPath(location.state, "/dashboard");
    return <Navigate to={target} replace />;
  }

  return <Outlet />;
}
