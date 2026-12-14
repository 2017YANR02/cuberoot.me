import type { Regrips } from './regrips';
import { canonicalize3x3WideMoves } from '@cuberoot/shared/alg-notation';
import { cleanAlgText } from '@/lib/alg-autospace';
import { atlasCatalog } from '../grips/catalog';
import { choices, shot, type Shot, type Technique } from '../hand/cameraPlan';
import { classifyLayers, gestureForLayers, planHomeStroke, pushForGrip, settledGripName, simulateGrips,
  type GripName, type HandGesture, type HandSide } from '../engine/hands/handsRig';
import { parseNxnItems } from '../nxnPlayItems';

export const sampleAlg = "R U R' U' F R U R' U' F'";
export const sides = ['L', 'R'] as const;
export type Pose = Record<HandSide, GripName>;
export type Start = Record<HandSide, GripName | 'auto'>;
export type Locks = Record<number, string>;
export type Stroke = {
  take: Shot;
  notation: string;
  before: Pose;
  entry: Pose;
  after: Pose;
  driver: HandGesture;
  code: string;
  lanes: string[];
  changes: HandSide[];
  push: boolean;
  technique: Technique;
};
export type Step = Stroke & { prep: number; turn: number; pause: number };
export type Plan = { steps: Step[]; score: number; start: Pose; end: Pose; changes: number; pauses: number };
export type Move = { move: string; push: boolean; grips: Partial<Pose> };
const home: Pose = { L: 'home', R: 'home' };
const angle = { home: 0, up: 1, down: -1, half: 2, halfDown: -2 };
const digits = { thumb: 'T', index: 'I', middle: 'M', ring: 'R', pinky: 'P' };
const maxMoves = 120;

