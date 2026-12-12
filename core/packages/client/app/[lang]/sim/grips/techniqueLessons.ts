import { planCoaxialPlayback } from '../coaxialPlayback';
import { upperFrontRelayPhases } from '../upperFrontRelayPhases';
import { FACE } from '@cuberoot/puzzle-render-core/engine/define';
import { netIndexOf } from '@cuberoot/puzzle-render-core/engine/nxn/netIndex';
import { SIZE } from '../engine/define';
import { fingerAnnotation, type FingerMark, type FingerAnnotation } from '@/lib/alg-finger-marks';
import { pushRule } from '@/lib/push-notation';
import { evenFingerExamples } from '../evenFingerNotation';
import { convertAction, TwistAction } from '../engine/nxn/nxnNotation';
import { classifyLayers, gestureForLayers, gripQuat, isBasicGrip, isNativeNailStroke, planHomeStroke, prefersLeftUpperRelay, settledGripName, simulateGrips, type GripName, type LessonEntry } from '../engine/hands/handsRig';
import { eligibleMarkedFingerPlans } from '../engine/hands/markedFingerMotion';
import { MARKED_FINGER_PROFILES } from '../engine/hands/markedFingerPoses';
import type { FingerName } from '../engine/hands/handModel';
import { hasWrittenWristArc, type NxnPlayItem } from '../nxnPlayItems';
import { nailComparisons, thumbComparisons } from './contactComparisons';
import { atlasCatalog, gripNames, type AtlasOrder } from './catalog';

export type Technique = 'middle' | 'thumb' | 'nail' | 'push';
export type Side = 'R' | 'L';
export type Pose = Record<Side, GripName>;
export const homePose: Pose = { L: 'home', R: 'home' };

