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

/** Stable ASCII identifiers for básico, estándar and premium. */
export const SERVICE_TYPES = ['basico', 'estandar', 'premium'] as const;
export type ServiceType = typeof SERVICE_TYPES[number];

export interface Service {
  type: ServiceType;
  label: string;
  unitPrice: number; // CLP, whole pesos
}

export interface QuoteRequest {
  service: ServiceType;
  quantity: number;
  discountPercent: number;
}

export interface QuoteResponse {
  subtotal: number;
  discount: number; // CLP, whole pesos
  total: number;
}

export function isServiceType(value: unknown): value is ServiceType {
  return typeof value === 'string' &&
    SERVICE_TYPES.some(service => service === value);
}

function isIntegerInRange(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) &&
    value >= min && value <= max;
}

export function isQuoteRequest(value: unknown): value is QuoteRequest {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  if (!Object.hasOwn(value, 'service') || !Object.hasOwn(value, 'quantity') ||
      !Object.hasOwn(value, 'discountPercent')) return false;
  const input = value as Record<string, unknown>;
  return isServiceType(input.service) &&
    isIntegerInRange(input.quantity, 1, 100) &&
    isIntegerInRange(input.discountPercent, 0, 20);
}
