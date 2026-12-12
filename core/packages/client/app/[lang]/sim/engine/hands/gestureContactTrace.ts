import { canBraceEquator, EQUATOR_NAIL_RELEASE } from './equatorNail';
import { HOME_F_NAIL_DEGREES, HOME_F_RELEASE_DEGREES } from './frontIndexFollow';
import { HOME_THUMB_LIFT_RELEASE } from './homeThumbLift';
import { FRONT_THUMB_NAIL_DEGREES, FRONT_THUMB_RELEASE_DEGREES } from './frontThumbPad';
import { FRONT_INDEX_NAIL_DEGREES } from './distalContact';
import { D_BACK_PAD_RELEASE, D2_BACK_CORNER_RELEASE, D2_NAIL_DEGREES } from './bottomBackCorner';
import { BACK_RELAY_RELEASE, BACK_RING_NAIL_DEGREES } from './homeLowerHook';
// Optional calibration observer. It samples displayed frames and never feeds
// the measured pose back into playback.
import * as THREE from 'three';
import { SIZE } from '@cuberoot/puzzle-render-core/engine/define';
import CubeGroup from '@cuberoot/puzzle-render-core/engine/nxn/group';
import type Cube from '@cuberoot/puzzle-render-core/engine/nxn/cube';
import type { HandDiagnosticFrame, HandGesture, HandSide } from './handsRig';
import type { FingerName, HandModel } from './handModel';
import { isSliceNail, SLICE_NAIL_CONTACT_END } from './mixedGripPush';
import { isMiddleSliceStroke, MARKED_M_RELEASE, M_SINGLE, FOUR_INNER_ROLL, M_PRIME_RING_RELEASE, M_PRIME_MIDDLE_NAIL, M_PRIME_MIDDLE_RELEASE } from './middleSliceMotion';
import { SLICE_NAIL_DEGREES, SLICE_PRESS_END_DEGREES } from './sliceIndexMotion';
import { DOWN_FRONT_INDEX_RELEASE, LOWER_RING_NAIL_RELEASE } from './homePush';
import { FRONT_CORNER_NAIL_RELEASE, WIDE_FRONT_NAIL_RELEASE_DEGREES } from './frontIndexNail';
import { HOME_U_NAIL_DEGREES, HOME_U_RELEASE_DEGREES } from './homeIndexHook';
import { isUpperIndexRoll, UPPER_U_NAIL_DEGREES } from './upIndexFollow';
import { MIDDLE_RELAY_NAIL_DEGREES, MIDDLE_RELAY_RELEASE_DEGREES, OUTER_MIDDLE_CONTACT } from './upperDoubleFollow';
import { fingerBearing, strokeTangent } from './strokeGeometry';
import { FingerSurfaceSampler } from './fingerCollision';
import { contactAnchor, measureIndexContact, measureMaterialSlip, readDiagnosticPieces, type MaterialAnchor } from './uContactGeometry';

interface Participant {
  hand: HandSide;
  finger: FingerName;
  surface: 'pad' | 'nail';
  role: 'active' | 'support';
}
function isBackRingRelay(axis: string, g: HandGesture | null | undefined): boolean {
  return axis === 'z' && g?.kind === 'flick' && g.style === 'lowerHook' && g.finger === 'ring' && g.finger2 === 'pinky';
}

function isHomeIndexQuarter(active: NonNullable<HandDiagnosticFrame['active']>, order: number) {
  const g = active.gesture;
  return order === 3 && active.axis === 'y' && active.layers.length === 1 && active.layers[0] === 2
    && !active.halfTurn && g?.kind === 'flick' && g.style === 'indexHook' && !g.finger2;
}

function isHomeFront(frame: HandDiagnosticFrame, order: number) {
  const active = frame.active, g = active?.gesture;
  return order === 3 && !frame.marked && frame.grips.R === 'home' && active?.axis === 'z'
    && active.layers.length === 1 && active.layers[0] === 2 && !active.halfTurn
    && g?.kind === 'flick' && g.style === 'topPush' && g.hand === 'R' && g.finger === 'index' && !g.finger2;
}

function isSlicePress(active: NonNullable<HandDiagnosticFrame['active']>, order: number) {
  const g = active.gesture;
  return order === 3 && active.axis === 'z' && active.cls === 'mid'
    && g?.kind === 'flick' && g.style === 'topPush' && !g.finger2;
}

function isBottomBackRelay(active: NonNullable<HandDiagnosticFrame['active']>) {
  const g = active.gesture;
  return active.axis === 'y' && active.cls === 'low' && active.bearing?.normal.z === -1
    && g?.kind === 'flick' && g.style === 'lowerHook' && g.finger === 'ring' && g.finger2 === 'pinky';
}

function usesCornerRelayTiming(order: number, active: NonNullable<HandDiagnosticFrame['active']>) {
  return order === 3 && (isBottomBackRelay(active)
    || active.bearing?.normal.y === 1 && active.axis === 'z' && active.cls === 'low'
      && active.gesture?.kind === 'flick' && active.gesture.style === 'lowerHook' && active.gesture.finger === 'ring');
}

function isRollingMiddleRelay(active: NonNullable<HandDiagnosticFrame['active']>): boolean {
  const g = active.gesture;
  return active.cls === 'high' && (active.axis === 'y' || active.axis === 'z') && active.layers.length <= 2
    && g?.kind === 'flick' && g.style === 'downPush' && g.finger2 === 'middle';
}

