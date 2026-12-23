// Nominal current run rate, not a forecast of the next 365 days.
export function bitcoinHeight(value: string | null | undefined): number | null {
  const text = value?.trim();
  if (!text || !/^\d+$/.test(text)) return null;
  const height = Number(text);
  return Number.isSafeInteger(height) ? height : null;
}

export function annualBitcoinFlow(height: number | null): number | null {
  if (height === null || !Number.isSafeInteger(height) || height < 0) return null;
  const era = Math.floor(height / 210_000);
  const sats = Math.floor(5_000_000_000 / 2 ** era);
  return sats > 0 ? sats * 144 * 365 / 100_000_000 : null;
}
