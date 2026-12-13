export interface LoginPayload {
  email: string;
  password: string;
  remember_me: boolean;
}

export interface RegisterPayload {
  organization_name: string;
  full_name: string;
  email: string;
  password: string;
  accept_terms: boolean;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  token: string;
  new_password: string;
}

export interface VerifyEmailPayload {
  token: string;
}

export interface ResendVerificationPayload {
  email: string;
}

/**
 * Current authenticated user profile aligned with planned FastAPI auth schemas.
 * Optional fields reflect attributes not yet guaranteed until Backend Task 3/4.
 */
export interface AuthUser {
  id: number;
  full_name: string;
  email: string;
  role: string | null;
  organization_id: number | null;
  organization_name?: string | null;
  is_active?: boolean;
  is_verified: boolean;
}

export interface AuthSessionData {
  access_token: string;
  token_type: "bearer";
  expires_in: number;
  user: AuthUser;
}

export interface AuthMessageData {
  message: string;
}