function isPrimeMiddleRelay(active: NonNullable<HandDiagnosticFrame['active']>, order: number) {
  const g = active.gesture;
  return (order === 3 || order === 4 && active.layers.length === 2) && active.axis === 'x' && active.cls === 'mid' && g?.kind === 'flick'
    && g.hand === 'L' && g.style === 'middleSlicePad' && g.finger === 'ring' && g.finger2 === 'middle';
}

function isFrontIndexRelay(order: number, active: NonNullable<HandDiagnosticFrame['active']>): boolean {
  return order === 3 && active.axis === 'z' && isRollingMiddleRelay(active);
}

const defaultMiddleContact = { nail: MIDDLE_RELAY_NAIL_DEGREES, release: MIDDLE_RELAY_RELEASE_DEGREES };

function middleContactTiming(active: NonNullable<HandDiagnosticFrame['active']>) {
  return active.axis === 'z' || active.layers.length === 1 ? OUTER_MIDDLE_CONTACT : defaultMiddleContact;
}

function middleRelayUnloaded(frame: HandDiagnosticFrame, order: number): boolean {
  const active = frame.active;
  return !!active && order === 3 && !frame.marked && isRollingMiddleRelay(active)
    && (active.layers.length === 1 || !!frame.wideSupport)
    && Math.abs(active.angle) > THREE.MathUtils.degToRad(90 + middleContactTiming(active).release) + 1e-7;
}

