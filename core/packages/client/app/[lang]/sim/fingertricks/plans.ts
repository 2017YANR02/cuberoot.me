import { regrips, type Regrips } from './regrips';
import { createParser, createSerializer, parseAsFloat, parseAsInteger, parseAsString, parseAsStringEnum, type inferParserType } from 'nuqs';
import { hasFingerMarks, playbackFingerAnnotations } from '@/lib/alg-finger-marks';
import { simFingerMarkSource } from '../alg-manipulation';
import { gripNames } from '../grips/catalog';
import { findPlans, optionsFor, readMoves, sampleAlg, type Locks, type Stroke, type Start } from './search';

const grip = parseAsStringEnum([...gripNames, 'auto'] as const).withDefault('auto');
const pins = createParser<Locks>({
  parse(text) {
    if (!text) return {};
    const locks: Locks = {};
    for (const token of text.split('.')) {
      const match = /^(\d{1,3})((?:[LR][TIMRPW]){1,2}[pnd]?)$/.exec(token);
      if (!match || +match[1] === 0) return null;
      locks[+match[1] - 1] = match[2];
    }
    return locks;
  },
  serialize: value => Object.entries(value).map(([i, code]) => (+i + 1) + code).join('.'),
  eq: (a, b) => Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(i => a[+i] === b[+i]),
});
export const params = {
  rg: regrips.withDefault({}), alg: parseAsString.withDefault(sampleAlg), left: grip, right: grip, pins: pins.withDefault({}),
  pick: parseAsInteger.withDefault(1), step: parseAsFloat.withDefault(0),
};
export type Selection = inferParserType<typeof params>;
export const link = createSerializer(params);

export function resolvePlans(alg: string, start: Start, locks: Locks, rg: Regrips = {}) {
  try {
    const moves = readMoves(alg);
    if (Object.keys({ ...locks, ...rg }).some(i => +i >= moves.length)) return 'pins';
    const plans = findPlans(moves, start, locks, rg);
    return plans.length ? { moves, plans } : 'pins';
  } catch { return 'input'; }
}

// Keep marked library strokes when there is a corresponding hand animation.
// Do not silently turn a combined nail + middle mark into a plain push.
export function libraryLocks(text: string, html?: string) {
  const moves = readMoves(text);
  if (!html || !hasFingerMarks(html)) return {};
  const marks = playbackFingerAnnotations(text, html, simFingerMarkSource(text));
  if (marks.length !== moves.length) throw Error('alignment');
  const locks: Locks = {};
  marks.forEach(({ finger, contact }, i) => {
    if (!finger && !contact) return;
    const option = optionsFor(moves[i], { L: 'home', R: 'home' }).find(({ take }) =>
      take.mark?.finger === finger && take.mark?.contact === contact);
    if (!option) throw Error('mark');
    locks[i] = option.code;
  });
  return locks;
}

export const savedKey = 'sim.fingertricks.saved.v1';
export function loadSaved(): Selection[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(savedKey) ?? '[]');
    if (!Array.isArray(data)) return [];
    return data.filter(row => row && typeof row.alg === 'string' && typeof row.pins === 'object' && row.pins &&
      grip.parse(row.left) && grip.parse(row.right) && Number.isInteger(row.pick) && Number.isFinite(row.step)
      && pins.parse(pins.serialize(row.pins)) && regrips.parse(regrips.serialize(row.rg ?? {})))
      .map(row => ({ ...row, rg: regrips.parse(regrips.serialize(row.rg ?? {}))! }));
  } catch { return []; }
}

export function shotLink({ take, technique }: Stroke, turn: number) {
  const progress = turn > 0 ? Math.round(turn * 100) : 50;
  return '/sim/hand?' + new URLSearchParams({ mode: 'shoot', move: take.move, trick: technique, progress: String(progress) });
}
