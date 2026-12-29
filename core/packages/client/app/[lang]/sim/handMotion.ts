import type World from './engine/world';
import type Cube from './engine/nxn/cube';
import type { TwistAction } from './engine/nxn/twister';
import { tweenClock } from './engine/tweener';
import { formulaTurnTicks } from '@/lib/sim_timing';
import { hasWrittenWristArc, landingGripMarks, type NxnPlayItem } from './nxnPlayItems';
import { upperCornerPair, type planCoaxialPlayback, type FingerPair } from './coaxialPlayback';
import { finalFrontPress, frontCornerExit, simulateGrips, type GripSimStep, type HandSide, type MarkedMotionProblem } from './engine/hands/handsRig';
import type { FollowingTurn } from './engine/hands/nextFingerPreparation';

export function playFingerPair(world: Pick<World, 'hands'>, cube: Cube,
  pair: FingerPair | undefined, frames: number, carryReleased = false) {
  if (!pair || !world.hands) return 'separate';
  const ready = world.hands.prepareLayerPair(pair);
  if (ready !== 'ready') return ready;
  const start = tweenClock();
  const quarterFrames = frames / Math.max(...pair.moves.map(move => move.times));
  for (const move of pair.moves) cube.twister.twist(move, false, false, quarterFrames * move.times, 'linear', start);
  world.hands.beginLayerPair(carryReleased);
  return 'started';
}

function canLandGripDuring(order: number, action: TwistAction) {
  return order === 3 && (action.sign === 'U' || action.sign === 'D' || action.sign === 'F');
}

export function precedesUpperLanding(order: number, action: TwistAction, next?: NxnPlayItem) {
  return canLandGripDuring(order, action) && next?.kind === 'grip'
    && (next.grip === 'up' || next.grip === 'down' || next.grip === 'home');
}

function followingHandTurn(cube: Cube, next?: NxnPlayItem,
  nextIndex?: number, prepareUpperCorner?: boolean): FollowingTurn | undefined {
  if (next?.kind === 'move' && next.wristStroke === undefined) {
    const turns = cube.table.convert(next.action);
    if (turns.length) return { step: nextIndex === undefined ? undefined : nextIndex + 1, axis: turns[0].group.axis as FollowingTurn['axis'], layers: turns.map(t => t.group.layer),
      dir: turns[0].twist > 0 ? 1 : -1, quarters: Math.abs(turns[0].twist), annotation: next.lesson ? next.lesson.annotation : next.annotation, entry: next.lesson?.entry,
      push: next.push, pin: next.pin, explicitPath: next.ftn !== undefined, prepareUpperCorner, wideColumnHold: next.wideColumnHold };
  }
}

export function gripsAtStep(cube: Cube,
  items: readonly NxnPlayItem[], target: number, strokes: ReturnType<typeof planCoaxialPlayback>) {
  const sim: GripSimStep[] = [];
  for (let i = 0; i < target; i++) {
    const it = items[i];
    if (it.kind === 'grip') { sim.push({ grip: it.grip, side: it.side }); continue; }
    if (it.inspectionAxis) continue;
    if (it.wristConnection === 'land-down') sim.push({ grip: 'down', side: 'R' });
    const paired = strokes.starts.get(i);
    const complete = paired && paired.end <= target ? paired : undefined;
    const rotates = cube.table.convert(complete?.action ?? it.action);
    if (complete) i = complete.end - 1;
    if (!rotates.length) continue;
    sim.push({
      axis: rotates[0].group.axis as 'x' | 'y' | 'z',
      layers: rotates.map((r) => r.group.layer),
      quarters: rotates[0].twist,
      writtenArc: !!complete || hasWrittenWristArc(it),
    });
    if (rotates.length === cube.order) sim.push(...landingGripMarks(items, i + 1));
  }
  return simulateGrips(sim, cube.order);
}