function participants(frame: HandDiagnosticFrame, order: number): Participant[] {
  const active = frame.active, g = active?.gesture;
  if (!active || !g) return [];
  const support = frame.wideSupport;
  const stable: Participant[] = support ? support.fingers.map(finger => ({
    hand: support.hand, finger, surface: 'pad', role: 'support',
  })) : [];
  if (g.kind === 'weld') return stable;
  if (!frame.marked && isPrimeMiddleRelay(active, order)) {
    const degrees = THREE.MathUtils.radToDeg(Math.abs(active.angle));
    const contacts: Participant[] = [...stable,
      { hand: g.hand, finger: 'thumb', surface: 'pad', role: 'support' },
      { hand: g.hand, finger: 'index', surface: 'pad', role: 'support' }];
    if (degrees <= M_PRIME_RING_RELEASE)
      contacts.push({ hand: g.hand, finger: 'ring', surface: 'pad', role: 'active' });
    else if (degrees >= 90 - 1e-7 && degrees <= M_PRIME_MIDDLE_RELEASE)
      contacts.push({ hand: g.hand, finger: 'middle', surface: order === 3 && degrees >= M_PRIME_MIDDLE_NAIL ? 'nail' : 'pad', role: 'active' });
    return contacts;
  }
  if (order !== 3) {
    const relay = Math.abs(active.angle) >= Math.PI / 2;
    const finger = relay && g.finger2 ? g.finger2 : g.finger;
    const other = g.hand === 'R' ? 'L' : 'R';
    const support: Participant[] = stable.length ? stable : (['thumb', 'index', 'middle', 'ring', 'pinky'] as const)
      .map(finger => ({ hand: other, finger, surface: 'pad', role: 'support' }));
    const digits = g.finger2 && Math.abs(Math.abs(active.angle) - Math.PI / 2) <= Math.PI / 12
      ? [g.finger, g.finger2] : [finger];
    return [...digits.flatMap(name => (['pad', 'nail'] as const).map(surface => ({
      hand: g.hand, finger: name, surface, role: 'active' as const,
    }))), ...support];
  }
  const marked = frame.marked;
  const hand = g.hand;
  const angle = Math.abs(active.angle);
  if (g.style === 'equatorNail') {
    for (const side of ['L', 'R'] as const) {
      if (canBraceEquator(frame.grips[side])) stable.push({ hand: side, finger: 'thumb', surface: 'pad', role: 'support' });
    }
    const phase = THREE.MathUtils.radToDeg(angle) - (active.halfTurn && angle >= Math.PI / 2 ? 90 : 0);
    return phase <= EQUATOR_NAIL_RELEASE + 1e-7
      ? [{ hand, finger: 'index', surface: 'nail', role: 'active' }, ...stable] : stable;
  }
  if (g.style === 'homeThumbLift') {
    stable.push({ hand, finger: 'index', surface: 'pad', role: 'support' });
    return THREE.MathUtils.radToDeg(angle) <= HOME_THUMB_LIFT_RELEASE + 1e-7
      ? [{ hand, finger: 'thumb', surface: 'pad', role: 'active' }, ...stable] : stable;
  }
  if (g.style === 'frontThumbPad') {
    const degrees = THREE.MathUtils.radToDeg(angle);
    if (degrees > FRONT_THUMB_RELEASE_DEGREES + 1e-7) return stable;
    return [{ hand, finger: 'thumb', surface: degrees >= FRONT_THUMB_NAIL_DEGREES ? 'nail' : 'pad', role: 'active' }, ...stable];
  }
  if (g.style === 'frontIndexNail' && active.bearing?.normal.x && THREE.MathUtils.radToDeg(angle) > FRONT_CORNER_NAIL_RELEASE + 1e-7) return stable;
  if (g.style === 'frontIndexNail' && active.layers.length === 2
    && angle > THREE.MathUtils.degToRad(WIDE_FRONT_NAIL_RELEASE_DEGREES) + 1e-7) return stable;
  const middleRelay = g.style === 'middleSlicePad' && !!g.finger2;
  const backRingRelay = isBackRingRelay(active.axis, g);
  const bottomBackCorner = !marked && usesCornerRelayTiming(order, active);
  const secondQuarter = middleRelay || backRingRelay || bottomBackCorner ? angle >= Math.PI / 2 : angle > Math.PI / 2;
  if (isHomeFront(frame, order)) {
    const degrees = THREE.MathUtils.radToDeg(angle);
    if (degrees > HOME_F_RELEASE_DEGREES + 1e-7) return stable;
    return [{ hand, finger: 'index', surface: degrees + 1e-7 >= HOME_F_NAIL_DEGREES ? 'nail' : 'pad', role: 'active' }, ...stable];
  }
  if (!marked && isHomeIndexQuarter(active, order)) {
    const degrees = THREE.MathUtils.radToDeg(angle);
    if (degrees > HOME_U_RELEASE_DEGREES + 1e-7) return stable;
    return [{ hand, finger: 'index', surface: degrees + 1e-7 >= HOME_U_NAIL_DEGREES ? 'nail' : 'pad', role: 'active' }, ...stable];
  }
  if (!marked && isSlicePress(active, order)) {
    const degrees = THREE.MathUtils.radToDeg(angle);
    if (degrees > SLICE_PRESS_END_DEGREES + 1e-7) return stable;
    return [{ hand, finger: 'index', surface: degrees + 1e-7 >= SLICE_NAIL_DEGREES ? 'nail' : 'pad', role: 'active' }, ...stable];
  }
  if (g.style === 'backWideSeam') {
    const degrees = THREE.MathUtils.radToDeg(angle);
    const second = !!g.finger2 && degrees + 1e-7 >= 90;
    const finger = g.finger === 'pinky' && !second ? 'pinky' : 'ring';
    const phase = degrees - (second ? 90 : 0);
    if (phase > D2_BACK_CORNER_RELEASE + 1e-7) return stable;
    const surface = phase + 1e-7 >= D2_NAIL_DEGREES[finger] ? 'nail' : 'pad';
    return [{ hand, finger, surface, role: 'active' }, ...stable];
  }
  if (g.style === 'upperRingRelay') {
    const degrees = THREE.MathUtils.radToDeg(angle);
    const first: Participant = { hand, finger: 'index', surface: 'nail', role: 'active' };
    const second: Participant = { hand, finger: 'ring', surface: 'nail', role: 'active' };
    if (Math.abs(degrees - 90) < 1e-6) return [first, second, ...stable];
    return [degrees < 90 ? first : second, ...stable];
  }
  if (g.style === 'downFrontIndexNail' && THREE.MathUtils.radToDeg(angle) > DOWN_FRONT_INDEX_RELEASE + 1e-7) return stable;
  if (g.style === 'lowerRingNail' && THREE.MathUtils.radToDeg(angle) > LOWER_RING_NAIL_RELEASE + 1e-7) return stable;
  if (g.style === 'upPush') {
    const degrees = THREE.MathUtils.radToDeg(angle);
    const contact: Participant = { hand, finger: 'index', surface: degrees < 60 ? 'nail' : 'pad', role: 'active' };
    return degrees > 45 && degrees < 60 ? [contact, { ...contact, surface: 'pad' }, ...stable] : [contact, ...stable];
  }
  if (order === 3 && !marked && isMiddleSliceStroke(g.style) && !middleRelay) {
    const degrees = THREE.MathUtils.radToDeg(angle);
    if (g.style === 'markedRingNail') {
      return degrees <= MARKED_M_RELEASE + 1e-7 ? [{ hand, finger: 'ring', surface: 'nail', role: 'active' }, ...stable] : stable;
    }
    if (degrees > M_SINGLE.release + 1e-7) return stable;
    if (g.style === 'middleSliceNail') return [{ hand, finger: 'ring', surface: 'pad', role: 'active' }, ...stable];
    const surface = degrees + 1e-7 >= M_SINGLE.nail ? 'nail' : 'pad';
    const ring: Participant = { hand, finger: g.finger, surface, role: 'active' };
    if (degrees > M_SINGLE.rollStart && degrees + 1e-7 < M_SINGLE.nail)
      return [ring, { ...ring, surface: 'nail' }, ...stable];
    return [ring, ...stable];
  }
  if (order === 3 && isSliceNail(g.style)) {
    const degrees = THREE.MathUtils.radToDeg(angle);
    const start = g.style === 'sliceNailDouble' && degrees >= 90 - 1e-7 ? 90 : 0;
    if (degrees - start > SLICE_NAIL_CONTACT_END + 1e-7) return stable;
  }
  const rollingRelay = isRollingMiddleRelay(active);
  if (middleRelayUnloaded(frame, order)) return stable;
  const middleOnNail = rollingRelay && angle + 1e-7 >= THREE.MathUtils.degToRad(90 + middleContactTiming(active).nail);
  const finger = secondQuarter && g.finger2 ? g.finger2 : g.finger;
  const rollingIndex = !marked && g.finger === 'index' && (g.style === 'indexHook' ||
    active.cls === 'high' && (active.axis === 'z' || active.axis === 'y') && (g.style === 'topPush' || g.style === 'downPush'));
  if (rollingIndex && secondQuarter && !g.finger2) return [];
  const handoff = THREE.MathUtils.degToRad(isUpperIndexRoll(order, active.axis, active.layers, g, active.halfTurn)
    ? UPPER_U_NAIL_DEGREES : isFrontIndexRelay(order, active) ? FRONT_INDEX_NAIL_DEGREES : g.style === 'indexHook' ? 65 : 60);
  const surface = marked?.contact ?? (g.style === 'lowerRingNail' || g.style === 'downFrontIndexNail' || g.style === 'frontIndexNail' || g.style === 'middleSliceNail' || isSliceNail(g.style) || middleOnNail || rollingIndex && !secondQuarter && angle >= handoff ? 'nail' : 'pad');
  const rollingRing = !marked && g.style === 'middleSlicePad' && !middleRelay;
  const degrees = THREE.MathUtils.radToDeg(angle);
  const afterRoll = rollingRing && degrees >= FOUR_INNER_ROLL.endDegrees;
  const list: Participant[] = [{ hand, finger, surface: afterRoll ? 'nail' : surface, role: 'active' }, ...stable];
  // Lower hooks can bear on the free nail edge. Sample both surfaces so
  // the witness, rather than the finger label, determines which one drove.
  if (order === 3 && !marked && g.style === 'lowerHook')
    list.push({ hand, finger, surface: 'nail', role: 'active' });
  if (rollingRelay && Math.abs(degrees - 90) < 1e-6) {
    list.push(secondQuarter
      ? { hand, finger: 'index', surface: 'nail', role: 'active' }
      : { hand, finger: 'middle', surface: 'pad', role: 'active' });
  }
  if (rollingRing && !afterRoll && degrees > FOUR_INNER_ROLL.startDegrees)
    list.push({ hand, finger, surface: 'nail', role: 'active' });
  if (middleRelay) list.push({ hand, finger: 'thumb', surface: 'pad', role: 'support' },
    { hand, finger: 'index', surface: 'pad', role: 'support' });
  if (marked?.finger === 'middle') {
    list.push({hand, finger: 'thumb', surface: 'pad', role: 'support'}, {hand, finger: 'ring', surface: 'pad', role: 'support'});
    const other = hand === 'R' ? 'L' : 'R';
    const supportGrip = frame.grips[other];
    if (!stable.length && active.axis === 'y' && active.cls === 'high' && (supportGrip === 'half' || supportGrip === 'halfDown')) {
      list.push({ hand: other, finger: 'thumb', surface: 'pad', role: 'support' },
        { hand: other, finger: 'middle', surface: 'pad', role: 'support' });
    }
  } else if (active.axis === 'y' && active.cls === 'low') {
    for (const side of ['L','R'] as const) {
      list.push({ hand: side, finger: 'thumb', surface: 'pad', role: 'support' });
      if (bottomBackCorner) list.push({ hand: side, finger: 'index', surface: 'pad', role: 'support' });
    }
  }
  // After the side-sticker drag the middle finger withdraws while the layer coasts.
  if (bottomBackCorner) {
    const relay = secondQuarter && !!g.finger2;
    const digit = relay ? 'pinky' : 'ring';
    const phase = degrees - (relay ? 90 : 0);
    const contact = phase + 1e-7 >= D2_NAIL_DEGREES[digit] ? 'nail' : 'pad';
    return list.filter(p => p.role === 'support' || phase <= D2_BACK_CORNER_RELEASE + 1e-7 && p.surface === contact);
  }
  if (g.style === 'bottomCornerPad' && degrees > D_BACK_PAD_RELEASE + 1e-7)
    return list.filter(p => p.role === 'support');
  if (marked?.releaseDegrees !== undefined && degrees > marked.releaseDegrees + 1e-7)
    return list.filter(p => p.role === 'support');
  return list;
}

