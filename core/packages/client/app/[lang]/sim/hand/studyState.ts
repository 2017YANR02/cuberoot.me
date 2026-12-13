import { createParser, createSerializer, parseAsBoolean, parseAsStringEnum, type inferParserType } from 'nuqs';
import { SKIN_TONES, DEFAULT_SKIN_TONE, type SkinTone } from '../engine/hands/skinTone';
import { editParsers } from './editTrack';
import { cameraParsers } from './cameraPlan';

export const poses = {
  pinch: { thumb: 61, index: 65, middle: 8, ring: 14, pinky: 20 },
  relaxed: { thumb: 31, index: 12, middle: 15, ring: 19, pinky: 25 },
  open: { thumb: 0, index: 0, middle: 0, ring: 0, pinky: 0 },
  fist: { thumb: 100, index: 100, middle: 100, ring: 100, pinky: 100 },
  point: { thumb: 98, index: 0, middle: 96, ring: 98, pinky: 100 },
  peace: { thumb: 92, index: 0, middle: 0, ring: 98, pinky: 100 },
};

export const tones = Object.keys(SKIN_TONES) as SkinTone[];

const bounded = (initial: number, min = 0, max = 100) => createParser({
  parse: text => {
    const n = Number(text);
    return text && Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : null;
  },
  serialize: String,
}).withDefault(initial);

// The last three coordinates are the eye offset in units of the fitted
// distance. Shared closeups retain their framing on a different viewport.
const view = createParser({
  parse(text) {
    const coords = text.split(',').map(Number);
    if (coords.length !== 6 || !coords.every(v => Number.isFinite(v) && Math.abs(v) <= 2000)) return null;
    const distance = Math.hypot(...coords.slice(3));
    return distance > .01 && distance < 10 ? coords : null;
  },
  serialize: coords => coords.map(v => +v.toFixed(5)).join(','),
});

export const studyParsers = {
  ...editParsers,
  ...cameraParsers,
  mode: parseAsStringEnum(['pose', 'turn', 'shoot'] as const).withDefault('pose'),
  side: parseAsStringEnum(['L', 'R'] as const).withDefault('L'),
  material: parseAsStringEnum(['skin', 'clay', 'wire'] as const).withDefault('skin'),
  tone: parseAsStringEnum(tones).withDefault(DEFAULT_SKIN_TONE),
  light: bounded(0, -180, 180),
  warmth: bounded(35),
  thumb: bounded(poses.pinch.thumb),
  index: bounded(poses.pinch.index),
  middle: bounded(poses.pinch.middle),
  ring: bounded(poses.pinch.ring),
  pinky: bounded(poses.pinch.pinky),
  progress: bounded(50),
  cube: parseAsBoolean.withDefault(true),
  skeleton: parseAsBoolean.withDefault(false),
  view,
};

export type StudyState = inferParserType<typeof studyParsers>;
export const studyLink = createSerializer(studyParsers);
