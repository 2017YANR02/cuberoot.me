import { median } from '../median';

export const lanes = [0, 1] as const;
export type Lane = (typeof lanes)[number];
export type Pair<T> = [T, T];
export type Race = { at: number; delay: Pair<number>; target: number; inspect?: boolean; turn?: Lane };
export const COUNTDOWN_MS = 3000;
export const INSPECTION_MS = 15000;
// Keep a hand resting on the pad at the start from winning the round.
export const START_GUARD_MS = 1000;
const MAX_TIME = 60000;
export const canCalibrate = (times: Pair<number>) =>
  times.every(time => Number.isInteger(time) && time >= START_GUARD_MS / 10 && time <= MAX_TIME);

// Integer hundredths keep the displayed finish margin, score and starting gap in sync.
export function parseTime(text: string): number | null {
  const normalized = text.normalize('NFKC').trim().replace(',', '.');
  if (!/^\d{1,3}(?:\.\d{0,2})?$/.test(normalized)) return null;
  const value = Math.round(Number(normalized) * 100);
  return value >= 100 && value <= MAX_TIME ? value : null;
}

export function headStarts(a: number, b: number): Pair<number> {
  return [Math.max(0, b - a), Math.max(0, a - b)];
}

// The race origin is always the first solve start, never the first reveal.
export function planRace(now: number, a: number, b: number, inspect: boolean, turn?: Lane): Race {
  return {
    at: now + COUNTDOWN_MS + (inspect ? INSPECTION_MS : 0),
    delay: headStarts(a, b),
    target: Math.max(a, b),
    inspect, turn,
  };
}

// With one cube, both players start immediately after their own countdown.
// Keep the handicap in race.delay for the shared finish timeline only.
export function startDelayMs(race: Race, lane: Lane) {
  return race.turn === undefined ? race.delay[lane] * 10 : 0;
}

export function elapsedMs(race: Race, lane: Lane, now: number) {
  return now - race.at - startDelayMs(race, lane);
}

export function laneClock(race: Race, lane: Lane, now: number) {
  const ms = elapsedMs(race, lane, now);
  if (ms >= 0) return { phase: 'go', ms } as const;
  if (!race.inspect) return { phase: 'wait', ms: -ms } as const;
  if (ms < -INSPECTION_MS) return { phase: 'covered', ms: -ms - INSPECTION_MS } as const;
  return { phase: 'inspect', ms: -ms } as const;
}

export function recordFinish(race: Race, lane: Lane, now: number, times: Pair<number | null>) {
  if (race.turn !== undefined && race.turn !== lane) return null;
  const elapsed = elapsedMs(race, lane, now);
  if (elapsed < START_GUARD_MS || times[lane] !== null) return null;
  const next: Pair<number | null> = [...times];
  next[lane] = Math.round(elapsed / 10);
  return next;
}

export type Round = {
  first?: Lane;
  target: number;
  delay: Pair<number>;
  times: Pair<number>;
  dnf: Pair<boolean>;
};

export function firstTurn(rounds: Round[]): Lane {
  return rounds.findLast(r => r.first !== undefined)?.first === 0 ? 1 : 0;
}

export function outcome({ times, delay, dnf }: Round) {
  const gap = times[1] + delay[1] - times[0] - delay[0];
  const winner: Lane | null = dnf[0] || dnf[1]
    ? (dnf[0] === dnf[1] ? null : dnf[0] ? 1 : 0)
    : (gap === 0 ? null : gap > 0 ? 0 : 1);
  return { winner, margin: dnf[0] || dnf[1] ? null : Math.abs(gap) };
}

/** Only compare valid pairs in the selected mode. When sharing a cube the
 * second player may recognise the scramble. Weight both orders equally even
 * if the window has an odd number of rounds or someone marked a DNF. */
export function calibration(rounds: Round[], turns = false) {
  const valid = rounds.filter(r => (r.first !== undefined) === turns
    && !r.dnf.some(Boolean) && canCalibrate(r.times)).slice(-5);
  if (valid.length < 3) return null;
  const orders = turns ? lanes.map(first => valid.filter(r => r.first === first)) : [valid];
  if (orders.some(order => !order.length)) return null;
  const estimate = (lane: Lane) => Math.round(orders.reduce((sum, order) =>
    sum + median(order.map(r => r.times[lane]))!, 0) / orders.length);
  return { count: valid.length, a: estimate(0), b: estimate(1) };
}

// Keep the deadline with each round so recalibration cannot change old results.
export function teamMargin(round: Round) {
  if (round.dnf.some(Boolean)) return null;
  return round.target - Math.max(...lanes.map(i => round.delay[i] + round.times[i]));
}

export function teamStreak(rounds: Round[]) {
  let length = 0;
  for (const round of rounds) {
    const margin = teamMargin(round);
    length = margin !== null && margin > 0 ? length + 1 : 0;
  }
  return length;
}
