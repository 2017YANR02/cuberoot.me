import { convertAction } from './engine/nxn/nxnNotation';
import { TwistAction } from './engine/nxn/twister';
import { oppositePushDirection, type NxnPlayItem } from './nxnPlayItems';

type Stroke = { start: number; end: number; action: TwistAction };

export type FingerPair = {
  family: 'UD' | 'FB' | 'FS';
  moves: readonly [TwistAction, TwistAction];
};

function fingerPair(a: TwistAction, b: TwistAction): FingerPair | undefined {
  const faces = [a.sign, b.sign].sort().join('');
  const family = faces === 'DU' ? 'UD' : faces === 'BF' ? 'FB' : faces === 'FS' ? 'FS' : undefined;
  if (family) return { family, moves: [a, b] };
}

function plainLayer(item?: NxnPlayItem) {
  if (item?.kind !== 'move' || item.push || item.lesson || item.annotation || item.pin || item.ftn !== undefined
    || item.wristStroke !== undefined || item.wristConnection || item.wideColumnHold || item.upperFrontRelay) return;
  const a = item.action;
  if (/^[RUFLDBMES]$/.test(a.sign) && (a.times === 1 || a.times === 2)) return a;
}

type Slice = ReturnType<typeof convertAction>[number];

function signature(slices: Slice[]) {
  return slices.map(s => [s.axis, s.layer, s.twist].join('/')).sort().join(',');
}

// Match signed physical arcs, including the opposite viewing directions of R/L, U/D and F/B.
const rigidStrokes = new Map<string, TwistAction>();
for (const face of 'rludfbxyz') {
  for (const suffix of ['', "'", '2', "2'"]) {
    const action = new TwistAction(face + suffix);
    rigidStrokes.set(signature(convertAction(action, 3)), action);
  }
}

function independentPush(first: NxnPlayItem, second: NxnPlayItem) {
  if (first.kind !== 'move' || second.kind !== 'move') return;
  const [upper, lower] = first.push ? [second, first] : [first, second];
  const dir = oppositePushDirection(upper, lower);
  if (dir) return { upper: upper.action, lower: lower.action, dir };
}

export function planCoaxialPlayback(items: readonly NxnPlayItem[], written: readonly NxnPlayItem[] = items) {
  const starts = new Map<number, Stroke>(), ends = new Map<number, Stroke>();
  const pushes = new Map<number, NonNullable<ReturnType<typeof independentPush>>>();
  // A normalized underline can use an ordinary stroke while retaining its own written step.
  const marked = written.map(item => item.kind === 'move' && !!item.annotation);
  const actions = items.map((item, i) => marked[i] ? undefined : plainLayer(item));
  const fingerPairs = new Map<number, FingerPair>();
  for (let i = 0; i + 1 < actions.length; i++) {
    const a = actions[i], b = actions[i + 1];
    const pair = a && b && fingerPair(a, b);
    if (pair) fingerPairs.set(i, pair);
  }
  for (let i = 0; i + 1 < items.length; i++) {
    const push = !marked[i] && !marked[i + 1] && independentPush(items[i], items[i + 1]);
    if (push) {
      pushes.set(i, push);
      i++;
      continue;
    }
    const first = actions[i], second = actions[i + 1];
    if (!first || !second) continue;
    const slices = [...convertAction(first, 3), ...convertAction(second, 3)];
    const third = actions[i + 2];
    let action = third && rigidStrokes.get(signature([...slices, ...convertAction(third, 3)]));
    let end = i + 3;
    if (!action) {
      end = i + 2;
      action = rigidStrokes.get(signature(slices));
      // The M back-pad relay only drives the positive x arc (M′ M′).
      if (!action && first.times === 1 && first.value === second.value && (first.sign !== 'M' || first.reverse))
        action = new TwistAction(first.sign, first.reverse, 2);
    }
    if (!action) continue;
    const stroke = { start: i, end, action };
    starts.set(i, stroke);
    ends.set(end, stroke);
    i = end - 1;
  }
  return { starts, ends, pushes, fingerPairs };
}

export function upperCornerPair(items: readonly NxnPlayItem[], index: number, strokes: ReturnType<typeof planCoaxialPlayback>) {
  const wrist = plainLayer(items[index])?.value, upper = plainLayer(items[index + 1])?.value;
  return ((wrist === 'R' && upper === 'U') || (wrist === "L'" && upper === "U'"))
    && !strokes.ends.has(index + 1)
    && [index, index + 1].every(i => !strokes.starts.has(i) && !strokes.fingerPairs.has(i) && !strokes.pushes.has(i));
}