export function restoreHandGrips(world: Pick<World, 'hands'>, cube: Cube,
  items: readonly NxnPlayItem[], target: number, strokes: ReturnType<typeof planCoaxialPlayback>): void {
  const hands = world.hands;
  if (!hands?.isEnabled) return;
  const g = gripsAtStep(cube, items, target, strokes);
  const next = items[target] ?? items[target - 1];
  const opening = items[target];
  const unmarked = opening?.kind === 'move' && !opening.pin && !opening.annotation?.finger
    && !opening.annotation?.contact && opening.ftn === undefined;
  const previous = items[target - 1];
  const columns = (opening?.kind === 'move' ? opening.wideColumnHold : undefined)
    ?? (previous?.kind === 'move' && previous.wideColumnHold && cube.table.convert(previous.action).length === 1
      ? previous.wideColumnHold : undefined);
  const heldCorner = cube.order === 3 && upperCornerPair(items, target - 1, strokes);
  const lastSingle = target === items.length && !strokes.ends.has(target) && !strokes.fingerPairs.has(target - 2);
  const frontExit = cube.order === 3 && lastSingle && previous?.kind === 'move' && previous.action.sign === 'F'
    ? finalFrontPress(followingHandTurn(cube, previous))
    : cube.order === 3 && upperCornerPair(items, target, strokes)
      ? frontCornerExit(followingHandTurn(cube, previous), followingHandTurn(cube, opening, target, true)) : undefined;
  hands.setGrips(g.R, g.L, g.wristAngles, next?.kind === 'move' && !!next.push, unmarked ? opening.action.value : undefined,
    heldCorner ? 'upper-corner' : frontExit ?? (previous?.kind === 'move' && (previous.upperFrontRelay ?? (previous.wristConnection === 'hold-front-index'))), columns);
  if (previous?.kind === 'move' && previous.wristStroke === undefined && canLandGripDuring(cube.order, previous.action) && opening) {
    const turn = cube.table.convert(previous.action)[0];
    hands.seatUpperLanding({ axis: turn.group.axis as FollowingTurn['axis'], layers: [turn.group.layer], quarters: Math.abs(turn.twist), dir: turn.twist > 0 ? 1 : -1,
      landingGrips: landingGripMarks(items, target), annotation: previous.lesson?.annotation ?? previous.annotation,
      entry: previous.lesson?.entry, push: previous.push, pin: previous.pin, explicitPath: previous.ftn !== undefined }, followingHandTurn(cube, opening, target));
  }
  if (previous?.kind === 'move' && previous.wristStroke !== undefined)
    hands.prepareFrontUpperGrip(cube, previous.wristStroke, true, true);
}

/** 手部转前闸(与 isRegripping 同款节拍):登记 quarters/push 提示(连拨、
 *  推法分类用,FINGERTRICKS.md),该步若需前置就位(F 族越顶 / U'p / D2' 小指)
 *  则启动/等待伸指动画并返回 true —— 调用方本轮不发 twist,下轮再问;
 *  false = 无需前置或已到位。 */
