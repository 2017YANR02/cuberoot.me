import type { Context } from 'hono';
import { HTTPException } from 'hono/http-exception';

export async function algObject(c: Context): Promise<Record<string, unknown>> {
  const value: unknown = await c.req.json().catch(() => null);
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new HTTPException(400, { message: 'Expected a JSON object' });
  }
  return value as Record<string, unknown>;
}

/** Accept decimal path segments and JSON numbers without coercing booleans or arrays. */
export function algId(input: unknown, max = Number.MAX_SAFE_INTEGER): number {
  const id = typeof input === 'string' && /^[1-9]\d*$/.test(input) ? Number(input) : input;
  if (typeof id !== 'number' || !Number.isSafeInteger(id) || id < 1 || id > max) {
    throw new HTTPException(400, { message: 'invalid id' });
  }
  return id;
}
