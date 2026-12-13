/**
 * Validated runtime environment configuration read from Vite's import.meta.env.
 */
export const env = {
  appName: import.meta.env.VITE_APP_NAME ?? "CloudFlow",
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000/api/v1",
  wsBaseUrl: import.meta.env.VITE_WS_BASE_URL ?? "ws://127.0.0.1:8000/ws",
} as const;
