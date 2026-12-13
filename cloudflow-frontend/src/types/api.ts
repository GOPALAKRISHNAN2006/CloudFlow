/**
 * Core API envelope and health types matching cloudflow-backend/app/schemas/common.py.
 */
export interface APIResponse<T> {
  success: boolean;
  data: T;
  message: string | null;
}

export interface ErrorDetail {
  code: string;
  message: string;
  details?: unknown;
  request_id: string | null;
}

export interface ErrorResponse {
  success: false;
  error: ErrorDetail;
}

export interface HealthData {
  status: string;
  service: string;
  version: string;
  environment: string;
  timestamp: string;
}