export function gateHandsReach(world: Pick<World, 'hands'> | null, cube: Cube, action: TwistAction,
  { inspectionAxis, push = false, pin, annotation: written, ftn, lesson, wristStroke, wristConnection, upperFrontRelay, wideColumnHold }: Pick<Extract<NxnPlayItem, { kind: 'move' }>, 'inspectionAxis' | 'push' | 'pin' | 'annotation' | 'ftn' | 'lesson' | 'wristStroke' | 'wristConnection' | 'upperFrontRelay' | 'wideColumnHold'>,
  next?: NxnPlayItem & { prepareUpperCorner?: boolean; landingGrips?: FollowingTurn['landingGrips'] }, pinch?: { hand: HandSide; step: number; reverse?: boolean }, nextIndex?: number, writtenArc = false, reverseGrips?: FollowingTurn['landingGrips']): boolean {
  const hands = world?.hands;
  if (!hands?.isEnabled) return false;
  hands.inspectionAxis = inspectionAxis;
  if (inspectionAxis) return false;
  if (wristConnection === 'land-down') {
    if (hands.prepareFrontUpperDown(cube)) return true;
  } else if (hands.prepareFrontUpperGrip(cube, wristStroke, wristStroke !== undefined && !action.reverse)) return true;
  if (wristStroke !== undefined) return false;
  if (hands.prepareLessonEntry(lesson?.entry)) return true;
  const annotation = lesson ? lesson.annotation : written;
  // The pinch has its own preparation path. Ordinary turns use prepareTwist's
  // target-aware retreat gate after the move and its marks have been resolved.
  if (pinch && (hands.isReachRetreating || hands.prepareCornerPinch(cube, pinch.step, pinch.hand, pinch.reverse))) return true;
  const rotates = cube.table.convert(action);
  if (!rotates.length) return false;
  const following = followingHandTurn(cube, next, nextIndex, next?.prepareUpperCorner);
  let nextSupport;
  if (following?.annotation?.finger === 'middle') nextSupport = { ...following, annotation: following.annotation };
  else if (following?.axis === 'x' && following.layers.length === 1 && annotation?.finger === 'middle') {
    if (following.layers[0] === cube.order - 1) nextSupport = 'right-weld' as const;
    if (following.layers[0] === 0) nextSupport = 'left-weld' as const;
  }
  const plainNext = next?.kind === 'move' && !next.push && !next.pin && !next.annotation?.finger
    && !next.annotation?.contact && next.ftn === undefined ? next.action.value : undefined;
  const waiting = hands.prepareTwist(
    rotates[0].group.axis as 'x' | 'y' | 'z',
    rotates.map((r) => r.group.layer),
    rotates[0].twist > 0 ? 1 : -1,
    Math.abs(rotates[0].twist),
    push,
    pin,
    plainNext === "U'" && action.value === "L'" ? "U'" : plainNext === 'U',
    annotation, nextSupport, ftn !== undefined, undefined, wideColumnHold, writtenArc,
  );
  if (!waiting) hands.stageFollowing({ axis: rotates[0].group.axis as FollowingTurn['axis'],
    layers: rotates.map(t => t.group.layer), dir: rotates[0].twist > 0 ? 1 : -1, quarters: Math.abs(rotates[0].twist),
    landingGrips: rotates.length === cube.order ? reverseGrips ?? next?.landingGrips
      : precedesUpperLanding(cube.order, action, next) ? next?.landingGrips : undefined,
    annotation, push, pin, explicitPath: ftn !== undefined, parkFrontIndex: wristConnection === 'hold-front-index', upperFrontRelay, wideColumnHold }, following, next?.kind === 'grip' || next?.kind === 'move' && next.wristStroke !== undefined);
  return waiting;
}

type MotionResult = { end: number; pair?: FingerPair; push?: boolean } | { problem: MarkedMotionProblem };

/** Continuous playback and background preparation share the same entry,
 * reach, grip, simultaneous stroke and lookahead rules. */