export function nailPoints(model: HandModel, finger: FingerName, toCube: THREE.Matrix4, includeFreeEdge = false) {
  const mesh = model.nailMeshes?.find(m => m.userData.nail?.finger === finger);
  if (!mesh) return [];
  mesh.updateWorldMatrix(true, false);
  const positions = mesh.geometry.getAttribute('position'), normals = mesh.geometry.getAttribute('normal');
  const matrix = toCube.clone().multiply(mesh.matrixWorld);
  const freeEdgeStart = mesh.geometry.userData.freeEdgeVertexStart ?? Infinity;
  const plateCount = mesh.geometry.userData.nailPlateVertexCount ?? 0;
  return Array.from({length: positions.count}, (_, vertex) => ({vertex: -1 - vertex,
    pad: normals.getZ(vertex) < -.5 || (includeFreeEdge && (vertex < plateCount || vertex >= freeEdgeStart)),
    point: new THREE.Vector3().fromBufferAttribute(positions, vertex).applyMatrix4(matrix)}));
}

export class GestureContactTrace {
  // Dense review preserves each distinct layer angle, including the pad-to-nail handoff.
  constructor(private readonly everyFrame = false) {}
  private readonly priorDrive = new Map<string, { angle: number; flex: number[]; axial: number | null; opposingFlexion: number | null; axialChange: number | null; flexSign: number; reverseFlexion: number | null }>();
  private readonly priorContact = new Map<string, { point: THREE.Vector3; sticker: string; vertex: number; angle: number }>();
  private readonly samplers = new WeakMap<HandModel, FingerSurfaceSampler>();
  private readonly anchors = new Map<string, MaterialAnchor>();
  private gesture: HandDiagnosticFrame['preparedGesture'] | null = null;
  private bucket = NaN;
  private readonly samples: ReturnType<GestureContactTrace['sample']>[] = [];