interface Stroke {
  hand: Side;
  finger: FingerName;
  second?: FingerName;
  /** The driving contact at the start of each flick, including the second flick of a relay. */
  startsOnNail?: boolean;
  rollsToNail?: boolean;
  startSticker?: string;
  push?: boolean;
  marks?: FingerMark[];
  style: string;
}
export interface LessonMethod extends Stroke {
  id: string;
  move: string;
  pose: Pose;
  setup: { side: Side; grip: GripName }[];
}
const poses = gripNames.flatMap(L => gripNames.map(R => ({ L, R })));
const opposite = (side: Side) => side === 'L' ? 'R' : 'L';
const axes = ['x', 'y', 'z'] as const;
// Each listing describes the moving finger(s) at a seated pair of wrists. Geometry-only
// fallback sweeps and welded/supporting fingers have no place in a finger lesson.
function strokesAt(order: AtlasOrder, move: string, turns: ReturnType<typeof convertAction>, pose: Pose): Stroke[] {
  const axis = axes[turns[0].axis], layers = turns.map(t => t.layer);
  const dir = turns[0].twist > 0 ? 1 : -1, quarters = Math.abs(turns[0].twist);
  const cls = classifyLayers(layers, order);
  if (cls === 'whole') return [];
  const hand = dir > 0 ? 'R' : 'L', other = opposite(hand);
  const bothHome = pose.L === 'home' && pose.R === 'home';
  const result: Stroke[] = [];
  const push = pushRule(move + 'p');
  if (push && bothHome) result.push({ hand: push.hand, finger: push.finger, style: 'push', push: true, startsOnNail: true });

  if ((move === 'F' || move === "F'") && pose[other] === 'down' && (order !== 3 || isBasicGrip(pose[hand]))) {
    result.push({ hand: other, finger: 'thumb', marks: ['em'], style: 'thumbLift' });
  }
  if (order !== 3) {
    const examples = evenFingerExamples[order];
    if (examples.s.includes(move) && pose[hand] === (order === 2 ? 'up' : 'home') && pose[other] === 'home')
      result.push({ hand, finger: 'index', second: 'middle', style: order === 2 ? 'topPush' : 'hook', marks: ['s'] });
    if (examples.u.includes(move) && bothHome) {
      result.push(order === 2 ? { hand, finger: 'index', style: 'indexHook', rollsToNail: true, marks: ['u'] }
        : { hand: layers[0] === 2 ? 'R' : 'L', finger: 'ring', second: 'pinky', style: 'middleSliceNail', startsOnNail: true, marks: ['u'] });
    }
  } else {
    if ((move === 'B' || move === "B'") && pose[hand] === 'up')
      result.push({ hand, finger: 'thumb', marks: ['em'], style: 'backThumbPad', startSticker: hand === 'R' ? 'U2' : 'U0' });
    if ((move === 'F' || move === "F'") && bothHome)
      result.push({ hand: other, finger: 'thumb', marks: ['em'], style: 'homeThumbLift', startSticker: other === 'L' ? 'D0' : 'D2' });
    if (axis === 'y' && cls === 'high' && layers.length === 1 && pose[hand] === 'home' && isBasicGrip(pose[other]))
      result.push(quarters === 1 ? { hand, finger: 'middle', style: 'marked', rollsToNail: true, startSticker: hand === 'R' ? 'B0' : 'B2', marks: ['s'] }
        : { hand, finger: 'index', second: 'middle', style: 'downPush', rollsToNail: true, marks: ['s'] });

    // S/S2 explicitly seat the index at home before contact. Other native nail
    // gestures select their own driver and support from the actual layer rules.
    const singleS = axis === 'z' && cls === 'mid';
    const nailHint = quarters === 1 || singleS || axis === 'y' && (cls === 'high' || cls === 'mid' && layers.length === 1);
    // The lesson teaches the side-to-top index lift. A down-grip driving hand
    // must regrip first, even if the formula player has an alternate stroke.
    const frontSingle = axis === 'z' && cls === 'high' && layers.length === 1;
    if (nailHint && (!frontSingle || pose[other] === 'home') && (!singleS || pose[other] === 'home' && isBasicGrip(pose[hand]))) {
      const g = gestureForLayers(axis, layers, dir, pose, { quarters, nail: true }, order);
      if (g.kind === 'flick' && g.style && isNativeNailStroke(g.style))
        result.push({ hand: g.hand, finger: g.finger, second: g.finger2, style: g.style, startsOnNail: true, marks: ['u'],
          startSticker: frontSingle && g.style === 'frontIndexNail' ? g.hand === 'L' ? 'L2' : 'R0' : undefined });
    }
    if (quarters === 1 && layers.length === 2 && axis !== 'x') {
      const wrists = { L: gripQuat(pose.L), R: gripQuat(pose.R) };
      for (const contact of ['pad', 'nail'] as const) {
        const request = { axis, layers, dir, quarters, annotation: contact === 'nail' ? { contact } : {} } as const;
        for (const { hand, profile, start, normal } of eligibleMarkedFingerPlans(request, MARKED_FINGER_PROFILES, wrists)) {
          // At either half grip the transformed profile misses its first sticker on the real hand.
          if (!isBasicGrip(pose[hand])) continue;
          const marks: FingerMark[] = [profile.finger === 'middle' ? 's' : 'em'];
          if (contact === 'nail') marks.push('u');
          const face = normal.x > .9 ? 'R' : normal.x < -.9 ? 'L' : normal.y > .9 ? 'U' : normal.y < -.9 ? 'D' : normal.z > 0 ? 'F' : 'B';
          const cell = (n: number) => Math.max(0, Math.min(2, Math.round(n / SIZE) + 1));
          const startSticker = face + netIndexOf(cell(start.x), cell(start.y), cell(start.z), FACE[face], 2, 3);
          result.push({ hand, finger: profile.finger, startsOnNail: profile.contact === 'nail' && !profile.nailTransfer,
            // Different support grips realize the same marked middle-finger stroke.
            rollsToNail: !!profile.nailTransfer, startSticker, style: profile.opposingPinch && profile.finger === 'middle' ? `middle-${profile.contact}-wide` : profile.id, marks });
        }
      }
    }
  }

  // The marked E stroke uses the current wrist. Exposing the ordinary down-grip
  // slice stroke here would offer a second, opposite-hand method for the same mark.
  if (result.some(stroke => stroke.style === 'equatorNail')) return result;

  // At a seated wrist ordinary turns use the same stroke planner as playback.
  // The unmarked upper half turn can choose the opposite arc in a mixed grip.
  const upperHalf = axis === 'y' && layers.length === 1 && cls === 'high' && quarters === 2;
  if (order !== 3 && upperHalf && prefersLeftUpperRelay(pose) && (dir > 0 || pose.L !== 'home' && !(order === 2 && pose.L === 'up'))) return result;
  const planned = planHomeStroke(order, pose, axis, layers, dir, quarters);
  const g = planned?.gesture ?? gestureForLayers(axis, layers, dir, pose, { quarters }, order);
  if (g.kind !== 'flick' || !g.style || planned && pose[g.hand] !== planned.grip) return result;
  const rollsToNail = /^(U|U')$/.test(move) && g.style === 'indexHook' && pose[g.hand] === 'home'
    || order === 3 && (move === 'U' && g.style === 'topPush' && pose.R === 'up'
      || upperHalf && g.style === 'downPush'
      || axis === 'z' && cls === 'high' && layers.length === 1 && (g.style === 'topPush' || g.style === 'downPush')
      || cls === 'mid' && axis === 'x' && quarters === 1 && g.style === 'middleSlicePad');
  if (order === 3 && axis === 'y' && cls === 'high' && layers.length === 2 && quarters === 2 && g.finger2 === 'middle')
    return [...result, { hand: g.hand, finger: g.finger, second: g.finger2, style: g.style, marks: ['s'] }];
  // Four-layer inner quarter turns start on the pad. Only the reverse relay seats both nails.
  const startsOnNail = isNativeNailStroke(g.style) || (order === 4 && quarters === 2 && g.style === 'middleSliceNail');
  if (g.finger2 === 'middle' || g.finger === 'thumb' || startsOnNail || rollsToNail) {
    if (!result.some(s => s.style === g.style && s.hand === g.hand))
      result.push({ hand: g.hand, finger: g.finger, second: g.finger2, style: g.style, startsOnNail, rollsToNail });
  }
  return result;
}

const cache = new Map<AtlasOrder, ReturnType<typeof buildCatalog>>();
function buildCatalog(order: AtlasOrder) {
  return atlasCatalog[order].moves.map(move => {
    const turns = convertAction(new TwistAction(move), order);
    return { move, variants: poses.flatMap(pose => strokesAt(order, move, turns, pose).map(stroke => ({ pose, stroke }))) };
  });
}
export function techniqueMoves(order: AtlasOrder, technique: Technique, start: Pose) {
  const catalog = cache.get(order) ?? buildCatalog(order);
  cache.set(order, catalog);
  const choices: { move: string; nailOverlay: boolean; methods: LessonMethod[] }[] = [];
  for (const { move, variants } of catalog) {
    if (technique === 'nail' && (move === 'U2' || move === "U2'")) continue;
    const ordinary = new Map<string, LessonMethod>();
    const withNail = new Map<string, LessonMethod>();
    for (const { pose, stroke } of variants) {
      const matches = stroke.push ? technique === 'push' : technique === 'nail' ? stroke.startsOnNail
        : stroke.finger === technique || stroke.second === technique;
      if (!matches) continue;
      const setup = (['L', 'R'] as const).filter(side => pose[side] !== start[side]).map(side => ({ side, grip: pose[side] }));
      // An explicitly underlined formula can request a pad-to-nail transfer.
      // Keep that playback variant out of the marked demo menu.
      if (stroke.marks?.includes('u') && !stroke.startsOnNail) continue;
      const fingerLesson = technique === stroke.finger || technique === 'nail' && (stroke.finger === 'middle' || stroke.finger === 'thumb');
      const byMethod = stroke.startsOnNail && fingerLesson ? withNail : ordinary;
      const id = [stroke.hand, stroke.finger, stroke.second, stroke.style].join('-');
      const previous = byMethod.get(id);
      if (!previous || setup.length < previous.setup.length || setup.length === previous.setup.length && !previous.marks && stroke.marks)
        byMethod.set(id, { ...stroke, id, move: stroke.push ? move + 'p' : move, pose, setup });
    }
    for (const group of [ordinary, withNail]) {
      const methods = [...group.values()].sort((a, b) => a.setup.length - b.setup.length
        || Number(!!b.marks) - Number(!!a.marks));
      if (methods.length) choices.push({ move: methods[0].move, nailOverlay: group === withNail, methods });
    }
  }
  return choices.sort((a, b) => a.methods[0].setup.length - b.methods[0].setup.length);
}

export function lessonSetup(method: LessonMethod) {
  // These wide strokes seat and restore their driving wrist inside HandsRig.
  const nativeSeat = ['middle-pad-back-wide', 'middle-nail-back-wide', 'middle-nail-front-wide', 'middle-pad-front-wide'].includes(method.style);
  return nativeSeat ? method.setup.filter(step => step.side !== method.hand) : method.setup;
}

export function lessonContact(order: AtlasOrder, method: LessonMethod) {
  if (order === 3) return;
  if (method.marks?.includes('em')) return thumbComparisons[order][method.move];
  if (method.marks?.includes('u')) return nailComparisons[method.move];
}

export interface FormulaLesson {
  entry: LessonEntry;
  easing: 'linear' | 'ease-out';
  annotation?: FingerAnnotation;
}

// Cache only the finite set of catalogue choices, never a playback step or its wrist state.
const formulaCatalogs = new Map<string, ReturnType<typeof techniqueMoves>>();
export function formulaLesson(order: AtlasOrder, start: Pose, item: Extract<NxnPlayItem, { kind: 'move' }>): FormulaLesson | undefined {
  const mark = item.annotation;
  if ((!item.push && !mark?.finger && !mark?.contact) || item.pin || item.ftn !== undefined || (item.push && mark)) return;
  const technique = item.push ? 'push' : mark?.finger ?? 'nail';
  const move = atlasCatalog[order].resolve(item.action.value);
  if (!move) return;
  const key = [order, start.L, start.R, technique].join('/');
  let list = formulaCatalogs.get(key);
  if (!list) {
    list = techniqueMoves(order, technique, start);
    formulaCatalogs.set(key, list);
  }
  const overlay = !!(mark?.finger && mark.contact);
  const method = list.find(choice => choice.move === (item.push ? move + 'p' : move)
    && choice.nailOverlay === overlay)?.methods[0];
  if (!method) return;
  const entry = { ...start };
  for (const step of lessonSetup(method)) entry[step.side] = step.grip;
  const annotation = method.marks && fingerAnnotation(method.marks.map(tag => '<' + tag + '>'));
  // Keep a carried support wrist wherever this same stroke has a calibrated
  // bearing. The guide's example is only needed when the support must change.
  const support = opposite(method.hand);
  const variants = cache.get(order)!.find(row => row.move === move)!.variants;
  const supportGrips = new Set<GripName>([entry[support]]);
  for (const { pose, stroke } of variants) {
    if (pose[method.hand] === method.pose[method.hand] && stroke.hand === method.hand
      && stroke.finger === method.finger && stroke.second === method.second && stroke.style === method.style
      && stroke.startSticker === method.startSticker && stroke.marks?.join() === method.marks?.join()
      && !!stroke.push === !!method.push) supportGrips.add(pose[support]);
  }
  const downFrontNail = order === 3 && move === "F'" && method.style === 'frontIndexNail' && method.hand === 'R';
  return { entry: { ...entry, hand: method.hand, supportGrips, downFrontNail, keepGrips: method.style === 'equatorNail' }, annotation, easing: lessonContact(order, method) ? 'linear' : 'ease-out' };
}

// Only the stationary-column hand can supply a marked middle-finger stroke
// without shifting its calibrated upper-layer contact by a column.
function columnHolds(items: NxnPlayItem[]) {
  const holds = new Map<number, Side>();
  let previous: { side: Side; index: number } | undefined;
  items.forEach((item, index) => {
    if (item.kind !== 'move' || item.push || item.pin || item.ftn !== undefined
      || item.annotation?.contact || ![1, 2].includes(item.action.times)) {
      previous = undefined;
      return;
    }
    const turns = convertAction(item.action, 3);
    if (item.annotation?.finger) {
      const oppositeMiddle = item.annotation.finger === 'middle' && item.action.sign === 'U'
        && previous?.side === (item.action.reverse ? 'R' : 'L');
      if (!oppositeMiddle) previous = undefined;
      return;
    }
    if (turns.length === 1 && axes[turns[0].axis] === 'y' && turns[0].layer === 2) return;
    const side = turns.length === 2 && axes[turns[0].axis] === 'x' && turns.some(t => t.layer === 1)
      ? turns.some(t => t.layer === 2) ? 'R' : 'L' : undefined;
    if (side && previous?.side === side) {
      if (index === previous.index + 1) holds.set(index, side);
      for (let i = previous.index + 1; i < index; i++) holds.set(i, side);
    }
    previous = side ? { side, index } : undefined;
  });
  return holds;
}

type FormulaMove = Extract<NxnPlayItem, { kind: 'move' }>;

function plainQuarter(item: NxnPlayItem | undefined, face: string): item is FormulaMove {
  return item?.kind === 'move' && item.action.sign === face && item.action.times === 1
    && !item.push && !item.pin && item.ftn === undefined && !item.annotation?.finger && !item.annotation?.contact
    && !item.lesson && item.wristStroke === undefined && !item.wristConnection && !item.upperFrontRelay && !item.wideColumnHold;
}

function withUpperFrontFingering(items: NxnPlayItem[]): NxnPlayItem[] {
  const besideFront = (item: NxnPlayItem, i: number) => plainQuarter(item, 'U')
    && [items[i - 1], items[i + 1]].some(other => plainQuarter(other, 'F') && other.action.reverse === item.action.reverse);
  if (!items.some(besideFront)) return items;

  // Use the carried wrists, including R/L and wide turns, just as seeking does.
  // Lesson entry grips are temporary and restore their original wrists on exit.
  let wrists = simulateGrips([], 3);
  const planned = planCoaxialPlayback(items);
  let combinedUntil = 0;
  return items.map((item, i) => {
    if (item.kind === 'grip') {
      wrists = simulateGrips([item], 3, wrists);
      return item;
    }
    if (item.wristConnection === 'land-down') wrists = simulateGrips([{ grip: 'down', side: 'R' }], 3, wrists);
    const stroke = planned.starts.get(i);
    const turns = i < combinedUntil ? [] : convertAction(stroke?.action ?? item.action, 3);
    if (stroke) combinedUntil = stroke.end;
    if (turns.length) wrists = simulateGrips([{
      axis: axes[turns[0].axis], layers: turns.map(t => t.layer), quarters: turns[0].twist, writtenArc: !!stroke || hasWrittenWristArc(item),
    }], 3, wrists);
    if (!besideFront(item, i)) return item;
    const dir = item.action.reverse ? -1 : 1;
    const hand = dir > 0 ? 'R' : 'L';
    const grips = { L: settledGripName(wrists.L, wrists.wristAngles.L), R: settledGripName(wrists.R, wrists.wristAngles.R) };
    if (grips[hand] !== 'home' || !isBasicGrip(grips[opposite(hand)])) return item;
    const front = gestureForLayers('z', [2], dir, grips, { quarters: 1 }, 3);
    if (front.kind !== 'flick' || front.hand !== hand || front.finger !== 'index') return item;
    return { ...item, annotation: { finger: 'middle' } };
  });
}

/** Written grip symbols select the lesson entry. The rig accommodates and
 * restores any additional wrist winding produced by intervening cube turns. */
export function withFormulaLessons(order: AtlasOrder, items: NxnPlayItem[]): NxnPlayItem[] {
  const holds = order === 3 ? columnHolds(items) : undefined;
  const start = { ...homePose };
  const wristFormula = ['f', 'R', "f'", "U'", "r'", "U'", 'R', 'U', "M'"];
  const continuousGrip = order === 3 && items.length === wristFormula.length && items.every((item, i) =>
    item.kind === 'move' && item.action.value.replace(/^([FR])w/, (_, face: string) => face.toLowerCase()) === wristFormula[i] && !item.pin && !item.push
    && item.ftn === undefined && !item.annotation?.finger && !item.annotation?.contact);
  const leftIndexRelay = upperFrontRelayPhases(order, items);
  const lessons = items.map((item, i): NxnPlayItem => {
    if (item.kind === 'grip') {
      start[item.side] = item.grip;
      return item;
    }
    if (continuousGrip && i === 0) return { ...item, wristConnection: 'hold-front-index' };
    if (continuousGrip && i === 5) return { ...item, wristConnection: 'land-down' };
    if (continuousGrip && i >= 2 && i <= 4) return { ...item, wristStroke: ([0, 1, 2] as const)[i - 2] };
    const wideColumnHold = holds?.get(i);
    if (wideColumnHold) {
      const lesson = formulaLesson(order, start, item);
      return { ...item, wideColumnHold, ...(lesson && { lesson }) };
    }
    const phase = leftIndexRelay?.[i - 2];
    if (phase) return { ...item, upperFrontRelay: phase };
    const lesson = formulaLesson(order, start, item);
    return lesson ? { ...item, lesson } : item;
  });
  return order === 3 ? withUpperFrontFingering(lessons) : lessons;
}
