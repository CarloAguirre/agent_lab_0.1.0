import { SERVICE_TYPES, isQuoteRequest, type ServiceType, type Service, type QuoteResponse } from '@agent-lab/contracts';

const PRICES: Readonly<Record<ServiceType, number>> = Object.freeze({
  basico: 10_000,
  estandar: 20_000,
  premium: 35_000,
});
const LABELS: Readonly<Record<ServiceType, string>> = Object.freeze({
  basico: 'Básico',
  estandar: 'Estándar',
  premium: 'Premium',
});

/** Return independent catalog entries, with prices in whole CLP pesos. */
export function listServices(): Service[] {
  return SERVICE_TYPES.map(type => ({ type, label: LABELS[type], unitPrice: PRICES[type] }));
}

/** Pure calculation: validate the boundary and return whole CLP pesos. */
export function calculateQuote(input: unknown): QuoteResponse {
  if (!isQuoteRequest(input)) throw new TypeError('Invalid quote request');
  const { service, quantity, discountPercent } = input;
  const subtotal = PRICES[service] * quantity;
  const discount = Math.round(subtotal * discountPercent / 100);
  return { subtotal, discount, total: subtotal - discount };
}