  reset(): void { this.gesture = null; this.bucket = NaN; this.anchors.clear(); this.priorDrive.clear(); this.priorContact.clear(); }
  clear(): void { this.reset(); this.samples.length = 0; }
  read() { return this.samples; }

  observe(frame: HandDiagnosticFrame, cube: Cube): void {
    if (frame.event !== 'frame') return;
    const active = frame.active;
    if (!active?.gesture || (active.gesture.kind !== 'flick' && !frame.wideSupport)) { this.reset(); return; }
    if (this.gesture !== active.gesture) { this.reset(); this.gesture = active.gesture; }
    const absoluteDegrees = THREE.MathUtils.radToDeg(Math.abs(active.angle));
    const degrees = absoluteDegrees + 1e-7;
    const singleM = cube.order === 3 && active.gesture.kind === 'flick' && !frame.marked
      && isMiddleSliceStroke(active.gesture.style) && !active.gesture.finger2;
    // Each 90° stroke has its own review window, including 145–160° in a relay.
    const strokeDegrees = absoluteDegrees - (active.halfTurn && degrees >= 90 ? 90 : 0);
    const review = active.gesture.kind === 'flick' && strokeDegrees >= 55 - 1e-7 && strokeDegrees <= 70 + 1e-7;
    const equator = active.gesture.kind === 'flick' && active.gesture.style === 'equatorNail';
    const release = equator ? EQUATOR_NAIL_RELEASE : isHomeFront(frame, cube.order) ? HOME_F_RELEASE_DEGREES
      : !frame.marked && isHomeIndexQuarter(active, cube.order) ? HOME_U_RELEASE_DEGREES
      : active.gesture.kind === 'flick' && active.gesture.style === 'homeThumbLift' ? HOME_THUMB_LIFT_RELEASE
      : active.gesture.kind === 'flick' && active.gesture.style === 'frontIndexNail' && active.layers.length === 2 ? WIDE_FRONT_NAIL_RELEASE_DEGREES
      : active.gesture.kind === 'flick' && active.gesture.style === 'frontIndexNail' && active.bearing?.normal.x ? FRONT_CORNER_NAIL_RELEASE
      : active.gesture.kind === 'flick' && active.gesture.style === 'downFrontIndexNail' ? DOWN_FRONT_INDEX_RELEASE
      : active.gesture.kind === 'flick' && active.gesture.style === 'frontThumbPad' ? FRONT_THUMB_RELEASE_DEGREES
      : active.gesture.kind === 'flick' && active.gesture.style === 'bottomCornerPad'
      ? D_BACK_PAD_RELEASE : active.gesture.kind === 'flick' && active.gesture.style === 'backWideSeam'
        ? D2_BACK_CORNER_RELEASE : frame.marked?.releaseDegrees;
    const bottomRelay = !frame.marked && usesCornerRelayTiming(cube.order, active);
    const released = release !== undefined && (equator || active.gesture.kind === 'flick' && active.gesture.style === 'backWideSeam' ? strokeDegrees : absoluteDegrees) > release + 1e-7
      || bottomRelay && strokeDegrees > D2_BACK_CORNER_RELEASE + 1e-7;
    const sampleEachDegree = !frame.marked && isPrimeMiddleRelay(active, cube.order) || bottomRelay || isSlicePress(active, cube.order) || release !== undefined || active.gesture.kind === 'flick' && active.gesture.style === 'markedRingNail';
    // Start a fresh sample when the contact surface changes inside a 15° bucket.
    const relayNailLoad = cube.order === 3 && isRollingMiddleRelay(active) && degrees >= 90 + middleContactTiming(active).nail;
    // Re-enter the contact bucket immediately when a drag reverses across release.
    const bucket = released || middleRelayUnloaded(frame, cube.order) ? 3000 : review ? 1000 + Math.floor(degrees) : sampleEachDegree ? Math.floor(degrees) : cube.order !== 3 && active.gesture.kind === 'flick' && active.cls === 'mid' ? Math.floor(degrees / 5) : singleM && degrees >= M_SINGLE.rollStart && degrees <= M_SINGLE.release + 1
      ? 100 + Math.floor(degrees) : Math.floor(degrees / 15) + (relayNailLoad ? 2000 : 0);
    // The first nail witness can arrive within the same 15-degree sample bucket.
    const ringOnNail = isBackRingRelay(active.axis, active.gesture) && degrees >= BACK_RING_NAIL_DEGREES && absoluteDegrees <= BACK_RELAY_RELEASE.ring + 1e-7;
    const frontIndexOnNail = !frame.marked && isFrontIndexRelay(cube.order, active)
      && degrees >= FRONT_INDEX_NAIL_DEGREES && degrees < 90;
    const sliceOnNail = isSlicePress(active, cube.order) && degrees >= SLICE_NAIL_DEGREES;
    const sampleKey = this.everyFrame ? active.angle : bucket + (ringOnNail || frontIndexOnNail || sliceOnNail ? 4000 : 0);
    if (sampleKey === this.bucket) return;
    this.bucket = sampleKey;
    const pieces = readDiagnosticPieces(cube);
    cube.updateWorldMatrix(true, false);
    const toCube = cube.matrixWorld.clone().invert();
    const moving = new Set(active.layers.flatMap(layer =>
      cube.table.groups[active.axis][layer].cubelets.map(piece => piece.initial)));
    const involved = participants(frame, cube.order);
    const drives = new Set<string>(), patches = new Set<string>();
    for (const participant of involved) {
      const stickerHeight = isSlicePress(active, cube.order) && participant.role === 'active'
        ? cube.instancedRenderer.stickerSurfaceHeight : 0;
      const sample = this.sample(frame, participant, pieces, moving, toCube, 32 * (1 - cube.instancedRenderer.stickerGap),
        cube.order, stickerHeight, review ? strokeDegrees : undefined);
      if (sample.direction) {
        const key = participant.hand + participant.finger + '/' + sample.quarter;
        drives.add(key);
        patches.add(key + '/' + participant.surface);
      }
      this.samples.push(sample);
      if (this.samples.length > 600) this.samples.shift();
    }
    for (const key of this.priorDrive.keys()) if (!drives.has(key)) this.priorDrive.delete(key);
    for (const key of this.priorContact.keys()) if (!patches.has(key)) this.priorContact.delete(key);
  }

