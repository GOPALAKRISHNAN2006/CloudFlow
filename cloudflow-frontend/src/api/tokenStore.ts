/**
 * In-memory access token storage.
 * Access tokens are held exclusively in JavaScript memory and cleared on logout
 * or session expiration—never persisted to localStorage or sessionStorage.
 */
let currentAccessToken: string | null = null;

export function getAccessToken(): string | null {
  return currentAccessToken;
}

export function setAccessToken(token: string | null): void {
  currentAccessToken = token && token.trim().length > 0 ? token : null;
}

export function clearAccessToken(): void {
  currentAccessToken = null;
}
