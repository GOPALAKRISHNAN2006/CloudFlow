import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { registerAuthInterceptorHandlers } from "@/api/client";
import { clearAccessToken, setAccessToken } from "@/api/tokenStore";
import { authService } from "@/services/auth.service";
import type { AuthSessionData, AuthUser, LoginPayload } from "@/types/auth.types";
import type { AuthContextValue, AuthStatus } from "@/types/auth-context.types";
import { normalizeUserRole } from "@/types/roles";

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [accessTokenState, setAccessTokenState] = useState<string | null>(null);
  const [status, setStatus] = useState<AuthStatus>("initializing");
  const initializedRef = useRef(false);
  const refreshInFlightRef = useRef<Promise<string | null> | null>(null);

  const clearAuthState = useCallback(
    (nextStatus: "unauthenticated" | "session_expired") => {
      clearAccessToken();
      setAccessTokenState(null);
      setUser(null);
      setStatus(nextStatus);
      queryClient.removeQueries({ queryKey: ["auth"] });
    },
    [queryClient]
  );

  const fetchCurrentUser = useCallback(async (): Promise<AuthUser | null> => {
    try {
      const profile = await authService.getCurrentUser();
      setUser(profile);
      setStatus("authenticated");
      return profile;
    } catch {
      return null;
    }
  }, []);

  const refreshSession = useCallback(async (): Promise<string | null> => {
    if (!refreshInFlightRef.current) {
      refreshInFlightRef.current = (async () => {
        try {
          const session = await authService.refreshSession();
          setAccessToken(session.access_token);
          setAccessTokenState(session.access_token);
          setUser(session.user);
          setStatus("authenticated");
          return session.access_token;
        } catch {
          return null;
        } finally {
          refreshInFlightRef.current = null;
        }
      })();
    }

    return refreshInFlightRef.current;
  }, []);

  const handleSessionExpired = useCallback(() => {
    clearAuthState("session_expired");
  }, [clearAuthState]);

  useEffect(() => {
    return registerAuthInterceptorHandlers({
      refreshAccessToken: refreshSession,
      onSessionExpired: handleSessionExpired,
    });
  }, [handleSessionExpired, refreshSession]);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    let cancelled = false;

    async function initializeSession() {
      const token = await refreshSession();
      if (cancelled) return;

      if (!token) {
        clearAuthState("unauthenticated");
        return;
      }

      const profile = await fetchCurrentUser();
      if (cancelled) return;

      if (!profile) {
        // Keep session user from refresh if /auth/me is unavailable, or clear if token invalid
        setStatus((prev) => (prev === "initializing" ? "authenticated" : prev));
      }
    }

    void initializeSession();

    return () => {
      cancelled = true;
    };
  }, [clearAuthState, fetchCurrentUser, refreshSession]);

  const login = useCallback(
    async (payload: LoginPayload): Promise<AuthSessionData> => {
      const session = await authService.login(payload);
      setAccessToken(session.access_token);
      setAccessTokenState(session.access_token);
      setUser(session.user);
      setStatus("authenticated");
      return session;
    },
    []
  );

  const logout = useCallback(async (): Promise<void> => {
    try {
      await authService.logout();
    } catch {
      // Clear local session state even if backend logout request fails.
    } finally {
      clearAccessToken();
      setAccessTokenState(null);
      setUser(null);
      setStatus("unauthenticated");
      queryClient.clear();
    }
  }, [queryClient]);

  const clearSessionExpired = useCallback(() => {
    setStatus((prev) =>
      prev === "session_expired" ? "unauthenticated" : prev
    );
  }, []);

  const value = useMemo<AuthContextValue>(() => {
    const normalizedRole = normalizeUserRole(user?.role);

    return {
      user,
      accessToken: accessTokenState,
      status,
      isLoading: status === "initializing",
      isAuthenticated: status === "authenticated" && Boolean(user && accessTokenState),
      sessionExpired: status === "session_expired",
      role: normalizedRole,
      organization: {
        id: user?.organization_id ?? null,
        name: user?.organization_name ?? null,
      },
      login,
      logout,
      refreshSession,
      fetchCurrentUser,
      clearSessionExpired,
    };
  }, [
    accessTokenState,
    clearSessionExpired,
    fetchCurrentUser,
    login,
    logout,
    refreshSession,
    status,
    user,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