export function handMotion(world: Pick<World, 'hands'> | null, nxnItems: readonly NxnPlayItem[],
  strokes: ReturnType<typeof planCoaxialPlayback>, is3x3: boolean, leftHandedA: boolean, pinchHand?: HandSide) {
  const followingItem = (index: number) => {
    const item = nxnItems[index], stroke = strokes.starts.get(index);
    if (item?.kind === 'grip') return { ...item, landingGrips: landingGripMarks(nxnItems, index) };
    if (item?.kind === 'move' && stroke) return { ...item, action: stroke.action };
    if (is3x3 && !leftHandedA && !pinchHand && item?.kind === 'move' && upperCornerPair(nxnItems, index, strokes))
      return { ...item, prepareUpperCorner: true };
    return item;
  };

  const playGripMark = (cube: Cube, mark: Extract<NxnPlayItem, { kind: 'grip' }>, nextIndex: number) => {
    const hands = world?.hands;
    hands?.regrip(mark.grip, mark.side);
    const next = followingItem(nextIndex);
    if (!hands?.isRegripping || next?.kind !== 'move' || next.annotation?.finger || next.annotation?.contact || next.pin
      || next.ftn !== undefined || next.push || next.lesson || next.wristStroke !== undefined || pinchHand || strokes.fingerPairs.has(nextIndex)) return;
    const turns = cube.table.convert(next.action);
    if (turns.length) hands.prepareRegripLanding(turns[0].group.axis as FollowingTurn['axis'], turns.map(t => t.group.layer),
      turns[0].twist > 0 ? 1 : -1, Math.abs(turns[0].twist));
  };

  const canHoldAfterPair = (end: number) => {
    const next = nxnItems[end];
    return !next || next.kind === 'move' && next.wristStroke === undefined && !strokes.fingerPairs.has(end) && !strokes.pushes.has(end);
  };

  function next(cube: Cube, s: number, preparationTicks: number): MotionResult | undefined {
    if (!world) return;
    const paired = strokes.starts.get(s);
    let nextStep = paired?.end ?? s + 1;
    let started = false;
    // Preparation shares the beat with the turn. Preserve a visible stroke
    // if an exceptional grip change takes longer than its entire allowance.
    const turnFrames = (moves: number) => formulaTurnTicks(moves, preparationTicks);
    // 换手动画播完才接下一步(镜像「转动动画完成才接下一步」的节拍约定)。
    if (world.hands?.isRegripping || world.hands?.layerPairReturning) return;
    const it = nxnItems[s];
    if (it.kind === 'grip') {
      if (cube.busy || world.hands?.waitForRegrip()) return;
      playGripMark(cube, it, nextStep);
      if (nextStep === nxnItems.length) world.hands?.finishAfterLastGrip();
      started = true;
    } else {
      // NxN twist(force=false) returns true even for a same-axis/same-face turn
      // (it runs in parallel or cancel+restarts), so gate on the cube's own lock
      // state to keep playback strictly one-turn-at-a-time.
      if (cube.busy) return;
      // 前置就位:转动开始前指尖先到位(16ms 轮询幂等重入)。
      const fingerPair = !paired || paired.end === s + 2 ? strokes.fingerPairs.get(s) : undefined;
      const pairState = playFingerPair(world, cube, fingerPair, turnFrames(2), canHoldAfterPair(s + 2));
      if (pairState === 'wait') return;
      if (pairState === 'started' && fingerPair) {
        return { end: s + 2, pair: fingerPair };
      }
      const push = strokes.pushes.get(s);
      const quarters = push?.upper.times === 2 ? 2 : 1;
      const simultaneous = push && world.hands?.prepareOppositePush(push.dir, quarters, canHoldAfterPair(s + 2));
      if (simultaneous === 'wait') return;
      if (simultaneous === 'ready' && push) {
        const start = tweenClock();
        const easing = quarters === 2 ? 'linear' : undefined;
        started = cube.twister.twist(push.upper, false, false, turnFrames(2), easing, start)
          && cube.twister.twist(push.lower, false, false, turnFrames(2) / quarters, easing, start);
        nextStep = s + 2;
        if (started) return { end: nextStep, push: true };
      } else {
        const action = paired?.action ?? it.action;
        if (gateHandsReach(world, cube, action, it, followingItem(nextStep), pinchHand ? { hand: pinchHand, step: s } : undefined, nextStep, !!paired)) {
          const problem = world.hands?.getMarkedMotionProblem();
          if (problem) return { problem };
          return;
        }
        started = cube.twister.twist(action, false, false, turnFrames(nextStep - s), it.lesson?.easing);
      }
    }
    if (started) return { end: nextStep };
  }
  return { followingItem, playGripMark, canHoldAfterPair, next };
}