// Keep the simulator's signed half turns, push suffixes, wide aliases and grip
// spacing. Bound repeated input before asking cubing.js to expand a shared URL.
export function readMoves(input: string): Move[] {
  const text = cleanAlgText(input, input.length).value.replace(/\/\/[^\n]*/g, '').trim();
  if (!text || text.length > 1600 || /[^\s()↑↓·|｜RLUDFBrludfbMESmesxyzwp'0-9-]/.test(text)) throw Error('alg');
  let count = 0;
  const starts: number[] = [];
  for (const [, token, repeat] of text.matchAll(/([()]|[a-z])(\d*)/gi)) {
    if (token === '(') starts.push(count);
    else if (token === ')') {
      const start = starts.pop();
      if (start === undefined || start === count || repeat && !Number(repeat)) throw Error('group');
      count = start + (count - start) * Number(repeat || 1);
    } else if (!/[wp]/.test(token)) count++;
    if (count > maxMoves) throw Error('length');
  }
  if (starts.length) throw Error('group');
  const result: Move[] = [];
  let grips: Partial<Pose> = {};
  for (const item of parseNxnItems(text)) {
    if (item.kind === 'grip') {
      grips[item.side] = item.grip;
      continue;
    }
    // The atlas spells wide moves "r", while the studio indexes them by "Rw".
    const move = atlasCatalog[3].resolve(item.action.value)?.replace(/^[urfdlb]/, face => face.toUpperCase() + 'w');
    if (!move || item.push && !choices(move).includes('push')) throw Error('move');
    result.push({ move, push: !!item.push, grips });
    grips = {};
  }
  if (!result.length || result.length > maxMoves || Object.keys(grips).length) throw Error('length');
  return result;
}

function landing(entry: Pose, take: Shot, driver: HandGesture): Pose {
  if (driver.kind !== 'weld') return entry;
  const result = simulateGrips([{ grip: entry.L, side: 'L' }, { grip: entry.R, side: 'R' },
    { axis: take.axis, layers: take.layers, quarters: take.dir * take.quarters, writtenArc: true }], 3);
  const seat = (side: HandSide) => settledGripName(result[side], result.wristAngles[side]) ?? 'home';
  return { L: seat('L'), R: seat('R') };
}

function stroke(before: Pose, input: Move, trick: Technique): Stroke {
  const take = shot(input.move, trick);
  const { axis, layers, dir, quarters, push, mark } = take;
  const entry = { ...before, ...input.grips };
  const hand = dir > 0 ? 'R' : 'L';
  // Explicit techniques are offered from the same calibrated seats as the
  // studio. A wrist that already supports the stroke stays in place.
  if (trick === 'under') entry[hand] = 'down';
  else if (trick === 'middle') entry[hand] = 'home';
  else if (trick === 'push') {
    if (!pushForGrip(3, classifyLayers(layers, 3), dir, entry)) Object.assign(entry, home);
  } else if (trick !== 'auto') {
    Object.assign(entry, home);
    if (trick === 'thumb' && input.move[0] === 'B') entry[hand] = 'up';
  }
  const ordinary = () => planHomeStroke(3, entry, axis, layers, dir, quarters);
  const hint = { quarters, push, nail: !!mark?.contact, thumb: trick === 'thumb' };
  let planned = trick === 'auto' || trick === 'under' ? ordinary() : undefined;
  if (planned && entry[planned.gesture.hand] !== planned.grip) {
    entry[planned.gesture.hand] = planned.grip;
    planned = ordinary();
  }
  const driver = trick === 'middle' ? take.driver : planned?.gesture ?? gestureForLayers(axis, layers, dir, entry, hint, 3);
  if (driver.kind === 'weld' && axis === 'x') {
    for (const side of driver.hands) {
      if (Math.abs(angle[entry[side]] + dir * quarters) > 2) entry[side] = 'home';
    }
  }
  const lanes = driver.kind === 'weld' ? driver.hands.map(side => side + 'W')
    : [driver.hand + digits[driver.finger], ...driver.finger2 ? [driver.hand + digits[driver.finger2]] : []];
  const pushes = push || driver.kind === 'flick' && (driver.style === 'upPush' || driver.style === 'lowerPush');
  // A carried grip can produce the same downward flick or side push as
  // an explicit request. Agree on one pin, label and camera preset for both.
  let technique = trick;
  if (trick === 'auto' && driver.kind === 'flick' && quarters === 1) {
    const supported = choices(input.move);
    if (pushes && supported.includes('push')) technique = 'push';
    else if (driver.style === 'downPush' && supported.includes('under')) technique = 'under';
    else if (driver.finger === 'thumb' && supported.includes('thumb')) technique = 'thumb';
  }
  const code = lanes.join('') + (pushes ? 'p' : technique === 'nail' ? 'n' : technique === 'under' ? 'd' : '');
  return { take, before, entry, after: landing(entry, take, driver), driver, lanes, changes: sides.filter(s => before[s] !== entry[s]),
    notation: canonicalize3x3WideMoves(take.move), code, push: pushes, technique };
}

export function optionsFor(input: Move, pose: Pose) {
  const choicesHere = input.push ? ['push'] as const : choices(input.move);
  const options = new Map<string, Stroke>();
  for (const trick of choicesHere) {
    const option = stroke(pose, input, trick);
    if (!options.has(option.code)) options.set(option.code, option);
  }
  return [...options.values()];
}

// These weights are for ranking and relative playback rhythm, not recorded
// human speeds. Charge a recovery only when the same digit is needed again.
// The hand rig takes 300ms to reseat, 400ms to switch half-turn branches.
// Keep this playback clock separate from the ranking cost for wrist travel.
export function regripMs(step: Stroke, side: HandSide) {
  return Math.abs(angle[step.before[side]] - angle[step.entry[side]]) === 4 ? 400 : 300;
}

function append(plan: Plan, stroke: Stroke): Plan {
  const { take, driver, changes, lanes, entry, after, technique } = stroke;
  const last = plan.steps.at(-1);
  const repeated = last && driver.kind === 'flick' && last.driver.kind === 'flick'
    && last.lanes.some(lane => lanes.includes(lane));
  const pause = repeated && !changes.length ? 170 : 0;
  const travel = changes.reduce((n, s) => n + Math.abs(angle[entry[s]] - angle[stroke.before[s]]), 0);
  const prep = 105 + changes.reduce((sum, side) => sum + regripMs(stroke, side), 0) + pause;
  const turn = (driver.kind === 'weld' ? 445 : 400) + (take.quarters - 1) * 240
    + (stroke.push ? 55 : technique === 'middle' ? 70 : technique === 'nail' ? 105 : technique === 'thumb' ? 80 : 0);
  const twist = sides.reduce((cost, side) => cost + 14 * angle[after[side]] ** 2, 0);
  return { start: plan.start, end: after, steps: [...plan.steps, { ...stroke, prep, turn, pause }],
    changes: plan.changes + changes.length, pauses: plan.pauses + Number(!!pause), score: plan.score + 105 + travel * 185 + pause + turn + twist };
}

const starts = (start: Start[HandSide]): GripName[] => start === 'auto' ? ['home', 'up', 'down'] : [start];
const byScore = (a: Plan, b: Plan) => a.score - b.score || a.changes - b.changes;
const limit = 8;

// Only the wrist pair and the previous stroke affect the next cost. Retain
// multiple paths per state so two endings can share the same early moves.
export function findPlans(inputs: Move[], start: Start, locks: Locks = {}, edits: Regrips = {}) {
  let paths: Plan[] = [];
  for (const L of starts(start.L)) for (const R of starts(start.R)) {
    const pose = { L, R, ...inputs[0].grips };
    paths.push({ steps: [], start: pose, end: pose, changes: 0, pauses: 0,
      score: 105 * (Math.abs(angle[pose.L]) + Math.abs(angle[pose.R])) });
  }
  const cache = new Map<string, Stroke[]>();
  inputs.forEach((input, i) => {
    const groups = new Map<string, Plan[]>();
    for (const plan of paths) {
      // A manual change must produce a real event. A removal must also
      // suppress automatic reseating, including a grip from the input text.
      const edit = edits[i];
      let move = input;
      if (edit) {
        const grips = { ...input.grips };
        for (const side of sides) {
          const request = edit[side];
          if (request) grips[side] = request === 'hold' ? plan.end[side] : request;
        }
        move = { ...input, grips };
      }
      const key = [move.move, move.push, move.grips.L, move.grips.R, plan.end.L, plan.end.R].join('/');
      const options = cache.get(key) ?? optionsFor(move, plan.end);
      cache.set(key, options);
      for (const option of options) {
        if (edit && sides.some(side => {
          const request = edit[side];
          if (!request) return false;
          if (request === 'hold') return option.changes.includes(side);
          return option.entry[side] !== request || !option.changes.includes(side);
        })) continue;
        if (locks[i] && locks[i] !== option.code) continue;
        const state = [option.after.L, option.after.R, option.code].join('/');
        const group = groups.get(state) ?? [];
        group.push(append(plan, option));
        groups.set(state, group);
      }
    }
    paths = [...groups.values()].flatMap(group => group.sort(byScore).slice(0, limit));
  });
  const results: Plan[] = [];
  const seen = new Set<string>();
  for (const plan of paths.sort(byScore)) {
    const key = plan.steps.map(step => step.code).join('.');
    if (seen.has(key)) continue;
    seen.add(key);
    results.push(plan);
    if (results.length === limit) break;
  }
  return results;
}
