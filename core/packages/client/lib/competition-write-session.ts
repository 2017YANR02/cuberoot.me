import { createHmac, timingSafeEqual } from 'node:crypto';
import { competitionWriteKey } from '@cuberoot/shared/competition-write';

type CompetitionSession = { token: string; generation: string; competitionSeal?: string };
const DEFAULT_ORIGINS = 'https://www.cuberoot.me,https://cuberoot.me';

export function competitionWebOrigin(request: Request): string | null {
  const origin = request.headers.get('origin') ?? new URL(request.url).origin;
  const allowed = (process.env.COMPETITION_WRITE_WEB_ORIGINS ?? DEFAULT_ORIGINS).split(',').map(value => value.trim());
  return origin.startsWith('https://') && allowed.includes(origin) ? origin : null;
}

function cookieSeal(secret: string, origin: string, name: string, session: CompetitionSession): string {
  return createHmac('sha256', Buffer.from(secret, 'hex')).update(
    JSON.stringify(['cuberoot-competition-session-v1', origin, name, session.generation, session.token]),
  ).digest('hex');
}

export function sealCompetitionSession(request: Request, name: string, session: CompetitionSession): string | undefined {
  const secret = competitionWriteKey(process.env.COMPETITION_WRITE_SIGNING_KEY);
  const origin = competitionWebOrigin(request);
  return secret && origin && name.startsWith('__Host-') ? cookieSeal(secret, origin, name, session) : undefined;
}

export function hasCompetitionSessionSeal(request: Request, name: string, session: CompetitionSession): boolean {
  const expected = sealCompetitionSession(request, name, session);
  const seal = session.competitionSeal;
  return !!expected && typeof seal === 'string' && /^[a-f0-9]{64}$/.test(seal)
    && timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(seal, 'hex'));
}
