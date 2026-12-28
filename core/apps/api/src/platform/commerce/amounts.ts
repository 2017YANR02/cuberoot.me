import { badRequest } from '../errors.js';

export function safeMoney(value: number | string, label = 'amount'): number {
  const amount = Number(value);
  if (!Number.isSafeInteger(amount) || amount < 0) badRequest(`${label} is outside the supported range`);
  return amount;
}

export function safeSignedMoney(value: number | string, label = 'amount'): number {
  const amount = Number(value);
  if (!Number.isSafeInteger(amount)) badRequest(`${label} is outside the supported range`);
  return amount;
}

export function basisPoints(amount: number, bps: number): number {
  return Number(BigInt(amount) * BigInt(bps) / 10_000n);
}

// Keep integer cents exact even for amounts whose intermediate product exceeds
// MAX_SAFE_INTEGER. Award residual cents by largest remainder, then line order.
export function allocateDiscount(amounts: number[], discount: number): number[] {
  if (!discount) return amounts.map(() => 0);
  const total = amounts.reduce((sum, amount) => sum + BigInt(amount), 0n);
  if (discount < 0 || BigInt(discount) > total) badRequest('Invalid order discount');
  const weighted = amounts.map(amount => BigInt(amount) * BigInt(discount));
  const cents = weighted.map(value => Number(value / total));
  const residual = discount - cents.reduce((sum, amount) => sum + amount, 0);
  const order = weighted.map((value, index) => ({ index, remainder: value % total }));
  order.sort((a, b) => Number(b.remainder - a.remainder) || a.index - b.index);
  for (const { index } of order.slice(0, residual)) cents[index]++;
  return cents;
}
