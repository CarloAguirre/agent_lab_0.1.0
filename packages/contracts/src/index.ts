/** Shared HTTP contracts. Add domain DTOs in the relevant EDT activity. */
export const HEALTH_PATH = '/api/health' as const;
export interface HealthResponse {
  status: 'ok';
}
export interface ApiError {
  code: string;
  message: string;
}
export function isHealthResponse(input: unknown): input is HealthResponse {
  return typeof input === 'object' && input !== null &&
    'status' in input && input.status === 'ok';
}