  private sample(frame: HandDiagnosticFrame, p: Participant, pieces: ReturnType<typeof readDiagnosticPieces>, moving: ReadonlySet<number>, toCube: THREE.Matrix4, half: number, order: number, stickerHeight: number, reviewDegrees?: number) {
    const model = frame.models[p.hand];
    const active = frame.active!, g = active.gesture;
    const slidingRing = order === 3 && g?.kind === 'flick' && g.style === 'middleSliceNail' && !g.finger2;
    let points;
    if (p.surface === 'nail') {
      points = nailPoints(model, p.finger, toCube, order !== 3 || slidingRing || !frame.marked && isPrimeMiddleRelay(active, order) || isSlicePress(active, order) || frame.marked?.profile === 'middle-nail-front-wide' || g?.kind === 'flick' && (g.style === 'equatorNail' || g.style === 'lowerRingNail' || g.style === 'markedRingNail' || g.style === 'lowerHook' || g.style === 'downFrontIndexNail' || g.style === 'frontIndexNail' || g.style === 'frontThumbPad'));
      if (order === 3 && g?.kind === 'flick' && isSliceNail(g.style) && p.role === 'active') {
        // Keep the full plate for penetration. Measure slip at the same loaded tip
        // vertex across the stroke, even as another part of the curved plate comes closer.
        const plate = model.nailMeshes?.find(mesh => mesh.userData.nail.finger === 'index');
        if (plate) {
          const { nailPlateVertexCount, freeEdgeVertexStart } = plate.geometry.userData;
          const columns = (2 * nailPlateVertexCount - freeEdgeVertexStart) / 2;
          const tip = nailPlateVertexCount - Math.ceil(columns / 2) + (p.hand === 'R' ? 4 : -4);
          points.forEach((point, i) => { point.pad = i === tip; });
        }
      }
    } else {
      let sampler = this.samplers.get(model);
      if (!sampler) { sampler = new FingerSurfaceSampler(model); this.samplers.set(model, sampler); }
      points = sampler.samplePoints(p.finger);
      for (const value of points) value.point.applyMatrix4(toCube);
    }
    const eligiblePieces = order === 3 ? pieces : pieces.filter(piece => moving.has(piece.initial) === (p.role === 'active'));
    const measurement = measureIndexContact(points, eligiblePieces, half, stickerHeight);
    // The same vertex starts a new material anchor on a different piece at 90°.
    const secondNail = g?.kind === 'flick' && (g.style === 'sliceNailDouble' || g.style === 'equatorNail' && active.halfTurn && p.role === 'active') && Math.abs(active.angle) >= Math.PI / 2 - 1e-9;
    const key = p.hand + p.finger + p.surface + (secondNail ? '2' : '');
    let anchor = this.anchors.get(key);
    if (!anchor || (slidingRing && measurement.contacts.length && !measurement.contacts.some(c => c.stickerId === anchor!.stickerId))) {
      // The nail gets its own witness vertex on the sticker established by the pad.
      const pad = !frame.marked && p.surface === 'nail' ? this.anchors.get(p.hand + p.finger + 'pad') : undefined;
      let contacts = measurement.contacts;
      // The waiting ring can brush a neighbouring sticker before taking load.
      // Identify its second-flick target by its starting slot, also on a scrambled cube.
      if (order === 4 && active.axis === 'y' && active.layers.length === 2 && active.layers.includes(0)
        && g?.kind === 'flick' && g.finger === 'pinky' && g.finger2 === 'ring' && p.role === 'active' && p.finger === 'ring') {
        const center = new THREE.Vector3((p.hand === 'L' ? 1.5 : -1.5) * SIZE, -1.5 * SIZE, -.5 * SIZE)
          .applyAxisAngle(CubeGroup.AXIS_VECTOR.y, active.angle);
        const position = new THREE.Vector3();
        const piece = pieces.find(piece => position.setFromMatrixPosition(piece.matrix).distanceToSquared(center) < .001);
        contacts = contacts.filter(contact => piece?.initial === contact.pieceInitial && contact.normalCube[1] < -.999);
      }
      if (pad && !slidingRing) {
        contacts = contacts.filter(c => c.stickerId === pad.stickerId);
      } else if (order === 3 && p.role === 'active' && p.finger === 'ring' && g?.kind === 'flick'
        && isMiddleSliceStroke(g.style)) {
        // D7 and B7 start on the same edge. The first displayed frame can
        // already be oblique, with a neighbouring outer sticker under the pad.
        const axis = CubeGroup.AXIS_VECTOR.x;
        const center = new THREE.Vector3(0, -SIZE, -SIZE).applyAxisAngle(axis, active.angle);
        const normal = (g.style !== 'middleSlicePad' ? new THREE.Vector3(0, -1, 0) : new THREE.Vector3(0, 0, -1))
          .applyAxisAngle(axis, active.angle);
        const position = new THREE.Vector3();
        const middle = new THREE.Vector3(0, -SIZE, 0).applyAxisAngle(axis, active.angle);
        const targetPieces = pieces.filter(piece => {
          position.setFromMatrixPosition(piece.matrix);
          return position.distanceToSquared(center) < .001 || (slidingRing && position.distanceToSquared(middle) < .001);
        });
        contacts = contacts.filter(c => targetPieces.some(piece => piece.initial === c.pieceInitial)
          && position.fromArray(c.normalCube).dot(normal) > .999);
      }
      const first = contactAnchor({ ...measurement, contacts, nearest: null });
      if (first?.startedInContact) {
        anchor = first;
        this.anchors.set(key, anchor);
      }
    }
    // A point on a stationary neighbour cannot drive the selected layer.
    const quarter = order !== 3 && active.halfTurn && g?.kind === 'flick' && !g.finger2
      ? Number(Math.abs(active.angle) >= Math.PI / 2) : p.role === 'active' && g?.kind === 'flick' && g.finger2 === p.finger ? 1 : secondNail ? 1 : 0;
    const target = p.role === 'active' ? active.bearing : undefined;
    const rotation = new THREE.Quaternion().setFromAxisAngle(CubeGroup.AXIS_VECTOR[active.axis],
      active.angle - Math.sign(active.angle) * quarter * Math.PI / 2);
    const normal = target?.normal.clone().applyQuaternion(rotation);
    const center = target?.center.clone();
    const backSeam = g?.kind === 'flick' && g.style === 'backWideSeam';
    if (center && backSeam && quarter === 1) center[active.axis === 'y' ? 'y' : 'z'] = -SIZE / 2;
    center?.applyQuaternion(rotation);
    const eligible = measurement.contacts.filter(c => {
      if (moving.has(c.pieceInitial) !== (p.role === 'active')) return false;
      if (!center || !normal) return true;
      const piece = pieces.find(piece => piece.initial === c.pieceInitial)!;
      const faceCenter = new THREE.Vector3().setFromMatrixPosition(piece.matrix)
        .addScaledVector(new THREE.Vector3(...c.normalCube), SIZE / 2);
      // Marked starts can lie near an edge. Resolve the finite face rectangle
      // in piece coordinates rather than choosing a neighbouring sticker.
      const local = faceCenter.sub(center).applyQuaternion(rotation.clone().invert());
      return normal.dot(new THREE.Vector3(...c.normalCube)) > .99
        && Math.max(Math.abs(local.x), Math.abs(local.y), Math.abs(local.z)) < SIZE / 2 + (backSeam ? 1e-6 : 0);
    });
    const witness = eligible.find(c => c.stickerId === anchor?.stickerId)
      ?? eligible.sort((a, b) => a.gapU - b.gapU)[0];
    const bearing = fingerBearing(model, p.finger, toCube);
    let surfaceNormal: THREE.Vector3 | null = null;
    if (witness && p.surface === 'pad') {
      surfaceNormal = this.samplers.get(model)!.vertexNormal(p.finger, witness.witnessVertex, toCube);
    } else if (witness) {
      const mesh = model.nailMeshes!.find(m => m.userData.nail.finger === p.finger)!;
      surfaceNormal = new THREE.Vector3().fromBufferAttribute(mesh.geometry.getAttribute('normal'), -1 - witness.witnessVertex)
        .applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(toCube.clone().multiply(mesh.matrixWorld)));
    }
    const geometry = {
      distal: bearing.distal.toArray(), pad: bearing.pad.toArray(), nail: bearing.nail.toArray(),
      nearest: order !== 3 && !witness && measurement.nearest ? { sticker: measurement.nearest.stickerId,
        gap: measurement.nearest.gapU, margin: measurement.nearest.edgeMarginU,
        distance: measurement.nearest.distanceToRectangleU } : undefined,
      contact: witness ? { sticker: witness.stickerId, piece: witness.pieceInitial, point: witness.pointCube,
        localPoint: witness.pointPiece, uv: witness.uvU, stickerNormal: witness.normalCube, surfaceNormal: surfaceNormal?.toArray(),
        tangent: p.role === 'active' ? strokeTangent(active.axis, active.angle, new THREE.Vector3(...witness.pointCube)).toArray() : null,
        gap: witness.gapU } : null,
    };
    // The back relay coasts between contacts and again before the layer settles.
    const backRingRelay = isBackRingRelay(active.axis, g);
    const backPhase = THREE.MathUtils.radToDeg(Math.abs(active.angle)) - (p.finger === 'pinky' ? 90 : 0);
    const ringSurface = backPhase + 1e-7 < BACK_RING_NAIL_DEGREES ? 'pad' : 'nail';
    const cornerRelay = !frame.marked && usesCornerRelayTiming(order, active);
    const backLoaded = cornerRelay || !backRingRelay || (!!witness && (p.finger !== 'ring' || p.surface === ringSurface) && backPhase >= -1e-7 &&
      backPhase <= BACK_RELAY_RELEASE[p.finger === 'pinky' ? 'pinky' : 'ring'] + 1e-7);
    const driving = p.role === 'active' && backLoaded && (!(cornerRelay || !frame.marked && isPrimeMiddleRelay(active, order) || g?.kind === 'flick' && g.style === 'bottomCornerPad') || !!witness) && (order === 3 || !active.halfTurn ||
      quarter === Number(Math.abs(active.angle) >= Math.PI / 2));
    const pose = frame.hands[p.hand].finalPose;
    const direction = driving && pose ? this.measureDrive(p, quarter, active, pose.fingers[p.finger], points, witness, surfaceNormal) : undefined;
    const review60 = reviewDegrees !== undefined ? { strokeDegrees: reviewDegrees,
      distalFlex: pose?.fingers[p.finger]?.distal.flex, wristBend: pose?.wrist?.bend, nextFinger: frame.nextFinger } : undefined;
    return { ...p, order, quarter, driving, geometry, direction, review60, atMs: frame.atMs, phase: frame.hands[p.hand].phase, axis: frame.active!.axis,
      layer: active.cls, layers: active.layers, angle: frame.active!.angle, profile: frame.marked?.profile,
      anchor, contacts: measurement.contacts.map(c => c.stickerId), penetration: measurement.penetration.depthU,
      slip: measureMaterialSlip(anchor ?? null, points, pieces, measurement, half, stickerHeight) };
  }

  private measureDrive(p: Participant, quarter: number, active: NonNullable<HandDiagnosticFrame['active']>,
    digit: NonNullable<HandDiagnosticFrame['hands']['R']['finalPose']>['fingers'][FingerName],
    points: readonly { vertex: number; point: THREE.Vector3 }[],
    witness: ReturnType<typeof measureIndexContact>['contacts'][number] | undefined, normal: THREE.Vector3 | null) {
    const key = p.hand + p.finger + '/' + quarter;
    const previous = this.priorDrive.get(key);
    const flex = [digit.root.flex, digit.middle.flex, digit.distal.flex];
    const axial = digit.root.axialTwist;
    const facing = witness && normal ? -normal.dot(new THREE.Vector3(...witness.normalCube)) : null;
    const moved = previous && active.angle !== previous.angle;
    const step = moved ? flex.map((value, i) => value - previous.flex[i]) : null;
    // Both surfaces can be present during a roll and share the same joint motion.
    const opposingFlexion = step ? Math.max(0, Math.min(Math.max(...step), -Math.min(...step))) : previous?.opposingFlexion ?? null;
    // Express flexion in the forward direction of this quarter so scrubbing
    // the same stroke backwards does not create a false reversal.
    const progress = previous ? Math.sign(Math.abs(active.angle) - Math.abs(previous.angle)) : 0;
    let flexSign = previous?.flexSign ?? 0;
    let reverseFlexion = previous?.reverseFlexion ?? null;
    if (step && progress) {
      const forward = step.map(change => change * progress);
      const largest = forward.reduce((a, b) => Math.abs(a) >= Math.abs(b) ? a : b);
      if (!flexSign && Math.abs(largest) > 1e-6) flexSign = Math.sign(largest);
      reverseFlexion = Math.max(0, ...forward.map(change => -change * flexSign));
    }
    const twist = moved && axial != null && previous.axial != null ? THREE.MathUtils.degToRad(axial - previous.axial) : null;
    let axialChange = moved ? null : previous?.axialChange ?? null;
    if (twist !== null) axialChange = THREE.MathUtils.radToDeg(Math.atan2(Math.sin(twist), Math.cos(twist)));
    this.priorDrive.set(key, { angle: active.angle, flex, axial, axialChange, opposingFlexion, flexSign, reverseFlexion });

    const patch = key + '/' + p.surface;
    const last = this.priorContact.get(patch);
    let forwardCubies: number | null = null;
    if (last && witness && last.angle !== active.angle && last.sticker === witness.stickerId) {
      const sameVertex = points.find(v => v.vertex === last.vertex);
      if (sameVertex) {
        const chord = sameVertex.point.clone().sub(last.point);
        const midpoint = sameVertex.point.clone().lerp(last.point, .5);
        forwardCubies = chord.dot(strokeTangent(active.axis, active.angle - last.angle, midpoint)) / SIZE;
      }
    }
    if (witness) this.priorContact.set(patch, { angle: active.angle, vertex: witness.witnessVertex,
      sticker: witness.stickerId, point: new THREE.Vector3(...witness.pointCube) });
    else this.priorContact.delete(patch);
    return { opposingFlexion, reverseFlexion, axialChange, forwardCubies, facing };
  }

}
