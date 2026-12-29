import { isWcaIdFormat } from '@cuberoot/shared/account';
import { resolveCompResultPath, type CompResultLocation } from '@/lib/comp-link';
import { effectiveAvg, isAvgRankedFormat } from '@/lib/competition-ranking';
import { roundKey, type PodiumSnapshot } from '@/lib/competition-podium';
import { computeCompRecords } from './record-news';

export type ChatCompetition = Pick<PodiumSnapshot, 'users' | 'events' | 'resultsByRound'>;
export type ResultQuote = { person: string; kind: 'single' | 'average' | number };
export type ChatQuote = ResultQuote | { person: ''; kind: 'progress' };
export type DraftQuote = { round: string; quote: ChatQuote };
export type Observation = { round: string; person: string; kind: string; value: number; at: string };

export function makeQuote(data: ChatCompetition, target: CompResultLocation, attempt?: number): DraftQuote | null {
  const round = roundKey(target.eventId, target.roundId);
  const row = data.resultsByRound[round]?.find(r => r.n === target.number);
  const user = data.users[target.number];
  if (!row || !user) return null;
  const kind = attempt ?? (isAvgRankedFormat(row.f) && effectiveAvg(row) ? 'average' : 'single');
  const quote: ResultQuote = { person: user.wcaid || user.name, kind };
  return resolveQuote(data, round, quote) ? { round, quote } : null;
}

// Re-resolve after every update. Registration numbers can change between live and official results.
export function resolveQuote(data: ChatCompetition, round: string, quote: ChatQuote) {
  if (quote.kind === 'progress') return null;
  const [eventId, roundId] = round.split(':');
  const { person, kind } = quote;
  const identity = isWcaIdFormat(person) ? { wcaId: person } : { personName: person };
  const target = resolveCompResultPath(data, { eventId, roundId, ...identity });
  if (!target) return null;
  const row = data.resultsByRound[round].find(r => r.n === target.number);
  if (!row) return null;
  const value = kind === 'average' ? effectiveAvg(row) : kind === 'single' ? row.b : row.v[kind - 1];
  return value ? { target, user: data.users[target.number], value, kind } : null;
}

const recordTags = new Set(['WR', 'CR', 'NR', 'AsR', 'AfR', 'ER', 'NAR', 'SAR', 'OcR']);
export function chatRecords(data: ChatCompetition) {
  return computeCompRecords(data, { perRound: true }).flatMap(group => group.rows.flatMap(entry => {
    const { res, type, value, tag, roundId } = entry;
    const user = data.users[res.n];
    if (!user || !recordTags.has(tag)) return [];
    const round = roundKey(group.ev.i, roundId);
    const person = user.wcaid || user.name;
    const target = { number: res.n, eventId: group.ev.i, roundId };
    return [{ id: JSON.stringify([round, person, type]), round, person, tag, target, user, value, kind: type }];
  }));
}
