import type { Context } from 'hono';
import {
  COMPETITION_WRITE_HEADER, COMPETITION_WRITE_LIMIT, competitionWriteKey, isCompetitionWriteScope, verifyCompetitionWrite,
} from '@cuberoot/shared/competition-write';
import { forbidden, PlatformApiError } from './errors.js';

export async function requireCompetitionWrite(c: Context, scope: string, idempotencyKey: string): Promise<void> {
  if (!isCompetitionWriteScope(scope)) return;
  const configured = process.env.COMPETITION_WRITE_SIGNING_KEY;
  // The dedicated development launcher controls the database and sets this
  // flag. A production service with a missing key still fails closed.
  if (!configured && (process.env.NODE_ENV === 'test'
    || (process.env.NODE_ENV === 'development' && process.env.COMPETITION_WRITE_LOCAL === '1'))) return;
  const secret = competitionWriteKey(configured);
  if (!secret) throw new PlatformApiError('SERVICE_UNAVAILABLE', 503, 'Competition signing is unavailable');
  const proof = c.req.header(COMPETITION_WRITE_HEADER);
  const bearer = c.req.header('Authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  if (!proof || !bearer) forbidden('Official competition authorization is required');
  const body = await c.req.text();
  if (new TextEncoder().encode(body).byteLength > COMPETITION_WRITE_LIMIT) {
    throw new PlatformApiError('BAD_REQUEST', 400, 'Competition request is too large');
  }
  const { pathname, search } = new URL(c.req.url);
  if (!await verifyCompetitionWrite(secret, {
    method: c.req.method, pathAndQuery: pathname + search, idempotencyKey, bearer, body,
  }, proof)) forbidden('Invalid or expired competition authorization');
}
