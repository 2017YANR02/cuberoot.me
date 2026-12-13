import { createParser, parseAsBoolean, parseAsStringEnum } from 'nuqs';
import { HAND_DIGITS } from '../engine/hands/handModel';
import type { StudyState } from './studyState';

export const joints = ['root', 'mid', 'tip', 'end'] as const;
export type Joint = typeof joints[number];
// Deltas in radians from the unmodified rig, never Cartesian translations.
// Metacarpal pitch/fan, root roll/curl/fan, two hinge flexions.
export type Adjustment = [number, number, number, number, number, number, number];
export const neutral: Adjustment = [0, 0, 0, 0, 0, 0, 0];
export type Frame = { track: string; time: number; angles: Adjustment; pinned?: boolean };

export function selection(state: StudyState) {
  const side = state.mode === 'turn' ? state.hand ?? state.side : state.side;
  const take = state.mode[0] + state.side;
  const track = take + side + HAND_DIGITS.indexOf(state.finger);
  const time = state.mode === 'turn' ? Math.round(state.progress * 10) : 0;
  return { take, side, track, time };
}

// Integer tenths of a percent and 10 µrad keep scrubbing and link round trips
// deterministic. Only the edited samples travel in the URL.
const frames = createParser<Frame[]>({
  parse(text) {
    const result: Frame[] = [];
    const seen = new Set<string>();
    for (const item of text.split('~')) {
      const [track, stamp, ...values] = item.split('.');
      const pinned = stamp?.endsWith('p');
      const at = pinned ? stamp.slice(0, -1) : stamp;
      if (!/^[pt][LR][LR][0-4]$/.test(track) || !/^\d{1,4}$/.test(at) || +at > 1000 ||
        (track[0] === 'p' && (+at !== 0 || track[1] !== track[2])) ||
        values.length !== 7 || values.some(x => !/^-?\d{1,6}$/.test(x) || Math.abs(+x) > 314160)) return null;
      const id = track + Number(at);
      if (seen.has(id)) return null;
      seen.add(id);
      result.push({ track, time: Number(at), angles: values.map(x => Number(x) / 1e5) as Adjustment,
        ...(pinned && { pinned }) });
    }
    return result;
  },
  serialize: keys => keys.map(k => [k.track, k.time + (k.pinned ? 'p' : ''), ...k.angles.map(x => Math.round(x * 1e5))].join('.')).join('~'),
}).withDefault([]);

export const editParsers = {
  edit: parseAsBoolean.withDefault(false),
  hand: parseAsStringEnum(['L', 'R'] as const),
  finger: parseAsStringEnum([...HAND_DIGITS]).withDefault('index'),
  joint: parseAsStringEnum([...joints]).withDefault('mid'),
  tool: parseAsStringEnum(['drag', 'pole', 'axes'] as const).withDefault('drag'),
  spin: parseAsBoolean.withDefault(false),
  pin: parseAsBoolean.withDefault(true),
  ghost: parseAsBoolean.withDefault(true),
  multi: parseAsBoolean.withDefault(false),
  dim: parseAsBoolean.withDefault(true),
  frames,
};

export function setFrame(state: StudyState, angles: Adjustment | null, pinned = false) {
  const { track, time } = selection(state);
  const next = state.frames.filter(f => f.track !== track || f.time !== time);
  if (angles) next.push({ track, time, angles: angles.map(x => Math.round(x * 1e5) / 1e5) as Adjustment, pinned });
  return next.sort((a, b) => a.time - b.time || a.track.localeCompare(b.track));
}

// Ease into/out of corrections, with implicit unedited endpoints unless the
// user explicitly keys 0 or 100%. Different fingers and moves never mix.
export function sampleTrack(keys: Frame[], track: string, time: number) {
  let a = 0, b = 1000, start = neutral, end = neutral;
  let startPinned = true, endPinned = true;
  for (const key of keys) {
    if (key.track !== track) continue;
    if (key.time === time) return { angles: key.angles, project: false };
    if (key.time < time && key.time >= a) { a = key.time; start = key.angles; startPinned = !!key.pinned; }
    if (key.time > time && key.time <= b) { b = key.time; end = key.angles; endPinned = !!key.pinned; }
  }
  if (start === end || time === a || time === b) return { angles: neutral, project: false };
  const t = (time - a) / (b - a);
  const angles = start.map((x, i) => x + (end[i] - x) * t * t * (3 - 2 * t)) as Adjustment;
  return { angles, project: startPinned && endPinned };
}
