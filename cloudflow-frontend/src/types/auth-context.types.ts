import type { AuthSessionData, AuthUser, LoginPayload } from "@/types/auth.types";
import type { UserRole } from "@/types/roles";

export type AuthStatus =
  | "initializing"
  | "authenticated"
  | "unauthenticated"
  | "session_expired";

export interface OrganizationSummary {
  id: number | null;
  name: string | null;
}

export interface AuthContextValue {
  user: AuthUser | null;
  accessToken: string | null;
  status: AuthStatus;
  isLoading: boolean;
  isAuthenticated: boolean;
  sessionExpired: boolean;
  role: UserRole | null;
  organization: OrganizationSummary;
  login: (payload: LoginPayload) => Promise<AuthSessionData>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<string | null>;
  fetchCurrentUser: () => Promise<AuthUser | null>;
  clearSessionExpired: () => void;
  updateUserDisplayName: (displayName: string) => void;
}
