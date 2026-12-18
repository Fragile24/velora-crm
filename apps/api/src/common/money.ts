export const ZERO_DECIMAL_CURRENCIES = new Set(['JPY', 'VND']);

export function currencyMinorFactor(currency: string | null | undefined): number {
  return ZERO_DECIMAL_CURRENCIES.has((currency ?? '').trim().toUpperCase())
    ? 1
    : 100;
}

export function storedToMajor(amount: number | bigint, currency: string | null | undefined): number {
  return Number(amount) / currencyMinorFactor(currency);
}

export function majorToStored(amount: number, currency: string | null | undefined): number {
  return Math.round(amount * currencyMinorFactor(currency));
}
