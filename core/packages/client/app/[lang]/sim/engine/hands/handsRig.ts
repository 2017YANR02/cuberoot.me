/**
 * /sim 手部指法动画 rig，供标准二至四阶共用。
 *
 * 同步原理:不挂事件、不改引擎热点文件 —— 每帧轮询 cube.table.groups 里
 * 各层 CubeGroup 的实时 angle(tween 播放与手动拖层都写这里),手跟着当前
 * 角度摆位,天然零漂移;drop() 归零后进入回位混合。
 *
 * 手势两类(**指法权威规格表:同目录 FINGERTRICKS.md,改指法先改那里**):
 *  - weld  腕转:整只手焊在转动层上,绕层轴跟转(R/L 外层、整体 x/y/z 双手)。
 *  - flick 指弹:出一根手指沿转向扫(U/D 食指/无名指、F/B 拇指/中指、M/E/S)。
 *    F 右中手、F' 左中手「食指越顶」topPush;y 族双中手接触勾拨 hook(180° 提示连拨:
 *    U2 食指→中指、三阶 D2/D2' 无名指→小指,首指保持、双指齐收);B' 右食指 backHook;
 *    U'p 右食指推 upPush。F 层主动手下起手:食指 downPush,半转接中指。
 * 手/指的选择依转向(angle 符号)+ 握姿 + 转前提示分配,映射见
 * classifyHandGesture(纯函数,tests/hands_gestures.test.ts 锁定)。
 *
 * 握姿持久化:x 轴单层 weld(R/L)提交(层角走满 ±90° 倍数后 drop)把该旋转
 * 烘进 per-hand 的 grip 基座 —— 手停在转完的位置,不自动回家(真实指法如此)。
 * 公式转体按轴向交换支撑，观察阶段只转魔方。手动拖动按实际层角跟随。
 * 整体转动不写入 grip。回 home / 换手由解法框记号驱动:↑ 上手
 * (拇指起手在 U 面)、↓ 下手(D 面)、· 回 home 握;手别由空白定(FINGERTRICKS
 * §2:记号紧贴后续字符 = 右手,后随空白/串尾 = 左手),见 regrip() / simulateGrips()。
 *
 * 穿模禁令(用户规格:任何时刻手指不得嵌入魔方,含转动途中)三机制:
 *  1. 静置贴面 = 肉面标定(handPoses,蒙皮顶点距体表 0.7~0.8U 相切);
 *  2. 转层避让随层角只驱动手指关节。
 *  3. 换手沿原握姿的旋转弧行进，靠张指让开棱角。
 */
import * as THREE from "three";
import { PairedLayerMotion, pairGripAllows } from './pairedLayerMotion';
import type { FingerPair } from '../../coaxialPlayback';
import { alignFrontIndex, easeFingerKnuckle, sweepWideIndexBack, limitFrontRelayPalm, unloadStrokeKnuckle } from "./frontKnuckle";
import { OUTER_MIDDLE_CONTACT } from './upperDoubleFollow';
import type { SkinStroke } from './halfPalmContactSkin';
import { frontIndexNailPose, FRONT_CORNER_NAIL_RELEASE, WIDE_FRONT_NAIL_RELEASE_DEGREES, wideFrontNailEasing } from './frontIndexNail';
import { backThumbPadPose } from './backThumbPad';
import { homeThumbLiftPose } from './homeThumbLift';
import { frontThumbPadPose } from './frontThumbPad';
import { upperRingRelayPose } from './upperRingRelay';
import { poseFrontIndex } from "./frontIndexPress";
import { fingerMotion, strokeLimits, limitFreeKnuckle, seatFrontFlick, flexUpperWideMiddle, limitFingerHinges, relieveDistalExtension } from "./distalContact";
import { coordinateUpperLead } from "./coordinatedStroke";
import { HOME_U_NAIL_DEGREES, HOME_U_RELEASE_DEGREES, homeIndexHook, waitingIndexPose } from "./homeIndexHook";
import { HalfPalmPose } from "./halfPalmPose";
import { alignUpperIndexRoll, isUpperIndexRoll, UP_INDEX_FOLLOW } from "./upIndexFollow";
import { UPPER_U_INDEX_FOLLOW, FRONT_INDEX_FOLLOW, frontIndexReturn, homeFrontNailRoll, HOME_F_NAIL_DEGREES, HOME_F_RELEASE_DEGREES } from "./frontIndexFollow";
import { isPushOrder, pushRules } from '@/lib/push-notation';
import { evenMarkFitsGrip, evenMarkedStroke, isEvenFrontQuarter } from '../../evenFingerNotation';
import { bottomBackCornerStroke, backOuterStroke, calibratedStroke, backWideSeamGrip, upperEntryStroke, frontCornerStroke, frontQuarterBearing, handBearings, strokeTangent, type CalibratedStroke } from './strokeGeometry';
import type Cube from '../nxn/cube';
import { FrontUpperWideGrip, type WristStroke } from './frontUpperWideGrip';
import { capturePinchFingers, CornerPinch, cornerPinchMoves } from './cornerPinch';
import { homePushPose, nailPushPose, pocketPushMiddle } from './homePush';
import { lowerWideSupportThumb, backWideSeat, backWideRing, backWideRingWait } from './wideSupportPoses';
import { backSingleRingPose, bottomCornerPadPose, bottomBackCornerPose,
  D2_BACK_CORNER_RELEASE, D2_RING_WEB_TRANSFER_END, D2_SUPPORT_FINGERS } from './bottomBackCorner';
import { BACK_RELAY_RELEASE, backRelayPose, leftBackPinkyRoll, leftBackRelayCorrection, lowerHookPose } from './homeLowerHook';
import { inspectWideGrip, WideSupport } from './wideSupport';
import { canBraceEquator, equatorNailPose, seatDownEquatorThumb } from './equatorNail';
import { mixedGripPose, isMixedPush, isSliceNail, lowerSliceBrace, type MixedPush } from './mixedGripPush';
import { relayRingClearance } from "./middleSlicePoses";
import { seatMiddlePrimePalm, seatMiddlePrimeFingers, seatMiddleRelay, clearReverseMPinky, clearSingleMNeighbors, steadySingleMRing, isMiddleSliceStroke, middleSlicePose, middleSliceSupport, middleSliceTiming, M_RELAY_SHIFT } from "./middleSliceMotion";
import { sliceIndexPose, SLICE_PRESS_END_DEGREES } from "./sliceIndexMotion";
import { FRONT_INDEX_CLEARANCE_END, frontDownPose } from "./frontDownMotion";
import { innerUpperSupportReturn, lowerInnerSupportReturn } from './fourLayerSlicePoses';
import { FourLayerContact, TurningSlabs, innerRingApproachOffset, innerBraceProfile, isEquatorBand, isUpperInnerRelayLayer, type InnerBraceProfile, type FourLayerStroke } from './fourLayerContact';
import { SIZE } from "../define";
import { measureFinalHandPose } from './finalHandPose';
import { ForearmRotation, WRIST_BEND_MAX, WRIST_RADIAL_SIN, WRIST_ULNAR_SIN } from "./armKinematics";
import { buildForearm, makeSkinDetailTexture, segmentAxialRotation, HAND_SCALE, WRIST_LOCAL, type HandModel, type FingerName } from "./handModel";
import { loadManoHand } from "./handModelMano";
import { paintNailPolish, type NailPolishSpec } from "./handModelGltf";
import { loadHumanoit } from "./humanoit";
import { SmplxBody, loadSmplxOnePiece } from "./smplxBody";
import { applyBakedSkinMaps, bakeHandTextures, buildHandWrinkles } from "./bakeHandTexture";
import { DEFAULT_SKIN_TONE, SKIN_TONES, type SkinTone } from "./skinTone";
import { lightHandMaterial } from './handSurface';
import { subdivideHand } from './handSubdivision';
import { addHandSkeleton, makeHandSkeletonMats, type SkeletonMatKey } from "./handSkeleton";
import { homeLeft, homeRight, POCKET_MIDDLE_CURL, POCKET_MIDDLE_SPLAY, type HandPose } from "./handPoses";
import { FINGER_NAMES } from './fingerCollision';
import { FingerPreparation, ReleasedFinger, clearsOuterSweep, clearsTurnSweep, fingerJoints, fingerPose, handSeat, isWidePair, calibratedSticker, matchesHandSeat, preparedSticker, segmentBounds, supportFaces, type FingerSeat, type FollowingTurn } from './nextFingerPreparation';
import type { FingerAnnotation } from '@/lib/alg-finger-marks';
import { chooseMarkedFingerPlan, fingerChannels, sampleFingerPose, markedStartContact, MarkedFingerMotion, type MarkedTurnRequest } from './markedFingerMotion';
import {
  applyPocketFingerPose, halfSupportClearance, halfDownIndex, halfDownThumb, halfThumb, homeIndex, homeMiddle, homeMiddleClearance, leftDownRing, leftIndex, leftMiddle, rightDownRing,
  pocketLeftUpperPad, reverseRingApproach, reverseRingContact, reverseRingSupport, lowerRingWithdrawal, seatPocketFinger, upperIndexClearance, upperMiddle, upperRingClearance,
  upperThumbClearance,
} from './pocketFingerContact';
import { rollPocketBottomRing, applyPocketFaceStroke, pocketBottomRelay, pocketFrontThumb, pocketBackRelay, pocketBackClearance, pocketWithdrawal } from './pocketFaceContact';
import { handFrames } from './handFrames';
import { FRONT_MIDDLE_CLEARANCE, MARKED_CLEARANCE, MARKED_FINGER_PROFILES, backNailSupportLift, backThumbBracePose, frontDownThumb, upperParkedIndex, widePinchRest } from './markedFingerPoses';

// Reuse the same easing functions when a worker sends a solved turn.
export const handCurves = {
  wideFrontNailEasing,
  wholeHalf: (t: number) => THREE.MathUtils.smoothstep(t, 0, 1),
  marked: middleSliceTiming(3, -1, 'markedNail'),
  middle: middleSliceTiming(3, 1),
  middlePrime: middleSliceTiming(3, -1),
  relay: middleSliceTiming(3, 2, 'relay'),
};

/** 只读 duck-type,避免运行时 import NxN Cube(rig 只碰 groups 的 angle)。 */
export interface HandsCubeLike {
  order: number;
  instancedRenderer?: { readonly stickerSurfaceHeight: number };
  table: { groups: Record<"x" | "y" | "z", { angle: number; targetAngle?: number; writtenDirection?: 1 | -1; isPreviewing?: boolean; isDragging?: boolean }[]> };
  twister?: {
    backlog?: number;
    halfTurnDirection?: (axis: string, layer: number, writtenDirection?: number, move?: string) => 1 | -1 | undefined;
    strokeEasing?: (axis: string, layers: readonly number[], twist: number) => import('@cuberoot/puzzle-render-core/engine/tweener').TweenEasing | undefined;
  };
}

/** group.ts CubeGroup.AXIS_VECTOR 的同款轴向(x=(-1,0,0) 等)。这里复制而非
 *  import,是为了让 rig 与 NxN 引擎零 import 耦合;若上游改轴向(不可能,
 *  记号语义锁死)需同步。 */
const AXIS_VEC: Record<"x" | "y" | "z", THREE.Vector3> = {
  x: new THREE.Vector3(-1, 0, 0),
  y: new THREE.Vector3(0, -1, 0),
  z: new THREE.Vector3(0, 0, -1),
};

export type HandSide = "L" | "R";
type WidePreparationSkin = Partial<Record<HandSide, (finger: FingerName, weight: number) => void>> & {
  afterRelease?: () => void;
};
export type Axis = "x" | "y" | "z";
export type LayerClass = "high" | "low" | "mid" | "whole";

/** 指弹样式(规格与编排细节见同目录 FINGERTRICKS.md):
 *  topPush 手局部食指路径(中起手 F 族 / 右上起手单步 U)/ hook 贴面勾拨(双中手 y 族,含连拨)/
 *  backHook 双中手 B' 右食指背钩 / downPush 左中右下 F 族右食指下拨 /
 *  upPush 顶层推法（左右食指从相应侧面的上排推向背面）。无 style = 遗留扫法(非标准握)。 */
export type FlickStyle = "equatorNail" | "downFrontIndexNail" | "backWideSeam" | "backThumbPad" | "markedRingNail" | "frontIndexNail" | "frontThumbPad" | "homeThumbLift" | "lowerPush" | "lowerRingNail" | "bottomCornerPad" | "lowerHook" | "upperRingRelay" | "indexHook" | "reverseIndexHook" | "reverseRingHook" | "pocketThumbLift" | "topPush" | "hook" | "backHook" | "downPush" | "upPush" | "marked" | "middleSliceNail" | "middleSlicePad" | MixedPush;

export type HandGesture =
  | { kind: "weld"; hands: HandSide[] }
  | { kind: "flick"; hand: HandSide; finger: FingerName; finger2?: FingerName; style?: FlickStyle };

/** 两手当前握姿名(null = 非标准握,如 weld 途中/自定义积);由 grip 四元数判读。 */
export interface HandGripNames { R: GripName | null; L: GripName | null }

export function isNativeNailStroke(style: FlickStyle | undefined) {
  return style === 'equatorNail' || style === 'lowerRingNail' || style === 'markedRingNail' || isSliceNail(style) || style === 'upPush'
    || style === 'upperRingRelay' || style === 'frontIndexNail' || style === 'downFrontIndexNail';
}

export function isBasicGrip(grip: GripName | null): boolean {
  return grip === 'home' || grip === 'up' || grip === 'down';
}

export function prefersLeftUpperRelay({ R, L }: HandGripNames): boolean {
  // A home left hand can start immediately. When both wrists are turned,
  // retain the existing regrip path for a quarter-turned right wrist.
  return (L === 'home' && R !== 'home') || R === 'up' || R === 'down';
}

/** 播放/键盘路径的转前提示(prepareTwist 登记):quarters=180° 才连拨;push 表示显式 p 后缀。 */
type HomeStroke = CalibratedStroke;

function evenOrderStroke(order: 2 | 4, grips: HandGripNames, axis: Axis, layers: number[], dir: 1 | -1, quarters: number): HomeStroke | undefined {
  const cls = classifyLayers(layers, order);
  const hand = dir > 0 ? 'R' : 'L';
  const double = quarters === 2;
  if (cls === 'whole') return;
  const native = gestureForLayers(axis, layers, dir, grips, { quarters }, order);
  if (order === 2 && native.kind === 'flick' && native.style === 'pocketThumbLift') return;
  if (cls === 'mid') {
    if (order !== 4 || native.kind !== 'flick') return;
    if (axis === 'x' && double && sameLayers(layers, [1, 2])) return { grip: 'home', gesture: native };
    if (axis === 'z') {
      // Front/back inner bands require the same top approach from opposite wrists.
      return { grip: 'home', gesture: { kind: 'flick', hand, finger: 'index',
        finger2: double ? 'middle' : undefined, style: 'topPush' } };
    }
    if (grips[native.hand] !== 'home') {
      // The entry grip identifies the driving hand. Once reseated, use the
      // stroke that actually starts from home, including the upper index hook.
      const seated = gestureForLayers(axis, layers, dir, { ...grips, [native.hand]: 'home' }, { quarters }, order);
      if (seated.kind === 'flick') return { grip: 'home', gesture: seated };
    }
    return;
  }
  if (axis === 'x') return;
  if (!double || axis === 'y' && cls === 'high') {
    if (native.kind !== 'flick' || native.style && (!double || native.finger2)) return;
    if (axis === 'y' && cls === 'high') return { grip: 'home', gesture: { kind: 'flick', hand,
      finger: 'index', finger2: double ? 'middle' : undefined, style: double ? 'hook' : 'indexHook' } };
    if (axis === 'z' && cls === 'high') return { grip: 'down', gesture: { kind: 'flick', hand, finger: 'index', style: 'downPush' } };
    return { grip: 'home', gesture: { kind: 'flick', hand, finger: axis === 'y' ? 'ring' : 'index',
      style: axis === 'y' ? 'hook' : 'backHook' } };
  }
  if (axis === 'z' && cls === 'high') return { grip: 'down',
    gesture: { kind: 'flick', hand, finger: 'index', finger2: 'middle', style: 'downPush' } };
  if (cls === 'low') {
    if (axis === 'z' && layers.length === 1) return backOuterStroke(order, dir, 2);
    if (order === 4 && layers.length !== 2) return { grip: axis === 'z' ? 'down' : 'home',
      gesture: { kind: 'flick', hand, finger: 'pinky', finger2: 'ring', style: 'lowerHook' } };
    if (axis === 'z') return { grip: 'home',
      gesture: { kind: 'flick', hand, finger: 'index', finger2: 'middle', style: 'backHook' } };
    return { grip: 'home', gesture: { kind: 'flick', hand, finger: 'pinky', finger2: 'ring', style: 'hook' } };
  }
  return;
}

// Share the tail of U with the existing index withdrawal. Carry that same
// progress into recovery on commit, even if the last frame was short of 90°.
function frontHandoffRelease(angle: number) {
  return .20 * THREE.MathUtils.smootherstep(angle / HALF_PI, 80 / 90, 1);
}

function middleHalfStroke(): Extract<HandGesture, { kind: 'flick' }> {
  return { kind: 'flick', hand: 'L', finger: 'ring', finger2: 'middle', style: 'middleSlicePad' };
}

/** Exchange the supporting hand on each quarter, including a half turn.
 * The carrying pads follow the exact cube angle. The free hand travels to
 * the adjacent face before the other hand lets go. */
function rotationGrip(axis: Axis, angle: number, side: HandSide) {
  const dir = Math.sign(angle);
  const t = Math.abs(angle / HALF_PI) % 1;
  // Pitch: the right thumb finds the incoming face. Yaw: the thumb on
  // the departing face feeds the cube into the opposite hand.
  const rightFirst = axis === 'x' || (axis === 'y' ? dir < 0 : dir > 0);
  const receiver = rightFirst ? 'R' : 'L';
  const phase = THREE.MathUtils.clamp(t * 2 - (side === receiver ? 0 : 1), 0, 1);
  const shift = THREE.MathUtils.smootherstep(phase, 0, 1);
  const open = Math.sin(Math.PI * phase);
  return { angle: dir * HALF_PI * (t - shift), open };
}

// Open around the corner while changing grips. The thumb opposes the other
// fingers, so it also needs lateral clearance as its distal joint extends.
function openForRegrip(name: FingerName, sideSign: number, opening: number, c1: number, c2: number,
  c3: number, splay: number): [number, number, number, number] {
  const thumb = name === 'thumb';
  const flex = 1 - opening * (thumb ? .30 : .86);
  return [c1 * flex, c2 * flex - (thumb ? .16 * opening : 0), c3 * flex,
    splay + (thumb ? sideSign * .4 * opening : 0)];
}

// The entry grip selects a rule. The required grip determines whether to
// seat the driving wrist before starting the layer or use the finger directly.
export function planHomeStroke(order: number, grips: HandGripNames, axis: Axis, layers: number[],
  dir: 1 | -1, quarters: number, leftHandedA = false): HomeStroke | undefined {
  if (!grips.R || !grips.L || (quarters !== 1 && quarters !== 2)) return;
  const cls = classifyLayers(layers, order);
  const hand = dir > 0 ? 'R' : 'L';
  const double = quarters === 2;
  if (order === 2 || order === 4) return evenOrderStroke(order, grips, axis, layers, dir, quarters);
  if (order !== 3) return;
  if (axis === 'x' && cls === 'mid' && double && layers.length === 1)
    return { grip: 'home', gesture: middleHalfStroke() };
  if (leftHandedA && layers.length === 1) {
    if (axis === 'y' && cls === 'high' && !double) return { grip: 'home',
      gesture: { kind: 'flick', hand: 'L', finger: 'index', style: dir > 0 ? 'upPush' : 'indexHook' } };
    // Stepping back through B2 seats the left U2′ double flick on B.
    if (axis === 'z' && cls === 'low' && double && dir > 0) return { grip: 'up',
      gesture: { kind: 'flick', hand: 'L', finger: 'index', finger2: 'middle', style: 'downPush' } };
  }
  if (!leftHandedA && axis === 'y' && cls === 'high' && layers.length === 1 && !double)
    return upperEntryStroke(grips, dir);
  if (!leftHandedA && axis === 'y' && cls === 'high' && double && (layers.length === 1 || layers.length === 2)) {
    return { grip: 'home', gesture: { kind: 'flick', hand, finger: 'index', finger2: 'middle', style: 'downPush' } };
  }
  // From right up, B and B′ each have a seated stroke.
  if (axis === 'z' && cls === 'low' && !double && layers.length === 1 && grips.R === 'up')
    return;
  const calibrated = calibratedStroke(grips, axis, cls, layers, dir, quarters, leftHandedA);
  if (calibrated) return calibrated;
  const other = hand === 'R' ? 'L' : 'R';
  const wide = layers.length === 2;
  if (cls === 'whole' || axis === 'x' && cls !== 'mid') return;

  // Keep calibrated native strokes. Generic sweeps have no sticker target.
  const native = classifyHandGesture(axis, cls, dir, grips, { quarters }, !wide, order);
  if (native.kind !== 'flick') return;
  const upperWideRelay = axis === 'y' && cls === 'high' && wide && double;
  if (!upperWideRelay && native.style && (!double || native.finger2 || !wide && native.style === 'topPush')) return;
  if (axis === 'y' && cls === 'high')
    return { grip: 'home', gesture: double
      ? { kind: 'flick', hand, finger: 'index', finger2: 'middle', style: 'downPush' }
      : { kind: 'flick', hand, finger: 'index', style: 'indexHook' } };
  if (axis === 'z' && cls === 'high')
    return { grip: 'down', gesture: { kind: 'flick', hand, finger: 'index', style: 'downPush' } };
  if (cls !== 'mid') return;
  if (axis === 'x')
    return { grip: 'home', gesture: { kind: 'flick', hand: 'L',
      finger: 'ring',
      style: dir < 0 ? 'middleSliceNail' : 'middleSlicePad' } };
  if (axis === 'z' && !double)
    return { grip: 'home', gesture: { kind: 'flick', hand, finger: 'index', style: 'topPush' } };
  // A quarter turn of the wrist maps the S slice and its two side stickers to E.
  return { grip: axis === 'y' ? 'down' : 'home', gesture: {
    kind: 'flick', hand: axis === 'y' ? hand : other, finger: 'index', style: double ? 'sliceNailDouble' : 'sliceNail',
  } };
}

export type MarkedMotionProblem = 'unsupported-grip' | 'invalid-start' | 'model-unavailable';
/** A standalone underline on the 3×3 U2′ uses the ordinary motion through recovery. */
export function ordinaryUnderlinedU2Prime(isThreeLayerU2Prime: boolean, annotation?: FingerAnnotation,
  otherInstruction = false): boolean {
  return isThreeLayerU2Prime && annotation?.contact === 'nail' && !annotation.finger && !otherInstruction;
}

function isOuterU2Prime(order: number | undefined, axis: Axis, layers: number[], dir: number, quarters: number) {
  return order === 3 && axis === 'y' && layers.length === 1 && layers[0] === 2 && dir === -1 && quarters === 2;
}

function wideFlickHand(dir: 1 | -1, reverse: boolean): HandSide {
  return (dir > 0) !== reverse ? 'R' : 'L';
}

function oppositeWristToFront(order: number, current: FollowingTurn, next: FollowingTurn) {
  return order === 3 && plainQuarter(current, 'x', [next.dir > 0 ? 0 : 2], current.dir)
    && plainQuarter(next, 'z', next.layers.length === 1 ? [2] : [1, 2], next.dir);
}

function motionTurn(order: number | undefined, turn: FollowingTurn): FollowingTurn {
  return ordinaryUnderlinedU2Prime(isOuterU2Prime(order, turn.axis, turn.layers, turn.dir, turn.quarters),
    turn.annotation, !!(turn.push || turn.pin || turn.explicitPath)) ? { ...turn, annotation: undefined } : turn;
}

export interface TwistHint { homeStroke?: HomeStroke; quarters?: number; push?: boolean; nail?: boolean; thumb?: boolean; middleRelay?: boolean }

/** FTN `@pin` 注解(§7,解析层产出;编排目前仅 `R[R2:@C]`):weld 前置贴块
 *  钉指 —— 转动开始前指尖先到贴纸,weld 段随手刚体转,提交后收指。 */
export interface PinSpec { hand: HandSide; finger: FingerName; sticker: string }

/** Read-only instrumentation. Models are borrowed only while the callback runs. */
export interface HandDiagnosticFrame {
  atMs: number;
  event: 'prepare-u' | 'frame' | 'end-u' | 'reset' | 'disabled' | 'dispose' | 'grip-request' | 'grip-set';
  gripRequest?: { name: GripName; sides: HandSide[]; halfDirection?: 'up' | 'down'; reason?: 'stroke-return' | 'stroke-seat' };
  preparedGesture?: HandGesture;
  grips: HandGripNames;
  hands: Record<HandSide, {
    phase: 'stable' | 'regripping' | 'turning' | 'preparing' | 'returning';
    grip: number[];
    position: number[];
    quaternion: number[];
    /** Signed wrist winding and persistent forearm pose distinguish ↑↑ from ↓↓. */
    wristAngle: number;
    forearmRoll: number;
    forearmQuaternion: number[] | null;
    /** Virtual elbow target and wrist deflection, in rig space / radians. */
    elbowPosition?: number[];
    wristBend?: number;
    finalPose?: ReturnType<typeof measureFinalHandPose>;
    flickAngle: number;
    decay: number;
  }>;
  active: { axis: Axis; cls: LayerClass; layers: readonly number[]; angle: number; halfTurn?: boolean; upperEntry?: CalibratedStroke['upperEntry']; bearing?: CalibratedStroke['bearing']; gesture: HandGesture | null } | null;
  releasedFingers?: { hand: HandSide; finger: FingerName; phase: 'held' | 'clearance' | 'releasing'; forStep?: number }[];
  nextFinger?: { hand: HandSide; finger: FingerName; step?: number; progress: number; surface: 'pad' | 'nail'; wideBrace?: boolean; beforeRegrip?: boolean };
  wideSupport?: { hand: HandSide; fingers: readonly FingerName[]; shift: number[]; progress: number };
  marked?: { profile: string; hand: HandSide; finger: FingerName; contact: 'pad' | 'nail'; releaseDegrees?: number; preparing: boolean; returning: boolean };
  models: Record<HandSide, HandModel>;
}

function isUpperWideRelay(order: number, axis: Axis, high: boolean, gesture: HandGesture) {
  return order === 3 && axis === 'y' && high && gesture.kind === 'flick'
    && gesture.style === 'downPush' && gesture.finger2 === 'middle';
}

/** The relay wrist stays over the upper corners while the other hand takes two columns. */
function columnAfterUpperRelay(current: FollowingTurn, next: FollowingTurn, g: HandGesture) {
  return current.axis === 'y' && sameLayers(current.layers, [2]) && current.quarters === 2
    && !current.push && !current.pin && !current.entry && !current.explicitPath && !current.annotation?.finger && !current.annotation?.contact
    && g.kind === 'flick' && g.style === 'downPush' && g.finger === 'index' && g.finger2 === 'middle'
    && next.axis === 'x' && isWidePair(next) && !next.entry && !next.pin && !next.push && !next.explicitPath
    && !next.annotation?.finger && !next.annotation?.contact && g.hand === (next.layers.includes(2) ? 'L' : 'R');
}

function isHomePushStyle(style?: FlickStyle | null): boolean {
  return style === 'upPush' || style === 'lowerPush' || style === 'lowerRingNail';
}

// The free ring finger can push D/D' while the opposite wrist holds its R or L' landing.
export function pushForGrip(order: number, cls: LayerClass, dir: 1 | -1, grips: HandGripNames) {
  if (!isPushOrder(order)) return;
  const rule = pushRules.find(r => r.layer === cls && r.dir === dir);
  if (!rule || grips[rule.hand] !== 'home') return;
  const support = grips[rule.hand === 'L' ? 'R' : 'L'];
  if (support === 'home' || (order === 3 && cls === 'low' && support === 'up')) return rule;
}

/**
 * (轴, 层类别, 转向, 握姿, 提示) → 手势。dir = sign(group.angle)(angle 绕 AXIS_VEC)。
 * 权威规格表在 FINGERTRICKS.md(改指法先改那里);直觉映射(标准配色正视 F 绿 U 白):
 *  R/L 外层 = 同侧手腕转;U 顺(dir>0)= 右食指弹,U' = 左食指;
 *  三阶普通 D / D′ = 左 / 右无名指从背面底角起拨;F = 右拇指推,F' = 左拇指;
 *  B/B' = 后侧中指(双手指尖本就搭在 B 面);M/E/S 就近借同族手指。
 *  整体 x/y/z = 双手抱转(regrip 回位)。
 * 中下混握的普通 F / F′ 由下手食指下拨或拇指上顶，左右镜像。
 * 中手食指可用指腹按 S 或用甲面反向顶 S。半转、宽层分别沿用其原有编排。
 * 双中手(grips 全 home)专项:y 族走接触勾拨 hook
 * (U/U' 食指、D/D' 无名指,180° 提示时连拨:U2 食指→中指、三阶 D2/D2' 无名指→小指);
 * B' 右食指 backHook(B 左食指镜像);U'p 右食指推 upPush。
 * 未命中上述条件时回落遗留映射(几何未标定)。
 */
export function classifyHandGesture(
  axis: Axis, cls: LayerClass, dir: 1 | -1,
  grips: HandGripNames = { R: null, L: null }, hint?: TwistHint, singleLayer = true, order = 3,
): HandGesture {
  const bothHome = grips.R === "home" && grips.L === "home";
  const double = (hint?.quarters ?? 1) >= 2;
  if (cls === "whole") return { kind: "weld", hands: ["L", "R"] };
  if (axis === "x") {
    if (cls === "high") return { kind: "weld", hands: ["R"] };
    if (cls === "low") return { kind: "weld", hands: ["L"] };
    if (order === 3 && singleLayer && double) return middleHalfStroke();
    if (order === 3 && singleLayer && bothHome) {
      if (dir < 0 && hint?.nail) return { kind: 'flick', hand: 'L', finger: 'ring', style: 'markedRingNail' };
      return { kind: "flick", hand: "L", finger: "ring", style: dir < 0 ? "middleSliceNail" : "middleSlicePad" };
    }
    return { kind: "flick", hand: dir < 0 ? "L" : "R", finger: "middle" };
  }
  if (axis === "y") {
    if (order === 3 && cls === 'mid' && singleLayer && hint?.nail)
      return { kind: 'flick', hand: dir < 0 ? 'R' : 'L', finger: 'index', style: 'equatorNail' };
    if (singleLayer && !double && hint?.push) {
      const rule = pushForGrip(order, cls, dir, grips);
      if (rule) return { kind: 'flick', hand: rule.hand, finger: rule.finger, style: rule.layer === 'low' ? 'lowerPush' : 'upPush' };
    }
    if (cls === "high") {
      const hand = dir > 0 ? "R" : "L";
      const other = hand === 'R' ? 'L' : 'R';
      // The home index pushes from L1 (U) or R1 (U′). The support wrist stays seated.
      if (order === 3 && singleLayer && !double && hint?.nail && grips[other] === 'home'
        && (grips[hand] === 'home' || grips[hand] === 'up' || grips[hand] === 'down')) {
        return { kind: 'flick', hand: other, finger: 'index', style: 'upPush' };
      }
      // R 把 home 的 U8 就位姿转到 B0；三阶普通上握 U 用右食指指腹沿该贴纸继续拨动。
      const upperDouble = singleLayer && hint?.quarters === 2;
      if (order === 3 && upperDouble && dir < 0 && hint?.nail && !hint.push && !hint.thumb && !hint.middleRelay)
        hint = { ...hint, nail: false };
      if (order === 3 && upperDouble && hint?.nail && grips[hand] === 'home' && grips[other] === 'down') {
        return { kind: 'flick', hand, finger: 'index', finger2: 'ring', style: 'upperRingRelay' };
      }
      const leftRelay = hand === 'L' && prefersLeftUpperRelay(grips) && (order === 3 || order === 4);
      if (order === 3 && upperDouble && grips[hand] === 'home'
        && (hint?.middleRelay || !hint?.nail && !hint?.push && isBasicGrip(grips[other]))) {
        // A seated driving hand follows the same two stickers across all three support grips.
        return { kind: 'flick', hand, finger: 'index', finger2: 'middle', style: 'downPush' };
      }
      const relayDouble = upperDouble && !hint?.push && (order === 2 || leftRelay);
      if ((dir > 0 || relayDouble) && (!double || upperDouble) && !hint?.push && grips[hand] === "up") {
        return relayDouble
          ? { kind: "flick", hand, finger: "index", finger2: "middle", style: "topPush" }
          : { kind: "flick", hand, finger: "index", style: "topPush" };
      }
      if (order === 2 && singleLayer && !double && !hint?.push
        && (grips[hand] === 'half' || grips[hand] === 'halfDown') && grips[other] === 'home') {
        return { kind: 'flick', hand: other, finger: 'index', style: 'reverseIndexHook' };
      }
      if (singleLayer && !double && grips[hand] === "home") {
        return { kind: "flick", hand, finger: "index", style: "indexHook" };
      }
      // The driving hand can use its home stroke independently of the support wrist.
      if (bothHome || (relayDouble && grips[hand] === "home")) {
        // U2 / U2' 双向连拨(2026-07-09 L 侧 hook_index/hook_middle2 镜像标定)。
        return double
          ? { kind: "flick", hand, finger: "index", finger2: "middle", style: "hook" } // U2/U2' 连拨
          : { kind: "flick", hand, finger: "index", style: "hook" };
      }
      if (relayDouble) return { kind: "flick", hand, finger: "index", finger2: "middle" };
      return { kind: "flick", hand, finger: "index" };
    }
    if (order === 3 && cls === 'low' && singleLayer && !double && !hint?.push) {
      const driver = dir < 0 ? 'R' : 'L';
      const supportGrip = grips[driver === 'R' ? 'L' : 'R'];
      if (grips[driver] === 'home' && (supportGrip === 'down' || hint?.nail && supportGrip === 'home')) {
        return { kind: 'flick', hand: driver, finger: 'ring', style: 'lowerRingNail' };
      }
    }
    if (order === 3 && cls === 'low' && !double && !hint?.nail && !hint?.push
      && grips[dir < 0 ? 'L' : 'R'] === 'home') return bottomBackCornerStroke(dir, 1).gesture;
    const hand = dir < 0 ? "L" : "R";
    const support = hand === 'R' ? 'L' : 'R';
    if (order === 2 && cls === 'low' && singleLayer && !double
      && (grips[hand] === 'halfDown' || grips[hand] === 'half') && grips[support] === 'home') {
      return { kind: 'flick', hand: support, finger: 'ring', style: 'reverseRingHook' };
    }
    if (cls === "low" && (bothHome || order === 2 && grips[hand] === 'home')) {
      if (order === 3 && double) return bottomBackCornerStroke(dir, 2, !singleLayer).gesture;
      return double
        ? { kind: "flick", hand, finger: "pinky", finger2: "ring", style: "hook" } // 先小指后无名指
        : { kind: "flick", hand, finger: "ring", style: "hook" };
    }
    return { kind: "flick", hand, finger: "ring" }; // D / E 族(非标准握 / E)
  }
  // z 轴。F 族分手依据:拇指伸展 = 沿 F 面向上扫,F(dir>0)使左列上行 → 左拇指,
  // F' 使右列上行 → 右拇指(冻结层角实测过,反着配会出现「层往下、指往上」)。
  if (cls === "high") {
    const hand = dir > 0 ? "R" : "L";
    const other = hand === 'R' ? 'L' : 'R';
    // From two home grips the driving index takes the front corner of the
    // wide layer; WideSupport seats the other hand on the stationary back.
    if (order === 3 && !singleLayer && !double && hint?.nail && bothHome)
      return { kind: 'flick', hand: other, finger: 'index', style: 'frontIndexNail' };
    if (order === 3 && singleLayer && !double && hint?.nail && grips[other] === 'home'
      && (grips[hand] === 'home' || grips[hand] === 'down')) {
      return { kind: 'flick', hand: other, finger: 'index', style: 'frontIndexNail' };
    }
    if (order === 3 && singleLayer && !double && dir > 0 && hint?.nail && grips.R === 'home' && grips.L === 'down') {
      return { kind: 'flick', hand: 'R', finger: 'index', style: 'frontIndexNail' };
    }
    if (order === 3 && singleLayer && !double && bothHome && hint?.thumb)
      return { kind: 'flick', hand: other, finger: 'thumb', style: 'homeThumbLift' };
    if (order === 3 && singleLayer && !double && dir < 0 && grips.L === 'home'
      && hint?.nail && grips.R === 'down') {
      return { kind: 'flick', hand: 'L', finger: 'thumb', style: 'frontThumbPad' };
    }
    if (order === 3 && singleLayer && !double && hint?.thumb && grips[other] === 'down')
      return { kind: 'flick', hand: other, finger: 'thumb', style: 'thumbLift' };
    if (order === 3 && singleLayer && !double && grips[hand] === 'home' && grips[other] === 'down')
      return { kind: 'flick', hand, finger: 'index', style: 'topPush' };
    if (singleLayer && !double && grips[other] === 'down'
      && (grips[hand] === 'home' || order === 3 && grips[hand] === 'up')) {
      return { kind: 'flick', hand: other, finger: 'thumb', style: 'thumbLift' };
    }
    if (grips[hand] === "down") {
      // 主动手下起手:右 U8 / 左 U6 下拨,半转由同手中指接力。
      return double
        ? { kind: "flick", hand, finger: "index", finger2: "middle", style: "downPush" }
        : { kind: "flick", hand, finger: "index", style: "downPush" };
    }
    if (grips[hand] === "home") return { kind: "flick", hand, finger: "index", style: "topPush" };
    if (order === 2 && grips[other] === 'home' && (grips[hand] === 'half' || grips[hand] === 'halfDown')) {
      return { kind: 'flick', hand: other, finger: 'thumb', style: 'pocketThumbLift' };
    }
    return { kind: "flick", hand: dir > 0 ? "L" : "R", finger: "thumb" }; // F 族
  }
  if (order === 3 && singleLayer && cls === 'low' && !double) {
    const hand = dir > 0 ? 'R' : 'L';
    if (grips[hand] === 'up') {
      if (hint?.thumb) return { kind: 'flick', hand, finger: 'thumb', style: 'backThumbPad' };
      // The upper wrist maps the mirrored side pushes onto L3 (B) and R5 (B′).
      if (hint?.nail) return { kind: 'flick', hand, finger: 'index', style: 'upPush' };
    }
    if (grips.R === 'up' && !hint?.nail)
      return dir < 0 ? { kind: 'flick', hand: 'R', finger: 'index', style: 'indexHook' }
        : { kind: 'flick', hand: 'R', finger: 'thumb', style: 'backThumbPad' };
  }
  if (cls === "low" && (bothHome || order === 2 && grips[dir > 0 ? "R" : "L"] === "home")) {
    // 双中手 B'(dir>0)= 右食指背钩;B = 左食指镜像(FINGERTRICKS §4.2 推定)。
    // B2 / B2' 双向连拨(2026-07-10 backHook_middle2 标定):先食指后中指,
    // 首指 Q2 极早期沿 BACK_EXIT 退场(同 U2 的 HOOK_EXIT 编排)。
    const hand = dir > 0 ? "R" : "L";
    return double
      ? { kind: "flick", hand, finger: "index", finger2: "middle", style: "backHook" }
      : { kind: "flick", hand, finger: "index", style: "backHook" };
  }
  if (cls === "mid") {
    const hand = dir > 0 ? 'R' : 'L';
    const other = hand === 'R' ? 'L' : 'R';
    if (double) {
      if (order === 3 && hint?.quarters === 2 && hint.nail && singleLayer && grips[other] === 'home')
        return { kind: 'flick', hand: other, finger: 'index', style: 'sliceNailDouble' };
    } else if (singleLayer && grips[other] === 'home' && (hint?.nail || grips[hand] === 'up' || grips[hand] === 'down')) {
      return { kind: 'flick', hand: other, finger: 'index', style: 'sliceNail' };
    } else if (grips[hand] === 'home') return { kind: "flick", hand, finger: "index", style: "topPush" };
  }
  return { kind: "flick", hand: dir < 0 ? "L" : "R", finger: "middle" }; // B / S 族
}

/** 活动层集合 → 层类别。外层优先(宽层 Rw 含 N-1 → 按 R 族做手势)。 */
export function classifyLayers(layers: number[], order: number): LayerClass {
  const hasHigh = layers.includes(order - 1);
  const hasLow = layers.includes(0);
  if (layers.length >= order || (hasHigh && hasLow)) return "whole";
  if (hasHigh) return "high";
  if (hasLow) return "low";
  return "mid";
}

function sameLayers(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every(layer => b.includes(layer));
}

/** Fixed faces opposite a loaded thumb, in (-x,+x,-y,+y,-z,+z) order. */
function opposedThumbFaces(model: HandModel, inverse: THREE.Matrix4, turn: FollowingTurn, angle: number, order = 3) {
  const thumb = supportFaces(model, 'thumb', inverse, turn, order, angle, false, 3) & 63;
  return ((thumb & 0b010101) << 1) | ((thumb & 0b101010) >> 1);
}

function plainQuarter(turn: FollowingTurn | undefined, axis: Axis, layers: number[], dir: 1 | -1) {
  return turn?.axis === axis && sameLayers(turn.layers, layers) && turn.dir === dir && turn.quarters === 1
    && !turn.push && !turn.pin && !turn.explicitPath && !turn.annotation?.finger && !turn.annotation?.contact;
}

type FrontCornerExit = { front: FollowingTurn; wrist: FollowingTurn; hand: HandSide };
type FinalFrontPress = { finalFront: FollowingTurn; hand: HandSide };
type IndexSeat = boolean | 'upper-corner' | FollowingTurn['upperFrontRelay'] | FrontCornerExit | FinalFrontPress;

export function finalFrontPress(turn?: FollowingTurn): FinalFrontPress | undefined {
  if (!turn || turn.entry || !plainQuarter(turn, 'z', [2], turn.dir)) return;
  return { finalFront: turn, hand: turn.dir > 0 ? 'R' : 'L' };
}

export function frontCornerExit(front?: FollowingTurn, wrist?: FollowingTurn): FrontCornerExit | undefined {
  if (!front || !wrist?.prepareUpperCorner || !plainQuarter(front, 'z', [1, 2], front.dir)) return;
  const hand = front.dir > 0 ? 'R' : 'L';
  if (plainQuarter(wrist, 'x', [hand === 'R' ? 2 : 0], 1)) return { front, wrist, hand };
}

function upperFrontPair(first: FollowingTurn, second?: FollowingTurn) {
  if (!second || first.dir !== second.dir) return false;
  const upper = first.axis === 'y' ? first : second;
  const front = upper === first ? second : first;
  return plainQuarter(front, 'z', [2], upper.dir) && upper.axis === 'y' && sameLayers(upper.layers, [2])
    && upper.quarters === 1 && upper.annotation?.finger === 'middle' && !upper.annotation.contact
    && !upper.push && !upper.pin && !upper.explicitPath;
}

function isBackWideRelay(order: number, axis: Axis, layers: readonly number[], g: HandGesture) {
  return order === 4 && axis === 'z' && layers.length === 2 && layers.includes(0)
    && g.kind === 'flick' && g.style === 'backHook' && g.finger === 'index' && g.finger2 === 'middle';
}

function isPocketLowerRelay(order: number, axis: Axis, cls: LayerClass, gesture: HandGesture, support: GripName | null) {
  return order === 2 && axis === 'y' && cls === 'low' && gesture.kind === 'flick'
    && gesture.finger2 === 'ring' && (support === 'halfDown' || support === 'half');
}

function isFourWide(order: number, layers: readonly number[]): boolean {
  return order === 4 && layers.length === 2 && (layers.includes(0) || layers.includes(3));
}

/** Resolve physical depths before selecting an existing hand stroke. A half
 * cube has the same cut plane as the pocket cube. Its two physical layers
 * must remain separate for contact, hint consumption and turn completion. */
export function gestureForLayers(axis: Axis, layers: number[], dir: 1 | -1,
  grips: HandGripNames, hint: TwistHint | undefined, order: number): HandGesture {
  const cls = classifyLayers(layers, order);
  if (hint?.homeStroke) return hint.homeStroke.gesture;
  if (order === 4 && cls === 'mid' && axis === 'x') {
    const hand = layers.length === 1 && layers[0] === 2 ? 'R' : 'L';
    const double = hint?.quarters === 2;
    if (double && sameLayers(layers, [1, 2])) return middleHalfStroke();
    return { kind: 'flick', hand, finger: 'ring', finger2: double ? 'pinky' : undefined,
      style: dir < 0 ? 'middleSliceNail' : 'middleSlicePad' };
  }
  if (order === 4 && cls === 'mid' && axis === 'y') {
    const upper = layers.includes(2);
    const hand = dir > 0 ? 'R' : 'L';
    return { kind: 'flick', hand, finger: upper ? 'index' : 'ring',
      finger2: hint?.quarters === 2 ? (upper ? 'middle' : 'pinky') : undefined,
      style: upper && hint?.quarters !== 2 && grips[hand] === 'home' ? 'indexHook' : 'hook' };
  }
  const half = isFourWide(order, layers);
  return classifyHandGesture(axis, cls, dir, grips, hint, (half && !hint?.push) || layers.length === 1, half ? 2 : order);
}

/** 遗留指弹的幅度限制；weld 腕转必须与层角一致，不能使用此压缩。 */
function softClampAngle(a: number): number {
  const LIMIT = 1.62; // ≈93°
  const abs = Math.abs(a);
  if (abs <= LIMIT) return a;
  return Math.sign(a) * (LIMIT + (abs - LIMIT) * 0.28);
}

// Extra left middle MCP flexion at the narrower four-layer cut. The corner
// passes the pad twice as it takes over from the withdrawing index.
const FOUR_U_RELAY_MIDDLE = [
  [0, 0, 0, 0], [90, 0, 0, 0], [92, .010, 0, 0], [93, .021, 0, 0],
  [98, .016, 0, 0], [105, .009, 0, 0], [114, .004, 0, 0], [120, 0, 0, 0],
  [129, .006, 0, 0], [138, .01, 0, 0], [146, .016, 0, 0], [154, .019, 0, 0],
  [158, .016, 0, 0], [165, 0, 0, 0], [175, -.003, 0, 0], [180, 0, 0, 0],
] as const;

// The middle pad seats at the back corner as the lead index finishes its
// quarter. Joint offsets follow that physical sticker through unloading.
const FOUR_U_RELAY_PAD = [
  [64, 0, 0, 0, 0, 0],
  [87, -.027, -.001, .021, .012, .065],
  [92, -.021, -.020, -.032, -.025, .219],
  [98, -.030, .030, -.026, .022, .289],
  [103, -.039, -.044, .018, -.029, .224],
  [108, -.038, -.130, 0, -.122, .239],
  [113, -.042, -.076, .018, -.066, .211],
  [118, -.042, -.022, .023, -.026, .158],
  [122.5, -.042, .014, .023, 0, .121],
  [131, -.042, -.002, -.012, .005, .144],
  [139, -.042, -.019, -.002, .033, .160],
  [146, -.034, -.020, -.082, .049, .178],
  [164, 0, 0, 0, 0, 0],
] as const;

// The right middle meets the exposed back sticker as the first quarter
// seats. Follow the narrower corner until the authored nail release.
const FOUR_RIGHT_UPPER_PAD = [
  [65, 0, 0, 0, 0, 0],
  [89, -.06, .06, .10, .04, .03],
  [98, -.03, .07, .03, -.04, .04],
  [105, .06, .05, -.02, -.08, .04],
  [111, .12, .07, -.01, -.11, .05],
  [118, .15, .12, -.04, -.05, .07],
  [123, .13, .07, -.04, -.03, .07],
  [130, .012, .015, -.03, -.02, .025],
  [145, -.004, .004, -.02, -.035, 0],
  [163, 0, 0, 0, 0, 0],
] as const;

const HALF_PI = Math.PI / 2;

/** 换手目标 */
export type GripName = "home" | "up" | "down" | "half" | "halfDown";

export interface LessonEntry extends Record<HandSide, GripName> {
  downFrontNail?: boolean;
  keepGrips?: boolean;
  hand: HandSide;
  supportGrips: ReadonlySet<GripName>;
}

function libraryRelayDirection(axis: Axis, left: GripName | null | undefined, right: GripName | null | undefined, written: 1 | -1): 1 | -1 {
  if (!left || !right) return written;
  const quarter = { halfDown: -2, down: -1, home: 0, up: 1, half: 2 };
  const target = axis === 'y' ? 0 : -1;
  const diff = Math.abs(quarter[left] - target) - Math.abs(quarter[right] - target);
  return diff > 0 ? 1 : diff < 0 ? -1 : written;
}

interface UpperGripLanding {
  side: HandSide;
  target: GripName;
  original: GripName;
  angle: number;
  lesson?: LessonEntry;
  style?: FlickStyle;
}

function needsLessonGrip(entry: LessonEntry, side: HandSide, grips: HandGripNames) {
  if (entry.keepGrips) return false;
  const grip = grips[side];
  if (side === 'R' && entry.downFrontNail && grip === 'down' && grips.L === 'home') return false;
  return !!grip && (side === entry.hand ? grip !== entry[side] : !entry.supportGrips.has(grip));
}

/**
 * 换手基座四元数:up=上手(拇指起手在 U 面,恰等于 home 被 R/L' 提交后的腕姿),
 * down=下手(D 面)。两手同为绕 x 轴 ±90°(绕 x 的旋转在 x=0 镜像下不变,左右共用)。
 */
export function gripQuat(name: GripName): THREE.Quaternion {
  const q = new THREE.Quaternion();
  if (name === "up") q.setFromAxisAngle(AXIS_VEC.x, HALF_PI);
  else if (name === "down") q.setFromAxisAngle(AXIS_VEC.x, -HALF_PI);
  // ↑↑ uses the settled home + R2 / L′2 orientation (both rotate about -x).
  else if (name === "half") q.setFromAxisAngle(AXIS_VEC.x, Math.PI);
  else if (name === "halfDown") q.setFromAxisAngle(AXIS_VEC.x, -Math.PI);
  return q;
}

export function settledGripName(q: THREE.Quaternion, wristAngle: number): GripName | null {
  if (q.angleTo(GRIP_Q_HOME) < .01) return 'home';
  if (q.angleTo(GRIP_Q_UP) < .01) return 'up';
  if (q.angleTo(GRIP_Q_DOWN) < .01) return 'down';
  if (q.angleTo(GRIP_Q_HALF) < .01) return wristAngle < 0 ? 'halfDown' : 'half';
  return null;
}

// A quaternion loses the signed wrist winding at 180°. Keep the angle as well.
function wrapWristAngle(angle: number): number {
  const a = angle % (2 * Math.PI);
  return Math.abs(a) < 1e-8 || Math.abs(Math.abs(a) - 2 * Math.PI) < 1e-8 ? 0 : a;
}
function wristAngleOf(q: THREE.Quaternion): number {
  return wrapWristAngle(2 * Math.atan2(-q.x, q.w));
}
// Unit-height clearance arc biased toward the start of withdrawal. Both
// endpoints have zero lift, so committing a turn preserves its contact pose.
function releaseLift(remaining: number, power: number): number {
  const peak = power / (power + 1);
  return (1 - remaining) / (1 - peak) * (remaining / peak) ** power;
}
function atHalfTurn(angle: number): boolean { return Math.abs(Math.abs(wrapWristAngle(angle)) - Math.PI) < 1e-6; }
function gripWristAngle(name: GripName): number { return wristAngleOf(gripQuat(name)); }

// From either quarter grip a half turn through home lands at the opposite
// quarter grip. The other arc would wind the same wrist out to 270 degrees.
function outerWristHalfDirection(angle: number): 1 | -1 | undefined {
  if (Math.abs(Math.abs(angle) - HALF_PI) < .01) return angle > 0 ? -1 : 1;
}
/** Preserve quarter-turn grips; let the elbow participate in the second quarter.
 * Use the displayed hand rotation for this weight, not signed winding: switching
 * ↑↑ ↔ ↓↓ keeps the palm at 180° while the forearm changes its inward/outward aim. */
function halfGripWeight(angle: number): number {
  const t = Math.max(0, Math.min(1, (angle - HALF_PI) / HALF_PI));
  return t * t * (3 - 2 * t);
}

// Layer strokes are calibrated for these palm orientations. A carried yaw
// can be held indefinitely or composed with another whole turn. Only a
// subsequent layer stroke needs a calibrated seat.
function layerSeatAfterYaw(grip: THREE.Quaternion, winding: number): GripName | undefined {
  if (settledGripName(grip, winding)) return;
  return settledGripName(new THREE.Quaternion().setFromAxisAngle(AXIS_VEC.x, winding), winding) ?? 'home';
}

export type GripSimStep =
  | { grip: GripName; side?: HandSide } // side 缺省 = 双手(FINGERTRICKS §2:紧贴=R / 空格=L)
  | { axis: Axis; layers: number[]; quarters: number; writtenArc?: boolean };

/**
 * 静态推演一串(转动 / 换手记号)后的两手握姿基座 — 跳步 / 拖进度条用,
 * 结果与逐步 live 播放的 weld 烘入一致(flick 不改握,weld 按层转烘入)。
 */
export function simulateGrips(steps: GripSimStep[], order: number, initial?: { R: THREE.Quaternion; L: THREE.Quaternion; wristAngles: Record<HandSide, number> }) {
  const wristAngles = initial ? { ...initial.wristAngles } : { R: 0, L: 0 };
  const grips = { R: initial?.R.clone() ?? new THREE.Quaternion(), L: initial?.L.clone() ?? new THREE.Quaternion() };
  const q = new THREE.Quaternion();
  for (const s of steps) {
    if ("grip" in s) {
      for (const side of s.side ? [s.side] : (["R", "L"] as const)) {
        grips[side].copy(gripQuat(s.grip));
        wristAngles[side] = gripWristAngle(s.grip);
      }
      continue;
    }
    if (s.quarters === 0 || s.layers.length === 0) continue;
    const cls = classifyLayers(s.layers, order);
    // A rotation exchanges contacts during the turn and returns to the
    // original grips. Explicit landing marks are applied by the next step.
    if (cls === 'whole') continue;
    for (const side of ['L', 'R'] as const) {
      const seat = layerSeatAfterYaw(grips[side], wristAngles[side]);
      if (seat) grips[side].copy(gripQuat(seat));
    }
    if (s.axis !== "x") continue; // 只有 x 轴单层 weld 烘入(y/z 无 weld 手势)
    const g = gestureForLayers(s.axis, s.layers, s.quarters > 0 ? 1 : -1, { R: null, L: null }, undefined, order);
    if (g.kind !== "weld") continue;
    for (const h of g.hands) {
      const direction = !s.writtenArc && s.layers.length === 1 && Math.abs(s.quarters) === 2
        ? outerWristHalfDirection(wristAngles[h]) : undefined;
      const angle = (direction ? 2 * direction : s.quarters) * HALF_PI;
      q.setFromAxisAngle(AXIS_VEC[s.axis], angle);
      grips[h].premultiply(q);
      wristAngles[h] = wrapWristAngle(wristAngles[h] + angle);
    }
  }
  return { ...grips, wristAngles };
}

// Half-palm IK shares one search window. Each finger's own stops are
// enforced on the authored motion and again when finalizing the pose.
const FINGER_HINGES = {
  middleMin: fingerMotion.index.middleMin,
  middleMax: Math.max(...Object.values(fingerMotion).map(f => f.middleMax)),
  distalMax: Math.max(...Object.values(fingerMotion).map(f => f.distalMax)),
};
const THUMB_HINGES = fingerMotion.thumb;
const FADE_MS = 240;
// Reach the sticker once, then lift the pad slightly between the two taps.
const REFERENCE_THUMB_TAP = [[0, 0], [170, 1], [190, 1], [280, .84], [370, 1], [390, 1], [550, 0]] as const;
const RECOVER_MS = 300;
// At this point in the upper-grip U release the index has cleared the
// following front sweep and is still extended for reuse.
const UPPER_INDEX_PARK_DECAY = .5;
// Past nail release, before the ordinary U′ hook rolls back to the back face.
const LEFT_UPPER_STANDBY_DEGREES = 82;

const IDLE_KEEPALIVE_MS = 6000;
/** 手势判向的最小角度 — angle 起步为 0,超过此值才提交方向。 */
const COMMIT_ANGLE = 0.02;

/**
 * 「食指越顶」(style:"topPush",主动手 home 握的 F 族)动作参数:手根不动,
 * 食指先沿 B 面竖直抬升(splay,越过 U 面 + 间隙),再大幅前卷 MCP(c1)+
 * 拉直中末节,指链从魔方上方横越 U 面,指尖落到 UFR/UFL 角块 U 面贴纸上方。
 * 用户规格:F 转动开始**之前**指尖就要到位 —— 伸指(reach)是时间驱动的前置
 * 动画(REACH_MS,prepareTwist 启动,播放循环闸步等 isReachPreparing),
 * 转动期间只有下压(press)随层角;拖拽/键盘没有前置窗口,beginGesture 补
 * 触发与层角并发。抬升先行、前卷后动(liftIn < sweepStart 语义):指尖起点
 * 就骑在 B 面上棱沿,先卷会立刻犁进 U 面。回程(reachTarget=0)同一参数化
 * 倒放,先收卷再落指,路径对称安全。数值浏览器内标定 + 穿模 oracle 验证。
 */
const TOP_PUSH = {
  liftIn: 0.12,   // 先抬离后上棱,再前卷
  sweepStart: 0.2,
  c1: 0.66,       // MCP 前卷幅度(rad;过大越过贴纸冲到角外缘,坐标下降定档)
  c2: 0.18,       // 中节加弯(用户规格:按压时弯曲要明显,别伸直戳)
  c3: 0.15,       // 末节加弯
  lift: 0.54,     // 抬升量(splay rad;弯曲平面前斜,前卷伴随下沉,~207U/rad 补偿)
  backOff: 0.16,  // reach 早段微伸(c1 −,sin 包络):抬升弧面稍向内斜,不退
                  // 一点指腹会蹭进 B 面上沿(oracle 实测 2.65U)
  // —— 转动物理跟随(用户硬规格:F 转动时**只有食指动**,手根/其余手指/
  // 另一只手一律静止;且四分转**全程**指尖贴住初始 UFR 角块)—— 接触点绕
  // z 走弧,弧长全部由食指四关节的 TOP_PUSH_FOLLOW 曲线补(见下),指尖钉在
  // 角块贴纸上、贴纸在指腹下滑转;不动腕 weld、不做 dodge(driveGesture 里
  // topPush 整段跳过外让 —— 静止手安全性靠 home 姿指腹接触半径 ≥136U >
  // 角柱扫掠 135.8U)。按压不是独立通道:knot0 就是按压姿(reach 一到位指腹
  // 即贴到贴纸 ~1.2U,转动开始之前已接触 —— 推动 = 先接触后运动)。转过
  // releaseAt(=90°,四分转终点)后才弹离(follow 渐出 + 额外抬升退出角柱
  // 扫掠区),只有 F2 的第二个 90° 走释放滑行。release 用未钳制层角(F2 的
  // UFL 角 ~2.27rad 扫到指位,必须按原角先弹离)。
  releaseAt: HALF_PI, // 释放起点(rad,原角):四分转全程接触
  releaseLen: 0.28, // 释放行程(~1.85rad 完全弹离;0.5 时倒退太慢,F2 第二象限
                    // 来料棱块在 θ≈1.85 追上手指,oracle 实测 pen +4.8 → 收紧)
  releaseLift: 0.45, // 释放先抬离中指,再沿固定手掌路径收回
  releaseLiftEnd: 0.2, // 释放段前 20% 完成抬指,避开静止/续转的前层
  transitLift: 0.15, // 准备/收指中段抬升,首尾为零,不改变贴纸接触姿态
  // Large home F strokes retire from their last nail pose on a free path.
  // Short, cancelled drags return along their partial approach; upper U keeps
  // its calibrated virtual release window around the stationary U5 thumb.
  retreatSplit: 1.2,
};
/** 固定手掌的食指路径：仅食指的屈曲、轴向旋转和掌骨关节参与。
 *  左右 MANO 资产与 home 姿严格镜像，因此共用作者空间曲线。
 *  旧曲线借整手腕转补可达范围，会带动未参与手指；已由 2026-11-16 规格替代。
 *  起拨 U8 / U6，全程留在同一实体贴纸，准备和释放另由 TOP_PUSH 编排。 */
const TOP_PUSH_FOLLOW = { R: UPPER_U_INDEX_FOLLOW, L: UPPER_U_INDEX_FOLLOW };
function carriedThumbWeight(winding: number, layerAngle: number): number {
  const sweep = Math.abs(Math.sin(2 * layerAngle));
  return Math.sign(winding) * THREE.MathUtils.smoothstep(sweep, 0, .55);
}

/** Uniform angular knots from the start to the end of the quarter turn. */
function followAt(arr: number[], phi: number): number {
  const t = Math.min(1, phi / HALF_PI) * (arr.length - 1);
  const i = Math.min(arr.length - 2, Math.floor(t));
  const u = t - i, start = arr[i], end = arr[i + 1];
  // A cubic B-spline joins neighbouring fitted slopes continuously. Linear
  // extrapolation beyond the end knots keeps both calibrated endpoints exact.
  const left = i > 0 ? arr[i - 1] - 2 * start + end : 0;
  const right = i + 2 < arr.length ? start - 2 * end + arr[i + 2] : 0;
  return start + (end - start) * u + ((1 - u) ** 3 * left + u ** 3 * right) / 6;
}
const REACH_MS = 200;
const FRONT_INDEX_LIFT_MS = 58;

function advanceFrontIndexReach(progress: number, elapsed: number): number {
  // The calibrated lift occupies only the first 12% of this path. Give it
  // time to clear the back edge before the normal-speed approach begins.
  const liftEnd = TOP_PUSH.liftIn;
  const time = progress <= liftEnd ? progress * FRONT_INDEX_LIFT_MS / liftEnd
    : FRONT_INDEX_LIFT_MS + (progress - liftEnd) * REACH_MS;
  const next = time + elapsed;
  return next <= FRONT_INDEX_LIFT_MS ? next * liftEnd / FRONT_INDEX_LIFT_MS
    : liftEnd + (next - FRONT_INDEX_LIFT_MS) / REACH_MS;
}
// Spread the extra approach time over the lift and the start of the sweep.
// Integrating a linearly decreasing delay gives the same speed on both
// sides of the join. Invert that clock for forward and cancelled reaches.
function advanceIndexApproach(progress: number, elapsed: number, upper: boolean): number {
  // The upper-grip index has to travel over the entire back edge. Its lift
  // would otherwise fit in just 24 ms at the ordinary linear reach rate.
  const join = .38, extraMs = upper ? 210 : 90;
  const duration = upper ? REACH_MS + extraMs : FRONT_INDEX_LIFT_MS + (1 - TOP_PUSH.liftIn) * REACH_MS;
  const sweepMs = duration - extraMs;
  const remaining = Math.max(0, 1 - progress / join);
  const time = progress * sweepMs + extraMs * (1 - remaining * remaining) + elapsed;
  if (time <= 0) return 0;
  if (time >= join * sweepMs + extraMs) return (time - extraMs) / sweepMs;
  const slope = sweepMs + 2 * extraMs / join;
  return 2 * time / (slope + Math.sqrt(slope * slope - 4 * extraMs * time / (join * join)));
}
/** topPush 释放进度(0=按压跟随,1=完全弹离);t = |未钳制层角|。 */
function topPushRelease(t: number): number {
  const x = Math.min(1, Math.max(0, (t - TOP_PUSH.releaseAt) / TOP_PUSH.releaseLen));
  return x * x * (3 - 2 * x);
}

function topPushReleaseLift(t: number, liftEnd = TOP_PUSH.releaseLiftEnd, liftStart = 0): number {
  const x = Math.min(1, Math.max(0, (t - TOP_PUSH.releaseAt - TOP_PUSH.releaseLen * liftStart)
    / (TOP_PUSH.releaseLen * (liftEnd - liftStart))));
  return x * x * (3 - 2 * x);
}
const HOME_FRONT_APPROACH_END = THREE.MathUtils.degToRad(14);

/**
 * topPush 弧位置(rad):release 段沿标定弧**倒退**(手指原路退回起始按压位,
 * 比层角快 ~3 倍)—— 禁把 follow 幅度直接 ×(1−rel) 淡出:关节角朝 hover 姿
 * 插值走的是弦线,切进魔方内部(F2 实测 pen +30)。倒退路径上手指与来料
 * 角块在同槽位相遇时,姿态恰是该槽位的标定接触姿(间隙 ≥0.4),天然安全。
 */
function topPushArcPhi(rawAbs: number): number {
  return Math.min(HALF_PI, rawAbs) * (1 - topPushRelease(rawAbs));
}

/** 贴面勾拨基础曲线(y 族勾弯 + 双中手接触样式 hook/backHook 共用)。
 *  数值 = 旧 y 勾弯内联常量抽出(视觉不变);接触带由浏览器 oracle 标定微调。 */
const HOOK = {
  c1: -0.34, // 基节伸展:指尖抬离层面(位置上退不扎层)
  c2: 0.52,  // 中节勾弯(可见的向掌心勾)
  c3: 0.42,
  drift: 0.22, // splay 横拉系数(×扫角)
  open: 1.3,   // 弯曲饱和角
};

/** 连拨次指 Q1 就位姿(FINGERTRICKS §4.1:首指扫前 90° 期间次指渐入就位,
 *  90° 处接力)。键 = 次指名,两手各一套(2026-07-09 U2' 镜像标定:共享值
 *  ×sideSign 的镜像对 L 差 ~1.4U —— 资产不对称,Q1 末 θ≈1.30 角部扫掠窗
 *  蹭中 L3 中节;splay 语义仍 ×sideSign,L 值按 L 手密扫单解)。
 *  数值浏览器标定(rig.tuning 现场调)。 */
const HOOK_PREP: Record<HandSide, Partial<Record<string, { c1: number; c2: number; c3: number; splay: number }>>> = {
  R: {
    // 2026-07-25 MANO 重解:接力位判据 = 交接点(90°)中指指腹落在**食指 home
    // 接触点**(Q1 全程 pen ≤ −0.44,交接误差 6.5U、间隙 2.62U)。
    hook_middle: { c1: -0.259, c2: 0.316, c3: 0.0913, splay: 0.48 }, // U2 次指:中指沿 B 面上探 U 层带,90° 交接处进带
    hook_ring: { c1: -0.12, c2: 0.06, c3: 0.04, splay: -0.08 },     // D2' 次指:无名指微让位再接力
    // B2' 次指:中指沿 B 面上探顶带(BUR 区,与 hook_middle 同类攀爬),
    // 90° 交接处接住 Q2 来料。数值浏览器标定(种子 = hook_middle)。
    backHook_middle: { c1: -0.265, c2: 0.309, c3: 0.1043, splay: 0.486 }, // 2026-07-25 MANO(交接误差 7.0U、间隙 3.55U)
  },
  L: {
    // U2' 次指:R 值镜像起点上 0.02rad 密网格(Q1 每 0.02 + Q2 每 1.5° 全顶点
    // + 贴角保持)重解 —— 共享值在 L 差 c3/splay 各 ~0.02rad,Q1 末角部窗
    // +1.36U → 全程 ≤ −0.02U。
    hook_middle: { c1: -0.266, c2: 0.297, c3: 0.1773, splay: 0.464 }, // 2026-07-25 MANO(交接误差 10.7U、间隙 3.41U)
    hook_ring: { c1: -0.12, c2: 0.06, c3: 0.04, splay: -0.08 },
    backHook_middle: { c1: -0.29, c2: 0.321, c3: 0.2013, splay: 0.476 }, // 2026-07-25 MANO(交接误差 10.9U、间隙 5.3U)
  },
};

/** 样式化指法跟随曲线(FINGERTRICKS §4.0「贴面」):每通道二次型
 *  v(s) = lin·s + quad·s²,s = 本指扫角/90°。键 = `${style}_${finger}` + 连拨
 *  次指后缀 "2"(U=hook_index / D'=hook_ring / D2'=hook_pinky+hook_ring2 /
 *  U2 次指=hook_middle2 / B'=backHook_index / 右下手 F=downPush_index+
 *  downPush_middle2)。两手各一套(镜像资产不对称,同
 *  topPush 先例);数值浏览器 oracle 坐标下降标定(判据:指腹对活动层 gap
 *  贴带 [0.6,2.6] + 全局 pen ≤0),改 home 姿必须重标。缺键回退各样式默认
 *  常量。splay 为本手局部值(不再 ×sideSign,两手各解各的)。三次项给「中段
 *  追面、末端归位」的弓形留自由度(二次型贴到 83° 后末端回不了家,实测)。 */
type HookFit = { c1: [number, number, number]; c2: [number, number, number]; c3: [number, number, number]; splay: [number, number, number] };
/** 2026-07-08 浏览器坐标下降解,密采样版(θ 步长 0.08/0.09 全程 + 400·pen² +
 *  接触带 hinge [0.6,2.6] + endHome 正则;粗采样曾漏掉 slab 角部窄窗口 ——
 *  方形层 45° 时角伸出 √2 半宽,扫过指节只在 ~0.1rad 窗口现形,重解后全清,
 *  唯余起始 θ≈0.05 的 −0.42U 结构残差:cubic 在 s=0 无力,home 指腹本就停在
 *  角部扫掠带内,真实播放该角度仅 1 帧)。downPush_* 与 hook_index/hook_middle2
 *  同值不是巧合:下手握 = home 绕 x 刚体转 −90°,F 层相对手的几何与 U 层完全
 *  同构(零跟随基线逐位相同,oracle 实证),关节空间解可整套移植。 */
const HOOK_FOLLOW: Record<HandSide, Record<string, HookFit>> = {
  R: {
    // hook_index 全曲线重解(2026-07-09 r3,U/U2-Q1「贴面扫到角 M」):12 参数
    // 节点参数化(每通道 v(1/3)/v(2/3)/v(1),中段塑形与端点解耦)坐标下降,
    // cost = 全顶点穿透罚 400·pen²(θ 每 1.5° + 末端着陆窗 0.5° + 提交点本尊,
    // 漏采样提交点会被 solver 牺牲,踩过)+ 贴面带 hinge + M-touch 端点。
    // 端点禁硬钉 3D 点:r1 的 (109,66,66) 钉点姿本身肉侵入 12.6U(distal 下缘
    // 肉卷进角块内),物理不可行 —— 改「pad 肉垫贴 RUF 角块 M 贴纸」接触目标
    // (x−96 ∈ [0.2,1.4] 于贴纸足迹 y,z∈[36,92])+ tip 骨 y/z 松钉贴纸中带。
    // 解:全程 pen ≤ 0(冻结 1.5° 细扫),提交姿 pad 贴 M 间隙 1.31U,
    // tip (116.5,63.3,67.5)。中段路径 = 骑着转动层凸轮面走 R 面外侧走廊。
    // 2026-07-25 MANO 重解(r28,§5 fit 分家):generic 标定在 MANO 上中段深插
    // 8.7U(手大 18% + r19~r27 手根重解);同法 12 参重解后 1.5° 细扫全程 pen ≤
    // −0.3,提交 pad 贴 M 间隙 1.86U,tip (102.5,68.9,49.8)。
    hook_index: { c1: [-0.0912, -0.8325, 1.3735], c2: [-0.6412, 4.455, -3.6084], c3: [2.7574, -6.8926, 4.1401], splay: [-0.8352, 0.9532, -0.4458] },
    // 2026-07-25 MANO 重解(r28,D 族无名指贴面 —— D 层无 M-touch 端点,判据 =
    // 全程 pen ≤0 + 接触点跟随 + 落地窗):generic 值在 MANO 上 D 转程 2.1U;
    // 重解后全程 pen ≤ −0.12,落地 gap 2.79U,tip (106.5, −90.4, 4.6)。
    hook_ring: { c1: [-2.1265, 7.843, -5.3155], c2: [4.8607, -11.4791, 6.7293], c3: [-0.4212, 4.3163, -4.7489], splay: [0.775, -2.1113, 1.3206] },
    // hook_middle2 全曲线重解(2026-07-09 r3,U2 规格「第二个 U 做完 R3 紧贴
    // 角 M」):方法同 hook_index(全顶点罚 + M-touch 端点;r2 的「骨端扩壳箱
    // 余量 10U」低估肉厚,全顶点复测 Q2 末穿 23.6U / 提交姿穿 18.8U)。解:
    // Q2 全程 pen ≤ +0.06U 瞬态,提交姿 pad 贴 M 间隙 1.38U,tip (118.4,61.7,79.7)。
    // 2026-07-25 MANO 重解(r28):generic 值在 MANO 上不穿模但**姿态失控** ——
    // 180° 提交姿指尖甩到 x=242(离方块 2.5 个身位,pad 离层 109.8U),观感上
    // 根本没在拨。重解后提交 tip (116, 61.7, 28.7)、pad 离层 13.3U、Q2 全程
    // pen ≤ +0.03 瞬态。**贴块端点(M-touch)在 MANO 上够不到**:两手各独立解
    // 都停在 13~15U 外(同 U'p climb 的可达域墙,手大 18%);现按「不穿模 +
    // 姿态贴近层面 + 最小离面」收敛,贴块欠账记 §6。
    hook_middle2: { c1: [0.3929, 1.5998, -1.0915], c2: [1.5761, -5.2652, 3.1394], c3: [-2.0157, 4.673, -2.7895], splay: [-2.2498, 5.6879, -3.2778] },
    hook_pinky: { c1: [0.2484, -0.21, 0.0182], c2: [0.7997, -0.5291, -0.0955], c3: [-0.2046, 0.2746, -0.155], splay: [-0.1375, 0.008, 0.1] },
    hook_ring2: { c1: [0.041, -0.382, 0.5732], c2: [1.7475, -1.4909, 0.3643], c3: [0.8482, -0.6875, -0.4179], splay: [-0.34, 0.37, 0.1144] },
    // 2026-07-25 MANO 重解(r28):generic 值在 MANO 上 B' 全程 11.4U;重解加
    // 「接触点跟随」项(pad 接触点 = home 接触点绕层轴转 θ —— 只罚穿模的话
    // 「手指不动」也满足贴面,层从指下滑过 = 没在拨)。冻结细扫全程 pen ≤ −0.02,
    // 提交 pad gap 3.28U,tip (98.1,−65.8,−99.5)。
    backHook_index: { c1: [0.45, -2.3475, 1.8915], c2: [-0.725, 2.88, -2.1643], c3: [1.1092, 0.2008, -0.7447], splay: [0.5413, 1.3163, -1.2689] },
    // B2' 次指 Q2 跟随(2026-07-10 连拨标定):prep 攀到 B 面顶带后,沿右侧
    // 弧下潜接住来料(与 backHook_index 的 Q1 弧同族)。节点参数化 12 参
    // 坐标下降(全顶点罚每 0.026rad + 贴面带 + 落地窗 ≥1.1U 软目标):Q2
    // 全程 pen ≤ −0.17(走廊窄段 0.17~0.26U 余量),提交 pad gap 0.83U,
    // tip (109.5, 26.9, −119.6)。
    // 2026-07-25 MANO 重解(r28,同族方法 + 接触点跟随项):generic 值在 MANO 上
    // B2' Q2 中指 10.7U;重解后 Q2 全程 pen ≤ −0.13(唯 θ≈2.02 一帧 +0.07 瞬态),
    // 落地 gap 3.75U,tip (99, −81.6, −101.5)。
    backHook_middle2: { c1: [-0.9042, 2.0988, -1.1507], c2: [0.5917, -1.1164, 0.6754], c3: [0.6924, 0.4707, -1.1227], splay: [-2.0661, 7.5483, -4.7335] },
    // 2026-07-25 MANO 重解(r28,§4.3 左中右下 F):generic 值在 MANO 上 Q1 中段
    // 把食指压进 F 层 6.7U(真实播放 r3 基准里唯一剩下的坏帧族,37 帧);
    // 重解后全程 pen ≤ +0.08 瞬态,落地 gap 2.38U,tip (102.5, −42.9, 45.6)。
    // 注:generic 时代「downPush_* 与 hook_* 同值」(下手握 = home 绕 x 转 −90°
    // 的同构)在 MANO 上不再成立 —— 融合前臂/腕缝让 down 握不是纯刚体转。
    downPush_index: { c1: [0.22, -1.755, 1.965], c2: [-0.44, 3.915, -3.195], c3: [1.7261, -2.3251, 0.3146], splay: [0.2773, -2.3768, 1.8795] },
    // 2026-07-25 MANO 重解(r28,F2 连拨次指):Q2 全程 pen ≤ +0.03 瞬态,
    // 落地 gap 2.85U,tip (104.7, −30.3, 45)。
    downPush_middle2: { c1: [-0.78, 6.2775, -4.4715], c2: [3.554, -10.6715, 6.4863], c3: [-1.2216, 0.7531, 0.3106], splay: [-2.066, 4.9225, -2.6075] },
  },
  L: {
    // hook_index 全曲线重解(2026-07-09 U2' 镜像标定,方法同 R 侧 r3:节点
    // 参数化 12 参 + 每 1.5° 全顶点罚 + M-touch 镜像端点 —— U'/U2'-Q1 做完
    // L2 贴 UFL 角块 L 面贴纸,x+96 ∈ [0.2,1.4] 于 y,z∈[36,92];起点 = R 侧
    // r3 fit 镜像)。解:冻结细扫全程 pen ≤ 0,提交姿 pad 贴镜像角 M 间隙
    // 1.56U,tip (−118.8, 69.9, 55.6)。顺带解决 §6「U' 终点贴块未标定」。
    // 2026-07-25 MANO 重解(r28,同 R 侧方法与判据):generic 值在 MANO 上 12.7U;
    // 重解后 1.5° 细扫全程 pen ≤ −0.3,提交 pad 贴镜像角 2.61U,tip (−102,68,42.1)。
    hook_index: { c1: [-0.0337, -0.9, 1.3285], c2: [-1.5762, 6.6825, -4.8459], c3: [3.7249, -8.2426, 3.9376], splay: [1.4952, -3.0457, 1.8633] },
    // 2026-07-25 MANO 重解(r28,R 侧 hook_ring 的镜像判据):generic 值在 MANO 上
    // D' 转程 1.5U;重解后全程 pen ≤ −0.14,落地 gap 2.96U,tip (−106.6, −92.8, −8.4)。
    hook_ring: { c1: [-3.5515, 12.8316, -9.0006], c2: [5.5307, -15.2744, 9.9768], c3: [1.7295, -1.6268, -0.4497], splay: [1.3275, -2.2553, 0.9356] },
    // hook_middle2 镜像标定(2026-07-09,U2' 次指 L3 的 Q2 走廊,方法同 R 侧
    // r3:节点参数化 12 参重解 + 每 1.5° 全顶点罚 + M-touch 镜像端点 —— U2'
    // 终点 = 角 M 的 x 镜像贴纸,即 UFL 角块 L 面贴纸,x+96 ∈ [0.2,1.4] 于
    // y,z∈[36,92];起点 = R 值 c 通道同 / splay 反号)。解:Q2 全程 pen ≤
    // +0.02U 瞬态,提交姿 pad 贴镜像角 M 间隙 1.16U,tip (−118.6, 61.8, 82.2)
    // (端点带下限提到 1.1U 重精修 —— 首解 0.52U 太贴,回撤攻窗 kFit=1 保持
    // 提交姿 + 凸包渐升会瞬时压进贴纸,同 R 侧 1.38U 余量的经验)。
    // 2026-07-25 MANO 重解(r28,同 R 侧:generic 值提交姿指尖甩到 x=−241.9、
    // pad 离层 109.9U)。重解后提交 tip (−117.4, 60.6, 28.3)、pad 离层 14.5U、
    // Q2 全程 pen ≤ +0.06 瞬态;M-touch 贴块端点同样够不到(§6)。
    hook_middle2: { c1: [1.2166, -0.1327, -0.2028], c2: [-0.2202, -2.5877, 2.3631], c3: [3.1205, -4.9907, 1.5755], splay: [0.7223, -2.4254, 1.5678] },
    // D2 连拨镜像标定(2026-07-10,方法同 U2' L 侧:起点 = R 值 c 通道同 /
    // splay 反号,节点参数化 12 参 + 每 1.5° 全顶点罚 + 锚种子正则重解;贴面
    // 契约 —— D 族无 M-touch 端点,gap 走廊照抄 R 侧轮廓)。资产不对称只出
    // ~0.2U 量级(≪ U2' 的 1.4U):hook_pinky 仅端点节点 v(1) 抬 +0.02rad
    // (清 Q2 冻结保持段 +0.16U → 全程 ≤ −0.51U,首指做完停位必须在后续角柱
    // 扫掠环带外 —— D2' 首指无 HOOK_EXIT 同款退场,靠端姿本身出带,镜像同);
    // hook_ring2 仅 c2 前段节点 v(1/3) −0.06rad(清 Q2 走廊 +0.07U 瞬态)。
    // 解:Q1 pinky pen ≤ −0.76 / Q2 ring pen 全负、贴面收尾 gap 0.42U。
    hook_pinky: { c1: [0.2684, -0.3, 0.1082], c2: [0.7997, -0.5291, -0.0955], c3: [-0.2046, 0.2746, -0.155], splay: [0.1375, -0.008, -0.1] },
    hook_ring2: { c1: [0.041, -0.382, 0.5732], c2: [1.2075, -0.1409, -0.4457], c3: [0.8482, -0.6875, -0.4179], splay: [0.34, -0.37, -0.1144] },
    // backHook_index 端节点微调(2026-07-10 B2 连拨标定):L 侧 Q1 末端姿顶点
    // 在 90° 边界恰贴来料角柱(1.5° 后 +0.85U,BACK_EXIT ramp 物理来不及)——
    // 同 D2 pinky 方案,端节点 v(1) 微调 [−0.06, +0.06, −0.188, +0.2] 把停位
    // 挪出早窗(v(1/3)/v(2/3) 不动,Q1 走廊不变),90° pad gap 1.81U、
    // tip90 (−106.1, 76.5, −110)。单拨 B 提交姿同此(共享 fit)。
    // 2026-07-25 MANO 重解(r28,同 R 侧方法):generic 值在 MANO 上 B 全程 7.1U;
    // 重解后冻结细扫全程 pen ≤ −0.11,提交 pad gap 4.84U,tip (−99.9,−33.5,−100.8)。
    backHook_index: { c1: [-0.15, 0.6525, -0.6975], c2: [0.605, -1.7143, 1.4204], c3: [-2.661, 6.7334, -3.6959], splay: [-0.4608, -0.0231, -0.063] },
    // B2 次指 Q2 跟随(2026-07-10 连拨标定,B2' 的 x 镜像;方法同 R 侧)。解:
    // Q2 全程 pen ≤ +0.05U 冻结瞬态(走廊 θ≈2.14-2.22 蹭零),提交 pad gap
    // 1.02U,tip (−99.2, 66.5, −117.8)。
    // 2026-07-25 MANO 重解(r28,同族方法 + 接触点跟随项):generic 值在 MANO 上
    // B2 Q2 中指 12.7U;重解后 Q2 全程 pen ≤ −0.18,落地 gap 1.64U,
    // tip (−103, −103.4, −90.3)。
    backHook_middle2: { c1: [0.4854, -2.0039, 1.6884], c2: [-0.2201, 3.1684, -2.9673], c3: [2.4979, -7.083, 4.6885], splay: [-0.2279, -1.746, 1.1201] },
  },
};
const fitAt = (f: HookFit, ch: keyof HookFit, s: number): number => ((f[ch][2] * s + f[ch][1]) * s + f[ch][0]) * s;

/** D2' 首指小指前置伸指(prepareTwist 时间驱动 reach):小指 home 收拢悬空,
 *  先伸至 D 层 BDR 接触位再起转(连拨第一击也要贴面)。数值浏览器标定。 */
const PINKY_REACH = { c1: -0.26, c2: 0.19, c3: 0, splay: 0.02 };

/** FTN 贴块钉指就位姿(§7 `@pin`,首例 `R[R2:@C]`):weld 前 R2 指尖前置到
 *  C 贴纸(UFR 的 U 面,x,z∈[32,96] 于 y=96),weld 段随手刚体转(钉的块就在
 *  转动层,零相对运动),提交后收指(时间驱动同 reachT)。就位姿浏览器标定,
 *  判据:全顶点 pen≤0 + pad 贴 C 贴纸间隙 §4.0 贴块带;表里没值的 (hand,
 *  finger) = 未编排,prepareTwist 直接忽略 pin。 */
const WELD_PIN: Record<HandSide, Partial<Record<FingerName, { c1: number; c2: number; c3: number; splay: number }>>> = {
  // 2026-07-10 标定(Node 蒙皮探针 SOLVE=PIN,home = 四指水平下沉版):基元
  // = 继续卷拢折过 U-B 顶棱 + splay 上倾(「松开伸直」方向反,C 在前上方,
  // 旧占位 c1 −0.62 就是这么飘的)。就位:pad gap 1.48@C(84.4,43.4)、全顶点
  // pen −0.27、全手肉 x≥32(weld 绕 x 转,x 不变 ⇒ 就位安全即全程安全)。
  R: { index: { c1: 0.59, c2: 0.3625, c3: 0.195, splay: -0.2532 } },
  L: {},
};
/** 钉指转移凸包(sin(π·t) 包络):就位/收指途中抬离,直插会蹭 U 后棱(同
 *  UP_PUSH.transit 的坑)。2026-07-10 与就位姿联合解:路径逐 t 细扫 pen ≤−0.84。 */
const WELD_PIN_TRANSIT = { c1: -0.1125, c2: -0.1781, c3: 0, splay: -0.145 };
/** @pin 期间中指同步收避:home(四指水平)中指尖 x=27.6 已入 M 列 x 域且
 *  yz 半径 121.9 < 角柱 135.8 —— R weld 整手刚体转会扫穿静止 M 列。pin 就位
 *  同步退卷让出(收避后全手肉 x≥32,绕 x 的 weld 天然安全);随 pinReachT
 *  同节奏进退。 */
const WELD_PIN_MID_TUCK = -0.2;

/** B 族接触背钩的静止指避让:home 指列(中指/无名指)贴着 B 面 2.7U 停靠,而
 *  backHook 转的就是 B 层 —— 层角 45° 附近方形角部伸出至 √2 半宽(比面多 ~40U),
 *  会扫中静止指腹(oracle 密采样 2026-07-08 现形,粗采样一直漏)。弹指手无 dodge
 *  (styled 弃 dodge 保接触),给静止的中/无名指走这条快升姿态通道抬离扫掠区。 */
const BACK_EVADE: Record<HandSide, { c1: number; c2: number; c3: number; splay: number }> = {
  R: { c1: -0.028, c2: 0, c3: 0, splay: 0 }, // 微伸即可(0.03rad×指长≈2U);reg 压最小干预
  L: { c1: -0.0246, c2: 0, c3: 0, splay: 0 },
};

/** U 族(y.high)静止手食指单指避让(2026-07-09 用户规格「手作为整体在任何
 *  时候不要远离魔方,单个手指可以」,替代旧 DODGE_MAG.y.high=16 整手平移):
 *  home 静止手食指尖贴 B 面上部(L 手 BUL / R 手 BUR),正处 U 层扫掠带,
 *  U/U'/U2/U'p 期间沿 B 面外法线(−z)微伸离面一小段,层角回落后归位。
 *  时序同 dodge:目标 = min(1,|层角|/0.09) 即时跟升,drop 后 RECOVER_MS
 *  回落(HandState.indexEvade,tick 推进)。数值浏览器截图标定,判据:
 *  U 层角块扫掠(角柱 135.8U)不碰静止食指。 */
const HOOK_INDEX_EVADE: Record<HandSide, { c1: number; c2: number; c3: number; splay: number }> = {
  R: { c1: -0.07, c2: -0.04, c3: 0, splay: 0 },
  L: { c1: -0.07, c2: -0.04, c3: 0, splay: 0 },
};

/** D 族(y.low)静止手无名指沿 B 面外法线微伸离面。
 *  2026-11-16:双手拇指固定，取消旧拇指甩出，home 保持 L:F3 / R:F5。
 *  时序同 HOOK_INDEX_EVADE，drop 后 RECOVER_MS 回落。 */
const LOW_EVADE: Record<HandSide, { ring: { c1: number; c2: number; c3: number; splay: number } }> = {
  R: { ring: { c1: -0.05, c2: -0.03, c3: 0, splay: 0 } },
  L: { ring: { c1: -0.05, c2: -0.03, c3: 0, splay: 0 } },
};

/** E 族(y.mid)双手单指避让(2026-07-09 总原则迁移,替代旧
 *  DODGE_MAG.y.mid=62 整手平移):E 层带(y∈[−32,32])扫掠会犁**两只手**的
 *  贴面指 —— 受害不分弹指手(dodge=0 裸基线,全顶点冻结扫,双向 + 180°):
 *  ① 双手拇指末节肉(贴 F 面,y≈−20、径向 ~119U < 角柱 135.8U)被犁
 *  9.2~11.3U(弹指侧 θ≈0.1-0.64 / 静止侧 θ≈0.98-1.42,窗口首尾相接);
 *  ② 双手中指末节肉(骑 BR/BL 棱中部 y≈0)被犁 6.0~7.5U(θ 窗口与拇指
 *  互补);③ 弹指手无名指自身的 legacy 勾弯扫掠(标定于旧整手 dodge=62 之下)
 *  中段/回撤探进 E 带 4.3~4.8U。避让方向全为贴面外法线:拇指绕根节甩出
 *  F 面(+z,沿用旧 D 拇指避让参数；D 本身现已取消避让);中指/无名指沿
 *  B 面外法线(−z)基节伸展离面。旧注释「E 犁拇指整块肉,关节动作无解」
 *  实测不成立 —— 主犯全是末节单指肉,甩出/离面即清。时序同
 *  HOOK_INDEX_EVADE:目标 = min(1,|层角|/0.09) 即时跟升,drop 后
 *  RECOVER_MS 回落(HandState.midEvade,tick 推进;driveGesture 写**两手**
 *  目标)。splay 两手镜像符号已烘入表内,applyHand 不 ×sideSign。
 *  标定实测(E' 冻结 0.8):拇指尖 Δ≈(±16,−30,+33)U 径向 138→174U
 *  (沿用旧 D 拇指避让数值);中指尖
 *  Δ≈(±4,+4,−16)U 主向 −z;弹指无名指尖 Δ≈(+4,+2,−16)U。避让后全顶点
 *  冻结扫余量:中指 ≥4.4U、拇指 >6U、弹指无名指 ≥4.9U(0.94° 细扫全程
 *  零穿模,decay 0);真实播放 E/E'/E2/E2' 及混序全零。 */
const MID_EVADE: Record<HandSide, { thumb: { c1: number; c2: number; c3: number; splay: number }; middle: { c1: number; c2: number; c3: number; splay: number }; ring: { c1: number; c2: number; c3: number; splay: number } }> = {
  R: {
    thumb: { c1: 0, c2: -0.08, c3: 0, splay: -0.2 },
    middle: { c1: -0.06, c2: -0.03, c3: 0, splay: 0 },
    ring: { c1: -0.06, c2: -0.04, c3: 0, splay: 0 },
  },
  L: {
    thumb: { c1: 0, c2: -0.08, c3: 0, splay: 0.2 },
    middle: { c1: -0.06, c2: -0.03, c3: 0, splay: 0 },
    ring: { c1: -0.06, c2: -0.04, c3: 0, splay: 0 },
  },
};

/** B 族(z.low)静止手单指避让(2026-07-09 总原则迁移,替代旧
 *  DODGE_MAG.z.low=40 整手平移;与 BACK_EVADE 分工:那是**弹指手本侧**静止
 *  中/无名指,这里是**另一只手**):home 静止手贴 B 面的指列处 B 层扫掠带
 *  (z∈[−96,−32],角柱 135.8U),dodge=0 裸基线(2026-07-09 全顶点冻结扫,
 *  双向 + 180°)实测只两指被蹭:① 食指末节尖肉(BUL/BUR 角,z≈−95)被
 *  0.7~1.4U@θ≈1.33-1.42;② 中指中节侧肉(骑 BL/BR 棱,径向 ~132U)被
 *  2.3U@θ≈0.83(仅 B' 的静止 L 手;B 的静止 R 手中指实测未中,~2U 资产
 *  不对称 + 扫向相位所致,两手同表保镜像统一)。无名指/拇指/掌体全程干净
 *  (旧注释「B 族犁中节侧肉,必须让 40U」严重高估)。避让方向 = B 面外法线
 *  (−z)基节伸展离面:食指 = HOOK_INDEX_EVADE 同款数值(同一根手指同一个
 *  动作,U/B 两族视觉统一);中指 = MID_EVADE.middle 同款(E/B 统一)。时序
 *  同 HOOK_INDEX_EVADE:目标 = min(1,|层角|/0.09) 即时跟升,drop 后
 *  RECOVER_MS 回落(HandState.bEvade,tick 推进;driveGesture 只写另一手)。 */
const B_EVADE: Record<HandSide, { index: { c1: number; c2: number; c3: number; splay: number }; middle: { c1: number; c2: number; c3: number; splay: number } }> = {
  R: { index: { c1: -0.07, c2: -0.04, c3: 0, splay: 0 }, middle: { c1: -0.06, c2: -0.03, c3: 0, splay: 0 } },
  L: { index: { c1: -0.07, c2: -0.04, c3: 0, splay: 0 }, middle: { c1: -0.06, c2: -0.03, c3: 0, splay: 0 } },
};

/** F 族(z.high)遗留拇指分支(非 topPush/downPush 的其它握持)单指避让
 *  (2026-07-09 总原则迁移,替代旧 DODGE_MAG.z.high=10 整手平移):F 层带
 *  (z∈[32,96],角柱 135.8U)扫掠受害按**该手自身握姿**分组(dodge=0 且
 *  borrow=0 裸基线,全顶点冻结扫,双向 + 180°,8 种 up/down/home 组合):
 *  ① up 握手拇指末节肉(home 压 F 面的拇指转到 U 面上方,(±40,+112,44)
 *  径向 ~119U)被犁 11.5~11.7U@θ≈1.0-1.3(仅静止时;弹指拇指自己张开避走);
 *  ② up 握手无名指末节(骑 D 面下缘 (±72,−104,66..70))被蹭 3.7~5.4U
 *  @θ≈0.15-0.2 与 θ≈1.57;③ down 握手食指末节(压 U 面上方 (±73,+110,73))
 *  被蹭 0.7~2.4U。home 握手全程干净(贴 B/F 面的指肉都在 F 带外)——
 *  旧整手让 10U 是为 up/down 握持兜底的保险。避让方向 = 该指所贴面的外
 *  法线,且全部复用既有单指动作(关节空间随握姿旋转,方向自动跟面):
 *  拇指沿用旧 D 族甩出参数(up 握下 = 甩离 U 面,E/F 两族拇指
 *  同一动作);食指 = HOOK_INDEX_EVADE 同款基节伸展(down 握下 = 离 U 面,
 *  U/B/F 三族同一动作);无名指 = LOW_EVADE.ring 同款(up 握下 = 离 D 面,
 *  幅度按 5.4U 裸穿加深到 c1:-0.07/c2:-0.04)。施加按握姿选指(applyHand:
 *  up = 拇指+无名指 / down = 食指 / home 与非标准握不动),两手都写目标
 *  (受害不分弹指手,driveGesture)。时序同 HOOK_INDEX_EVADE:目标 =
 *  min(1,|层角|/0.09) 即时跟升,drop 后 RECOVER_MS 回落(HandState.fEvade,
 *  tick 推进)。splay 两手镜像符号已烘入表内,applyHand 不 ×sideSign。 */
const F_EVADE: Record<HandSide, { thumb: { c1: number; c2: number; c3: number; splay: number }; index: { c1: number; c2: number; c3: number; splay: number }; ring: { c1: number; c2: number; c3: number; splay: number } }> = {
  R: {
    thumb: { c1: 0, c2: -0.08, c3: 0, splay: -0.2 },
    index: { c1: -0.07, c2: -0.04, c3: 0, splay: 0 },
    ring: { c1: -0.07, c2: -0.04, c3: 0, splay: 0 },
  },
  L: {
    thumb: { c1: 0, c2: -0.08, c3: 0, splay: 0.2 },
    index: { c1: -0.07, c2: -0.04, c3: 0, splay: 0 },
    ring: { c1: -0.07, c2: -0.04, c3: 0, splay: 0 },
  },
};
/** F_EVADE / S_EVADE 按握姿选指用的基座快照(gripQuat 每帧新建太浪费)。 */
const GRIP_Q_HOME = gripQuat('home');
const GRIP_Q_HALF = gripQuat('half');
// The right hand can bear on these two faces while the left returns home.
const YAW_HANDOFF = .55;
const YAW_FRONT_SEAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(-HALF_PI, 0, -HALF_PI));
const GRIP_Q_UP = gripQuat("up");
const GRIP_Q_DOWN = gripQuat("down");

/** S 族(z.mid)up/down 握单指避让(2026-07-09 总原则迁移,替代旧
 *  DODGE_MAG.z.mid=10 整手平移):home 握全程干净(贴 B/F 面的指肉都在
 *  S 带 z∈[−32,32] 外),受害只在 up/down 握(dodge=0 且借力=0 裸基线,
 *  全顶点冻结扫,双向 + 180°,8 种组合):① 双手拇指末节肉(up 握下
 *  home 压 F 面的拇指转到 U 面上方 (±56,±105,±20..23),z 探进 S 带、
 *  径向 ~119U < 角柱 135.8U)被犁 9.2~11.2U;② 静止手中指末节肉(up 握下
 *  骑 D 面下缘 (±64..66,∓107,±15..19))被犁 5.9~7.3U(弹指中指自己扫开,
 *  不中);down 握 y/z 镜像同值。避让全部复用既有单指动作(关节空间随握姿
 *  旋转,方向自动跟该指所贴面的外法线):拇指沿用旧 D 族甩出参数
 *  (E/F/S 三族拇指同一动作);中指 = MID_EVADE.middle 同款基节伸展
 *  (E/B/S 统一,up 握下 = 离 D 面甩出扫掠半径)。施加按握姿选指
 *  (applyHand:up/down = 拇指+中指,home 与非标准握不动),两手都写目标
 *  (受害不分弹指手,driveGesture)。时序同 HOOK_INDEX_EVADE:目标 =
 *  min(1,|层角|/0.09) 即时跟升,drop 后 RECOVER_MS 回落(HandState.sEvade,
 *  tick 推进)。splay 两手镜像符号已烘入表内,applyHand 不 ×sideSign。 */
const S_EVADE: Record<HandSide, { thumb: { c1: number; c2: number; c3: number; splay: number }; middle: { c1: number; c2: number; c3: number; splay: number } }> = {
  R: {
    thumb: { c1: 0, c2: -0.08, c3: 0, splay: -0.2 },
    middle: { c1: -0.06, c2: -0.03, c3: 0, splay: 0 },
  },
  L: {
    thumb: { c1: 0, c2: -0.08, c3: 0, splay: 0.2 },
    middle: { c1: -0.06, c2: -0.03, c3: 0, splay: 0 },
  },
};

/** 回撤抬指(hook/backHook/downPush 的 decay 凸包):终姿绕层缠得深(尤其连拨
 *  s=1 + 下手握),关节空间直线回 home 的「弦」会切进魔方体(真实播放 oracle
 *  F2 −21.8U,2026-07-08)。decay 叠一个伸展凸包(快攻 12% - 平台 - 快收 15%
 *  包络,起止为零),指尖先径向抬离再归位 —— 伸展方向对任何绕缠终姿都朝外,
 *  天然安全。幅度按回撤起点的 s 加权(缠得浅回撤本就安全,别白抬)。 */
const RETREAT_LIFT = { c1: -0.338, c2: -0.653, c3: -0.113 };

/** per-style 回撤凸包覆盖(缺键回落 RETREAT_LIFT;FINGERTRICKS §5.1 预留的
 *  per-style 回撤编排):hook_index 端点 2026-07-09 钉角 M(指链绕过右上棱
 *  包到 R 面前上)后,s=1 冻结 ×decayK 的关节直线弦会横切 U 面右前区(真实
 *  播放 oracle ~38U);hook_middle2 同族端姿(U2 次指同贴角 M,回撤弦切
 *  25.8U)。默认 RETREAT_LIFT 的纯伸展方向抬不过顶,且缺 splay 通道 ——
 *  +x 甩离 R 面才是钉角端姿的天然逃逸向。数值浏览器坐标下降按 decayK 网格
 *  解(判据 = 回撤全程 pen ≤0 对静态整方箱体;U 单拨与 U2 双指回撤两条
 *  路径同罚)。键 = HOOK_FOLLOW 同款 `${style}_${finger}${次指 ? "2" : ""}`,
 *  只 R 侧钉角端姿需要覆盖。有覆盖的键在 applyHand 里还启用「攻窗保持」:
 *  decayK ∈ [0.88,1] 段 fit 输出钳在提交姿(kFit=min(1,decayK/0.88)),凸包
 *  升满后才开始衰减 —— 贴块提交姿 pad 离贴纸只 ~1.4U,×0.99 的第一帧就会
 *  拉进贴纸。2026-07-09 r3 解:U 回撤全程 pen ≤0;U2 回撤仅攻窗/收尾
 *  ≤0.45U 瞬态(prep 通道仍走 decayK 的固有残差,< 0.5U 验收带)。 */
const RETREAT_LIFT_STYLED: Record<HandSide, Partial<Record<string, { c1: number; c2: number; c3: number; splay: number }>>> = {
  R: {
    // 2026-07-25 随 MANO fit 重解重标(单拨 U + 连拨 U2 两路径联解,细 k 网格
    // 0.02 步 + 尾段 0.005~0.05 + 攻窗 0.88~1):worstSingle 0.05 /
    // worstDouble 0.53(k≈0.01 首指尾段,同 L 侧 0.39 的同族残差)。
    hook_index: { c1: -0.572, c2: 0.409, c3: 0.289, splay: 0.295 },
    // 连拨食指从抬离后的退场姿归位；中指收窄侧摆，避开无名指和小指。
    hook_indexRelay: { c1: -.55, c2: .55, c3: .289, splay: -.225 },
    hook_middle2: { c1: -.454, c2: .232, c3: .701, splay: -.339 },
    // F/F2 左中右下(§4.3)2026-07-25:downPush 两键 MANO 重解后端姿换盆地,
    // 默认 RETREAT_LIFT 在退场中段把食指/中指插回 F 层 23~32U;单拨 F + 连拨 F2
    // 两路径联解 + 细网格精修(worstSingle 0.02 / worstDouble 0.26)。
    downPush_index: { c1: -0.221, c2: 0.436, c3: 0, splay: 1.653 },
    downPush_middle2: { c1: -0.42, c2: 0.59, c3: 0.621, splay: 0.495 },
    // D'(单拨无名指)2026-07-25:hook_ring MANO 重解后端姿换盆地,默认
    // RETREAT_LIFT 在退场中段把无名指插进底后角 +20U;单拨路径联解出纯 splay
    // 甩离(全 k 网格 worst −0.00,尾段 k≈0.03 蹭零)。D2' 连拨仍不设键(见下)。
    hook_ring: { c1: 0, c2: 0, c3: 0, splay: 0.363 },
    // D2'(hook_pinky/hook_ring2)不设键(2026-07-16 MANO 重验):generic 时代
    // 的攻窗峰 +2.9U 随 generic 退役消失 —— MANO 端姿离箱体远(ring2 提交姿
    // ~35U),默认 RETREAT_LIFT 全 k 网格(0.005 步)worst −0.56 全负。
    // ⚠ 勿照 L 侧加「零凸包键」:styled 键会整体顶掉默认 RETREAT_LIFT
    // (rl = rlS ?? RETREAT_LIFT),ring2 失去抬指后关节直线弦在 k≈0.2 切进
    // 底后角区 +15.6U(2026-07-16 注入实测)。
  },
  // L 侧(U'/U2' 钉镜像角端姿,2026-07-09):浏览器按 U' 单拨 + U2' 双指两条
  // 回撤路径联解,细 k 网格(尾段 0.01~0.06 + 攻窗 0.965~0.995 都要采,
  // kStep 0.04 粗网格漏 k=0.98/0.02 两处真峰,踩过)。**凸包 splay 镜像与
  // fit 通道相反**:fit 的 splay 镜像 = 反号,但回撤凸包在贴角端姿上的逃逸
  // splay 两手同号为正(负 splay 盆地多起点怎么解都剩 0.5~1.9U 残差,正
  // splay 盆地直接全负);尾段(k≈0.02,走弦末端蹭 B 面)靠 c1 基节伸展
  // 离面清。解:两键全 k 网格(0.005 步注入复核)pen ≤ 0。
  L: {
    // 2026-07-25 随 MANO fit 重解重标(单拨 U' + 连拨 U2' 两路径联解,k 网格
    // 尾段 0.005~0.05 + 攻窗 0.88~1 全采):worstSingle 0.08 / worstDouble 0.39,
    // 全在 ≤0.5U 瞬态带内。注意**「凸包 splay 两手同号为正」是 generic 时代的
    // 结论,MANO 上不成立** —— L 侧 hook_index 解到 −0.324(端姿换了盆地)。
    hook_index: { c1: -0.71, c2: 0.622, c3: 0, splay: -0.324 },
    // 左手的回撤弧单独标定，避免食指内侧扫过中指指甲。
    hook_indexRelay: { c1: -.54, c2: .53, c3: 0, splay: .22 },
    hook_middle2: { c1: -.397, c2: -.04, c3: .02, splay: .307 },
    // D(单拨无名指)2026-07-25:同 R 侧 hook_ring 键,基节伸展 + 甩离
    // (全 k 网格 worst −0.29)。
    hook_ring: { c1: -0.175, c2: 0, c3: 0, splay: 0.325 },
    // D2 两键(2026-07-10 镜像连拨落地):注入 0.005 步细 k 网格实测,默认
    // RETREAT_LIFT(无 styled 键 = 无攻窗保持)在攻窗段 k≈0.945-0.965 把
    // ring2 端姿(pad gap ~0.4U)×decayK 拉进箱体 +4.0U(R 侧同网格 +2.9U,
    // 同族既有暴露,真实播放 60fps 采样只探到 0.5U)—— 该峰主要靠 styled 键
    // 自带的攻窗 kFit 钳解决,凸包本身只需极小量:pinky 键零凸包(仅为启用
    // 攻窗保持),ring2 微量伸展 + 负 splay。8 参联解(pinky+ring2 两路径
    // 同罚),全 k 网格(0.005 步)pen ≤ −0.49。
    hook_pinky: { c1: 0, c2: 0, c3: 0, splay: 0 },
    hook_ring2: { c1: -0.038, c2: -0.053, c3: -0.001, splay: -0.163 },
  },
};

/** U2 首指退场：指根稍向外让开，中节和末节舒展，让中指沿原轨迹拨层。侧展按手镜像。 */
const HOOK_EXIT = { c1: .4, c2: -.32, c3: -.22, splay: .25, window: .125 };
/** B2 背钩仍在第二段的前 20% 内完成退场。 */
const HOOK_EXIT_IN = 0.2;

/** B2/B2' 连拨首指退场(HOOK_EXIT 的 backHook 版):backHook Q1 做完食指
 *  绕过 BR/BL 棱贴在 R/L 面旁(R 侧 distal 肉 (105,2,−77),径向 ~105 <
 *  角柱扫掠 96√2 ≈ 135.8),Q2 中后段下一个角柱必扫过原地 —— Q2 前 20%
 *  (HOOK_EXIT_IN 同窗)沿 B 面外法线(−z)拉出扫掠带 + 基节伸展,观感 =
 *  背钩拨完向后下方的自然 follow-through。判据:Q2 全程食指全顶点 pen ≤ 0
 *  + 最小幅度正则;两手各解各的(splay 符号已烘入,不 ×sideSign)。
 *  2026-07-10 标定:R 最小幅度解(Q2 worst −0.81U,tip 提交
 *  (135.2, 11.5, −115.1));L 侧早窗(90° 边界贴角柱)靠 backHook_index 端
 *  节点微调解开(见 HOOK_FOLLOW.L 注),exit 同为中等幅度(Q2 worst 0.00U
 *  单点擦零,tip 提交 (−131.8, 87.1, −152.7),向后上方甩出)。 */
const BACK_EXIT: Record<HandSide, { c1: number; c2: number; c3: number; splay: number }> = {
  R: { c1: -0.16, c2: -0.028, c3: -0.002, splay: 0 },
  L: { c1: -0.232, c2: -0.064, c3: 0.006, splay: -0.016 },
};

/** F2 / F2'(§4.3)连拨首指退场(HOOK_EXIT 的 downPush 版,参数按右手定义,
 *  左手复用并镜像 splay)。2026-07-25 MANO 重解 downPush_index 后暴露:Q1 做完
 *  食指停在 F 层前上缘,Q2 中后段(φ≈1.0-1.4)下一个角柱扫过原地 —— 冻结细扫
 *  实测 21.7U(generic 时代靠端姿本身在带外侥幸避开,fit 换盆地后失效)。同
 *  HOOK_EXIT_IN 窗口内退场,判据 = Q2 全程食指全顶点 pen ≤0 + 最小幅度正则。
 *  解:Q2 全程 pen ≤ −1.93,指尖 Δ≈(+30,−31,−8)= 拨完向右前下方的自然收势。 */
const DOWN_EXIT = { c1: 0.1, c2: 0.1, c3: 0, splay: -0.05 };

/** F 层「食指下拨」(FINGERTRICKS §4.3):右手从 U8 / 左手从 U6 起拨,
 *  随 F 层角前卷;半转时次指中指 Q1 前探 UF 缘接力。参数按右手定义,左手镜像。
 *  数值浏览器标定。 */
const DOWN_PUSH = {
  c1: 0.5, c2: 0.35, c3: 0.25, splay: 0, // 回退默认(实际走 HOOK_FOLLOW.downPush_*)
  // = HOOK_PREP.middle 的 splay 反号版(hook 分支 prep ×sideSign、downPush 分支
  // 用本手局部值,R 手 sideSign=−1;符号踩过,oracle 实证 43U 反向)。
  prep2: { c1: -0.29, c2: 0.309, c3: 0.0093, splay: -0.468 },
};

function hasBottomBackRelay(h: HandState): boolean {
  return h.flickAxis === 'y' && h.flickLayer === 'low'
    && h.flickStyle === 'lowerHook' && h.flickFinger === 'ring' && h.flickFinger2 === 'pinky';
}

interface HandState {
  model: HandModel;
  halfPalm: HalfPalmPose;
  idleBlend: number;
  skinStroke: SkinStroke;
  halfThumbReturn: number;
  halfSeatRelease?: { source: number; layerAngle: number };
  home: HandPose;
  /** 独立前臂(肘锚固定,每帧 IK 指向手腕 —— 腕转时肘不绕魔方公转)。
   *  @4 融合资产下为 null:前臂已缝在手网格里,由 model.forearm.bone 驱动
   *  (同一肘锚语义,摆动改为绕腕的骨旋转)。 */
  forearm: THREE.Group | null;
  /** 融合前臂绑定基(手局部正交基 x=肘→腕绑定向、z≈掌法向 的逆四元数,
   *  Δ = 目标基 · bindFrameInv;setFromUnitVectors 滚转漂移的同款规避)。 */
  armBindFrameInv: THREE.Quaternion | null;
  /** 肘锚点(rig 局部,画面外下方)。 */
  elbow: THREE.Vector3;
  forearmAim: THREE.Vector3;
  virtualShoulder: THREE.Vector3;
  forearmRotation: ForearmRotation;
  virtualRoll: number;
  appliedForearmRoll: number;
  appliedArmWeight: number;
  regripArmWeight: number;
  wristBend: number;
  /** 持久握姿基座(weld 提交烘入 / 换手记号设定);identity = home 握。 */
  grip: THREE.Quaternion;
  gripAngle: number;
  recoverWristAngle: number;
  /** weld 进行中:跟随的轴;null = 未 weld。 */
  weldAxis: Axis | null;
  weldAngle: number;
  /** weld 的未压缩层角(提交烘入判定用;flick 借力通道恒 0,不烘)。 */
  weldRawAngle: number;
  /** 整体转体。公式动作以 rotationOpen 编排交接，手动拖动则在松手后回握。 */
  weldWhole: boolean;
  rotationOpen?: number;
  /** drop 后的回位:从该四元数 slerp 回 identity。 */
  recoverQuat: THREE.Quaternion;
  recoverT: number; // 0..1,1=已回位
  /** flick 残留(手指偏移随时间衰减)。 */
  strokeLayers: readonly number[];
  upperIndexRoll: false | 'direct' | 'carried';
  strokeDirection: number; // Retained through preparation and withdrawal, when the layer angle can be zero.
  flickFinger: FingerName | null;
  /** 连拨次指(180° 接力,FINGERTRICKS §4.1);decay 期间保留(两指一起恢复)。 */
  flickFinger2: FingerName | null;
  flickAxis: Axis | null; // 弹指所属轴(决定扫法:y=勾弯横拉,x/z=竖扫);decay 期间保留
  sliceSideExit?: boolean;
  sliceWristNext?: FollowingTurn;
  flickLayer: LayerClass | null; // 区分 F/F′ 的 U8/U6 与 S/S′ 的 U5/U3；准备和收指期间也保留
  flickStyle: FlickStyle | null; // 特殊扫法(FINGERTRICKS.md);decay 期间保留
  flickAmount: number; // 当前手指扫角(rad,随层角;连拨/接触样式存未钳制原角)
  flickDecay: number;  // drop 后残留衰减
  /** topPush 伸指进度(时间驱动,0..1;reachTarget 为目标,tick 内推进)。 */
  reachT: number;
  reachTarget: 0 | 1;
  /** FTN @pin 贴块钉指(weld 前置,见 WELD_PIN):时间驱动同 reachT;
   *  收指走完(pinReachT 回 0)才清 pinFinger。 */
  pinFinger: FingerName | null;
  pinReachT: number;
  pinReachTarget: 0 | 1;
  /** U 族静止手食指避让（即时跟升 /
   *  RECOVER_MS 回落)× HOOK_INDEX_EVADE = 食指离面姿态偏移。 */
  indexEvade: number;
  indexEvadeTarget: number;
  /** D 族静止手无名指避让:同 indexEvade 时序 × LOW_EVADE。 */
  lowEvade: number;
  lowEvadeTarget: number;
  /** E 族双手「拇指 + 中指(+ 弹指无名指)」单指避让:同上时序 × MID_EVADE。 */
  midEvade: number;
  midEvadeTarget: number;
  /** B 族静止手「食指 + 中指」单指避让:同上时序 × B_EVADE。 */
  bEvade: number;
  bEvadeTarget: number;
  /** F 族遗留分支(非双中手握持)单指避让:同上时序 × F_EVADE(按握姿选指)。 */
  fEvade: number;
  fEvadeTarget: number;
  /** S 族 up/down 握「拇指 + 中指」单指避让:同上时序 × S_EVADE(按握姿选指)。 */
  sEvade: number;
  sEvadeTarget: number;
}

export type HandLoadPhase = 'idle' | 'loading' | 'texturing' | 'ready' | 'error';
export interface HandsLoadState {
  readonly hands: HandLoadPhase;
  readonly body: HandLoadPhase;
}

function disposeHandModel(model: HandModel): void {
  // 骨架连线共享几何，只释放一次；SkinnedMesh 的骨骼纹理不由 geometry 管理。
  for (const geo of new Set(model.meshes.map((mesh) => mesh.geometry))) geo.dispose();
  const skeletons = new Set<THREE.Skeleton>();
  for (const mesh of model.meshes) {
    if (mesh instanceof THREE.SkinnedMesh) skeletons.add(mesh.skeleton);
  }
  for (const skeleton of skeletons) skeleton.dispose();
  for (const mat of model.extraMats ?? []) mat.dispose();
  model.group.removeFromParent();
}

// Four-layer inner relays mirror the native right-hand calibration. The
// three-layer bottom relay uses longer little fingers on both hands.
function bindHandForOrder(model: HandModel, order?: number): HandModel {
  if (!order || !model.withLittleFingerFit) return model;
  const extended = model.side === 1 ? order !== 4 : order === 3;
  return model.extendedLittleFinger === extended ? model : model.withLittleFingerFit(extended);
}

// Keep the support-hand kinematics for one-handed previews without a second mesh or asset.
function rightHandPoseFrom(left: HandModel): HandModel {
  const reflect = ({ x, y, z, w }: THREE.Quaternion) => new THREE.Quaternion(-x, y, -z, w);
  const group = new THREE.Group();
  const joints = new Map<THREE.Object3D, THREE.Group>([[left.group, group]]);
  const mirrorJoint = (source: THREE.Object3D): THREE.Group => {
    const existing = joints.get(source);
    if (existing) return existing;
    const joint = new THREE.Group();
    joint.position.set(source.position.x, -source.position.y, source.position.z);
    joint.quaternion.copy(reflect(source.quaternion));
    joint.scale.copy(source.scale);
    (source.parent ? mirrorJoint(source.parent) : group).add(joint);
    joints.set(source, joint);
    return joint;
  };
  const fingers = Object.fromEntries(Object.entries(left.fingers).map(([name, finger]) => [name, {
    ...finger,
    root: mirrorJoint(finger.root), mid: mirrorJoint(finger.mid), tip: mirrorJoint(finger.tip),
    rootBase: reflect(finger.rootBase),
    meta: finger.meta && mirrorJoint(finger.meta), metaBase: finger.metaBase && reflect(finger.metaBase),
    tipOffset: finger.tipOffset?.clone().multiply(new THREE.Vector3(1, -1, 1)),
  }])) as HandModel['fingers'];
  return { group, fingers, side: -1, unitScale: left.unitScale, meshes: [] };
}

export default class HandsRig extends THREE.Group {
  private diagnosticListeners = new Set<(frame: HandDiagnosticFrame) => void>();
  private preview?: HandsRig;
  private libraryRelay = false;

  setLibraryRelay(enabled: boolean): void {
    if (this.libraryRelay === enabled) return;
    this.libraryRelay = enabled;
    if (this.pendingHint) delete this.pendingHint.libraryArc;
    this.fingerSeats.clear();
    this.preview?.setLibraryRelay(enabled);
  }
  private readonly fingerSeats = new Map<string, FingerSeat & { gesture: HandGesture }>();
  private following?: { key: string; current: FollowingTurn; next: FollowingTurn; frontRelayIndex: boolean; wideHandoff: boolean; frames: number; resolved: boolean; started: boolean; frontReach?: number[]; path: THREE.Quaternion[][]; relayPartner?: FingerSeat['relayPartner']; overlay?: FingerPreparation; waitingDriver?: FingerPreparation; supportGesture?: HandGesture; braces?: FingerSeat[] };
  private arriving?: { overlay: FingerPreparation; next: FollowingTurn; release: boolean; carryIndex?: boolean; frontHandoff?: boolean; upperFront?: boolean; returnFinger?: ReleasedFinger };
  private upperIndexReturn?: { hand: HandSide; degrees: number; remaining: number };
  private upperCornerHand: HandSide = 'R';
  private upperCornerPhase: 'preparing' | 'turning' | 'half-turn' | 'held' | null = null;
  private markedMotion: MarkedFingerMotion | null = null;
  private upcomingUpperMiddle?: { motion: MarkedFingerMotion; next: FollowingTurn };
  private supportTransition: { motion: MarkedFingerMotion; weldRadians: number; releasing: boolean } | null = null;
  private leftHandedA = false;
  private leftWideSeat = 0;
  private leftWideTarget = 0;
  private tableCorner?: THREE.Mesh<THREE.BoxGeometry, THREE.MeshStandardMaterial>;

  setLeftHandedAPerm(enabled: boolean): void {
    if (this.leftHandedA === enabled) return;
    this.leftHandedA = enabled;
    this.released.length = 0;
    this.restPlan = undefined;
    this.lowerPushThumbsSeated = false;
    this.following = this.arriving = this.upcomingUpperMiddle = undefined;
    this.upperIndexReturn = undefined;
    this.wideSupport = null;
    this.leftWideSeat = this.leftWideTarget = 0;
    if (enabled && !this.tableCorner) {
      // The inner corner lies under DFR only. Both the l slab and B layer
      // can turn through 180 degrees without sweeping through this surface.
      const top = new THREE.Mesh(new THREE.BoxGeometry(2 * SIZE, SIZE / 8, 2 * SIZE),
        new THREE.MeshStandardMaterial({ roughness: 1 }));
      top.position.set(1.55 * SIZE, -(1.5 + 1 / 16) * SIZE, 1.55 * SIZE);
      this.tableCorner = top;
      this.add(top);
    }
    if (this.tableCorner) this.tableCorner.visible = enabled;
    this.syncLiveSkin();
    this.lastActivityAt = performance.now();
    if (this.hands) for (const side of ['L', 'R'] as const) this.applyHand(side, false);
  }

  private frontUpperGrip: FrontUpperWideGrip | null = null;

  prepareFrontUpperGrip(cube: Cube, stroke?: WristStroke, reverse = false, immediate = false) {
    if (!this.enabled || cube.order !== 3) return false;
    if (stroke !== undefined && !this.frontUpperGrip) {
      this.following = this.arriving = this.upcomingUpperMiddle = undefined;
      this.pendingHint = null;
      // A live R may have just settled on this render tick. Start f′ from
      // the displayed joints; a seek reconstructs the same committed R grip.
      const entry = stroke === 0 && !reverse && !immediate && this.hands
        ? { R: handSeat(this.hands.R.model), L: handSeat(this.hands.L.model) } : undefined;
      this.frontUpperGrip = new FrontUpperWideGrip(cube, stroke + Number(reverse), immediate, entry);
    }
    return this.frontUpperGrip?.prepare(stroke, reverse) ?? false;
  }

  prepareFrontUpperDown(cube: Cube) {
    if (!this.enabled || !this.hands || cube.order !== 3) return false;
    this.settleCompletedGesture();
    const hand = this.hands.R;
    // The continuous grip supplies the visible wrist throughout the transfer.
    // Set its actual destination once, so the following R starts from down.
    if (hand.grip.angleTo(GRIP_Q_DOWN) > .001) {
      if (!this.frontUpperGrip) this.regrip('down', 'R');
      else {
        hand.grip.copy(GRIP_Q_DOWN);
        hand.gripAngle = gripWristAngle('down');
        hand.recoverT = 1;
        hand.recoverWristAngle = 0;
      }
    }
    return this.frontUpperGrip?.prepareDown() ?? this.isRegripping;
  }

  private cornerPinch: CornerPinch | null = null;
  private restorePinchFingers?: Record<HandSide, () => void>;

  bindCornerPinch(cube: Cube, completed: number, hand: HandSide, fromHome = false) {
    if (completed > cornerPinchMoves[hand].length) { this.cornerPinch = null; return; }
    if (this.enabled && cube.order === 3 && this.cornerPinch?.hand !== hand)
      this.cornerPinch = new CornerPinch(cube, completed, hand, fromHome);
  }

  prepareCornerPinch(cube: Cube, step: number, hand: HandSide, reverse = false) {
    if (!this.hands) return this.enabled && this.loadState.hands !== 'error';
    const end = cornerPinchMoves[hand].length;
    if (step >= end) {
      if (!this.cornerPinch) return false;
      this.cornerPinch.setSeated(false);
      return true;
    }
    this.bindCornerPinch(cube, reverse ? step + 1 : step, hand, reverse && step + 1 === end);
    if (this.cornerPinch?.setSeated(true)) return true;
    return this.cornerPinch?.prepare(step, reverse) ?? false;
  }

  private readonly fourContacts = new WeakMap<HandModel, FourLayerContact>();
  private fourSeat: (FourLayerStroke & { gesture: HandGesture; progress: number }) | null = null;

  private seatFour(axis: Axis, layers: readonly number[], dir: number, gesture: HandGesture) {
    const seat = this.fourSeat;
    if (seat && seat.axis === axis && sameLayers(seat.layers, layers) && seat.dir === dir && !seat.returning) {
      seat.gesture = gesture;
      return seat;
    }
    const upperHalfWide = axis === 'x' && layers.length === 2 && gesture.kind === 'weld'
      && Math.abs((this.hands?.[gesture.hands[0]].gripAngle ?? 0) - Math.PI) < .01;
    this.fourSeat = { axis, layers, dir, gesture, progress: 0, angle: 0, returning: false, upperHalfWide };
    return this.fourSeat;
  }

  private captureLayerContacts(): void {
    if (!this.hands || (this.cube?.order !== 4 && this.cube?.order !== 2)) return;
    for (const side of ['R', 'L'] as const) {
      const { model } = this.hands[side];
      if (this.fourContacts.has(model)) continue;
      this.applyHand(side, false);
      this.layerContact(model);
    }
  }

  private layerContact(model: HandModel) {
    let contact = this.fourContacts.get(model);
    if (!contact) {
      const mesh = model.meshes.find(m => (m as THREE.SkinnedMesh).isSkinnedMesh) as THREE.SkinnedMesh | undefined;
      if (!mesh) return;
      contact = new FourLayerContact(model, mesh);
      this.fourContacts.set(model, contact);
    }
    return contact;
  }

  private wideSupport: WideSupport | null = null;
  private markedProblem: MarkedMotionProblem | null = null;
  /** The gesture actually driving the current layer, after preparation and any grip changes. */
  get activeBearing() { return this.active?.bearing; }
  get strokeCandidates() { return this.active?.gesture?.kind === 'flick' && this.active.gesture.style === 'marked'
    ? this.markedMotion?.plan.candidates : this.active?.candidates; }
  get activeGesture(): HandGesture | null { return this.active?.gesture ?? null; }
  get isPreparingHomeStroke(): boolean {
    return !!this.frontUpperGrip || this.released.some(rest => rest.releasing) || this.leftHandedA || this.pocketPushSupport !== this.pocketPushTarget
      || !!(this.singleMarkSeat?.homeStroke || this.pendingHint?.homeStroke || this.wideSupport);
  }

  /** The last step is counted when submitted. Its displayed hand pose can
   * still be moving after the cube has committed that step. */
  get finishingPlayback(): boolean {
    if (!this.enabled || !this.hands) return false;
    return !!this.pairedLayers || !!this.active || this.isRegripping || this.isReachRetreating
      || (this.upperThumbBrace > 0 && !this.lowerPushThumbsSeated)
      || this.cornerPinch?.returning || this.leftWideSeat !== this.leftWideTarget || this.pocketPushSupport !== this.pocketPushTarget
      || !!this.arriving?.release || !!this.supportTransition?.releasing
      || this.released.some(rest => rest.releasing)
      || [this.hands.L, this.hands.R].some(h => h.flickDecay > 0 || h.recoverT < 1
        || h.indexEvade > h.indexEvadeTarget || h.lowEvade > h.lowEvadeTarget || h.midEvade > h.midEvadeTarget
        || h.bEvade > h.bEvadeTarget || h.sEvade > h.sEvadeTarget || h.fEvade > h.fEvadeTarget);
  }

  getMarkedMotionProblem(): MarkedMotionProblem | null { return this.markedProblem; }

  getNextFingerPreparation(): HandDiagnosticFrame['nextFinger'] {
    const upper = this.upcomingUpperMiddle;
    if (upper) return { hand: upper.motion.plan.hand, finger: upper.motion.plan.profile.finger, surface: upper.motion.contact,
      step: upper.next.step, progress: upper.motion.preparation };
    const preparation = this.following?.overlay ?? this.arriving?.overlay;
    if (preparation) {
      const { seat } = preparation;
      const step = this.following?.overlay === preparation ? this.following.next.step : this.arriving?.next.step;
      return { hand: seat.hand, finger: seat.finger, step: seat.upperCorner && step !== undefined ? step + 1 : step,
        surface: seat.nail ? 'nail' : 'pad', progress: preparation.weight, wideBrace: seat.wideBrace, beforeRegrip: seat.beforeRegrip };
    }
    if (this.upperCornerPhase && this.hands) return { hand: this.upperCornerHand, finger: 'index', surface: 'pad',
      step: this.restPlan?.next?.step, progress: this.hands[this.upperCornerHand].reachT };
  }

  /** Reuse the real preflight on an isolated pair of bones. It never turns the displayed cube. */
  async readyForPlayback() {
    this.warmFollowingPreview();
    await Promise.all([this, this.preview].map(rig => new Promise<void>((resolve, reject) => {
      if (!rig) return resolve();
      const check = () => {
        const phase = rig.getLoadState().hands;
        if (phase !== 'ready' && phase !== 'error') return;
        unsubscribe();
        if (phase === 'ready') resolve();
        else reject(new Error('Hand model unavailable'));
      };
      const unsubscribe = rig.subscribeLoadState(check);
      check();
    })));
  }

  warmFollowingPreview() {
    if (this.posePreview || this.disposed || this.loadedHands !== 'both') return;
    this.preview ??= new HandsRig('both', true);
    this.preview.setLibraryRelay(this.libraryRelay);
    // Bind the preview to the actual order before it loads its skeleton.
    // Rebinding on the first turn would rebuild the hand and its contact surfaces.
    const preview = this.preview, order = this.cube?.order;
    if (!order) return;
    if (preview.cube?.order !== order || preview.cube.instancedRenderer !== this.cube?.instancedRenderer) {
      const group = () => Array.from({ length: order }, () => ({ angle: 0 }));
      preview.attachCube({ order, instancedRenderer: this.cube?.instancedRenderer, table: { groups: { x: group(), y: group(), z: group() } }, twister: {} });
      preview.setEnabled(true);
    }
  }

  private restPlan?: { turn: FollowingTurn; next?: FollowingTurn; nextGesture?: HandGesture; continuesWithoutLookahead: boolean; captureUpperIndex?: HandSide; wristBrace?: ReleasedFinger; earlyBrace?: WideSupport; leadSampled?: boolean; sampled: boolean };
  private readonly released: ReleasedFinger[] = [];
  private stationaryRest = false;

  private drivesDigit(g: HandGesture | undefined, hand: HandSide, finger: FingerName) {
    return g?.kind === 'flick' && g.hand === hand && (g.finger === finger || g.finger2 === finger);
  }

  private needsRestingIndex(rest: ReleasedFinger, g?: HandGesture, turn?: Pick<FollowingTurn, 'axis' | 'layers'>) {
    if (this.cube?.order !== 3 || !turn || g?.kind !== 'flick' || rest.finger !== 'index' || rest.awaitingClearance) return false;
    const drivingHand = rest.hand === g.hand;
    switch (g.style) {
      case 'lowerHook': // The finger opposite the thumb braces the stationary slab.
        return drivingHand && g.finger2 === 'pinky' && (turn.axis === 'y' || turn.axis === 'z') && sameLayers(turn.layers, [0]);
      case 'homeThumbLift': // Uncurl a parked upper index before its thumb lifts the front.
        return drivingHand && rest.untilFormulaEnd && turn.axis === 'z' && sameLayers(turn.layers, [2]);
      case 'middleSlicePad':
        return !drivingHand && g.finger2 === 'middle' && turn.axis === 'x' && sameLayers(turn.layers, [1]);
      case 'topPush':
        return !drivingHand && rest.holdSliceExit && turn.axis === 'z' && sameLayers(turn.layers, [1]);
      default:
        return false;
    }
  }

  /** An unloaded upper index can travel with its own column directly to the side sticker. */
  private carriesIndexToSlice(wrist: FollowingTurn | undefined, g?: HandGesture) {
    return this.cube?.order === 3 && g?.kind === 'flick' && g.style === 'sliceNail'
      && g.finger === 'index' && !g.finger2 && !!wrist
      && plainQuarter(wrist, 'x', [g.hand === 'R' ? 2 : 0], wrist.dir);
  }

  private readyDrivers(g?: HandGesture, pin?: PinSpec, turn?: Pick<FollowingTurn, 'axis' | 'layers' | 'step'>, mode?: 'pending-seat' | 'back-nail') {
    const step = turn?.step;
    let waiting = false;
    for (const rest of this.released) {
      const brace = this.needsRestingIndex(rest, g, turn);
      if (!brace && !this.drivesDigit(g, rest.hand, rest.finger) && !(pin?.hand === rest.hand && pin.finger === rest.finger)
        && !(mode === 'back-nail' && g?.kind === 'flick' && (rest.hand !== g.hand || rest.finger === 'index' || rest.finger === 'thumb'))) continue;
      if (rest.waitingForFront && step !== undefined && this.restPlan?.turn.upperFrontRelay === 'prepare') continue;
      // During lookahead the reach takes ownership of the displayed hook
      // once its calibrated seat is available. Native preflight can still
      // withdraw normally if the reach cannot be transferred.
      if (turn && turn === this.restPlan?.next && !brace && !pin && rest.untilFormulaEnd
        && !rest.releasing && !rest.awaitingClearance && !rest.cleared && !rest.waitingForFront
        && (this.carriesIndexToSlice(this.restPlan?.turn, g) || rest.heldAcrossOppositeGrip && this.following?.frontReach
          && g?.kind === 'flick' && g.style === 'topPush' && g.finger === 'index' && !g.finger2)) continue;
      if (rest.terminalRelay && !rest.releasing && this.hands) {
        const hand = this.hands[rest.hand];
        if (hand.reachTarget === 1 && !hand.flickDecay && Math.abs(hand.flickAmount) > HALF_PI
          && (hand.flickStyle === 'middleSlicePad' || hand.flickStyle === 'topPush')) hand.flickDecay = 1;
      }
      // The driver owns a real stroke target only after its preparation has
      // been installed. Keep its displayed pose over the old wrist's retreat.
      if (mode === 'pending-seat' && !brace && !(pin?.hand === rest.hand && pin.finger === rest.finger) && this.drivesDigit(g, rest.hand, rest.finger)) continue;
      const handoff = rest.relayHandoff;
      if (handoff && !rest.releasing && !brace && !pin && g?.kind === 'flick' && g.finger2 === rest.finger
        && g.hand === rest.hand && turn?.axis === handoff.axis && sameLayers(turn.layers, handoff.layers)) continue;
      rest.relayHandoff = undefined;
      if (brace) rest.returnToGrip();
      else rest.releaseForReuse(this.cube?.order);
      if (step !== undefined) rest.forStep = step;
      // The B2 brace and the ring can land together. Only the installed
      // stroke may block on this index, never the preflight before seating it.
      if (brace && mode === 'pending-seat' && !pin && turn?.axis === 'z'
        && g?.kind === 'flick' && g.style === 'lowerHook') continue;
      waiting = true;
    }
    return waiting;
  }

  private scheduleFollowingDriver(g: HandGesture) {
    const plan = this.restPlan;
    if (!plan?.next) return;
    plan.nextGesture = g;
    if (plan.wristBrace && g.kind === 'flick' && g.hand !== plan.wristBrace.hand)
      plan.wristBrace.returnWithWrist = true;
    this.readyDrivers(g, plan.next.pin, plan.next, 'pending-seat');
  }

  /** Resolve one step ahead on each step of the formula. This also works for
   * repeated tokens and after edits, without predicting grips several turns out. */
  private needsReleasedDigit(turn: FollowingTurn | undefined, side: HandSide, finger: FingerName) {
    if (!turn) return false;
    if (turn.pin?.hand === side && turn.pin.finger === finger) return true;
    // Use the same resolved gesture as the upcoming reach (including its
    // marks and relay partner). A wrist rotation has no flicking digit.
    return turn === this.restPlan?.next && this.drivesDigit(this.restPlan?.nextGesture, side, finger);
  }

  private retainFrontCornerExit(exit: FrontCornerExit) {
    const rest = new ReleasedFinger(exit.hand, 'index', this.hands![exit.hand].model, true, 'formulaEnd');
    rest.upperIndexPhase = 'unloading';
    rest.wideStroke = exit.front;
    rest.nextWrist = exit.wrist;
    this.released.push(rest);
  }

  private takeReleasedPose(g: HandGesture, unloaded = false, leadOnly = false) {
    const plan = this.restPlan;
    if (!plan || plan.sampled || g.kind !== 'flick' || !this.hands) return;
    const order = this.cube?.order;
    const partner = g.finger2;
    const terminalRelay = !plan.next && !plan.continuesWithoutLookahead && plan.turn.quarters === 2
      && (order === 2 && plan.turn.axis === 'y' && sameLayers(plan.turn.layers, [1])
        || order === 3 && plan.turn.axis === 'x' && sameLayers(plan.turn.layers, [1]));
    const nextDriver = plan.nextGesture;
    const acrossUpper = order === 3 && g.style === 'middleSlicePad' && partner === 'middle'
      && sameLayers(plan.turn.layers, [1]) && plan.turn.axis === 'x' && plan.turn.quarters === 2
      && plan.next?.axis === 'y' && sameLayers(plan.next.layers, [2])
      && nextDriver?.kind === 'flick';
    if ((terminalRelay || acrossUpper) && partner) {
      // Keep the authored clearance of the first finger through the handoff.
      // At commit each unloaded digit owns its own palm-local resting pose.
      if (leadOnly) return;
      for (const finger of [g.finger, partner]) {
        if (acrossUpper && this.drivesDigit(nextDriver, g.hand, finger)) continue;
        if (!this.released.some(rest => rest.hand === g.hand && rest.finger === finger)) {
          // The ring rounds the fixed bottom edge as the slice wrist retracts.
          // Capture it only after that withdrawal clears the old slab.
          const rest = new ReleasedFinger(g.hand, finger, this.hands[g.hand].model,
            !!acrossUpper && finger === 'ring', terminalRelay ? 'terminalRelay' : 'handoff');
          if (acrossUpper) rest.outgoingStroke = plan.turn;
          this.released.push(rest);
        }
      }
      plan.sampled = true;
      return terminalRelay;
    }
    // The reverse M relay parks the ring below D and authors its own withdrawal.
    if (this.cube?.order === 3 && g.style === 'middleSlicePad' && g.finger2 === 'middle') return;
    if (leadOnly) {
      if (plan.leadSampled || !g.finger2 || g.finger2 === g.finger) return;
      const model = this.hands[g.hand].model;
      // The index clears the middle through its withdrawal. Both are
      // evaluated independently at that stroke's calibrated exit below.
      if (g.finger === 'index' && g.finger2 === 'middle' || this.hasHalfTurnReturn(g.hand)
        || !ReleasedFinger.relaxed(model, g.finger)) return;
      model.group.updateWorldMatrix(true, true);
      // The receiver now drives the layer. Leave a still-loaded lead pad to
      // its authored clearance path until it has separated from the turn.
      if (supportFaces(model, g.finger, this.matrixWorld.clone().invert(), plan.turn, order!, this.active!.lastAngle) >> 6) return;
      plan.leadSampled = true;
    } else plan.sampled = true;
    const three = this.cube?.order === 3;
    if (!three && (this.cornerPinch || this.leftHandedA || this.singleMarkSeat || this.leftRelaySeat
      || this.wideSupport || this.fourSeat?.returning || this.active?.frontHandoff || this.leftWideTarget)) return;
    // Both relay fingers will grip the two columns on this side. Let the
    // upper double flick finish its native withdrawal before the wide grip.
    if (three && g.finger === 'index' && g.finger2 === 'middle'
      && plan.turn.axis === 'y' && sameLayers(plan.turn.layers, [2]) && plan.next?.axis === 'x'
      && sameLayers(plan.next.layers, g.hand === 'R' ? [1, 2] : [0, 1])) return;
    // The middle finger takes the next upper stroke, so the lead index of
    // the front relay must finish its native withdrawal and clear that lane.
    const frontToUpperMiddle = three && g.finger === 'index' && g.finger2 === 'middle'
      && plan.turn.axis === 'z' && sameLayers(plan.turn.layers, [2]) && plan.next?.axis === 'y'
      && sameLayers(plan.next.layers, [2]) && nextDriver?.kind === 'flick'
      && nextDriver.hand === g.hand && nextDriver.finger === 'middle';
    const model = this.hands[g.hand].model;
    const largeRegrip = this.hasHalfTurnReturn(g.hand);
    const receiver = this.following?.overlay ?? (three ? undefined : this.arriving?.overlay);
    for (const finger of leadOnly ? [g.finger] : [plan.leadSampled ? undefined : g.finger, g.finger2]) {
      if (!finger || frontToUpperMiddle && finger === 'index'
        || this.released.some(r => r.hand === g.hand && r.finger === finger)) continue;
      // A marked middle finger shares the front index's lane. Let the load
      // decay along its calibrated arc before transferring the displayed bend.
      if (three && this.following?.overlay && finger === 'index' && !partner && plan.turn.axis === 'z' && upperFrontPair(plan.turn, plan.next)
        && nextDriver?.kind === 'flick' && nextDriver.hand === g.hand && nextDriver.finger === 'middle') continue;
      const relaxed = ReleasedFinger.relaxed(model, finger);
      // The next driver's identity can be known before its bend is ready.
      // Preserve a calibrated, unloaded single stroke until the reach owns it.
      const reused = this.drivesDigit(nextDriver, g.hand, finger);
      const pinned = plan.next?.pin?.hand === g.hand && plan.next.pin.finger === finger;
      // The tucked lead of D2/B2 is still making room for the pinky.
      // Record its first relaxed bend on withdrawal, not the old corner.
      const cornerTransfer = three && finger === 'ring' && partner === 'pinky' && g.style === 'lowerHook'
        && nextDriver?.kind === 'flick' && nextDriver.hand === g.hand && nextDriver.style === 'lowerHook'
        && nextDriver.finger === 'ring' && nextDriver.finger2 === 'pinky' && plan.next?.quarters === 2
        && plan.next.axis !== plan.turn.axis && sameLayers(plan.next.layers, [0]) && sameLayers(plan.turn.layers, [0])
        && !plan.next.entry && !plan.next.pin && !plan.next.explicitPath && !plan.next.push
        && !plan.next.annotation?.finger && !plan.next.annotation?.contact;
      const direct = reused && (relaxed || cornerTransfer) && !largeRegrip && !pinned;
      // Recognition alone does not transfer the pose. The reach owns it
      // once it has actually started moving this digit.
      const hasReceiver = receiver?.seat.hand === g.hand && receiver.seat.finger === finger;
      if (hasReceiver && (!direct || receiver.weight > 0) || !direct && this.needsReleasedDigit(plan.next, g.hand, finger)) continue;
      if (three || relaxed) {
        const sliceExit = g.style === 'topPush' && this.hands[g.hand].sliceSideExit && plan.turn.axis === 'z'
          && sameLayers(plan.turn.layers, [1]) && Math.abs(this.active!.lastAngle) >= THREE.MathUtils.degToRad(89);
        // A single down-grip front flick has no receiver to clear. Carry the
        // committed index with the palm and let the normal support and sweep
        // checks trim the hold only if an intervening turn needs clearance.
        const frontExit = three && !largeRegrip && g.style === 'downPush'
          && !g.finger2 && finger === 'index' && plainQuarter(plan.turn, 'z', [2], plan.turn.dir);
        const homeFrontExit = three && !largeRegrip
          && finger === 'index' && g.style === 'topPush' && !g.finger2
          && this.gripNames()[g.hand] === 'home' && plainQuarter(plan.turn, 'z', [2], g.hand === 'R' ? 1 : -1)
          && Math.abs(this.active!.lastAngle) >= THREE.MathUtils.degToRad(85);
        // The opposite index can start U while the front-wide wrist settles.
        // Keep this index at the first unloaded frame of its own stroke.
        const frontToOppositeUpper = three && !largeRegrip && g.style === 'topPush' && !partner
          && finger === 'index' && plainQuarter(plan.turn, 'z', [1, 2], plan.turn.dir)
          && plan.next?.axis === 'y' && sameLayers(plan.next.layers, [2])
          && nextDriver?.kind === 'flick' && nextDriver.hand !== g.hand;
        const markedUpper = this.markedMotion?.plan;
        const markedUpperDriver = markedUpper?.profile.singleUpper && markedUpper.hand === g.hand
          && markedUpper.profile.finger === finger;
        const sliceRingToUpper = three && !partner && finger === 'ring'
          && (g.style === 'middleSlicePad' || g.style === 'middleSliceNail')
          && plan.turn.axis === 'x' && sameLayers(plan.turn.layers, [1])
          && plan.next?.axis === 'y' && sameLayers(plan.next.layers, [2]) && nextDriver?.kind === 'flick';
        const rest = new ReleasedFinger(g.hand, finger, model,
          !frontExit && !homeFrontExit && (!(unloaded || sliceExit) || !relaxed || largeRegrip),
          homeFrontExit ? 'homeFrontExit' : frontExit ? 'frontExit' : sliceExit ? 'sliceExit' : markedUpperDriver || frontToOppositeUpper ? 'formulaEnd' : undefined);
        if ((rest.holdHomeFrontExit || rest.holdFrontExit) && !rest.awaitingClearance)
          rest.frontSurface = this.hands[g.hand].halfPalm.contactSkin.captureHeldIndexSurface(rest.holdFrontExit && g.hand === 'R');
        if (three && finger === 'index' && plan.turn.axis === 'z' && sameLayers(plan.turn.layers, [1])
          && (g.style === 'topPush' || g.style === 'sliceNail') && !g.finger2) rest.sliceIndexSkin = 'driver';
        rest.parkedFrontIndex = !!plan.turn.parkFrontIndex && g.hand === 'R' && finger === 'index';
        // The opposite wrist can turn its outer column while this home
        // index stays off the unloaded front face. Sample its bend when the
        // pad clears F, before native withdrawal seats it back on B.
        const oppositeWrist = three && finger === 'index' && g.style === 'topPush' && !g.finger2
          && this.gripNames()[g.hand] === 'home' && (plainQuarter(plan.turn, 'z', [2], plan.turn.dir)
            || plainQuarter(plan.turn, 'z', [1, 2], plan.turn.dir))
          && plan.next && (plainQuarter(plan.next, 'x', [g.hand === 'L' ? 2 : 0], plan.next.dir)
            || plainQuarter(plan.next, 'x', g.hand === 'L' ? [1, 2] : [0, 1], plan.next.dir));
        const upperRelayMiddle = (order === 2 || order === 4) && finger === 'middle' && partner === finger
          && plan.turn.axis === 'y' && plan.turn.layers.includes(order - 1);
        const upperLeadToOppositeWrist = three && finger === 'index'
          && (partner === 'middle' || partner === 'ring' || !partner && g.style === 'upPush')
          && plan.turn.axis === 'y' && sameLayers(plan.turn.layers, [2]) && plan.next?.axis === 'x'
          && (plan.next.layers.length === 1 || isWidePair(plan.next))
          && nextDriver?.kind === 'weld' && !nextDriver.hands.includes(g.hand);
        const upperToOppositeWrist = upperRelayMiddle && plan.next?.axis === 'x'
          && plan.next.layers.length === (order === 2 ? 1 : 2) && nextDriver?.kind === 'weld' && !nextDriver.hands.includes(g.hand);
        const innerToUpper = order === 4 && finger === 'pinky' && this.usesFittedRingRelay(this.fourSeat)
          && plan.turn.axis === 'x' && plan.next?.axis === 'y' && plan.next.layers.includes(3)
          && nextDriver?.kind === 'flick' && !this.drivesDigit(nextDriver, g.hand, finger);
        const upperBrace = three && finger === 'index' && g.style === 'upPush' && !g.finger2
          && plan.turn.axis === 'y' && sameLayers(plan.turn.layers, [2]) && plan.turn.quarters === 1
          && plan.next && plainQuarter(plan.next, 'z', [2], plan.next.dir)
          && nextDriver?.kind === 'flick' && nextDriver.hand !== g.hand;
        if (upperBrace) rest.followingBrace = plan.next;
        if (cornerTransfer && direct) rest.nextRingCorner = plan.next;
        if (upperRelayMiddle || upperLeadToOppositeWrist || (direct || oppositeWrist || innerToUpper || markedUpperDriver || frontToOppositeUpper || sliceRingToUpper) && rest.awaitingClearance)
          rest.outgoingStroke = plan.turn;
        if (upperRelayMiddle && nextDriver?.kind === 'flick' && nextDriver.hand === g.hand
          && nextDriver.finger2 === finger && plan.next?.axis === 'y' && plan.next.layers.includes(order! - 1)) {
          rest.relayHandoff = plan.next;
          rest.stagedRelayPose = this.following?.relayPartner?.pose;
        }
        const bottomToWrist = three && g.style === 'bottomCornerPad' && finger === 'ring'
          && plan.next?.axis === 'x' && sameLayers(plan.next.layers, [g.hand === 'L' ? 2 : 0])
          && nextDriver?.kind === 'weld' && !nextDriver.hands.includes(g.hand);
        if (bottomToWrist) rest.outgoingStroke = plan.turn;
        if (oppositeWrist || upperToOppositeWrist || upperLeadToOppositeWrist || bottomToWrist) rest.nextWrist = plan.next;
        if (three && isWidePair(plan.turn)) rest.wideStroke = plan.turn;
        this.released.push(rest);
      }
    }
  }

  /** A half-turn wrist seat carries the flexion plane across the cube.
   * Sample the digit on the outgoing side of that sweep. */
  private hasHalfTurnReturn(hand: HandSide) {
    const seat = this.singleMarkSeat?.hand === hand ? this.singleMarkSeat : hand === 'L' ? this.leftRelaySeat : null;
    return this.cube?.order === 3 && !!seat && Math.abs(seat.wristAngle - this.hands![hand].gripAngle) > Math.PI / 2 + .01;
  }

  private advanceReleased(dt: number) {
    const hands = this.hands, order = this.cube?.order;
    if (!hands || !order || !this.released.length) return;
    const active = this.active;
    const turn: FollowingTurn = active ? { axis: active.axis, layers: [...active.layers], dir: active.dir || 1,
      quarters: active.halfTurn ? 2 : 1 } : { axis: 'y', layers: [0], dir: 1, quarters: 1 };
    const inverse = this.matrixWorld.clone().invert();
    for (const side of ['L', 'R'] as const) {
      hands[side].model.group.updateWorldMatrix(true, false);
      hands[side].model.group.updateMatrixWorld(true);
    }
    // Resolve in order so the second digit sees the first one's final pose.
    const fixedSupport = this.fixedUpperSupport;
    for (const rest of [...this.released]) {
      if (rest.hand === fixedSupport) continue;
      if (rest.awaitingClearance) {
        const h = hands[rest.hand];
        // Generic strokes can still be loaded on their last moving frame.
        // Retain a pose on the slowing part of their authored withdrawal.
        const gesture = active?.gesture;
        const handInUse = gesture?.kind === 'weld' ? gesture.hands.includes(rest.hand) : gesture?.hand === rest.hand;
        if (rest.releasing || order !== 3 && handInUse && !rest.outgoingStroke) {
          this.released.splice(this.released.indexOf(rest), 1);
          continue;
        }
        if (this.drivesDigit(gesture ?? undefined, rest.hand, rest.finger)
          || this.hasHalfTurnReturn(rest.hand) || this.regripFlag && h.recoverT < .88) continue;
        // Four-layer strokes can unload the digit while the fitted wrist is
        // still withdrawing. That separate clock owns the skin until it clears.
        // The wide grip can take longer to withdraw than its unloaded digit.
        // Once the pad clears both driven slabs, settle its local flexion
        // while the wrist and the supporting fingers finish their own motion.
        const mark = this.markedMotion;
        const wideClear = rest.wideStroke && !active && mark?.retreating && mark.plan.profile.nativeFront && mark.returning >= .2
          && mark.plan.hand === rest.hand && mark.plan.profile.finger === rest.finger
          && !(supportFaces(h.model, rest.finger, inverse, rest.wideStroke, order, 0) >> 6);
        if (rest.upperIndexPhase === 'unloading' || rest.parkedFrontIndex) {
          if (h.flickDecay > UPPER_INDEX_PARK_DECAY) continue;
          // Once the old layer stops, an index can leave a stationary
          // sticker as soon as the other pads can carry the next wrist turn.
          if (rest.upperIndexPhase === 'unloading' && rest.wideStroke && (h.reachT > 0 || h.flickDecay > 0)
            && (!ReleasedFinger.relaxed(h.model, rest.finger)
              || (supportFaces(h.model, rest.finger, inverse, rest.wideStroke, order, 0) >> 6)
                && (active || !rest.nextWrist || !this.wristHasSupport(rest.nextWrist, inverse)))) continue;
          rest.capture();
          if (!rest.parkedFrontIndex) rest.upperIndexPhase = 'parked';
          h.flickDecay = h.reachT = h.reachTarget = 0;
          continue;
        }
        // The reverse slice's tilted wrist carries the ring around the bottom
        // edge during withdrawal. Wait until that palm travel has mostly
        // settled before fixing the ring's local bend in the returning palm.
        // A tucked ring also needs this much room to uncurl past its pinky.
        if (rest.outgoingStroke && rest.finger === 'ring' && h.flickDecay * h.reachT > .40
          && (h.flickStyle === 'middleSlicePad' && h.flickFinger2 === 'middle' || rest.nextRingCorner)) continue;
        // A stopped top corner may already be the stationary back brace for
        // the opposite front flick. Keep the bend that actually seats it.
        const seatedBrace = !active && rest.followingBrace && ReleasedFinger.relaxed(h.model, rest.finger)
          && (supportFaces(h.model, rest.finger, inverse, rest.followingBrace, order, 0) & 63) !== 0;
        const oppositePocketWrist = order === 2 && rest.outgoingStroke?.axis === 'y' && rest.finger === 'middle'
          && gesture?.kind === 'weld' && !gesture.hands.includes(rest.hand);
        // The upper relay's middle finger still passes the lead index on
        // withdrawal. Keep the native clearance until that sweep has passed.
        if (rest.nextWrist && rest.finger === 'index' && rest.outgoingStroke?.axis === 'y'
          && rest.outgoingStroke.quarters === 2 && h.flickDecay > .34) continue;
        const supportedSideExit = !active && order === 3 && rest.nextWrist && rest.finger === 'index'
          && h.flickStyle === 'upPush' && !h.flickFinger2 && h.flickDecay <= .34
          && !rest.blocksTurnSweep(h.model, inverse, rest.nextWrist)
          && this.wristHasSupport(rest.nextWrist, inverse, 0, order, rest);
        const clearedForReuse = rest.outgoingStroke && (!active || oppositePocketWrist) && ReleasedFinger.relaxed(h.model, rest.finger)
          && (supportedSideExit || !(supportFaces(h.model, rest.finger, inverse, rest.outgoingStroke, order, 0) >> 6));
        // The ring braces the bottom row for the upper turn. Its relay
        // partner is already free as the fitted inner wrist finishes settling.
        const seat = this.fourSeat;
        const innerPinkyClear = order === 4 && rest.outgoingStroke?.axis === 'x' && rest.finger === 'pinky' && !active && seat?.returning
          && this.usesFittedRingRelay(seat) && seat.axis === 'x' && seat.progress <= .30
          && seat.gesture.kind === 'flick' && seat.gesture.hand === rest.hand
          && !supportFaces(h.model, rest.finger, inverse, rest.outgoingStroke, order, 0);
        // A marked upper pad can leave the sticker before its wrist finishes
        // retreating. Preserve its actual bend on that first unloaded frame.
        const markedPadClear = clearedForReuse && mark?.plan.profile.singleUpper
          && mark.plan.hand === rest.hand && mark.plan.profile.finger === rest.finger;
        if (seat?.returning && !innerPinkyClear || !seatedBrace && !clearedForReuse && (h.flickDecay > .25 || h.reachT > .25)
          || mark?.retreating && mark.returning < .75 && !wideClear && !markedPadClear) continue;
        if (!ReleasedFinger.relaxed(h.model, rest.finger)) {
          if (order === 3 && (h.flickDecay || h.reachT || this.isRegripping || rest.wideStroke && this.markedMotion?.retreating)) continue;
          this.released.splice(this.released.indexOf(rest), 1);
          continue;
        }
        rest.capture();
      }
      if (!active && rest.stagedRelayPose && !rest.releasing) {
        // The outgoing index can still be clearing after the layer stops.
        // Bring its partner toward the next stroke while the cube is seated.
        const fixed = { ...turn, layers: [] };
        rest.approachRelaySeat(rest.stagedRelayPose, dt, hands[rest.hand].model, inverse, fixed, order, 0,
          () => this.heldWithoutReleasedDigits(inverse, fixed, order));
      }
      if (active?.gesture?.kind === 'weld' && active.axis === 'x' && active.lastAngle !== 0
        && (rest.parkedFrontIndex || rest.returnWithWrist && active.gesture.hands.includes(rest.hand))) rest.releasing = true;
      // An opposite front flick needs the parked index back on the resting
      // grip. Start its landing with the flick, after the carrying wrist turn.
      const driver = active?.gesture;
      if (!rest.releasing && (rest.holdHomeFrontExit || rest.holdFrontExit)
        && driver?.kind === 'flick' && driver.hand !== rest.hand && driver.finger === 'index'
        && !driver.finger2 && plainQuarter(turn, 'z', [2], turn.dir)) {
        const grip = this.gripNames()[rest.hand];
        if (grip === 'down' || grip === 'home') rest.returnToGrip();
      }
      // The opposite index and middle can turn the upper corners past the
      // parked front pad twice. Withdraw with their first stroke, before a
      // corner displaces the unloaded pad at the end of the relay.
      if (order === 3 && rest.holdHomeFrontExit && !rest.releasing && active?.halfTurn
        && driver?.kind === 'flick' && driver.hand !== rest.hand && driver.finger2 === 'middle'
        && turn.axis === 'y' && sameLayers(turn.layers, [2])) rest.returnToGrip();
      const neighbors: ReturnType<typeof segmentBounds> = [];
      for (const side of ['L', 'R'] as const) {
        for (const name of Object.keys(hands[side].model.fingers) as FingerName[]) {
          if (side !== rest.hand || name !== rest.finger) neighbors.push(...segmentBounds(hands[side].model, name, inverse));
        }
      }
      const mark = this.markedMotion?.plan;
      const pinchSupport = mark && mark.hand !== rest.hand && (mark.profile.opposingPinch
        || mark.profile.nativeFront && mark.clearance[rest.hand] === 'y-high') && (rest.finger === 'thumb' || rest.finger === 'ring');
      const backBrace = this.markedMotion?.backThumbHomeBrace && rest.hand !== this.markedMotion.plan.hand && (rest.finger === 'thumb' || rest.finger === 'ring');
      const returningIndex = this.wideSupport?.upperFingerReturn?.plan.hand === rest.hand && rest.finger === 'index';
      const parkedFrontBrace = rest.upperIndexPhase === 'parked' && this.wideSupport?.frontHome
        && this.wideSupport.hand === rest.hand && !!this.wideSupport.upperApproach;
      // The column grip lists the index as a possible anchor. A front or
      // upper flick can leave it free when the ring already grips the strip.
      const column = this.wideSupport;
      const freeColumnIndex = (rest.holdHomeFrontExit || rest.outgoingStroke?.axis === 'y' && rest.finger === 'index')
        && rest.nextWrist && isWidePair(rest.nextWrist)
        && column?.pinchColumns && column.hand === rest.hand && !column.returning
        && !rest.releasing && !rest.blocksTurnSweep(hands[rest.hand].model, inverse, rest.nextWrist)
        && this.wristHasSupport(rest.nextWrist, inverse, active?.lastAngle ?? 0, order, rest);
      const seatedWideSupport = column?.holds(rest.hand, rest.finger) && !returningIndex && !parkedFrontBrace && !freeColumnIndex;
      const dedicatedSupport = order === 3 && (seatedWideSupport || !!pinchSupport || !!backBrace);
      if (returningIndex && rest.untilFormulaEnd && !rest.awaitingClearance && !rest.releasing
        && active?.axis === 'x' && driver?.kind === 'weld' && !driver.hands.includes(rest.hand)) {
        const model = hands[rest.hand].model;
        rest.tryFinalReturn(model, inverse, turn, order, active.lastAngle, faces => {
          const braces = supportFaces(model, 'thumb', inverse, turn, order, active.lastAngle)
            | supportFaces(model, 'ring', inverse, turn, order, active.lastAngle);
          return !(faces & ~braces);
        });
        if (rest.releasing) rest.returnWithWrist = true;
      }
      // Between two turns the entire cube is stationary. An imaginary bottom
      // cut would discount fingers bracing the same face across that cut.
      const supportTurn = !active && rest.nextRingCorner ? { ...turn, layers: [] }
        : !active && (rest.holdFrontExit || rest.holdHomeFrontExit || rest.holdSliceExit || rest.untilFormulaEnd || rest.terminalRelay || rest.finishingReturn)
        ? { ...turn, layers: Array.from({ length: order }, (_, i) => i) } : turn;
      const receiver = this.following?.overlay ?? this.arriving?.overlay;
      const preparing = receiver?.seat.hand === rest.hand && receiver.seat.finger === rest.finger;
      const partner = this.following?.relayPartner;
      // A cube rotation or a two-column wrist turn carries the palm. A free
      // middle finger can travel with it, unless the pad is still bearing load.
      const carriedPartner = order === 3 && (turn.layers.length === order || turn.axis === 'x' && isWidePair(turn))
        && partner?.atHandoff
        && partner.finger === 'middle' && this.following?.next.axis === 'y'
        && sameLayers(this.following.next.layers, [2]);
      if (active && this.following?.started && partner?.hand === rest.hand && partner.finger === rest.finger
        && !rest.awaitingClearance && !rest.releasing && !dedicatedSupport && driver
        && (driver.kind === 'weld' ? !driver.hands.includes(rest.hand) || carriedPartner : !this.drivesDigit(driver, rest.hand, rest.finger))
        && !hands[rest.hand].pinFinger) {
        const advanced = rest.approachRelaySeat(partner.pose, dt, hands[rest.hand].model, inverse, turn, order, active.lastAngle, faces => {
          for (const name of Object.keys(hands[rest.hand].model.fingers) as FingerName[]) {
            if (name !== rest.finger && !this.drivesDigit(driver, rest.hand, name)
              && !this.released.some(r => r.hand === rest.hand && r.finger === name))
              faces &= ~supportFaces(hands[rest.hand].model, name, inverse, turn, order, active.lastAngle);
            if (!faces) return true;
          }
          return false;
        });
        if (advanced && partner.atHandoff) rest.relayHandoff = this.following.next;
        rest.forStep = this.following.next.step;
      }
      if (preparing && receiver.weight > 0 && !receiver.seat.wideBrace && !dedicatedSupport
        && !rest.awaitingClearance && !rest.releasing) {
        rest.releaseForReuse(order);
        rest.forStep = (this.following?.next ?? this.arriving?.next)?.step;
      }
      // The resting pose overlays the native grip or upcoming finger seat. Ease
      // that overlay away while this wrist travels, independently for each digit.
      if (!this.regripFlag || hands[rest.hand].recoverT >= 1) rest.movingToNewGrip = false;
      const movingWrist = order === 3 && rest.movingToNewGrip && !hands[rest.hand].weldAxis
        && (preparing || this.needsReleasedDigit(this.restPlan?.next, rest.hand, rest.finger)
          || this.needsRestingIndex(rest, this.restPlan?.nextGesture, this.restPlan?.next));
      // Check the parked digit where this wrist turn will leave it. Its
      // current support and clearance still govern how soon it can unload.
      const ahead = this.following;
      const clearForReceiver = order === 3 && ahead?.started && ahead.overlay?.seat.readyHands
        && !ahead.overlay.seat.beforeRegrip && !ahead.overlay.seat.standbyOnly && !rest.releasing && !rest.awaitingClearance
        && driver?.kind === 'weld' && ahead.overlay.seat.hand !== rest.hand && hands[rest.hand].recoverT >= 1
        && (!driver.hands.includes(rest.hand) || turn.axis === 'x' && turn.layers.length === 1 && turn.quarters === 1
          // A parked down-grip index travels with its column. Its authored
          // withdrawal clears the opposite front stroke as that stroke starts.
          && !(rest.holdFrontExit && ahead.next.axis === 'z' && ahead.next.layers.includes(2)))
        && rest.blocksTurnSweep(hands[rest.hand].model, driver.hands.includes(rest.hand)
          ? new THREE.Matrix4().makeRotationAxis(AXIS_VEC[turn.axis], turn.dir * HALF_PI - hands[rest.hand].weldAngle).multiply(inverse)
          : inverse, ahead.next);
      if ((movingWrist || clearForReceiver) && !rest.releasing && !rest.awaitingClearance && !dedicatedSupport
        && !this.drivesDigit(driver ?? undefined, rest.hand, rest.finger)
        && hands[rest.hand].pinFinger !== rest.finger && (!active || rest.hand !== this.bottomQuarterSupport())
        && !this.cornerPinch && !this.supportTransition && !this.frontUpperGrip?.owns(rest.hand)
        && !this.withdrawsInnerWrist(this.fourSeat, rest.hand)
        && !(mark && (mark.hand === rest.hand ? mark.profile.supportContacts?.[rest.finger]
          : mark.profile.opposingPinch || mark.profile.singleUpper))) {
        // Between turns there is no moving slab. During a turn keep its actual
        // cut so a loaded pad cannot leave until another digit can support it.
        const contactTurn = active ? turn : { ...turn, layers: [] };
        const angle = active?.lastAngle ?? 0;
        rest.tryFinalReturn(hands[rest.hand].model, inverse, contactTurn, order, angle, faces => {
          for (const side of ['L', 'R'] as const) {
            for (const name of Object.keys(hands[side].model.fingers) as FingerName[]) {
              // A driver or another unloading digit cannot replace a stationary brace.
              if (this.drivesDigit(driver ?? undefined, side, name)
                || this.released.some(r => r.hand === side && r.finger === name)) continue;
              faces &= ~supportFaces(hands[side].model, name, inverse, contactTurn, order, angle);
              if (!faces) return true;
            }
          }
          return false;
        });
      }
      const handoff = rest.relayHandoff;
      const handingOff = handoff && driver?.kind === 'flick' && driver.hand === rest.hand && driver.finger2 === rest.finger
        && active?.axis === handoff.axis && sameLayers(active.layers, handoff.layers) && active.halfTurn
        && !rest.releasing;
      let independentlyBraced = !!freeColumnIndex;
      if (!independentlyBraced && (order === 3 || (order === 4 || order === 2) && rest.outgoingStroke?.axis === 'y' && rest.finger === 'middle') && !rest.awaitingClearance && !dedicatedSupport) {
        if (!active && (rest.outgoingStroke || rest.cleared && !rest.releasing && !rest.holdFrontExit && !rest.holdHomeFrontExit))
          independentlyBraced = !!rest.nextWrist && rest.finger === 'index' && rest.outgoingStroke?.axis === 'y'
            && !rest.blocksTurnSweep(hands[rest.hand].model, inverse, rest.nextWrist)
            && this.wristHasSupport(rest.nextWrist, inverse, 0, order, rest)
            || this.heldWithoutReleasedDigits(inverse, turn, order);
        else if (order === 2 && active && rest.outgoingStroke?.axis === 'y' && turn.axis === 'y' && driver?.kind === 'flick'
          && !this.drivesDigit(driver, rest.hand, rest.finger)) {
          const model = hands[rest.hand].model;
          independentlyBraced = (opposedThumbFaces(model, inverse, turn, active.lastAngle, order)
            & supportFaces(model, 'ring', inverse, turn, order, active.lastAngle)) !== 0;
        }
        else if (active && rest.outgoingStroke && rest.nextWrist && turn.axis === rest.nextWrist.axis && sameLayers(turn.layers, rest.nextWrist.layers))
          independentlyBraced = this.wristHasSupport(rest.nextWrist, inverse, active.lastAngle, order, rest);
      }
      const hand = hands[rest.hand];
      if (!active && rest.nextWrist && rest.finger === 'index' && hand.flickStyle === 'upperRingRelay'
        && !rest.releasing && !rest.awaitingClearance && hand.flickDecay > 0)
        rest.clearReturningPalm(hand.flickDecay);
      const backRing = !this.leftHandedA && hand.flickAxis === 'z' && hand.flickLayer === 'low'
        && hand.strokeLayers.length === 1 && hand.flickStyle === 'lowerHook' && hand.flickFinger === 'ring' && (!hand.flickFinger2 || hand.flickFinger2 === 'pinky');
      const reached = !active && order === 3 && !dedicatedSupport && rest.releasing
        && hand.reachTarget === 1 && hand.reachT === 1 && !hand.flickDecay;
      const seatedRing = reached && rest.finger === 'ring' && (hasBottomBackRelay(hand) || backRing);
      const hint = this.pendingHint;
      const frontIndex = reached && rest.finger === 'index' && hand.flickFinger === 'index' && !hand.flickFinger2
        && hand.flickStyle === 'downPush' && hint?.axis === 'z' && sameLayers(hint.layers, [2]) && hint.quarters === 1
        && !hint.explicit && !this.isRegripping && this.gripNames()[rest.hand] === 'down';
      const upperNail = reached && rest.finger === 'index' && hand.flickFinger === 'index' && !hand.flickFinger2
        && hand.flickStyle === 'upPush' && hint?.axis === 'y' && sameLayers(hint.layers, [2]) && hint.quarters === 1
        && !hint.explicit && !this.isRegripping && this.gripNames()[rest.hand] === 'home';
      const onNextBearing = upperNail ? () =>
        this.upperIndexTouches(rest.hand, hint.dir, true)
        && this.fixedGripWithoutDriver(rest.hand, { axis: hint.axis, layers: [...hint.layers], quarters: 1, dir: hint.dir }, inverse)
      : frontIndex ? () => {
        const next: FollowingTurn = { axis: hint.axis, layers: [...hint.layers], quarters: 1, dir: hint.dir };
        const bearing = frontQuarterBearing(3, hint.axis, hint.layers,
          { kind: 'flick', hand: rest.hand, finger: 'index', style: 'downPush' }, hint.dir);
        const pad = bearing && preparedSticker(hand.model, 'index', next, 3, false, bearing, inverse);
        return !!pad && !pad.hovering && this.fixedGripWithoutDriver(rest.hand, next, inverse);
      } : seatedRing ? () => {
        const dir = rest.hand === 'L' ? -1 : 1;
        const quarters = hand.flickFinger2 ? 2 : 1;
        const bearing = backRing ? backOuterStroke(3, dir, quarters).bearing : bottomBackCornerStroke(dir).bearing;
        const next: FollowingTurn = { axis: backRing ? 'z' : 'y', layers: [0], dir, quarters };
        const pad = preparedSticker(hand.model, rest.finger, next, order, false, bearing, inverse);
        if (!pad || pad.hovering) return false;
        if (!backRing || quarters === 1) return true;
        // A parked index may still be reaching the top brace after a grip change.
        return !this.isRegripping && this.fixedGripWithoutDriver(rest.hand, next, inverse, false, 'ring')
          && !!this.layerContact(hand.model)?.clearsTurnStart(next.axis, next.layers, dir, 3, 'pinky');
      } : undefined;
      if (!rest.apply(hands[rest.hand].model, neighbors, inverse, supportTurn, order, active?.lastAngle ?? 0, dt, dedicatedSupport,
        preparing ? receiver.weight : 0, handingOff ? Math.abs(active.lastAngle) : undefined, independentlyBraced, onNextBearing))
        this.released.splice(this.released.indexOf(rest), 1);
    }
  }

  finishAfterLastGrip() {
    this.stationaryRest = false;
    this.lowerPushThumbsSeated = false;
    this.releaseFormulaSupports();
  }

  private releaseFormulaSupports() {
    // F3/F5 are already the resting supports after a lower push. The next
    // regrip or incompatible turn releases them when it prepares its own pose.
    this.cornerPinch?.setSeated(false);
    this.leftWideTarget = this.pocketPushTarget = 0;
  }

  private prepareFrontToMarkedUpper(current: FollowingTurn, next: FollowingTurn) {
    if (this.posePreview || this.cube?.order !== 3 || this.singleMarkSeat || this.markedMotion || this.isRegripping
      || !plainQuarter(current, 'z', [2], current.dir) || next.axis !== 'y' || !sameLayers(next.layers, [2])
      || next.quarters !== 1 || next.dir === current.dir || next.annotation?.finger !== 'middle' || next.annotation.contact
      || next.push || next.pin || next.explicitPath) return;
    const grips = this.gripNames(), source = current.dir > 0 ? 'R' : 'L';
    const h = this.hands?.[source];
    if (grips.L !== 'home' || grips.R !== 'home' || h?.flickStyle !== 'topPush' || h.flickFinger !== 'index' || h.flickFinger2) return;
    const motion = this.createMarkedMotion({ ...next, annotation: next.annotation });
    if (motion?.plan.profile.singleUpper && motion.plan.hand !== source) return { motion, next };
  }

  stageFollowing(current: FollowingTurn, next?: FollowingTurn, continuesWithoutLookahead = false) {
    const hands = this.hands, order = this.cube?.order;
    this.stationaryRest = false;
    this.landedUpperHand = undefined;
    current = motionTurn(order, current);
    const hint = this.pendingHint;
    if (current.axis === 'x' && current.layers.length === 1 && current.quarters === 2
      && hint?.axis === current.axis && hint.quarters === 2 && sameLayers(hint.layers, current.layers))
      current = { ...current, dir: hint.dir };
    if (next) next = motionTurn(order, next);
    this.restPlan = { turn: current, next, continuesWithoutLookahead, sampled: false };
    for (const rest of this.released) {
      rest.preparingRelay = false;
      if (!this.needsReleasedDigit(next, rest.hand, rest.finger)) continue;
      // A pinned brace may need to return to grip. A driver waits for the
      // resolved finger seat, which may differ from the default grip.
      if (next?.pin?.hand === rest.hand && next.pin.finger === rest.finger) rest.returnToGrip();
      rest.forStep = next?.step;
    }
    this.following = undefined;
    this.upcomingUpperMiddle = undefined;
    const wideHandoff = order === 3 && !!next && (isWidePair(current) || isWidePair(next));
    if (this.leftHandedA || !hands || !order || !next || next.layers.length === order || this.upperCornerPhase || this.cornerPinch || this.supportTransition
      || current.pin || current.explicitPath || next.pin || next.explicitPath || current.layers.length === order && (current.axis === 'z' || !!current.landingGrips?.length)) return;
    this.upcomingUpperMiddle = this.prepareFrontToMarkedUpper(current, next);
    if (this.upcomingUpperMiddle) return;
    // From the down grip the right wrist and the future B0 sticker travel
    // together through R2. Approach in that moving frame using U's own stroke.
    if (order === 3 && current.axis === 'x' && sameLayers(current.layers, [2]) && current.dir === 1
      && current.quarters === 2 && !current.push && !current.annotation?.finger && !current.annotation?.contact
      && plainQuarter(next, 'y', [2], 1) && this.gripNames().R === 'down' && this.gripNames().L === 'home'
      && !this.singleMarkSeat && !this.fourSeat && !this.leftRelaySeat && !this.released.some(r => r.hand === 'R' && r.finger === 'index')) {
      this.upperCornerHand = 'R';
      this.upperCornerPhase = 'half-turn';
      return;
    }
    this.warmFollowingPreview();
    const preview = this.preview;
    if (!preview) return;
    const grips = { R: hands.R.grip, L: hands.L.grip, wristAngles: { R: hands.R.gripAngle, L: hands.L.gripAngle } };
    for (const seat of [this.singleMarkSeat, this.leftRelaySeat && { ...this.leftRelaySeat, hand: 'L' as const }]) {
      if (!seat) continue;
      grips[seat.hand] = gripQuat(seat.original);
      grips.wristAngles[seat.hand] = seat.wristAngle;
    }
    for (const saved of this.lessonSeat?.restore ?? []) {
      grips[saved.side] = gripQuat(saved.grip);
      grips.wristAngles[saved.side] = saved.angle;
    }
    const dir = this.pendingHint?.dir ?? current.dir;
    const end = simulateGrips([{ ...current, quarters: current.quarters * dir, writtenArc: !!this.pendingHint }], order, grips);
    // An overlay is local to its wrist frame. A lesson that must change
    // wrist frames will seat the finger on entry instead.
    const nextEntry = next.entry;
    const endGrips = { L: settledGripName(end.L, end.wristAngles.L), R: settledGripName(end.R, end.wristAngles.R) };
    if (!endGrips.L || !endGrips.R) return;
    if (nextEntry && (['L', 'R'] as const).some(side => needsLessonGrip(nextEntry, side, endGrips))) return;
    // Land the unloaded U index with its wrist before the opposite hand turns
    // the upper two layers. A fixed down-grip brace cannot clear the corner later.
    if (order === 3 && current.axis === 'x' && current.layers.length === 1 && current.quarters === 1
      && next.axis === 'y' && isWidePair(next) && next.layers.includes(2) && next.quarters === 1) {
      const wrist = current.layers[0] === 0 ? 'L' : current.layers[0] === 2 ? 'R' : undefined;
      if (wrist && endGrips[wrist] === 'down') {
        const rest = this.released.find(r => r.hand === wrist && r.finger === 'index' && r.untilFormulaEnd && !r.releasing);
        this.restPlan.wristBrace = rest;
        // The marked middle finger fixes the driver even on a cold preview.
        if (rest && !next.push && next.annotation?.finger === 'middle')
          rest.returnWithWrist = wideFlickHand(next.dir, next.annotation.contact === 'nail') !== wrist;
      }
    }
    const turn = { ...current, dir };
    const frontRelayIndex = order === 3 && turn.axis === 'y' && upperFrontPair(turn, next)
      && endGrips[dir > 0 ? 'R' : 'L'] === 'home';
    const key = [order, endGrips.L, endGrips.R, frontRelayIndex,
      ...end.L.toArray(), ...end.R.toArray(), next.axis, next.layers.join(','), next.dir, next.quarters,
      !!next.push, next.annotation?.finger, next.annotation?.contact, !!nextEntry?.downFrontNail, !!next.prepareUpperCorner].join('/');
    const frontHand = next.dir > 0 ? 'R' : 'L';
    const wristFront = oppositeWristToFront(order, current, next) && endGrips[frontHand] === 'home';
    const cached = wristFront || order === 3 && isWidePair(next) ? undefined : this.fingerSeats.get(key);
    if (cached) this.scheduleFollowingDriver(cached.gesture);
    if (!cached) {
      preview.setGrips(end.R, end.L, end.wristAngles);
      // Even-order front strokes select the driving finger from the displayed bearings.
      // setGrips updates the logical wrists; lay out both hands before querying those bearings.
      if (preview.hands) preview.tick(0, false, false);
    }
    this.following = { key, current: turn, next, frontRelayIndex, wideHandoff, frames: 0, resolved: !!cached, started: false, path: [], frontReach: wristFront ? [] : undefined,
      relayPartner: cached?.relayPartner, overlay: cached ? new FingerPreparation(cached, turn, order, wideHandoff) : undefined };
    // Resolve a normal native reach before the first displayed turn frame,
    // including on a cold cache. A longer regrip continues on subsequent ticks.
    this.resolveFollowing(this.following, preview, order === 3 ? 12 : wristFront || next.prepareUpperCorner ? 8 : 2);
  }

  /** The carrier turns only its outside column. The opposite home hand can
   * seat its complete marked stroke on the stationary side of that column. */
  private prepareMarkedWideDuringWrist(current: FollowingTurn, next: FollowingTurn, preview: HandsRig) {
    const motion = preview.markedMotion, hands = this.hands;
    if (!hands || !motion || this.cube?.order !== 3 || next.axis !== 'y'
      || !sameLayers(next.layers, [1, 2]) || next.push || next.pin || next.explicitPath
      || current.axis !== 'x' || current.layers.length !== 1 || current.layers[0] === 1
      || current.annotation || current.push || this.lessonSeat || this.markedMotion || this.wideSupport || this.isRegripping) return;
    const { hand, profile, start } = motion.plan;
    const carrier = current.layers[0] === 0 ? 'L' : 'R';
    if (hand === carrier || preview.gripNames()[carrier] !== 'down' || preview.gripNames()[hand] !== 'home'
      || this.gripNames()[hand] !== 'home' || start.x * (hand === 'R' ? 1 : -1) <= SIZE / 2
      || (profile.id !== 'middle-nail-wide' && profile.id !== 'middle-pad-wide')) return;
    const free = hands[hand];
    if (free.weldAxis || free.pinFinger || free.flickFinger || free.recoverT < 1
      || this.released.some(rest => rest.hand === hand && !rest.cleared)) return;
    return { motion: motion.freshApproach(), next };
  }

  private samplingApproach = false;

  private resolveFollowing(ahead: NonNullable<HandsRig['following']>, preview: HandsRig, steps = 2) {
    if (ahead.resolved || !preview.hands || !this.cube) return;
    const { current, next } = ahead;
    // Spread preparation over the current stroke; the render thread never runs a full secondary animation at once.
    for (let i = 0; i < steps && !ahead.resolved; i++) {
      ahead.resolved = ++ahead.frames > 90;
      const waiting = preview.prepareTwist(next.axis, next.layers, next.dir, next.quarters, next.push, next.pin,
        this.cube.order === 3 && !!next.prepareUpperCorner && (next.layers[0] === 0 ? "U'" : true), next.annotation, undefined, !!next.explicitPath, next.entry);
      // The opposed thumb rolls around a bevel at the end of its approach.
      // Sample that short arc before interpolating its bones in the live grip.
      const thumbApproach = this.cube.order === 3 && preview.hands[next.dir < 0 ? 'R' : 'L'].flickStyle === 'homeThumbLift';
      // Only the isolated rig samples a path. Keep the final contact frame
      // fully posed even when the preceding sample already reached its target.
      preview.samplingApproach = waiting;
      try { preview.tick(thumbApproach ? 6 : 32, false, false); }
      finally { preview.samplingApproach = false; }
      if (preview.getMarkedMotionProblem()) { ahead.resolved = true; break; }
      const profile = preview.markedMotion?.plan, hint = preview.pendingHint;
      const g: HandGesture = profile ? { kind: 'flick', hand: profile.hand, finger: profile.profile.finger, style: 'marked' }
        : gestureForLayers(next.axis, next.layers, hint?.dir ?? next.dir, preview.gripNames(), hint ?? { quarters: next.quarters }, this.cube!.order);
      if (profile) {
        const ready = this.prepareMarkedWideDuringWrist(current, next, preview);
        if (ready) {
          this.upcomingUpperMiddle = ready;
          this.scheduleFollowingDriver(g);
          ahead.resolved = true;
          return;
        }
      }
      const corner = next.prepareUpperCorner && preview.upperCornerPhase === 'preparing' && g.kind === 'weld';
      // The preflight has already chosen a support while its driver may
      // still be changing grips. The free hand needn't wait for that clock.
      const support = preview.wideSupport;
      if (this.cube.order === 3 && isWidePair(next) && support?.canSlideAlongFace && !support.returning
        && support.axis === next.axis && support.high === next.layers.includes(2)) ahead.supportGesture = support.gesture;
      if (waiting) {
        // Start unloading a retained driver while the preview is still seating
        // its neighbours. Only a committed native or marked plan owns a digit.
        if (g.kind === 'flick' && (profile || hint?.homeStroke)
          && !preview.isRegripping) this.scheduleFollowingDriver(g);
        if (corner) ahead.path.push(fingerPose(preview.hands[preview.upperCornerHand].model, 'index'));
        else if (g.kind === 'flick' && (hint || profile)) {
          const hand = preview.hands[g.hand];
          if (ahead.frontReach && g.style === 'topPush') {
            // Waiting for the support wrist can produce many identical final
            // poses. Only the moving part belongs to the index approach.
            if (hand.reachT <= (ahead.frontReach.at(-1) ?? 0) || hand.reachT >= 1) continue;
            ahead.frontReach.push(hand.reachT);
          }
          ahead.path.push(fingerPose(hand.model, g.finger));
        }
        continue;
      }
      ahead.resolved = true;
      this.scheduleFollowingDriver(g);
      if (corner) {
        const hand = preview.upperCornerHand;
        const model = preview.hands[hand].model;
        model.group.updateWorldMatrix(true, false);
        model.group.updateMatrixWorld(true);
        const bearing = { center: new THREE.Vector3(hand === 'R' ? SIZE : -SIZE, 1.5 * SIZE, SIZE), normal: new THREE.Vector3(0, 1, 0) };
        const sticker = preparedSticker(model, 'index', next, 3, false, bearing);
        if (sticker && !sticker.hovering) {
          const seat = { upperCorner: true, gesture: g, hand, finger: 'index' as const, nail: false, lowerPush: false,
            sticker, approach: [...ahead.path, fingerPose(model, 'index')] };
          if (this.fingerSeats.size >= 128) this.fingerSeats.delete(this.fingerSeats.keys().next().value!);
          this.fingerSeats.set(ahead.key, seat);
          ahead.overlay = new FingerPreparation(seat, current, 3, ahead.wideHandoff);
        }
        break;
      }
      if (support && this.cube.order === 3 && isWidePair(next)) {
        const fixed = { ...next, layers: [0, 1, 2].filter(layer => !next.layers.includes(layer)) };
        const side = support.backSeam ? (support.hand === 'L' ? 'R' : 'L') : support.hand;
        const model = preview.hands[side].model;
        // Attached skin updates its inverse bind matrix in updateMatrixWorld.
        // A warm landmark cache must see the same settled brace as a cold one.
        model.group.updateWorldMatrix(true, false);
        model.group.updateMatrixWorld(true);
        const anchors: readonly FingerName[] = support.backSeam ? ['thumb', 'index'] : support.anchors;
        ahead.braces = [];
        for (const finger of anchors) {
          if (this.drivesDigit(g, side, finger) || !support.holds(side, finger)) continue;
          const sticker = preparedSticker(model, finger, fixed, 3, false);
          if (sticker) ahead.braces.push({ hand: side, finger, sticker, approach: [fingerPose(model, finger)],
            nail: false, lowerPush: false, wideBrace: true });
        }
      }
      if (g.kind !== 'flick') break;
      const needsRegrip = preview.singleMarkSeat?.hand === g.hand || !!preview.leftRelaySeat && g.hand === 'L';
      if (needsRegrip && this.cube.order !== 3) break;
      preview.active = { axis: next.axis, layers: next.layers, cls: classifyLayers(next.layers, this.cube!.order),
        dir: hint?.dir ?? next.dir, lastAngle: 0, gesture: g, halfTurn: next.quarters === 2 };
      preview.beginGesture(g, next.axis);
      preview.driveGesture(g, next.axis, 0);
      preview.applyHand(g.hand, false);
      const model = preview.hands[g.hand].model;
      model.group.updateWorldMatrix(true, false);
      model.group.updateMatrixWorld(true);
      if (g.finger2 && !needsRegrip) {
        const sliceRelay = this.cube.order === 3 && next.axis === 'x' && sameLayers(next.layers, [1])
          && g.style === 'middleSlicePad' && g.finger === 'ring' && g.finger2 === 'middle';
        const atHandoff = (sliceRelay || next.axis === 'y' && (sameLayers(next.layers, [this.cube.order - 1])
          || this.cube.order === 4 && sameLayers(next.layers, [2, 3]))
          && g.finger === 'index' && g.finger2 === 'middle') && !next.push && !next.pin && !next.explicitPath;
        if (atHandoff) {
          // The middle is still at rest when the index begins. Sample its own
          // starting bend, then restore zero before measuring the index seat.
          // The larger top layer still carries the leading index through
          // this lane. Stage its partner short of full contact until it clears.
          preview.active.lastAngle = preview.active.dir * (this.cube.order === 2 ? HALF_PI : Math.PI / 3);
          preview.driveGesture(g, next.axis, preview.active.lastAngle);
          preview.applyHand(g.hand, false);
        }
        ahead.relayPartner = { hand: g.hand, finger: g.finger2, pose: fingerPose(model, g.finger2), atHandoff };
        if (atHandoff) {
          preview.active.lastAngle = 0;
          preview.driveGesture(g, next.axis, 0);
          preview.applyHand(g.hand, false);
          model.group.updateWorldMatrix(true, true);
          model.group.updateMatrixWorld(true);
        }
      }
      const nail = preview.markedMotion ? preview.markedMotion.contact === 'nail'
        : next.annotation?.contact === 'nail' && g.style !== 'frontThumbPad' && g.style !== 'backThumbPad' || g.style === 'lowerPush' || isNativeNailStroke(g.style);
      // M and M′ share the bottom-back edge, but start on different faces.
      // Use the receiving stroke's own surface even when the outgoing turn is marked.
      const ringSlice = this.cube.order === 3 && next.axis === 'x' && sameLayers(next.layers, [1])
        && next.quarters === 1 && !g.finger2 && g.hand === 'L' && g.finger === 'ring'
        && (g.style === 'middleSliceNail' || g.style === 'middleSlicePad');
      const ringNormal = ringSlice ? (g.style === 'middleSliceNail'
        ? new THREE.Vector3(0, -1, 0) : new THREE.Vector3(0, 0, -1)) : undefined;
      const ringBearing = ringNormal && { center: new THREE.Vector3(0, -SIZE, -SIZE).addScaledVector(ringNormal, SIZE / 2), normal: ringNormal };
      const expected = hint?.homeStroke?.bearing ?? ringBearing ?? frontQuarterBearing(this.cube!.order, next.axis, next.layers, g, next.dir);
      const bearing = profile ? { center: profile.start, normal: profile.normal } : expected
        && { center: expected.center.clone().multiplyScalar(3 / this.cube!.order), normal: expected.normal };
      let sticker = preparedSticker(model, g.finger, next, this.cube.order, nail, bearing);
      if (!sticker && profile && this.cube.order === 3 && isWidePair(next)) {
        const contact = markedStartContact(model, preview, profile);
        if (contact && contact.distance <= 3 && contact.facing <= -.9) sticker = calibratedSticker(profile.start, profile.normal, next);
      }
      // The thumb approaches U6 from outside the front corner. Its authored
      // slot permits pre-shaping before the pad lands on the sticker.
      const upperFrontStart = this.cube.order === 3 && !sticker && g.style === 'frontThumbPad';
      const thumbStart = upperFrontStart ? { center: new THREE.Vector3(g.hand === 'L' ? -SIZE : SIZE, 1.5 * SIZE, SIZE),
        normal: new THREE.Vector3(0, 1, 0) } : undefined;
      const markedApproach = !!(current.annotation?.finger || current.annotation?.contact) && !ahead.braces?.length;
      const standbyTarget = this.cube.order === 3 && !sticker
        ? thumbStart ?? ringBearing ?? (markedApproach ? bearing : undefined) : undefined;
      if (standbyTarget) {
        // A calibrated target allows a checked approach. Only measured skin
        // contact may satisfy the receiving stroke's normal start gate.
        sticker = calibratedSticker(standbyTarget.center, standbyTarget.normal, next);
        if (sticker) sticker.hovering = true;
      }
      if (sticker) {
        const readyHands = !needsRegrip && !sticker.hovering && this.needsReach(g, next.axis, next.layers) ? { L: handSeat(preview.hands.L.model), R: handSeat(preview.hands.R.model) } : undefined;
        let fixedContacts: FingerSeat['fixedContacts'];
        if (readyHands && this.cube.order === 3) {
          fixedContacts = { L: {}, R: {} };
          const inverse = preview.matrixWorld.clone().invert();
          for (const side of ['L', 'R'] as const) {
            const support = preview.hands[side].model;
            // Refresh the attached skin as well as the bones before measuring the brace.
            support.group.updateWorldMatrix(true, false);
            support.group.updateMatrixWorld(true);
            for (const name of Object.keys(support.fingers) as FingerName[]) {
              if (side !== g.hand || name !== g.finger)
                fixedContacts[side][name] = supportFaces(support, name, inverse, next, 3, 0) & 63;
            }
          }
        }
        const pose = fingerPose(model, g.finger);
        const frontRelayIndex = ahead.frontRelayIndex && !needsRegrip && g.style === 'topPush'
          && g.finger === 'index' && g.hand === (current.dir > 0 ? 'R' : 'L');
        const frontReach = !needsRegrip && ahead.frontReach?.length && ahead.frontReach.length === ahead.path.length
          && g.style === 'topPush' && g.finger === 'index' && !g.finger2 && g.hand === (next.dir > 0 ? 'R' : 'L')
          ? [0, ...ahead.frontReach, 1] : undefined;
        const approach = upperFrontStart ? [pose] : [...ahead.path, pose];
        if (frontReach) approach.unshift(fingerPose(this.hands![g.hand].model, g.finger));
        const seat = { frontReach, frontRelayIndex, fixedContacts, relayPartner: ahead.relayPartner, gesture: g, hand: g.hand, finger: g.finger, approach,
          thumbBracePose: this.cube.order === 3 && readyHands && g.style === 'homeThumbLift' ? fingerPose(model, 'index') : undefined,
          standbyOnly: !!standbyTarget,
          upperSideNail: next.axis === 'y' && sameLayers(next.layers, [2]) && next.quarters === 1
            && nail && g.style === 'upPush' && g.finger === 'index',
          slicePress: this.cube.order === 3 && next.axis === 'z' && sameLayers(next.layers, [1])
            && next.quarters === 1 && g.style === 'topPush' && g.finger === 'index' && !nail,
          nail, sticker, readyHands, beforeRegrip: needsRegrip, lowerPush: g.style === 'lowerPush' };
        // A standby inferred from an outgoing mark is specific to this handoff.
        const reusable = !standbyTarget || !!thumbStart || !!ringBearing;
        if (reusable && !needsRegrip && !frontReach && (this.cube.order !== 3 || !isWidePair(next))) {
          if (this.fingerSeats.size >= 128) this.fingerSeats.delete(this.fingerSeats.keys().next().value!);
          this.fingerSeats.set(ahead.key, seat);
        }
        ahead.overlay = new FingerPreparation(seat, current, this.cube.order, ahead.wideHandoff);
      }
    }
  }

  private transferUpperFront() {
    const arrival = this.arriving;
    if (!arrival?.upperFront || arrival.release || arrival.returnFinger || this.active || this.isRegripping
      || this.cornerPinch || this.singleMarkSeat || this.leftHandedA || !this.hands) return;
    const { hand, finger } = arrival.overlay.seat;
    const h = this.hands[hand], outgoing = finger === 'index' ? 'middle' : 'index';
    const upper = arrival.next.axis === 'y';
    const withdrawing = upper ? h.flickStyle === 'topPush' && h.flickAxis === 'z' && (h.flickDecay > 0 || h.reachT > 0)
      : this.markedMotion?.plan.profile.singleUpper && this.markedMotion.retreating;
    if (!withdrawing || upper && h.flickDecay > 0) return;
    const inverse = this.matrixWorld.clone().invert();
    const seat = arrival.overlay.seat;
    if (!upper && arrival.overlay.weight >= .999 && !arrival.overlay.unloadedPose) {
      const contact = preparedSticker(h.model, finger, arrival.next, 3, seat.nail, seat.sticker, inverse);
      if (contact && !contact.hovering) arrival.overlay.unloadedPose = fingerPose(h.model, finger);
    }
    if (!clearsOuterSweep(h.model, outgoing, upper ? 'y' : 'z', inverse)) return;
    // Continue the unloaded digit from its displayed joint angles while the
    // receiving stroke takes ownership of its own pad and the support grip.
    const old = this.released.findIndex(r => r.hand === hand && r.finger === outgoing);
    if (old >= 0) this.released.splice(old, 1);
    const rest = new ReleasedFinger(hand, outgoing, h.model, false, 'handoff');
    this.released.push(rest);
    arrival.returnFinger = rest;
    if (upper) {
      // The marked middle finger needs the index out of its sweep. Blend
      // straight from the displayed bend into the marked support pose.
      rest.outgoingStroke = arrival.overlay.current;
      rest.releaseForReuse(3);
      h.flickDecay = h.reachT = h.reachTarget = 0;
    } else {
      const next = arrival.next;
      const g = seat.gesture;
      if (g?.kind === 'flick' && g.style === 'topPush' && g.finger === 'index' && arrival.overlay.weight >= .999) {
        const contact = preparedSticker(h.model, finger, next, 3, seat.nail, seat.sticker, inverse);
        if (contact && !contact.hovering) {
          this.seatFlick(g, next.axis, [...next.layers], next.dir, true);
          h.reachT = 1;
        }
      }
      this.markedMotion = null;
    }
  }

  private indexOccupiesFront(side: HandSide) {
    return segmentBounds(this.hands![side].model, 'index', this.matrixWorld.clone().invert())
      .some(segment => segment.max[2] >= SIZE / 2);
  }

  /** A stationary cube can stay clamped by a thumb and an opposing pad
   * while a different, already unloaded digit moves to its next sticker. */
  private heldWithoutReleasedDigits(inverse: THREE.Matrix4, turn: FollowingTurn, order = 3) {
    const fixed = { ...turn, layers: [] };
    return (['L', 'R'] as const).some(side => {
      const model = this.hands![side].model;
      const free = (finger: FingerName) => !this.released.some(r => r.hand === side && r.finger === finger);
      if (!free('thumb')) return false;
      const opposed = opposedThumbFaces(model, inverse, fixed, 0, order);
      return opposed !== 0 && (['middle', 'ring', 'pinky', 'index'] as const).some(finger =>
        free(finger)
        && (supportFaces(model, finger, inverse, fixed, order, 0) & opposed) !== 0);
    });
  }

  /** Both hands touch the fixed slab. The opposing contacts can span hands. */
  private fixedGripWithoutDriver(driver: HandSide, turn: FollowingTurn, inverse: THREE.Matrix4,
    settledWrist = false, digit: 'index' | 'middle' | 'ring' = 'index') {
    let opposingFaces = 0, fingerFaces = 0;
    for (const side of ['L', 'R'] as const) {
      const model = this.hands![side].model;
      // After the wrist settles, an unloaded partner can still bear on
      // the fixed slab. Count only a stationary pad with live contact.
      const free = (name: FingerName) => !this.released.some(rest => rest.hand === side && rest.finger === name
        && !(settledWrist && side === driver && (name === 'ring' || name === 'middle')
          && !rest.releasing && !rest.awaitingClearance && !rest.movingToNewGrip && !rest.preparingRelay));
      const thumb = free('thumb') ? opposedThumbFaces(model, inverse, turn, 0) : 0;
      let pads = 0;
      for (const name of ['index', 'middle', 'ring', 'pinky'] as const) {
        if ((side !== driver || name !== digit) && free(name))
          pads |= supportFaces(model, name, inverse, turn, 3, 0) & 63;
      }
      if (!thumb && !pads) return false;
      opposingFaces |= thumb;
      fingerFaces |= pads;
    }
    return (opposingFaces & fingerFaces) !== 0;
  }

  private wristHasSupport(target: FollowingTurn, inverse: THREE.Matrix4, angle = 0, order = 3, unloaded?: ReleasedFinger,
    stationaryFingers?: readonly FingerName[]) {
    const driver = target.layers.includes(order - 1) ? 'R' : 'L';
    const usual = ['ring', 'thumb', 'middle'] as const;
    return (['L', 'R'] as const).every(hand => (hand === driver ? usual : stationaryFingers ?? usual).some(finger => {
      if (unloaded?.hand === hand && unloaded.finger === finger) return false;
      const faces = supportFaces(this.hands![hand].model, finger, inverse, target, order, angle);
      return hand === driver ? faces >> 6 : faces & 63;
    }));
  }

  /** A wrist can carry its own free index, or turn across the cut from it.
   * Require a loaded pad on each slab before giving the layer to the wrist. */
  private clearedSliceWrist(next?: { axis: Axis; layers: readonly number[]; dir: number; quarters: number }): HandSide | undefined {
    if (!this.hands || this.cube?.order !== 3 || this.isRegripping || this.cornerPinch || this.wideSupport) return;
    const grips = this.gripNames();
    if (grips.L !== 'home' || grips.R !== 'home') return;
    for (const side of ['L', 'R'] as const) {
      const h = this.hands[side], target = h.sliceWristNext;
      if (!target || !isSliceNail(h.flickStyle) || h.flickDecay <= 0 || h.pinReachT
        || next && (next.axis !== target.axis || next.dir !== target.dir || next.quarters !== target.quarters
          || !sameLayers(target.layers, next.layers))) continue;
      const inverse = this.matrixWorld.clone().invert();
      const segments = segmentBounds(h.model, 'index', inverse);
      if (!segments.length || !segments.every(s => side === 'R' ? s.min[0] > SIZE / 2 + 1 : s.max[0] < -SIZE / 2 - 1)) continue;
      if (this.wristHasSupport(target, inverse)) return side;
    }
  }

  /** An opposite thumb or index can unload behind the new layer while the seated index starts. */
  private clearedOppositeRelease(): HandSide | undefined {
    const arrival = this.arriving;
    if (!this.hands || this.cube?.order !== 3 || !arrival || arrival.release || arrival.overlay.weight < .999) return;
    const { next, overlay: { seat } } = arrival;
    const slicePress = seat.slicePress && plainQuarter(next, 'z', [1], next.dir);
    if (next.quarters !== 1 || !sameLayers(next.layers, [2]) && !slicePress || (next.axis !== 'y' && next.axis !== 'z')
      || next.push || next.pin || next.explicitPath || next.annotation?.finger
      || seat.finger !== 'index' || seat.standbyOnly || !seat.sticker || this.isRegripping || this.wideSupport) return;
    const side = seat.hand === 'R' ? 'L' : 'R', h = this.hands[side];
    const digit = h.flickFinger;
    const fromFront = next.axis === 'y' && (digit === 'thumb' && h.flickStyle === 'homeThumbLift'
      || digit === 'index' && h.flickStyle === 'topPush' && h.flickAxis === 'z' && sameLayers(h.strokeLayers, [1]));
    const fromUpper = next.axis === 'z' && digit === 'index' && h.flickStyle === 'upPush';
    // On a fast R the slice index can still be withdrawing below the U cut
    // when the opposite index has already seated its nail for the third move.
    const wrist = h.sliceWristNext, prior = arrival.overlay.current;
    const afterWrist = !!wrist && isSliceNail(h.flickStyle) && prior.axis === 'x' && prior.dir === wrist.dir
      && sameLayers(prior.layers, wrist.layers) && prior.quarters === 1 && digit === 'index'
      && side === (prior.layers[0] === 2 ? 'R' : 'L') && next.axis === 'y' && seat.nail && next.annotation?.contact === 'nail';
    if (next.annotation?.contact && !afterWrist) return;
    if (!digit || !(fromFront || fromUpper || afterWrist) || h.flickFinger2 || h.flickDecay <= 0 || h.pinReachT) return;
    const grips = this.gripNames();
    if (afterWrist ? grips[seat.hand] !== 'home' : grips.L !== 'home' || grips.R !== 'home') return;
    const inverse = this.matrixWorld.clone().invert();
    if (slicePress) {
      // The central slab stays between the same two z planes through its
      // entire turn. All three phalanges must be outside the cut.
      const segments = segmentBounds(h.model, digit, inverse);
      if (!segments.length || !(segments.every(s => s.max[2] < -SIZE / 2 - 1)
        || segments.every(s => s.min[2] > SIZE / 2 + 1))) return;
    } else if (!clearsOuterSweep(h.model, digit, next.axis, inverse)) return;
    const contact = preparedSticker(this.hands[seat.hand].model, 'index', next, 3, seat.nail, seat.sticker, inverse);
    if (!contact || contact.hovering) return;
    if ((supportFaces(this.hands.L.model, 'ring', inverse, next, 3, 0) & 63)
      && (supportFaces(this.hands.R.model, 'ring', inverse, next, 3, 0) & 63)) return side;
  }

  /** Both wrists and every loaded digit must already match the next authored start pose. */
  private preparedUpperHandoff(): HandSide | undefined {
    const arrival = this.arriving;
    if (!arrival || arrival.release || !this.hands || this.active || this.cube?.order !== 3) return;
    const { overlay, next } = arrival, { current, seat } = overlay;
    const ready = seat.readyHands;
    if (!ready || overlay.weight < .999 || current.axis !== 'y' || !sameLayers(current.layers, [2])
      || current.push || current.annotation?.finger || current.annotation?.contact || next.annotation?.finger || next.annotation?.contact) return;
    const source = current.dir > 0 ? 'R' : 'L';
    const previous = this.hands[source];
    if (previous.flickAxis !== 'y' || previous.flickLayer !== 'high' || previous.flickFinger !== 'index'
      || previous.flickDecay <= 0 || previous.reachT || previous.pinReachT) return;
    const grips = this.gripNames();
    if (grips.L !== 'home' || grips.R !== 'home') return;
    const ringPush = next.axis === 'y' && sameLayers(next.layers, [0]) && next.push && next.quarters === 1
      && seat.finger === 'ring' && seat.nail;
    const front = next.axis === 'z' && sameLayers(next.layers, [2]) && !next.push && next.quarters === 1
      && seat.finger === 'index' && source !== seat.hand;
    if (!ringPush && !front) return;
    const relay = previous.flickStyle === 'downPush' && previous.flickFinger2 === 'middle';
    if (relay) {
      if (current.quarters !== 2 || source === seat.hand) return;
      if (front) {
        const inverse = this.matrixWorld.clone().invert();
        if (!clearsOuterSweep(previous.model, 'index', 'z', inverse) || !clearsOuterSweep(previous.model, 'middle', 'z', inverse)) return;
        const hit = preparedSticker(this.hands[seat.hand].model, 'index', next, 3, seat.nail, seat.sticker, inverse);
        if (!hit || hit.hovering) return;
      }
    } else if (current.quarters !== 1 || previous.flickStyle !== 'indexHook' || previous.flickFinger2) return;
    if (front && !relay && !arrival.frontHandoff && this.indexOccupiesFront(source)) return;
    for (const side of ['L', 'R'] as const) {
      const returning = (finger: FingerName) => finger === 'index' && (ringPush || side === source)
        || relay && side === source && finger === 'middle';
      if (!matchesHandSeat(this.hands[side].model, ready[side], returning)) return;
    }
    return source;
  }

  /** A single outer wrist carries its own column. The opposite hand can
   * slide along stationary stickers while keeping its opposing pads loaded. */
  private prepareFollowingBrace(ahead: NonNullable<HandsRig['following']>, gesture: HandGesture) {
    const { current, next, supportGesture } = ahead;
    if (!supportGesture || this.wideSupport || !this.restPlan || !this.hands || this.isRegripping
      || gesture.kind !== 'weld' || gesture.hands.length !== 1 || current.axis !== 'x' || current.layers.length !== 1
      || current.layers[0] === 1 || current.pin || current.explicitPath || this.markedMotion || this.cornerPinch
      || next.entry || this.supportTransition || this.lessonSeat || this.singleMarkSeat) return;
    const driver = gesture.hands[0];
    if (supportGesture.kind !== 'flick' || supportGesture.hand !== driver) return;
    const side = driver === 'R' ? 'L' : 'R';
    const h = this.hands[side];
    if (h.weldAxis || h.pinFinger || h.flickFinger || h.recoverT < 1 || this.upperIndexReturn?.hand === side
      || this.released.some(rest => rest.hand === side && rest.holdFrontExit)) return;
    const support = this.placeWideSupport(next.axis, next.layers.includes(2), supportGesture);
    if (support.canSlideAlongFace) this.restPlan.earlyBrace = support;
    else this.wideSupport = null;
    ahead.supportGesture = undefined;
  }

  private advanceFollowing(dt: number, refreshSkin?: WidePreparationSkin) {
    const active = this.active, gesture = active?.gesture, ahead = this.following, preview = this.preview;
    if (this.arriving) {
      const entry = this.arriving;
      const seat = entry.overlay.seat;
      const nativeOwnsFinger = gesture?.kind === 'flick' && gesture.hand === seat.hand && gesture.finger === seat.finger
        || seat.upperCorner && gesture?.kind === 'weld' && this.upperCornerPhase === 'turning'
        || seat.wideBrace && this.wideSupport?.holds(seat.hand, seat.finger);
      if (this.fixedUpperSupport === seat.hand || nativeOwnsFinger && !entry.release && active?.axis === entry.next.axis && sameLayers(active.layers, entry.next.layers)) {
        // Preserve the displayed support pose or hand the prepared finger to its stroke.
        this.arriving = undefined;
      } else if (!this.wideSupport?.frontIndexPose || entry.release) {
        // A carried column index already has a continuous path into F.
        const h = this.hands![seat.hand];
        const enteringGrip = seat.beforeRegrip && !entry.release
          && (this.singleMarkSeat?.hand === seat.hand && !this.singleMarkSeat.returning
            || seat.hand === 'L' && this.leftRelaySeat && !this.leftRelaySeat.returning);
        // A wrist settling after a baked half-grip turn can keep its planned
        // contact. A regrip on the opposite wrist also leaves this finger seated.
        const changingWristFrame = this.isRegripping && h.recoverT < 1 && !h.halfSeatRelease;
        if (gesture || changingWristFrame && !enteringGrip) entry.release = true;
        const brace = this.wideSupport;
        const mark = this.markedMotion;
        const markedReach = mark?.plan.hand === seat.hand && mark.plan.profile.finger === seat.finger ? mark.preparation : 0;
        const nativeReach = seat.upperCorner && this.upperCornerPhase === 'preparing' ? h.reachT
          : enteringGrip ? h.recoverT : seat.wideBrace && brace && !brace.returning && brace.axis === entry.next.axis
          && brace.high === entry.next.layers.includes(entry.overlay.order - 1) && brace.holds(seat.hand, seat.finger) ? brace.weight
          : h.flickFinger === seat.finger && h.flickAxis === entry.next.axis && h.reachTarget && !h.flickDecay ? h.reachT
          : entry.upperFront ? markedReach : mark?.preparation ?? 0;
        // A standby pose has no loaded contact. Give the native reach full
        // control before its final approach to the corner.
        // The thumb is on D0/D2 already. Keep it there while the index
        // takes its top brace; the native reach starts back at the front edge.
        // The side nail can also land before the supporting wrist settles.
        // Recheck its clearance without blending back through the rear pad.
        const seated = !entry.release && entry.overlay.order === 3 && entry.overlay.weight === 1
          && !seat.beforeRegrip && !seat.standbyOnly && seat.gesture?.kind === 'flick'
          && (seat.gesture.style === 'homeThumbLift' || seat.upperSideNail && seat.gesture.style === 'upPush'
            || seat.gesture.style === 'topPush' && seat.finger === 'index' && !seat.gesture.finger2
              && plainQuarter(entry.next, 'z', [2], entry.next.dir) && !entry.next.entry);
        const nativeShare = seated ? 0 : THREE.MathUtils.smoothstep(nativeReach, 0, seat.standbyOnly ? .55 : 1);
        this.applyPreparation(entry.overlay, entry.overlay.current.dir * entry.overlay.current.quarters * HALF_PI,
          entry.release ? 0 : entry.upperFront ? 1 : entry.overlay.weight, dt, nativeShare, refreshSkin);
        if (!entry.release && !active && seat.thumbBracePose)
          this.prepareThumbBrace(entry.overlay, entry.overlay.current.dir * HALF_PI, dt);
        if (enteringGrip && h.recoverT >= 1 || entry.release && entry.overlay.weight === 0) this.arriving = undefined;
      }
    }
    if (!ahead || !active || !gesture || !preview || !this.hands) return;
    const { current } = ahead;
    if (current.axis !== active.axis || !sameLayers(current.layers, active.layers) || current.dir !== active.dir
      || this.cube?.table.groups[active.axis][active.layers[0]].isDragging) {
      this.following = undefined;
      return;
    }
    if (this.markedMotion?.backMiddleNail || gesture.kind === 'flick' && (gesture.style === 'backThumbPad' || active.axis === 'z' && gesture.style === 'lowerHook' && gesture.finger2 === 'pinky')) {
      // Both grips are fixed through this stroke. Stage the next move after it finishes.
      this.following = undefined;
      return;
    }
    ahead.started = true;
    // Keep the receiver on schedule across missed render frames. Cap preview work per tick.
    this.resolveFollowing(ahead, preview, THREE.MathUtils.clamp(Math.ceil(dt / 8), 2, 8));
    this.prepareFollowingBrace(ahead, gesture);
    // On a column turn the stationary thumb and ring can keep the strip
    // pinched while the index moves to the next upper side sticker.
    // FingerPreparation checks the remaining loaded contacts and swept skin.
    const stationaryHand = this.fixedUpperSupport ?? this.bottomQuarterSupport();
    const occupied = (seat: FingerSeat) => {
      const { hand, finger } = seat;
      const mark = this.markedMotion;
      const freeColumnIndex = (ahead.overlay?.seat === seat ? ahead.overlay.stationaryColumnNail
        : ahead.waitingDriver?.seat === seat && ahead.waitingDriver.stationaryColumnNail) && !ahead.next.wideColumnHold;
      const markedSupport = mark && (mark.plan.hand === hand
        ? mark.plan.profile.finger === finger || !!mark.plan.profile.supportContacts?.[finger]
        : mark.backThumbHomeBrace || !!mark.plan.profile.opposingPinch || mark.topPinch != null);
      const needsFreePalm = seat.beforeRegrip && !ahead.wideHandoff;
      const carriesTurn = gesture.kind === 'weld' ? gesture.hands.includes(hand) : gesture.hand === hand;
      // The palm slide owns this brace; its index is still parked while the
      // other hand starts the upper flick. A separate reach would pose it twice.
      const parkedFrontBrace = seat.wideBrace && finger === 'index' && ahead.next.axis === 'z'
        && sameLayers(ahead.next.layers, [1, 2]) && active.upperEntry && gesture.kind === 'flick'
        && gesture.hand !== hand && this.released.some(rest => rest.hand === hand && rest.upperIndexPhase === 'parked');
      return parkedFrontBrace || hand === stationaryHand || needsFreePalm && carriesTurn
        || gesture.kind === 'weld' && gesture.hands.includes(hand) && finger === 'thumb'
        || this.lessonSeat?.restore.some(saved => saved.side === hand)
        || this.withdrawsInnerWrist(this.fourSeat, hand) || this.singleMarkSeat?.hand === hand
        || this.leftRelaySeat && hand === 'L' || this.wideSupport?.holds(hand, finger) && !freeColumnIndex
        || markedSupport || this.supportTransition || this.cornerPinch
        || gesture.kind === 'flick' && gesture.hand === hand
          && (gesture.finger2 === finger || gesture.finger === finger && (!gesture.finger2 || seat.wideBrace));
    };
    // The next driver's being occupied does not tie up its bracing hand.
    // Use the actual next fixed-strip bearings, while the current grip still owns its loaded pads.
    if (ahead.overlay?.seat.finger === 'index' && this.upperIndexReturn?.hand === ahead.overlay.seat.hand) return;
    if (ahead.overlay && occupied(ahead.overlay.seat)) {
      // A grip or clearance can own the driver for only part of the turn.
      // Recheck a still-unstarted reach on every frame, including while
      // another digit is being placed on its brace.
      if (!ahead.overlay.seat.wideBrace && !ahead.overlay.weight &&
        (this.cube?.order === 3 || !isWidePair(current) && this.wideSupport?.holds(ahead.overlay.seat.hand, ahead.overlay.seat.finger)))
        ahead.waitingDriver = ahead.overlay;
      ahead.overlay = undefined;
    }
    if (ahead.waitingDriver && !occupied(ahead.waitingDriver.seat) && !ahead.overlay?.weight) {
      ahead.overlay = ahead.waitingDriver;
      ahead.waitingDriver = undefined;
    }
    if (!ahead.overlay && ahead.braces?.length) {
      const seat = ahead.braces.find(candidate => {
        if (occupied(candidate) || candidate.finger === 'index' && this.upperIndexReturn?.hand === candidate.hand) return false;
        const joints = fingerJoints(this.hands![candidate.hand].model, candidate.finger);
        return joints.some((joint, i) => joint.quaternion.angleTo(candidate.approach[0][i]) > .015);
      });
      if (seat) ahead.overlay = new FingerPreparation(seat, current, 3, true);
    }
    const overlay = ahead.overlay;
    if (!overlay) return;
    const { hand, finger } = overlay.seat;
    if (overlay.seat.frontReach && !overlay.weight && !overlay.unloadedPose) {
      const rest = this.released.find(rest => rest.hand === hand && rest.finger === finger);
      if (rest) {
        // Transfer the unloaded hook to the checked approach while the other
        // wrist carries its layer. An active withdrawal keeps its own path.
        if (rest.awaitingClearance || rest.releasing || rest.waitingForFront) return;
        // A previous slice may have trimmed the hook to clear its edge.
        // Start from that accepted pose once both slabs have another support.
        const parkedAfterUpper = rest.outgoingStroke?.axis === 'y' && sameLayers(rest.outgoingStroke.layers, [2]);
        // The lead of an ordinary U2 has its own release, independent of the
        // middle finger. It need not have been marked as a terminal hold.
        const freeLead = overlay.order === 3 && finger === 'index' && parkedAfterUpper
          && rest.outgoingStroke?.quarters === 2 && !rest.cleared && !rest.movingToNewGrip;
        const readyAfterClearance = ((rest.cleared || parkedAfterUpper) && rest.untilFormulaEnd || freeLead)
          && gesture.kind === 'weld' && !gesture.hands.includes(hand)
          && this.wristHasSupport(current, this.matrixWorld.clone().invert(), active.lastAngle, overlay.order, rest);
        if (!readyAfterClearance && (!rest.heldAcrossOppositeGrip || rest.cleared)) return;
        rest.restore();
        overlay.unloadedPose = fingerPose(this.hands[hand].model, finger);
        this.released.splice(this.released.indexOf(rest), 1);
      }
      overlay.seat.approach[0] = fingerPose(this.hands[hand].model, finger);
    }
    if (gesture.kind === 'flick' && gesture.hand === hand && gesture.finger === finger
      && (Math.abs(active.lastAngle) <= HALF_PI ||
        supportFaces(this.hands[hand].model, finger, this.matrixWorld.clone().invert(), current, overlay.order, active.lastAngle) >> 6)) return;
    // A welded wrist still carries the finger around the cube. Let it approach
    // the destination hand frame before introducing the next finger's local pose.
    const remaining = current.quarters * HALF_PI - Math.abs(active.lastAngle);
    const reach = gesture.kind === 'weld' && gesture.hands.includes(hand)
      ? 1 - THREE.MathUtils.smoothstep(remaining, 0, HALF_PI / 2) : 1;
    // Pace the free index along the preview path from the start of U. Lower the
    // pad only after the adjacent sticker clears, then settle onto the front corner.
    const degrees = THREE.MathUtils.radToDeg(Math.abs(active.lastAngle));
    const frontReach = active.frontHandoff && active.axis === 'y'
      ? .68 * THREE.MathUtils.smoothstep(degrees, 0, 83)
        + .13 * THREE.MathUtils.smoothstep(degrees, 83, 89)
        + .19 * THREE.MathUtils.smootherstep(degrees, 87.5, 89.5) : 1;
    // The front thumb pad starts against the current pinch. Pre-flex it gently
    // before the native reach takes over; a full early reach repeatedly loses clearance.
    const nextGesture = overlay.seat.gesture;
    const middleToFront = overlay.order === 3 && current.axis === 'y' && sameLayers(current.layers, [2])
      && gesture.kind === 'flick' && gesture.hand === hand && gesture.finger === finger && finger === 'index'
      && gesture.finger2 === 'middle' && nextGesture?.kind === 'flick' && nextGesture.style === 'topPush'
      && ahead.next.axis === 'z' && sameLayers(ahead.next.layers, [2]);
    // The upper relay's middle finger unloads 60° into its own stroke.
    // Start closing the index onto F as the middle clears the same lane.
    const indexReach = middleToFront ? THREE.MathUtils.smootherstep(degrees, 150, 180) : 1;
    const thumbReach = nextGesture?.kind === 'flick' && nextGesture.style === 'frontThumbPad'
      ? .16 * THREE.MathUtils.smootherstep(degrees, 0, 75) : 1;
    // A carrying wrist brings its own index past the front corner. Pre-shape
    // the finger during that turn, then close the pad as the sticker aligns.
    const wristToFront = overlay.order === 3 && current.quarters === 1 && current.axis === 'x'
      && sameLayers(current.layers, [hand === 'R' ? 2 : 0]) && gesture.kind === 'weld' && gesture.hands.includes(hand)
      && nextGesture?.kind === 'flick' && nextGesture.style === 'downPush' && !nextGesture.finger2
      && ahead.next.axis === 'z' && sameLayers(ahead.next.layers, [2]);
    const frontPadReach = wristToFront ? .24 * reach + .76 * (1 - THREE.MathUtils.smootherstep(remaining, 0, Math.PI / 16)) : reach;
    const fromParkedUpper = overlay.seat.upperCorner && overlay.weight === 0 && !overlay.unloadedPose;
    const fromParkedFront = current.upperFrontRelay === 'prepare' && hand === 'L' && finger === 'index'
      && nextGesture?.kind === 'flick' && nextGesture.style === 'topPush';
    const sliceHandoff = this.carriesIndexToSlice(current, nextGesture) && !overlay.seat.beforeRegrip
      && !overlay.seat.standbyOnly && gesture.kind === 'weld' && gesture.hands.includes(hand);
    const fromSliceRing = overlay.order === 3 && finger === 'ring' && overlay.weight === 0 && !overlay.unloadedPose
      && current.axis === 'y' && sameLayers(current.layers, [2]) && ahead.next.axis === 'x' && sameLayers(ahead.next.layers, [1])
      && nextGesture?.kind === 'flick' && nextGesture.finger === 'ring';
    if (fromParkedUpper || fromParkedFront || fromSliceRing || (sliceHandoff && !overlay.unloadedPose)) {
      const parked = this.released.find(rest => rest.hand === hand && rest.finger === finger
        && !rest.releasing && !rest.cleared && (fromSliceRing ? !rest.awaitingClearance && rest.outgoingStroke?.axis === 'x'
          && sameLayers(rest.outgoingStroke.layers, [1]) : fromParkedUpper ? !rest.awaitingClearance
          : fromParkedFront ? rest.waitingForFront : rest.untilFormulaEnd && !rest.awaitingClearance && !rest.waitingForFront));
      if (parked) {
        // Start the checked reach at the displayed finger. An old hold
        // applied after the U8 pose would put the bones back inside skin
        // that was already shaped for the next stroke.
        overlay.fromParkedUpperIndex = !!fromParkedUpper && parked.upperIndexPhase === 'parked';
        parked.restore();
        overlay.unloadedPose = fingerPose(this.hands[hand].model, finger);
        this.released.splice(this.released.indexOf(parked), 1);
      }
    }
    // Use the visible unloaded bend as the origin of a free driver's reach.
    // Dedicated withdrawal paths keep control until their calibrated clearance.
    let pendingRelease: ReleasedFinger | undefined;
    if (overlay.order === 3 && !overlay.weight && !overlay.unloadedPose && !overlay.seat.wideBrace
      && !overlay.seat.beforeRegrip && !overlay.seat.standbyOnly && !overlay.seat.frontReach && !overlay.seat.upperCorner) {
      const rest = this.released.find(r => r.hand === hand && r.finger === finger);
      if (rest && !rest.releasing && !rest.awaitingClearance && !rest.waitingForFront && !rest.holdSliceExit
        && !rest.holdFrontExit && (!rest.holdHomeFrontExit || overlay.stationaryColumnNail)
        && !rest.preparingRelay && !rest.movingToNewGrip
        && !this.drivesDigit(gesture, hand, finger) && this.hands[hand].pinFinger !== finger) {
        rest.restore();
        overlay.unloadedPose = fingerPose(this.hands[hand].model, finger);
        pendingRelease = rest;
      }
    }
    if (overlay.seat.upperCorner && !overlay.unloadedPose && current.axis === 'y' && current.quarters === 2
      && current.layers.length === 1 && current.layers[0] === 2 && gesture.kind === 'flick'
      && gesture.hand === hand && gesture.finger === 'index' && gesture.finger2 === 'middle' && degrees > 90) {
      overlay.fromUpperRelay = true;
    }
    const fromUpper = overlay.unloadedPose && !overlay.seat.frontReach ? THREE.MathUtils.smootherstep(degrees, 0, 88) : 1;
    // When the same index leaves a retained slice pose, let its release
    // and next approach share the preceding turn without racing to the seat.
    if (overlay.seat.slicePress && this.released.some(rest => rest.hand === hand && rest.sliceIndexSkin === 'driver'))
      overlay.fromSliceRest = true;
    const fromSlice = overlay.fromSliceRest ? THREE.MathUtils.smootherstep(degrees, 0, 55) : 1;
    // The hook is already clear of the upper layer. The carrying wrist and
    // the finger can start together, subject to the usual moving-slab checks.
    const wristReach = sliceHandoff && overlay.unloadedPose ? fromUpper : frontPadReach;
    this.applyPreparation(overlay, active.lastAngle, Math.min(wristReach, frontReach, thumbReach, fromUpper, fromSlice, indexReach), dt, 0, refreshSkin);
    if (overlay.seat.thumbBracePose && gesture.kind === 'flick' && gesture.hand !== hand)
      this.prepareThumbBrace(overlay, active.lastAngle, dt);
    if (pendingRelease) {
      if (overlay.weight > 0) this.released.splice(this.released.indexOf(pendingRelease), 1);
      else overlay.unloadedPose = undefined;
    }
  }

  /** F/F′ rotates the thumb's bottom corner. The same hand's index
   * approaches the fixed top corner from its actual unloaded pose. */
  private prepareThumbBrace(thumb: FingerPreparation, angle: number, dt: number) {
    const { current, seat } = thumb, { hand, thumbBracePose } = seat;
    const h = this.hands![hand];
    if (!thumbBracePose || !thumb.thumbBrace && thumb.weight < .5 || this.isRegripping || this.wideSupport || this.markedMotion
      || current.quarters !== 1 || current.push || current.pin || current.explicitPath || current.annotation
      || !(current.axis === 'y' && sameLayers(current.layers, [2]) || current.axis === 'z' && sameLayers(current.layers, [1]))
      || this.gripNames()[hand] !== 'home' || h.pinFinger || h.recoverT < 1) return;
    if (!thumb.thumbBrace) {
      const parked = this.released.find(r => r.hand === hand && r.finger === 'index');
      if (parked && (parked.releasing || parked.awaitingClearance || !parked.holdSliceExit)) return;
      parked?.restore();
      const sticker = { center: new THREE.Vector3(hand === 'L' ? -SIZE : SIZE, SIZE * 1.5, -SIZE),
        normal: new THREE.Vector3(0, 1, 0), halfWidth: SIZE * 28 / 64, hovering: false };
      const brace = new FingerPreparation({ hand, finger: 'index', approach: [thumbBracePose], sticker, topBrace: true,
        lowerPush: false, nail: false }, current, 3);
      brace.unloadedPose = fingerPose(h.model, 'index');
      if (parked) this.released.splice(this.released.indexOf(parked), 1);
      thumb.thumbBrace = brace;
    }
    const native = h.flickStyle === 'homeThumbLift' && h.reachTarget ? h.reachT : 0;
    // The long slice exit uses the same bounded clock as the wrist recovery.
    const elapsed = current.axis === 'z' ? Math.min(dt, 32) : dt;
    this.applyPreparation(thumb.thumbBrace, angle, 1, elapsed, THREE.MathUtils.smoothstep(native, .83, 1));
  }

  private thumbAndBraceSeated() {
    const arrival = this.arriving;
    if (!arrival || arrival.release || this.isRegripping || !this.hands) return false;
    const { next, overlay } = arrival;
    const { seat, thumbBrace } = overlay;
    if (overlay.weight !== 1 || !thumbBrace || thumbBrace.weight < .98) return false;
    const inverse = this.matrixWorld.clone().invert();
    const model = this.hands[seat.hand].model;
    const pad = preparedSticker(model, 'thumb', next, 3, false, seat.sticker, inverse);
    const brace = preparedSticker(model, 'index', { axis: 'y', layers: [2], dir: next.dir, quarters: 1 },
      3, false, thumbBrace.seat.sticker, inverse);
    return !!pad && !pad.hovering && !!brace && !brace.hovering && (['L', 'R'] as const).every(side =>
      (['ring', 'middle'] as const).some(name => !this.released.some(r => r.hand === side && r.finger === name)
        && (supportFaces(this.hands![side].model, name, inverse, next, 3, 0) & 63)));
  }

  private wideFrontContinuation(current?: FollowingTurn, next?: FollowingTurn) {
    if (this.cube?.order !== 3 || !this.wideSupport?.pinchColumns
      || !plainQuarter(current, 'x', [1, 2], -1) || !plainQuarter(next, 'z', [2], 1)) return false;
    const grips = this.gripNames();
    return grips.R === 'up' && grips.L === 'home';
  }

  private applyPreparation(overlay: FingerPreparation, angle: number, weight: number, dt: number, nativeShare = 0,
    refreshSkin?: WidePreparationSkin) {
    // Native posing runs before preparation. Probe a parked neighbour where it
    // is actually displayed, including its support contacts and skin geometry.
    // A slice exit also owns a sampled withdrawal around the cube edge.
    const adjacentIndex = overlay.seat.finger === 'middle' && this.released.find(rest =>
      rest.hand === overlay.seat.hand && rest.finger === 'index' && !rest.releasing && !rest.awaitingClearance);
    const apply = () => this.applySeatedPreparation(overlay, angle, weight, dt, nativeShare, refreshSkin);
    if (adjacentIndex && !adjacentIndex.holdSliceExit) adjacentIndex.atHeldPose(apply);
    else apply();
  }

  private applySeatedPreparation(overlay: FingerPreparation, angle: number, weight: number, dt: number, nativeShare: number,
    refreshSkin?: WidePreparationSkin) {
    const hands = this.hands!;
    const { hand, finger } = overlay.seat;
    const inverse = this.matrixWorld.clone().invert();
    const neighbors: ReturnType<typeof segmentBounds> = [];
    for (const side of ['L', 'R'] as const) {
      const model = hands[side].model;
      // A welded wrist changes the attached SkinnedMesh bind inverse before the renderer runs.
      model.group.updateWorldMatrix(true, false);
      model.group.updateMatrixWorld(true);
      for (const name of Object.keys(model.fingers) as FingerName[]) {
        if (side === hand && name === finger) continue;
        neighbors.push(...segmentBounds(model, name, inverse));
      }
    }
    const remainingSupport = () => {
      let faces = 0, pinches = 0, loadedFaces = 0, loadedPinches = 0;
      const gesture = this.active?.gesture;
      for (const side of ['L', 'R'] as const) {
        for (const other of ['thumb', 'middle', 'index', 'ring', 'pinky'] as const) {
          if (side === hand && other === finger) continue;
          // Use the same thumb bearing tolerance as the wrist's opposing-face check.
          const thumbBrace = other === 'thumb' && side !== hand && overlay.seat.gesture?.kind === 'flick'
            && overlay.seat.gesture.style === 'homeThumbLift';
          const contacts = supportFaces(hands[side].model, other, inverse, overlay.current, overlay.order, angle, false, thumbBrace ? 3 : 2.5);
          loadedPinches |= (((loadedFaces >> 1) & contacts) | ((contacts >> 1) & loadedFaces)) & 0x555;
          loadedFaces |= contacts;
          if (gesture?.kind === 'flick' && side === gesture.hand && (other === gesture.finger || other === gesture.finger2)) continue;
          pinches |= (((faces >> 1) & contacts) | ((contacts >> 1) & faces)) & 0x555;
          faces |= contacts;
        }
      }
      return { faces, pinches, loadedFaces, loadedPinches };
    };
    const frontApproach = this.active?.axis === 'y' && this.active.frontHandoff
      || this.arriving?.overlay === overlay && this.arriving.frontHandoff
      || this.following?.overlay === overlay && this.wideFrontContinuation(overlay.current, this.following.next);
    const wasPreparing = overlay.weight > 0;
    const driver = this.active?.gesture;
    const free = driver?.kind === 'weld' ? !driver.hands.includes(hand) : driver?.kind === 'flick' && driver.hand !== hand;
    const model = hands[hand].model;
    let releaseIfUnloaded: Map<FingerName, () => boolean> | undefined;
    if (overlay.order === 3 && this.following?.overlay === overlay && free && !this.isRegripping
      && this.fixedUpperSupport !== hand && this.bottomQuarterSupport() !== hand && !this.markedMotion && !this.cornerPinch) {
      for (const rest of this.released) {
        if (rest.hand !== hand || rest.finger === finger || rest.releasing || rest.awaitingClearance
          || rest.waitingForFront || this.wideSupport?.holds(hand, rest.finger) || hands[hand].pinFinger === rest.finger) continue;
        (releaseIfUnloaded ??= new Map()).set(rest.finger, () => {
          if (supportFaces(model, rest.finger, inverse, overlay.current, overlay.order, angle)) return false;
          const relay = this.following?.relayPartner;
          if (finger === 'middle' && rest.finger === 'index' && !rest.holdSliceExit
            || relay?.atHandoff && relay.hand === rest.hand && relay.finger === rest.finger) {
            // Yield only until the two displayed skins have room to pass.
            rest.requestClearance();
            return true;
          }
          rest.returnToGrip();
          return false;
        });
      }
    }
    overlay.apply(model, neighbors, inverse, angle, weight, dt, remainingSupport, nativeShare, !!frontApproach, releaseIfUnloaded);
    if (refreshSkin && (wasPreparing || overlay.weight > 0)) {
      const load = overlay.weight * (1 - nativeShare);
      // The middle finger finishes unloading after the index seats on U8.
      // Fit the shared web only once, against the final pose of both fingers.
      if (overlay.fromUpperRelay) refreshSkin.afterRelease = () => refreshSkin[hand]?.(finger, load);
      else refreshSkin[hand]?.(finger, load);
    }
  }

  private setUpperCornerReach(h: HandState) {
    h.upperIndexRoll = this.cube?.order === 3 ? 'carried' : false;
    h.flickFinger = 'index'; h.flickFinger2 = null;
    h.flickStyle = 'topPush'; h.flickAxis = 'y';
    h.flickLayer = 'high';
    h.flickAmount = 0; h.flickDecay = 0; h.reachTarget = 1;
  }

  private releaseUpperCorner(): void {
    if (this.upperCornerPhase && this.hands) this.hands[this.upperCornerHand].reachTarget = 0;
    this.upperCornerPhase = null;
  }

  subscribeDiagnostics(listener: (frame: HandDiagnosticFrame) => void): () => void {
    this.diagnosticListeners.add(listener);
    return () => { this.diagnosticListeners.delete(listener); };
  }

  private emitDiagnostic(event: HandDiagnosticFrame['event'], gripRequest?: HandDiagnosticFrame['gripRequest'], preparedGesture?: HandGesture): void {
    const hands = this.hands;
    if (!hands || this.samplingPlayback || !this.diagnosticListeners.size) return;
    const state = (side: HandSide): HandDiagnosticFrame['hands'][HandSide] => {
      const h = hands[side];
      return {
        phase: this.markedMotion?.retreating ? 'returning' : this.markedMotion?.preparing ? 'preparing'
          : this.regripFlag && h.recoverT < 1 ? 'regripping'
          : h.flickDecay > 0 || (h.reachT > 0 && h.reachTarget === 0) || h.recoverT < 1 ? 'returning'
          : h.reachTarget > h.reachT || h.pinReachTarget > h.pinReachT || side !== this.supportTransition?.motion.plan.hand && this.supportTransition?.motion.preparingPinch ? 'preparing'
          : h.weldAxis || (this.active?.gesture?.kind === 'flick' && this.active.gesture.hand === side) ? 'turning'
          : 'stable',
        grip: h.grip.toArray(), position: h.model.group.position.toArray(),
        quaternion: h.model.group.quaternion.toArray(),
        wristAngle: this.currentWristAngle(h), forearmRoll: h.appliedForearmRoll,
        elbowPosition: h.forearmAim.toArray(), wristBend: h.wristBend,
        finalPose: event === 'frame' ? measureFinalHandPose(h.model, h.virtualRoll,
          this.body?.visible ? this.body.measureArm(side) : null) : undefined,
        forearmQuaternion: (h.model.forearm?.bone.quaternion ?? h.forearm?.quaternion)?.toArray() ?? null,
        flickAngle: h.flickAmount, decay: h.flickDecay,
      };
    };
    const mark = this.markedMotion;
    const brace = mark?.plan.hand === 'L' ? 'R' : 'L';
    const downFrontBrace = mark?.plan.profile.nativeFront && mark.plan.clearance[brace] === 'y-high';
    const frame: HandDiagnosticFrame = {
      releasedFingers: this.released.filter(r => !r.awaitingClearance).map(r => ({ hand: r.hand, finger: r.finger, forStep: r.forStep, phase: r.releasing || r.preparingRelay ? 'releasing' : r.cleared ? 'clearance' : 'held' })),
      nextFinger: this.getNextFingerPreparation(),
      atMs: performance.now(), event, gripRequest, preparedGesture, grips: this.gripNames(),
      hands: { R: state('R'), L: state('L') },
      active: this.active ? { axis: this.active.axis, cls: this.active.cls, layers: this.active.layers,
        angle: this.active.lastAngle, halfTurn: this.active.halfTurn, upperEntry: this.active.upperEntry, bearing: this.active.bearing, gesture: this.active.gesture } : null,
      wideSupport: this.wideSupport?.backSeam ? { hand: this.wideSupport.hand === 'L' ? 'R' : 'L', fingers: ['index', 'thumb'],
        shift: [0, 0, 0], progress: this.wideSupport.progress } : this.wideSupport ? { hand: this.wideSupport.hand, fingers: this.wideSupport.anchors,
        shift: this.wideSupport.shift.toArray(), progress: this.wideSupport.progress } : mark?.backThumbHomeBrace
          ? { hand: brace, fingers: ['thumb', 'ring'], shift: [0, 0, 0], progress: mark.backBraceWeight } : mark && (downFrontBrace || mark.plan.profile.opposingPinch) ? { hand: brace, fingers: ['thumb', 'ring'],
          shift: [0, 0, 0], progress: mark.finished ? 1 - mark.returning : mark.preparation } : undefined,
      marked: this.markedMotion ? { profile: this.markedMotion.plan.profile.id, hand: this.markedMotion.plan.hand,
        finger: this.markedMotion.plan.profile.finger, contact: this.markedMotion.contact,
        releaseDegrees: this.markedMotion.plan.profile.releaseDegrees,
        preparing: this.markedMotion.preparing, returning: this.markedMotion.retreating } : undefined,
      models: { R: hands.R.model, L: hands.L.model },
    };
    for (const listener of this.diagnosticListeners) {
      try { listener(frame); } catch (error) {
        // A broken observer must never prevent a turn or leave the rig half-updated.
        this.diagnosticListeners.delete(listener);
        console.warn('[sim hands] diagnostic observer detached:', error);
      }
    }
  }
  private disposed = false;
  private readonly abort = new AbortController();
  private readonly loadListeners = new Set<() => void>();
  private loadState: HandsLoadState = { hands: 'loading', body: 'idle' };
  private readonly pendingGrips = { R: new THREE.Quaternion(), L: new THREE.Quaternion() };
  private pendingOpeningMove?: string;
  private pendingColumnGrip?: HandSide;
  private pendingIndexSeat: IndexSeat = false;
  private readonly pendingWristAngles = { R: 0, L: 0 };

  getLoadState = (): HandsLoadState => this.loadState;

  /** Live bindings for the standalone hand inspector. Resume driven motion
   * with setGrips so a manual pose never becomes a cached contact pose. */
  get inspectionModels() {
    return this.hands && { L: this.hands.L.model, R: this.hands.R.model };
  }

  subscribeLoadState = (listener: () => void): (() => void) => {
    this.loadListeners.add(listener);
    return () => { this.loadListeners.delete(listener); };
  };
  private updateLoadState(part: keyof HandsLoadState, phase: HandLoadPhase): void {
    if (this.disposed || this.loadState[part] === phase) return;
    this.loadState = { ...this.loadState, [part]: phase };
    for (const listener of this.loadListeners) listener();
  }
  retryLoad(): void {
    if (this.disposed) return;
    if (this.loadState.hands === 'error') void this.initAsync();
    else if (this.bodyWanted && this.loadState.body === 'error') this.ensureBody();
  }
  private readonly skinMat: THREE.MeshPhysicalMaterial;
  /** 两手各自的烘焙贴图材质(UV 布局左右不一致,各烘各的);烘焙失败为空,
   *  手退回平色 skinMat 仍可用。 */
  private readonly handMats: THREE.MeshPhysicalMaterial[] = [];
  private readonly shadowSlabs = new TurningSlabs();
  /** MediaPipe 风格骨架叠加层材质(透明常开,fade 只驱动 opacity)。 */
  private readonly skelMats: THREE.MeshBasicMaterial[];
  private readonly skelMatMap: Record<HandSide, Record<SkeletonMatKey, THREE.MeshBasicMaterial>>;
  /** 手模异步加载，完成前记录握姿并等待播放，完成后从 fade=0 淡入。 */
  private hands: Record<HandSide, HandState> | null = null;
  private cube: HandsCubeLike | null = null;
  inspectionAxis?: Axis;
  /** SMPL-X 全身(设置「全身人物」;懒加载,onepiece 单网格傀儡 —— 肘臂腕手
   *  同一块皮,手区逐骨同步活手,见 smplxBody.ts)。 */
  private body: SmplxBody | null = null;
  private fullBodyWanted = false;
  private humanoit = false;
  private get bodyWanted(): boolean { return this.fullBodyWanted || this.humanoit; }

  setHumanoit(enabled: boolean, fullBody: boolean, reload = false): void {
    if (this.loadedHands !== 'both' || (!reload && enabled === this.humanoit)) return;
    this.humanoit = enabled;
    this.bodyRequest?.abort();
    this.bodyRequest = null;
    this.body?.removeFromParent();
    this.body?.dispose();
    this.body = null;
    this.syncLiveSkin();
    this.updateLoadState('body', 'idle');
    this.setFullBody(fullBody);
  }
  private avatarSrc = "";
  private avatarPlacement: [number, number, number] = [0, 0, 1];
  setAvatar(src: string, x = 0, y = 0, scale = 1): void {
    this.avatarSrc = src;
    this.avatarPlacement = [x, y, scale];
    this.body?.setAvatar(src, x, y, scale);
  }
  getHeadView(position: THREE.Vector3, direction: THREE.Vector3): boolean {
    return this.body?.getHeadView(position, direction) ?? false;
  }
  private bodyRequest: AbortController | null = null;

  private enabled = false;
  private fade = 0; // 0 隐 → 1 显
  private lastActivityAt = 0;
  private idleClock = 0;
  private regripFlag = false;
  private landedUpperHand?: HandSide;
  // A formatted single turn may borrow one wrist orientation until the digit clears.
  private upperMiddleRestoreHand?: HandSide;
  private backNailSeat?: { hand: HandSide; originalAngle: number };
  private lessonSeat?: {
    entry: LessonEntry;
    restore: { side: HandSide; grip: GripName; angle: number }[];
    seated: boolean;
    returning: boolean;
  };
  private singleMarkSeat: {
    hand: HandSide; original: GripName; wristAngle: number; style: FlickStyle; wideMiddle?: boolean; homeStroke?: boolean;
    selection?: { dir: number; thumbOnly: boolean; stroke: HomeStroke };
    bottomBrace?: FollowingTurn; middleBrace?: boolean; returning: boolean;
  } | null = null;
  private leftRelaySeat: { original: GripName; wristAngle: number; returning: boolean } | null = null;
  private wholeRegrip = false;

  /** 当前手势(某一轴上活动层的手势);null = 静止。dir=0 表示方向未提交;
   *  lastAngle 用于识别「同轴同类连发」(U 接 U:角度从 ~π/2 跳回 ~0);
   *  lastAngle 保存本帧层角。 */
  private active: { landingHand?: HandSide; landing?: UpperGripLanding; fixedSupport?: HandSide; scriptedQuarters?: number; frontHandoff?: boolean; axis: Axis; cls: LayerClass; layers: readonly number[]; dir: 0 | 1 | -1; gesture: HandGesture | null; halfTurn?: boolean; upperEntry?: HomeStroke['upperEntry']; candidates?: HomeStroke['candidates']; bearing?: CalibratedStroke['bearing']; lastAngle: number } | null = null;

  private thumbReferenceSeated = false;
  private thumbTapCount = 0;
  private thumbTapElapsed = 0;
  private thumbTapReach = 0;
  private thumbGripClearance = 0;

  constructor(private readonly loadedHands: 'both' | 'left' | 'left-thumb' = 'both', private readonly posePreview = false, private readonly headless = false) {
    super();
    this.name = "handsRig";
    // 皮肤(前臂 + 烘焙失败时的手部回退):物理材质 + 顶点明暗(几何侧烘)+
    // 程序噪声 bump/roughness(毛孔颗粒);手本体正常路径用 initAsync 里的
    // 烘焙贴图材质(handMats)。低强度高光保留皮肤油脂感，不用织物 sheen 模拟透光。
    const detail = posePreview || headless ? null : makeSkinDetailTexture();
    const skin = new THREE.MeshPhysicalMaterial({
      color: SKIN_TONES[DEFAULT_SKIN_TONE],
      roughness: 0.85, // 有 roughnessMap 时为乘数:0.85 × 贴图(均值 ~0.66)≈ 实效 0.56
      metalness: 0,
      vertexColors: true,
      ior: 1.4,
      specularIntensity: 0.75,
    });
    skin.bumpMap = detail;
    skin.bumpScale = 0.55;
    skin.roughnessMap = detail;
    this.skinMat = skin;

    // 骨架叠加层材质先建(setSkeletonVisible 在加载完成前就可调),几何在
    // initAsync 里挂到加载好的骨骼上。默认隐藏 —— 由设置「骨架线条」开关驱动。
    this.skelMatMap = { R: makeHandSkeletonMats(-1), L: makeHandSkeletonMats(1) };
    this.skelMats = [...Object.values(this.skelMatMap.R), ...Object.values(this.skelMatMap.L)];
    this.setSkeletonVisible(false);
    // MANO 手模异步加载；缺失时由设置反馈并提供重试。
    void this.initAsync();

    if (posePreview || headless) return;

    // 手部补光使用 layer 1。柔和的半球漫射
    // 保留背光侧肤色，左前主光交代关节曲面；不依赖魔方塑料材质的低强度灯光。
    const sky = new THREE.HemisphereLight(0xfff4eb, 0x746a63, Math.PI * 0.22);
    sky.layers.set(1);
    const fillA = new THREE.DirectionalLight(0xfff0e2, Math.PI * 0.30);
    fillA.position.set(-SIZE * 3, SIZE * 1.5, SIZE * 3);
    fillA.layers.set(1);
    // 下方冷补光压低(0.16→0.08):拉开明暗比,减少「均匀照亮」的蜡感(评审 #10)。
    const fillB = new THREE.DirectionalLight(0xdfe8f5, Math.PI * 0.08);
    fillB.position.set(SIZE * 2, -SIZE * 3, SIZE * 2);
    fillB.layers.set(1);
    // 暖背光轮廓(rim):从手后上方掠射,勾亮指缘/指尖 —— 皮肤薄处透红是次表面
    // 散射最强的「肉感」信号,一盏背光比任何贴图都廉价有效(craft 研究首推)。
    const rim = new THREE.DirectionalLight(0xffcaa6, Math.PI * 0.3);
    rim.position.set(SIZE * 1.2, SIZE * 2.6, -SIZE * 3.2);
    rim.layers.set(1);
    // 前侧低强度暖 rim:产品主视角(正面)吃不到后上 rim,补一盏让正面握持
    // 视角的指缘也有暖轮廓(评审 #10②)。
    const rimFront = new THREE.DirectionalLight(0xffcaa6, Math.PI * 0.08);
    rimFront.position.set(-SIZE * 2, SIZE * 1.2, SIZE * 3);
    rimFront.layers.set(1);
    this.add(sky, fillA, fillB, rim, rimFront);

    this.visible = false;
  }

  /** 加载所需的 MANO 手 → 烘焙皮肤贴图 → 建前臂 / 骨架叠加 / HandState。 */
  private async initAsync(): Promise<void> {
    this.updateLoadState('hands', 'loading');
    // MANO 资产是逐机转换的 gitignored 文件(授权数据不入公开仓库):缺失时
    // 手部功能整体不可用(内置 generic-hand 已退役,无回退)。
    const loaded = await Promise.allSettled([
      this.loadedHands === 'both' ? loadManoHand(-1, this.skinMat, this.abort.signal) : Promise.resolve(null),
      loadManoHand(1, this.skinMat, this.abort.signal),
    ]);
    const [r, l] = loaded;
    if (this.disposed || r.status === 'rejected' || l.status === 'rejected') {
      for (const result of loaded) if (result.status === 'fulfilled' && result.value) disposeHandModel(result.value);
      if (!this.disposed) {
        this.updateLoadState('hands', 'error');
        console.warn('[sim hands] Hand model load failed:', loaded.find(result => result.status === 'rejected'));
      }
      return;
    }
    for (const loaded of [l, r]) {
      if (!loaded.value) continue;
      const original = loaded.value;
      loaded.value = bindHandForOrder(original, this.cube?.order);
      if (loaded.value !== original) disposeHandModel(original);
    }
    const left = l.value;
    const models = r.value ? [r.value, left] : [left];
    this.updateLoadState('hands', 'texturing');
    // 程序化皮肤贴图烘焙(albedo/bump/roughness + 指甲)。必须在入场景 / 摆
    // home 姿态之前(烘焙契约:绑定姿态 + group 无父级)。UV 布局左右手不一致
    // (实测 max diff 0.042),两手各烘各的。失败非致命:退回平色 skinMat。
    // MANO 同路径烘焙(转换器 @2 起给盒式投影无重叠 UV 图集 —— 烘焙器在 3D
    // 域求值特征,对图集布局无要求,只要求单射)。
    try {
      for (const model of this.posePreview || this.headless ? [] : models) {
        const maps = await bakeHandTextures(model, 1024, this.abort.signal);
        if (this.disposed) {
          maps.albedo.dispose(); maps.bump.dispose(); maps.rough.dispose();
          break;
        }
        const mat = this.skinMat.clone();
        applyBakedSkinMaps(mat, maps);
        lightHandMaterial(mat, model, this, this.shadowSlabs);
        model.meshes[0].material = mat;
        subdivideHand(model);
        this.handMats.push(mat);
      }
    } catch (e) {
      if (!this.disposed) console.warn("[sim hands] skin texture bake failed:", e);
    }
    if (this.disposed) {
      for (const model of models) disposeHandModel(model);
      return;
    }
    const right = r.value ?? rightHandPoseFrom(left);
    this.add(right.group, left.group);
    // 前臂:@4 起已在转换期缝进手网格(单一网格 —— 腕缝几何/法线/贴图天然
    // 连续,根治两件套时代的台阶与「手臂比手细」;旧 stumpFit 对齐层还犯过
    // 米制几何 vs rig 单位 WRIST_LOCAL 的单位混用,fit 恒 undefined → 前臂恒
    // 走 34.5U 旧回退缩放,细 18%)。灰袖口 2026-07-16 按用户要求移除,肘端
    // 断口裸露肤色封盖。此处只剩旧资产兜底 → 程序化锥形管。
    let rArm: { group: THREE.Group; meshes: THREE.Mesh[] } | null = null;
    let lArm: { group: THREE.Group; meshes: THREE.Mesh[] } | null = null;
    if (!left.forearm || (r.value && !right.forearm)) {
      console.info("[sim hands] 资产无融合前臂(@4 前旧格式?),使用程序化前臂");
      lArm = buildForearm(this.skinMat);
      this.add(lArm.group);
      left.meshes.push(...lArm.meshes);
      if (r.value) {
        rArm = buildForearm(this.skinMat);
        this.add(rArm.group);
        right.meshes.push(...rArm.meshes);
      }
    }
    // 21 关键点骨架叠加(MediaPipe Hands 默认画风)—— 静态几何挂关节组,
    // 姿态自动跟随;网格进 model.meshes 复用补光层 / dispose。
    if (!this.posePreview && !this.headless) for (const model of models) addHandSkeleton(model, this.skelMatMap[model.side === 1 ? 'L' : 'R']);
    // 肘锚 = home 腕点沿「手局部 −x(腕→肘,即手轴的反向延长)」推远:静止时
    // 前臂就是手的自然延长线(腕部不打折 —— 固定世界锚曾让前臂垂直下垂 /
    // 斜插,2026-07-11 用户两次抓的);锚仍是固定点(距离 ≫ 臂长),腕转 /
    // 弹指时前臂绕它小幅摆动而不是整条手臂跟手公转(原设计语义保留)。
    const elbowAnchor = (home: HandPose): THREE.Vector3 => {
      const wrist = WRIST_LOCAL.clone().applyQuaternion(home.quat).add(home.pos);
      const back = new THREE.Vector3(-1, 0, 0).applyQuaternion(home.quat);
      return wrist.addScaledVector(back, SIZE * 7.5 * HAND_SCALE);
    };
    const homeR = homeRight(this.cube?.order);
    const homeL = homeLeft(this.cube?.order);
    this.hands = {
      R: this.initHandState(right, homeR, rArm ? rArm.group : null, elbowAnchor(homeR)),
      L: this.initHandState(left, homeL, lArm ? lArm.group : null, elbowAnchor(homeL)),
    };
    this.selectHandBindsForOrder(this.cube?.order);
    for (const side of ['R', 'L'] as const) {
      this.applyHand(side, false);
      this.hands[side].halfPalm.contactSkin.captureGripKnuckles(side === 'L', this.cube?.order === 3 && (side === 'L' || this.loadedHands === 'both'));
    }
    this.syncLiveSkin();
    this.restorePinchFingers = { R: capturePinchFingers(this.hands.R.model), L: capturePinchFingers(this.hands.L.model) };
    this.captureLayerContacts();
    const pendingPinch = this.cornerPinch;
    this.setGrips(this.pendingGrips.R, this.pendingGrips.L, this.pendingWristAngles, !!this.pocketPushTarget, this.pendingOpeningMove, this.pendingIndexSeat, this.pendingColumnGrip);
    this.cornerPinch = pendingPinch;
    for (const s of ["R", "L"] as const) {
      for (const m of this.hands[s].model.meshes) m.layers.enable(1);
    }
    this.setNailsVisible(this.nailsVisible); // 手模晚于设置到位,补应用「指甲」显隐
    this.applySkinTone();
    this.setNailPolish(this.nailPolish);     // 同上,补应用「指甲配色」
    if (this.bodyWanted) this.ensureBody();  // 「全身人物」早于手模到位的回放
    // 加载期间开关已开 → 从 0 重新淡入(否则 fade 早到 1,手会瞬间蹦出来)。
    if (this.enabled) {
      this.fade = 0;
      for (const mat of this.fadeMats()) { mat.transparent = true; mat.opacity = 0; }
    }
    this.updateLoadState('hands', 'ready');
  }

  /** 随 fade 开合的实体材质(骨架叠加线另算,常开 transparent 只驱动 opacity)。
   *  handMats 异步烘焙后才入列,动态取。 */
  private fadeMats(): THREE.Material[] {
    return [this.skinMat, ...this.handMats,
      ...(this.hands?.R.model.extraMats ?? []), ...(this.hands?.L.model.extraMats ?? []),
      ...(this.body ? [this.body.mat] : []),
    ];
  }

  /** onepiece 全身渲染时隐藏活手皮肤网格:傀儡手区表面与活手逐点重合,双显 =
   *  共面 z-fight。甲片/骨架线挂代理关节组,不在 meshes[0],照常显示;活手的
   *  姿态/求解/修正照常运转(傀儡的数据源)。(旧「变焦穿越带」淡出已删 ——
   *  2026-07-16 用户规格:全身开关开着任何缩放都必须显示。) */
  private syncLiveSkin(): void {
    if (!this.hands) return;
    this.setNailsVisible(this.nailsVisible);
    const puppet = this.body?.visible === true;
    const showRight = !this.leftHandedA || puppet;
    this.hands.R.model.group.visible = showRight;
    if (this.hands.R.forearm) this.hands.R.forearm.visible = showRight;
    for (const s of ["R", "L"] as const) {
      const skin = this.hands[s].model.meshes[0];
      if (skin) skin.visible = !puppet;
    }
  }

  /** 设置「全身人物」(SimSettings.fullBody 驱动):SMPL-X 全身随手出场。
   *  首开惰性 fetch + 建体(onepiece 单网格 ~8.7MB 一次,30 天强缓存);资产
   *  缺失时保留手模并提供重试。依赖手模就位(unitScale / 傀儡常量预算 /
   *  home 放置),手未加载完时由 initAsync 尾部回放。 */
  setFullBody(want: boolean): void {
    if (this.loadedHands !== 'both') return;
    const changed = this.fullBodyWanted !== want;
    if (changed && this.hands) {
      for (const hand of Object.values(this.hands)) hand.forearmRotation.reset();
      this.body?.resetPlacement();
    }
    this.fullBodyWanted = want;
    if (this.bodyWanted) this.ensureBody();
    if (this.body) {
      if (this.humanoit) this.body.setHandsOnly(!want);
      if (this.bodyWanted && (changed || !this.body.visible)) this.body.syncFromLivePose();
      this.body.visible = this.bodyWanted;
    }
    this.syncLiveSkin();
  }

  get studioCharacter(): boolean { return this.body?.studio === true; }

  get humanoitHeight(): number {
    return this.fullBodyOn ? this.body?.humanoitHeight ?? 0 : 0;
  }

  get fullBodyOn(): boolean {
    return this.fullBodyWanted && this.body != null;
  }

  private ensureBody(): void {
    if (this.disposed || this.body || this.bodyRequest || !this.hands) return;
    const request = this.bodyRequest = new AbortController();
    this.updateLoadState('body', 'loading');
    const load = this.humanoit ? loadHumanoit : loadSmplxOnePiece;
    void load(request.signal)
      .then((data) => {
        const hands = this.hands;
        if (request.signal.aborted || this.disposed || !hands) {
          if ('studio' in data) data.studio?.dispose();
          return;
        }
        let body: SmplxBody;
        try { body = new SmplxBody(data, { R: hands.R.model, L: hands.L.model }, this.skinMat); }
        catch (error) {
          if ('studio' in data) data.studio?.dispose();
          throw error;
        }
        lightHandMaterial(body.mat, hands.R.model, this, this.shadowSlabs, hands.L.model);
        const homeWrist = (side: HandSide) => WRIST_LOCAL.clone()
          .applyQuaternion(hands[side].home.quat).add(hands[side].home.pos);
        body.placeFromWrists(homeWrist("R"), homeWrist("L"));
        body.mesh.layers.enable(1);
        body.visible = this.bodyWanted;
        if (this.humanoit) body.setHandsOnly(!this.fullBodyWanted);
        this.add(body);
        body.mat.opacity = this.fade * this.fade * (3 - 2 * this.fade);
        body.mat.transparent = this.fade < 1;
        try {
          body.setAvatar(this.avatarSrc, ...this.avatarPlacement);
          if (body.visible) body.syncFromLivePose();
        } catch (error) {
          body.removeFromParent();
          body.dispose();
          throw error;
        }
        this.body = body;
        this.syncLiveSkin();                     // 傀儡接管手区,活手皮肤退场
        this.lastActivityAt = performance.now();
        this.updateLoadState('body', 'texturing');
        // 全身贴图异步烘焙(基肤 + 双手皱纹;烘完热替换,失败留平色可用)
        void body.bakeTextures(request.signal)
          .catch((e: unknown) => { if (!request.signal.aborted) console.warn("[sim hands] body texture bake failed:", e); })
          .finally(() => {
            if (this.body !== body) return;
            this.applySkinTone();
            this.lastActivityAt = performance.now();
            this.updateLoadState('body', 'ready');
          });
      })
      .catch((e: unknown) => {
        if (request.signal.aborted) return;
        this.bodyRequest = null;
        if (!this.disposed) {
          this.updateLoadState('body', 'error');
          console.warn('[sim hands] Full body load failed:', e);
        }
      });
  }

  /** 调试开关(SimSettings.handsSkeleton 驱动):显隐 MediaPipe 风格骨架叠加线
   *  (关节点 + 连线)。左右手各用独立模板值，同时切换。与 fade 驱动的
   *  opacity 相互独立 —— 直接控 visible,不影响手部皮肤/指甲的淡入淡出。 */
  setSkeletonVisible(v: boolean): void {
    if (v && !this.skelMatMap.L.line.visible && this.hands) {
      for (const hand of Object.values(this.hands)) hand.model.updatePalmLinks?.(true);
    }
    for (const mat of this.skelMats) mat.visible = v;
  }

  /** 调试开关(SimSettings.showNails 驱动):显隐立体甲片(mesh.visible,
   *  不拆几何)。手模异步加载,加载完成处回放最后一次设置值。 */
  private nailsVisible = true;
  setNailsVisible(v: boolean): void {
    this.nailsVisible = v;
    if (!this.hands) return;
    // The original nail plates belong to the exported identity. Custom
    // two-tone polish uses the simulator's paintable replacement plates.
    const native = this.body?.visible && this.body.setStudioNails(v && !this.nailPolish);
    for (const s of ["R", "L"] as const) {
      for (const m of this.hands[s].model.nailMeshes ?? []) m.visible = v && (!native || !!this.nailPolish);
    }
  }

  private skinTone: SkinTone = DEFAULT_SKIN_TONE;
  setSkinTone(tone: SkinTone = DEFAULT_SKIN_TONE): void {
    if (tone === this.skinTone) return;
    this.skinTone = tone;
    this.applySkinTone();
    this.lastActivityAt = performance.now();
  }

  // Multiply the baked albedo in linear light. Always start with the original
  // reference, so switching repeatedly never accumulates colour shifts.
  private applySkinTone(): void {
    const color = this.skinMat.color.set(SKIN_TONES[this.skinTone]);
    const base = new THREE.Color(SKIN_TONES[DEFAULT_SKIN_TONE]);
    const tint = new THREE.Color(color.r / base.r, color.g / base.g, color.b / base.b);
    for (const mat of this.handMats) mat.color.copy(tint);
    if (this.body) this.body.mat.color.copy(this.body.mat.map ? tint : color);
    if (!this.hands) return;
    for (const side of ["R", "L"] as const) {
      const [nail, bed] = this.hands[side].model.extraMats ?? [];
      nail?.userData.skinTint?.value.copy(tint);
      if (bed instanceof THREE.MeshStandardMaterial) bed.color.copy(tint);
    }
  }

  /** 「指甲配色」(SimSettings.nailColor* 驱动):null = 自然甲。重涂甲片顶点色
   *  (paintNailPolish,可反复来回切);手模异步加载,加载完成处回放最后设置值。 */
  private nailPolish: NailPolishSpec | null = null;
  setNailPolish(p: NailPolishSpec | null): void {
    this.nailPolish = p;
    this.setNailsVisible(this.nailsVisible);
    if (!this.hands) return;
    for (const s of ["R", "L"] as const) paintNailPolish(this.hands[s].model, p);
  }

  private initHandState(model: HandModel, home: HandPose, forearm: THREE.Group | null, elbow: THREE.Vector3): HandState {
    model.group.position.copy(home.pos);
    model.group.quaternion.copy(home.quat);
    let armBindFrameInv: THREE.Quaternion | null = null;
    if (model.forearm) {
      // 绑定臂正交基(手局部,与 tick 目标基同款):x=肘→腕 = −bindDir
      const xb = model.forearm.bindDir.clone().negate();
      const zb = new THREE.Vector3(0, 0, 1).addScaledVector(xb, -xb.z).normalize();
      const yb = new THREE.Vector3().crossVectors(zb, xb);
      armBindFrameInv = new THREE.Quaternion()
        .setFromRotationMatrix(new THREE.Matrix4().makeBasis(xb, yb, zb))
        .invert();
    }
    return {
      model,
      idleBlend: 0,
      skinStroke: { index: 0, middle: 0, ring: 0 },
      halfPalm: new HalfPalmPose(model, FINGER_HINGES, THUMB_HINGES),
      home,
      forearm,
      armBindFrameInv,
      elbow,
      forearmAim: elbow.clone(),
      // The aiming pole can be far outside the mesh. Place a virtual shoulder
      // above and behind a forearm-length elbow, in the same rig frame as home.
      virtualShoulder: WRIST_LOCAL.clone().applyQuaternion(home.quat).add(home.pos)
        .addScaledVector(new THREE.Vector3(-1, 0, 0).applyQuaternion(home.quat), .25 * model.unitScale)
        .addScaledVector(new THREE.Vector3(0, .26, .08), model.unitScale),
      forearmRotation: new ForearmRotation(), virtualRoll: 0,
      appliedForearmRoll: 0,
      appliedArmWeight: 0,
      regripArmWeight: 0,
      wristBend: 0,
      grip: new THREE.Quaternion(),
      gripAngle: 0,
      recoverWristAngle: 0,
      weldAxis: null,
      weldAngle: 0,
      weldRawAngle: 0,
      halfThumbReturn: 0,
      weldWhole: false,
      recoverQuat: new THREE.Quaternion(),
      recoverT: 1,
      strokeLayers: [],
      strokeDirection: 0,
      upperIndexRoll: false,
      flickFinger: null,
      flickFinger2: null,
      flickAxis: null,
      flickLayer: null,
      flickStyle: null,
      flickAmount: 0,
      flickDecay: 0,
      reachT: 0,
      reachTarget: 0,
      pinFinger: null,
      pinReachT: 0,
      pinReachTarget: 0,
      indexEvade: 0,
      indexEvadeTarget: 0,
      lowEvade: 0,
      lowEvadeTarget: 0,
      midEvade: 0,
      midEvadeTarget: 0,
      bEvade: 0,
      bEvadeTarget: 0,
      fEvade: 0,
      fEvadeTarget: 0,
      sEvade: 0,
      sEvadeTarget: 0,
    };
  }

  /** Rebind only across puzzle sizes. A whole turn and its recovery use one skeleton. */
  private selectHandBindsForOrder(order?: number): HandSide[] {
    if (!this.hands || !order) return [];
    const rebound: HandSide[] = [];
    for (const side of ['L', 'R'] as const) {
      const old = this.hands[side];
      const supportProxy = side === 'R' && this.loadedHands !== 'both' && rebound.includes('L');
      const model = supportProxy ? rightHandPoseFrom(this.hands.L.model) : bindHandForOrder(old.model, order);
      if (model === old.model) continue;
      if (model.meshes.length) {
        const mat = old.model.meshes[0].material;
        model.meshes[0].material = mat;
        if (old.model.bakeWrinkles && mat instanceof THREE.MeshStandardMaterial) {
          model.bakeWrinkles = buildHandWrinkles(model);
          // Recompile the shared material with the new bind-space joint uniforms.
          mat.dispose();
          lightHandMaterial(mat, model, this, this.shadowSlabs);
          subdivideHand(model);
        }
        if (!this.posePreview && !this.headless) addHandSkeleton(model, this.skelMatMap[side]);
        for (const mesh of model.meshes) mesh.layers.enable(1);
      }
      this.add(model.group);
      old.forearm?.removeFromParent();
      const arm = model.forearm || supportProxy ? null : buildForearm(this.skinMat);
      if (arm) {
        this.add(arm.group);
        model.meshes.push(...arm.meshes);
      }
      const home = side === 'R' ? homeRight(order) : homeLeft(order);
      this.hands[side] = this.initHandState(model, home, arm?.group ?? null, old.elbow.clone());
      disposeHandModel(old.model);
      rebound.push(side);
    }
    if (!rebound.length) return rebound;
    if (this.body) {
      this.bodyRequest?.abort();
      this.bodyRequest = null;
      this.body.removeFromParent();
      this.body.dispose();
      this.body = null;
      if (this.bodyWanted) this.ensureBody();
      else this.updateLoadState('body', 'idle');
    }
    this.setNailsVisible(this.nailsVisible);
    this.applySkinTone();
    this.setNailPolish(this.nailPolish);
    this.syncLiveSkin();
    return rebound;
  }

  private samplingPlayback = false;

  /** Seekable films interpolate joints first, then correct skin once per output frame. */
  filmSurface() {
    if (!this.hands || !this.enabled || this.loadedHands !== 'both'
      || !this.hands.R.model.forearm || !this.hands.L.model.forearm) return;
    const models = [this.hands.R.model, this.hands.L.model];
    return { models, surface: handFrames(models, 'joints'),
      shadow: (turn?: Parameters<TurningSlabs['set']>[0]) => {
        if (turn && this.cube) this.shadowSlabs.set(turn, this.cube.order);
        else { this.shadowSlabs.sin = 0; this.shadowSlabs.cos = 1; }
      } };
  }

  playbackSurface() {
    if (!this.hands || !this.enabled || this.bodyWanted || this.loadedHands !== 'both'
      || this.skelMatMap.L.line.visible || this.cube?.order !== 3
      || !this.hands.R.model.forearm || !this.hands.L.model.forearm) return;
    return handFrames([this.hands.R.model, this.hands.L.model]);
  }

  /** Use the live sticker height and calibrated grip bindings with private
   * moving layers. Restore the live binding before yielding to the UI. */
  samplePlayback(cube: HandsCubeLike, run: () => void) {
    const live = this.cube;
    this.samplingPlayback = true;
    this.cube = { instancedRenderer: live?.instancedRenderer, order: cube.order, table: cube.table, twister: cube.twister };
    try { run(); } finally {
      this.cube = live;
      this.samplingPlayback = false;
    }
  }

  /** rig 在标准二至四阶上活动;其它拼图/关开关时传 null。 */
  attachCube(cube: HandsCubeLike | null): void {
    if (this.cube === cube) return;
    if (cube?.order !== 3) this.setLeftHandedAPerm(false);
    this.thumbReferenceSeated = false;
    this.thumbTapCount = 0;
    this.thumbTapElapsed = 0;
    this.thumbTapReach = 0;
    this.thumbGripClearance = 0;
    if (this.hands && cube && cube.order !== this.cube?.order) {
      this.hands.R.home = homeRight(cube.order);
      this.hands.L.home = homeLeft(cube.order);
    }
    this.detachHalfTurnDirection();
    this.inspectionAxis = undefined;
    this.cube = cube;
    if (cube?.twister) {
      cube.twister.halfTurnDirection = this.animatedHalfTurnDirection;
      cube.twister.strokeEasing = this.strokeEasing;
    }
    this.active = null;
    const rebound = this.selectHandBindsForOrder(cube?.order);
    this.resetGrips();
    for (const side of rebound) {
      this.applyHand(side, false);
      this.hands![side].halfPalm.contactSkin.captureGripKnuckles(side === 'L', cube?.order === 3 && (side === 'L' || this.loadedHands === 'both'));
    }
    if (this.hands && cube?.order === 3) {
      this.applyHand('R', false);
      this.applyHand('L', false);
      this.hands.L.halfPalm.contactSkin.captureBottomRelay();
      if (this.loadedHands === 'both') this.hands.R.halfPalm.contactSkin.captureBottomRelay();
      this.restorePinchFingers = { R: capturePinchFingers(this.hands.R.model), L: capturePinchFingers(this.hands.L.model) };
    }
    this.captureLayerContacts();
  }

  /** 握姿全清回 home(挂/摘 cube 或瞬时跳步前的硬复位)。 */
  private resetGrips(): void {
    this.setGrips(HandsRig._qIdent, HandsRig._qIdent);
  }

  /**
   * 换手(动画):手 slerp 到指定握姿基座 —— 解法框记号 ↑/↓/· 驱动。
   * side 缺省 = 双手;单手记号(FINGERTRICKS §2 空格规则)只动指定手。
   * 把「当前显示偏移 ∘ 旧 grip」折算成相对新 grip 的回位余量,切换瞬间画面连续。
   */
  regrip(name: GripName, only?: HandSide, wristAngle = gripWristAngle(name), reason?: 'stroke-return' | 'stroke-seat'): void {
    const alreadyLanded = only && only === this.landedUpperHand && !reason && this.gripNames()[only] === name
      && this.hands?.[only].gripAngle === wristAngle;
    this.landedUpperHand = undefined;
    if (alreadyLanded) return; // The written arrow confirms the grip without resetting the other hand's release.
    if (!reason || this.cube?.order !== 3) this.restPlan = undefined;
    this.lowerPushThumbsSeated = false;
    if (reason !== 'stroke-return' || this.backNailSeat?.hand !== only) this.backNailSeat = undefined;
    this.upperMiddleRestoreHand = reason === 'stroke-return' && this.singleMarkSeat?.style === 'marked' && !this.singleMarkSeat.wideMiddle ? only : undefined;
    if (!reason) {
      this.following = undefined;
      // Restoring a lesson grip only changes that wrist's frame. Keep the
      // other hand's approach until prepareTwist checks the actual next move.
      if (this.arriving && (!only || this.cube?.order !== 3 || this.arriving.overlay.seat.hand === only)) {
        this.arriving.release = true;
      }
    }
    this.pocketPushTarget = 0;
    if (!only || only === this.singleMarkSeat?.hand) this.singleMarkSeat = null;
    if (only !== 'R') this.leftRelaySeat = null;
    if (this.fourSeat) this.fourSeat.returning = true;
    if (this.wideSupport && !(reason === 'stroke-seat' && this.wideSupport.hand !== only)) this.wideSupport.returning = true;
    this.supportTransition = null;
    const halfDirection = name === 'halfDown' ? 'down' : 'up';
    this.markedMotion = null;
    this.markedProblem = null;
    this.releaseUpperCorner();
    const target = gripQuat(name);
    const hands = this.hands;
    if (!hands) {
      const rightSeat = this.pendingIndexSeat === true || (typeof this.pendingIndexSeat === 'object' && this.pendingIndexSeat.hand === 'R') || this.pendingIndexSeat === 'upper-corner' && this.pendingOpeningMove !== "U'";
      if (!only || only === (rightSeat ? 'R' : 'L')) this.pendingIndexSeat = false;
      if (!this.pendingIndexSeat) this.pendingOpeningMove = undefined;
      for (const side of only ? [only] : (["R", "L"] as const)) {
        this.pendingGrips[side].copy(target);
        this.pendingWristAngles[side] = wristAngle;
      }
      return;
    }
    this.settleCompletedGesture();
    this.releaseFinalFront();
    const neutralHandoff = this.isLateralHandoff(hands.R)
      && Math.abs(hands.R.gripAngle) < .01 && Math.abs(hands.L.gripAngle) < .01;
    let any = false;
    for (const side of only ? [only] : (["R", "L"] as const)) {
      if (this.startWristRegrip(hands[side], name, target, wristAngle, neutralHandoff)) any = true;
    }
    if (any) {
      this.wholeRegrip = false;
      this.regripFlag = true;
      this.lastActivityAt = performance.now();
    }
    this.emitDiagnostic('grip-request', { name, ...(reason && { reason }), sides: only ? [only] : ['R', 'L'], ...((name === 'half' || name === 'halfDown') ? { halfDirection } : {}) });
  }

  /** The timeline owns the clock for an explicit grip mark while scrubbing. */
  seekRegrip(side: HandSide, progress: number): void {
    const hand = this.hands?.[side];
    if (hand && this.regripFlag) hand.recoverT = progress;
  }

  private startWristRegrip(h: HandState, name: GripName, target: THREE.Quaternion, wristAngle: number, neutralHandoff: boolean) {
    const q = HandsRig._qTmp;
    const wristStart = this.currentWristAngle(h);
    h.halfThumbReturn = 0;
    h.halfSeatRelease = undefined;
    h.regripArmWeight = h.appliedArmWeight;
    if (h.weldAxis) {
      q.setFromAxisAngle(AXIS_VEC[h.weldAxis], h.weldAngle);
    } else if (h.recoverT < 1) {
      this.recoverOrientation(q, h, neutralHandoff);
    } else {
      q.identity();
    }
    q.multiply(h.grip).multiply(HandsRig._qTmp2.copy(target).invert());
    // At exactly 180° both slerp arcs are equally short. A full wrist turn
    // leaves an equivalent -identity with floating-point residue, which can
    // select the opposite arc. ↑↑ goes via up (R2 / L′2), ↓↓ via down.
    if ((name === 'half' || name === 'halfDown') && Math.abs(q.w) < 1e-8 && Math.hypot(q.y, q.z) < 1e-8) {
      q.set(name === 'halfDown' ? -1 : 1, 0, 0, 0);
    }
    h.grip.copy(target);
    h.gripAngle = wristAngle;
    h.recoverWristAngle = wristStart - h.gripAngle;
    h.weldAxis = null;
    h.weldAngle = 0;
    h.weldRawAngle = 0;
    h.weldWhole = false;
    if (q.angleTo(HandsRig._qIdent) < 0.01 && Math.abs(h.recoverWristAngle) < 0.01) {
      h.recoverT = 1; // 已在目标握姿,免 300ms 空转(播放循环靠 isRegripping 闸步)
      return false;
    }
    h.recoverQuat.copy(q);
    h.recoverT = 0;
    for (const rest of this.released) {
      if (this.hands?.[rest.hand] === h) rest.movingToNewGrip = true;
    }
    return true;
  }

  /** A free wrist can travel while the driving hand pinches the stationary layers. */
  private upperLanding(turn: FollowingTurn, gesture: HandGesture, next?: FollowingTurn): UpperGripLanding | undefined {
    const hands = this.hands;
    if (!hands || this.cube?.order !== 3 || turn.layers.length !== 1
      || turn.pin || turn.explicitPath || gesture.kind !== 'flick' || this.leftHandedA
      || this.pairedLayers || this.oppositePush || this.cornerPinch || this.wideSupport || this.lessonSeat?.restore.length
      || this.singleMarkSeat || this.markedMotion || this.wholeRegrip) return;
    const upper = turn.axis === 'y' && turn.layers[0] === 2 && gesture.finger === 'index' && (turn.quarters === 1
      ? !gesture.finger2 && (gesture.style === 'upPush' || gesture.style === 'indexHook')
      : turn.quarters === 2 && gesture.finger2 === 'middle' && gesture.style === 'downPush');
    const lower = turn.axis === 'y' && turn.layers[0] === 0 && gesture.finger === 'ring' && (turn.quarters === 1
      ? !gesture.finger2 && (gesture.style === 'bottomCornerPad' || gesture.style === 'lowerRingNail')
      : turn.quarters === 2 && gesture.finger2 === 'pinky' && gesture.style === 'lowerHook');
    const front = turn.axis === 'z' && turn.layers[0] === 2 && gesture.finger === 'index' && gesture.style === 'downPush'
      && (turn.quarters === 1 && !gesture.finger2 || turn.quarters === 2 && gesture.finger2 === 'middle');
    if (!upper && !lower && !front) return;
    const grips = this.gripNames(), side: HandSide = gesture.hand === 'R' ? 'L' : 'R';
    const original = grips[side], angle = hands[side].gripAngle;
    // Keep the quarter-grip brace throughout both flicks. A following grip
    // mark or borrowed stroke can move this wrist after the layer settles.
    if (upper && turn.quarters === 2 && (original === 'up' || original === 'down')) return;
    if (!original || grips[gesture.hand] !== (front ? 'down' : 'home') || hands[side].weldAxis) return;
    if (turn.entry && (needsLessonGrip(turn.entry, 'R', grips) || needsLessonGrip(turn.entry, 'L', grips))) return;
    let target: GripName;
    let lesson: LessonEntry | undefined;
    let style: FlickStyle | undefined;
    if (turn.landingGrips?.length) {
      const [mark] = turn.landingGrips;
      if (turn.landingGrips.length !== 1 || mark.side !== side) return;
      target = mark.grip;
    } else {
      if (!next || next.pin || next.explicitPath || next.wideColumnHold || this.following?.started
        || this.arriving?.overlay.seat.hand === side && !this.arriving.release
        || this.supportTransition || this.upcomingUpperMiddle) return;
      if (next.entry) {
        if (needsLessonGrip(next.entry, gesture.hand, grips) || !needsLessonGrip(next.entry, side, grips)) return;
        lesson = next.entry;
        target = lesson[side];
      } else {
        if (next.layers.length !== 1 || next.annotation?.finger || next.annotation?.contact || next.push) return;
        const libraryHalf = this.libraryRelay && next.quarters === 2 && (next.axis === 'y' || next.axis === 'z')
          && (next.layers[0] === 0 || next.layers[0] === 2);
        const dir = libraryHalf ? libraryRelayDirection(next.axis, grips.L, grips.R, next.dir) : next.dir;
        const stroke = planHomeStroke(3, grips, next.axis, [...next.layers], dir, next.quarters);
        if (!stroke?.gesture.style || stroke.gesture.hand !== side || stroke.upperEntry || stroke.slideUpper) return;
        target = stroke.grip;
        style = stroke.gesture.style;
      }
    }
    if (Math.abs(angle - gripWristAngle(target)) > HALF_PI + .01) return;
    if (target === original || target === 'half' || target === 'halfDown') return;
    const driver = hands[gesture.hand].model, inverse = this.matrixWorld.clone().invert();
    const opposed = opposedThumbFaces(driver, inverse, turn, 0);
    const braces = lower ? ['index', 'middle'] as const : ['ring', 'middle'] as const;
    if (!opposed || !braces.some(f => f !== gesture.finger2 && (supportFaces(driver, f, inverse, turn, 3, 0) & opposed))) return;
    return { side, target, original, angle, lesson, style };
  }

  private finishUpperLanding({ side, angle, original, lesson, style }: UpperGripLanding) {
    this.hands![side].recoverT = 1;
    if (lesson) {
      this.lessonSeat = { entry: lesson, seated: true, returning: false, restore: [{ side, grip: original, angle }] };
    } else if (style) {
      this.singleMarkSeat = { hand: side, wristAngle: angle, original, style, homeStroke: true, returning: false };
    } else this.landedUpperHand = side;
  }

  /** Restore the same borrowed or written grip when seeking to a turn boundary. */
  seatUpperLanding(turn: FollowingTurn, next?: FollowingTurn): void {
    if (!this.hands || turn.annotation?.finger || turn.annotation?.contact && turn.annotation.contact !== 'nail') return;
    this.tick(0, false, false);
    const grips = this.gripNames();
    const dir = this.libraryRelay && turn.quarters === 2 && !turn.annotation?.contact && !turn.push
      && (turn.axis === 'y' || turn.axis === 'z') && turn.layers.length === 1 && (turn.layers[0] === 0 || turn.layers[0] === 2)
      ? libraryRelayDirection(turn.axis, grips.L, grips.R, turn.dir) : turn.dir;
    let stroke = !turn.annotation?.contact && !turn.push ? planHomeStroke(3, grips, turn.axis, turn.layers, dir, turn.quarters) : undefined;
    if (stroke?.upperEntry) stroke = this.resolveUpperEntry(stroke, grips, dir);
    const gesture = gestureForLayers(turn.axis, turn.layers, dir, grips,
      { quarters: turn.quarters, nail: turn.annotation?.contact === 'nail', push: turn.push, homeStroke: stroke }, 3);
    const landing = this.upperLanding(turn, gesture, next);
    if (landing) {
      const { side, target } = landing;
      const h = this.hands[side];
      this.startWristRegrip(h, target, gripQuat(target), gripWristAngle(target), false);
      this.finishUpperLanding(landing);
    }
  }

  /** 瞬时设定两手握姿基座(跳步 / 拖进度条的静态摆位,配 simulateGrips)。 */
  setGrips(qR: THREE.Quaternion, qL: THREE.Quaternion, wristAngles?: Record<HandSide, number>, homePush = false, openingMove?: string, indexSeat: IndexSeat = false, columnGrip?: HandSide): void {
    this.inspectionAxis = undefined;
    // Seeking or replaying starts a new sequence. A seat from the previous
    // sequence would skip its preflight and change when the free digit moves.
    this.fingerSeats.clear();
    this.landedUpperHand = undefined;
    this.lessonSeat = undefined;
    this.restPlan = undefined;
    this.released.length = 0;
    this.heldFrontHand = undefined;
    this.stationaryRest = false;
    this.pendingOpeningMove = openingMove;
    this.pairedLayers = undefined;
    this.pendingIndexSeat = indexSeat;
    this.pendingColumnGrip = columnGrip;
    this.upperMiddleRestoreHand = undefined;
    this.backNailSeat = undefined;
    this.oppositePush = undefined;
    this.upperThumbBrace = 0;
    this.lowerPushThumbsSeated = false;
    this.pocketPushSupport = this.pocketPushTarget = Number(homePush && this.cube?.order === 2
      && qR.angleTo(HandsRig._qIdent) < .01 && qL.angleTo(HandsRig._qIdent) < .01);
    this.following = this.arriving = this.upcomingUpperMiddle = undefined;
    this.upperIndexReturn = undefined;
    this.frontUpperGrip = null;
    this.cornerPinch = null;
    this.fourSeat = null;
    this.wideSupport = null;
    this.supportTransition = null;
    this.body?.resetPlacement();
    this.wholeRegrip = false;
    this.markedMotion = null;
    this.markedProblem = null;
    this.upperCornerPhase = null;
    this.singleMarkSeat = null;
    this.emitDiagnostic('reset');
    this.leftRelaySeat = null;
    this.pendingWristAngles.R = wristAngles?.R ?? wristAngleOf(qR);
    this.pendingWristAngles.L = wristAngles?.L ?? wristAngleOf(qL);
    this.leftWideSeat = this.leftWideTarget = 0;
    this.pendingGrips.R.copy(qR);
    this.pendingGrips.L.copy(qL);
    this.active = null;
    this.pendingHint = null;
    this.regripFlag = false;
    this.lastActivityAt = performance.now();
    const hands = this.hands;
    if (!hands) return;
    hands.R.grip.copy(this.pendingGrips.R);
    hands.L.grip.copy(this.pendingGrips.L);
    for (const side of ["R", "L"] as const) {
      const h = hands[side];
      h.recoverT = 1;
      h.forearmRotation.reset();
      this.settledHalf[side] = null;
      h.gripAngle = this.pendingWristAngles[side];
      h.strokeLayers = [];
      h.upperIndexRoll = false;
      h.halfThumbReturn = 0;
      h.halfSeatRelease = undefined;
      h.recoverWristAngle = 0;
      h.appliedArmWeight = halfGripWeight(2 * Math.acos(Math.min(1, Math.abs(h.grip.w))));
      h.regripArmWeight = h.appliedArmWeight;
      h.weldAxis = null;
      h.weldAngle = 0;
      h.weldRawAngle = 0;
      h.weldWhole = false;
      h.flickFinger = null;
      h.flickFinger2 = null;
      h.flickAxis = null;
      h.flickLayer = null;
      h.flickStyle = null;
      h.flickAmount = 0;
      h.flickDecay = 0;
      h.reachT = 0;
      h.reachTarget = 0;
      h.pinFinger = null;
      h.pinReachT = 0;
      h.pinReachTarget = 0;
      h.indexEvade = 0;
      h.indexEvadeTarget = 0;
      h.lowEvade = 0;
      h.lowEvadeTarget = 0;
      h.midEvade = 0;
      h.midEvadeTarget = 0;
      h.bEvade = 0;
      h.bEvadeTarget = 0;
      h.fEvade = 0;
      h.fEvadeTarget = 0;
      h.sEvade = 0;
      h.sEvadeTarget = 0;
    }
    this.regripFlag = false;
    // The ring pad is already seated for D2 in home and the outer back stroke in down.
    const openingCorner = /^(?:[DB](?:2['′]?|['′]2)|B['′]?)$/.test(openingMove ?? '');
    if (openingMove && openingCorner && !homePush && !this.leftHandedA && this.cube?.order === 3) {
      const side = /['′]/.test(openingMove) ? 'R' : 'L';
      const back = openingMove.startsWith('B');
      const driver = hands[side];
      const upperBackQuarter = back && !openingMove.includes('2') && hands.R.grip.angleTo(GRIP_Q_UP) < .01;
      if (!upperBackQuarter && (side === 'L' ? this.loadedHands !== 'left-thumb' : this.loadedHands === 'both')
        && settledGripName(driver.grip, driver.gripAngle) === (back ? 'down' : 'home')) {
        const dir = side === 'L' ? -1 : 1;
        const { gesture } = back ? backOuterStroke(3, dir, openingMove.includes('2') ? 2 : 1) : bottomBackCornerStroke(dir);
        driver.strokeLayers = [0];
        driver.strokeDirection = dir;
        driver.flickFinger = gesture.finger;
        driver.flickFinger2 = gesture.finger2 ?? null;
        driver.flickStyle = gesture.style ?? null;
        driver.flickAxis = back ? 'z' : 'y';
        driver.flickLayer = 'low';
        driver.reachT = driver.reachTarget = 1;
      }
    }
    const exit = this.cube?.order === 3 && typeof indexSeat === 'object' && !this.leftHandedA && this.gripNames()[indexSeat.hand] === 'home'
      ? indexSeat : undefined;
    if (exit && 'finalFront' in exit) {
      this.holdFinalFront(exit);
    } else if ((indexSeat === true || exit) && this.cube?.order === 3) {
      // Scrubbing to the end of the first f samples its ordinary withdrawal
      // at the same point as live playback, using the loaded hand model.
      const side = exit?.hand ?? 'R';
      const h = hands[side];
      h.strokeLayers = [1, 2];
      h.strokeDirection = exit?.front.dir ?? 1;
      h.flickFinger = 'index';
      h.flickAxis = 'z';
      h.flickLayer = 'high';
      h.flickStyle = 'topPush';
      h.flickAmount = h.strokeDirection * HALF_PI;
      h.flickDecay = exit ? 1 : UPPER_INDEX_PARK_DECAY;
      h.reachT = h.reachTarget = 1;
      this.applyHand(side, false);
      if (exit) this.retainFrontCornerExit(exit);
      else {
        const rest = new ReleasedFinger(side, 'index', h.model, false);
        rest.parkedFrontIndex = true;
        this.released.push(rest);
        h.flickDecay = h.reachT = h.reachTarget = 0;
      }
    }
    if (indexSeat === 'upper-corner') {
      const side = openingMove === "U'" ? 'L' : 'R';
      if (!this.leftHandedA && this.cube?.order === 3 && this.gripNames()[side] === 'up') {
        this.upperCornerHand = side;
        this.setUpperCornerReach(hands[side]);
        hands[side].reachT = 1;
        this.upperCornerPhase = 'held';
      }
    } else if (typeof indexSeat === 'string' && this.cube?.order === 3) {
      const h = hands.L;
      const onFront = indexSeat === 'prepare';
      h.flickFinger = 'index';
      h.strokeLayers = [2];
      h.strokeDirection = -1;
      h.flickLayer = 'high';
      h.flickStyle = onFront ? 'topPush' : 'indexHook';
      h.flickAxis = onFront ? 'z' : 'y';
      h.reachT = h.reachTarget = onFront ? 1 : 0;
      if (!onFront) {
        h.flickAmount = -THREE.MathUtils.degToRad(LEFT_UPPER_STANDBY_DEGREES);
        this.applyHand('L', false, 0, undefined, true);
        const rest = new ReleasedFinger('L', 'index', h.model, false, 'formulaEnd');
        rest.waitingForFront = true;
        this.released.push(rest);
        h.flickAmount = 0;
        h.flickFinger = h.flickAxis = h.flickLayer = h.flickStyle = null;
      }
    }
    if (columnGrip && this.cube?.order === 3 && !this.leftHandedA) {
      this.placeWideSupport('x', columnGrip === 'R', { kind: 'weld', hands: [columnGrip] }).restoreColumnWidth();
    }
    this.emitDiagnostic('grip-set');
  }

  /** 换手动画进行中(播放循环用它闸住下一步;普通 weld 回位不算)。 */
  get isRegripping(): boolean {
    return this.enabled && this.regripFlag;
  }

  /** 播放轮询可能先于下一渲染帧，先提交已 drop 的手势再选下一招。 */
  private settleCompletedGesture(): void {
    if (!this.active || !this.cube) return;
    if (!Object.values(this.cube.table.groups).every(groups => groups.every(group => group.angle === 0))) return;
    this.endGesture(true);
    this.active = null;
  }

  /** Align a formula step with its guide entry, retaining the signed wrist
   * angles produced by earlier turns for the return to the formula. */
  prepareLessonEntry(entry?: LessonEntry): boolean {
    if (!this.hands || !this.enabled || (!entry && !this.lessonSeat)) return false;
    this.settleCompletedGesture();
    const seat = this.lessonSeat;
    if (seat && (seat.returning || seat.entry !== entry)) {
      // A mark entered from the same grip has no wrist to restore once the next driver is safe.
      if (!entry && seat.seated && !seat.restore.length && (this.arriving?.upperFront && !this.arriving.release || this.clearedOppositeRelease() || this.clearedSliceWrist())) {
        this.lessonSeat = undefined;
        return false;
      }
      seat.returning = true;
      return true;
    }
    if (seat?.seated || !entry) return false;
    const grips = this.gripNames();
    const arrival = this.arriving;
    // A ring already seated for Dp/D′p can start while the upper fingers
    // remain unloaded. Waiting for their retreat would discard the ring seat.
    const carried = (this.upcomingUpperMiddle?.next.entry === entry && this.upcomingUpperMiddle.motion.plan.hand === entry.hand
      || arrival && !arrival.release && arrival.next.entry === entry
        && (arrival.upperFront || arrival.overlay.seat.lowerPush && arrival.overlay.weight >= .999 || this.clearedOppositeRelease()))
      && !(['L', 'R'] as const).some(side => needsLessonGrip(entry, side, grips));
    const columnNail = arrival?.next.entry === entry && this.seatedColumnNail();
    if (this.isRegripping || !carried && this.waitsForRetreat(undefined, columnNail)) return true;
    // Remember even a matching entry. Native preparation may temporarily
    // rotate the driver before the player polls this same step again.
    const current = seat ?? (this.lessonSeat = { entry, restore: [], seated: false, returning: false });
    for (const side of ['L', 'R'] as const) {
      const grip = grips[side];
      if (!grip || !needsLessonGrip(entry, side, grips)) continue;
      current.restore.push({ side, grip, angle: this.hands[side].gripAngle });
      this.regrip(entry[side], side);
      return true;
    }
    current.seated = true;
    return false;
  }

  /** Called after the cube unlocks. Its last layer can already be baked
   * while the hand rig still has the last displayed pose. */
  waitForRegrip(): boolean {
    this.settleCompletedGesture();
    return this.isRegripping || this.isReachRetreating;
  }

  /** The grip mark already committed its destination. Land on the upcoming
   * stationary row, leaving the layer itself to the player's normal gate. */
  prepareRegripLanding(axis: Axis, layers: number[], dir: 1 | -1, quarters: number): void {
    if (!this.isRegripping || !this.hands || this.cube?.order !== 3 || this.leftHandedA || this.active
      || this.wideSupport || this.cornerPinch || this.markedMotion || this.singleMarkSeat) return;
    const grips = this.gripNames();
    const stroke = planHomeStroke(3, grips, axis, layers, dir, quarters);
    if (stroke?.slideUpper) {
      this.placeWideSupport(axis, true, stroke.gesture, true).regripLanding = true;
      return;
    }
    // A retained digit can head straight for the next native seat in its
    // landing grip. Preserve any preparation already controlling a finger.
    if (quarters !== 1 || layers.length !== 1 || layers[0] !== 2 || axis !== 'y' && axis !== 'z'
      || this.arriving && !this.arriving.release || this.following) return;
    const planned = stroke?.upperEntry ? this.resolveUpperEntry(stroke, grips, dir) : stroke;
    const g = gestureForLayers(axis, layers, dir, grips, { homeStroke: planned, quarters }, 3);
    if (g.kind !== 'flick' || g.finger !== 'index' || g.finger2 || !this.needsReach(g, axis, layers)) return;
    const h = this.hands[g.hand];
    if (planned && planned.grip !== grips[g.hand] || h.recoverT >= 1 || h.pinFinger || h.flickDecay || h.reachT
      || !this.released.some(rest => rest.hand === g.hand && rest.finger === g.finger && rest.movingToNewGrip && !rest.awaitingClearance)) return;
    this.seatFlick(g, axis, layers, dir, true);
    // The written wrist landing has installed the actual seat. Transfer
    // that digit while the wrist is moving, even without another lookahead.
    this.readyDrivers(g, undefined, { axis, layers });
  }

  private upperThumbBrace = 0;
  // Keep F3/F5 seated across the upper-to-lower transfer and its final hold.
  private lowerPushThumbsSeated = false;
  private pairedLayers?: PairedLayerMotion;

  private waitForPairReseat() {
    // A fresh two-hand seat owns its drivers and braces. Let retained joints
    // ease out before fitting the pair rather than losing simultaneous playback.
    if (!this.released.some(rest => rest.fromPair)) return this.released.length > 0 && this.released.every(rest => rest.releasing);
    for (const rest of this.released) rest.releasing = true;
    return true;
  }

  prepareLayerPair(pair: FingerPair): 'separate' | 'wait' | 'ready' {
    if (!this.enabled || this.cube?.order !== 3 || this.leftHandedA || this.cornerPinch
      || this.frontUpperGrip || this.loadedHands === 'left-thumb') return 'separate';
    if (!this.hands) return this.loadState.hands === 'error' ? 'separate' : 'wait';
    const current = this.pairedLayers;
    if (current) {
      if (current.state !== 'prepare') return 'wait';
      if (current.pair.moves.every((move, i) => move.value === pair.moves[i].value)) {
        const seated = !current.homeFrontSlice || (this.hands.L.reachT === 1 && this.hands.R.reachT === 1);
        return seated && current.weight === 1 ? 'ready' : 'wait';
      }
      current.state = 'return';
      return 'wait';
    }
    this.settleCompletedGesture();
    const grips = this.gripNames();
    if (!pairGripAllows(pair.family, grips) || this.markedMotion || this.singleMarkSeat || this.wideSupport
      || this.following || this.oppositePush) return 'separate';
    if (this.waitForPairReseat()) return 'wait';
    if (this.released.length) return 'separate';
    if (this.active || this.isRegripping || this.isReachRetreating || Object.values(this.hands).some(h => h.flickDecay > 0)) return 'wait';
    if (!Object.values(this.hands).every(h => h.model.meshes.some(m => (m as THREE.SkinnedMesh).isSkinnedMesh))) return 'separate';
    if (this.arriving) this.arriving.release = true;
    const motion = new PairedLayerMotion(pair, grips, this.hands, this, model => this.layerContact(model));
    this.pairedLayers = motion;
    if (motion.homeFrontSlice) {
      for (const side of ['L', 'R'] as const) {
        const drive = motion.handDrivers[side];
        const dir = drive.sign > 0 ? 1 : -1;
        const layers = [drive.layer];
        const gesture = gestureForLayers('z', layers, dir, grips, { quarters: 1 }, 3);
        if (gesture.kind === 'flick') {
          this.hands[side].sliceSideExit = false;
          this.seatFlick(gesture, 'z', layers, dir, true);
        }
      }
    }
    return 'wait';
  }

  beginLayerPair(carryReleased = false) {
    if (!this.pairedLayers) return;
    this.pairedLayers.carryReleased = carryReleased;
    if (this.pairedLayers.homeFrontSlice && this.hands) {
      for (const side of ['L', 'R'] as const) {
        if (this.pairedLayers.handDrivers[side].face === 'S') this.hands[side].sliceSideExit = carryReleased;
      }
    }
    this.pairedLayers.state = 'turn';
  }

  get layerPairReturning() { return this.pairedLayers && this.pairedLayers.state !== 'prepare'; }
  private oppositePush?: { dir: 1 | -1; ringHand: HandSide; driving: boolean; ringReleased: boolean };

  cancelOppositePushPreparation() {
    if (this.pairedLayers?.state === 'prepare') this.pairedLayers.state = 'return';
    const pair = this.oppositePush;
    if (!pair || pair.driving) return;
    if (this.hands) this.hands[pair.ringHand].reachTarget = 0;
    this.oppositePush = undefined;
  }

  private unloadOppositeRing(side: HandSide) {
    const model = this.hands![side].model;
    this.hands![side].flickDecay = 1;
    if (this.restPlan?.continuesWithoutLookahead)
      this.released.push(new ReleasedFinger(side, 'ring', model, true, 'paired'));
  }

  /** Seat the independent drivers before releasing the two disjoint y layers. */
  prepareOppositePush(dir: 1 | -1, quarters: 1 | 2 = 1, carryReleased = false): 'separate' | 'wait' | 'ready' {
    if (!this.enabled || this.cube?.order !== 3 || this.leftHandedA || this.cornerPinch
      || this.frontUpperGrip || this.loadedHands === 'left-thumb') return 'separate';
    if (!this.hands) return this.loadState.hands === 'error' ? 'separate' : 'wait';
    this.settleCompletedGesture();
    const grips = this.gripNames();
    if (grips.L !== 'home' || grips.R !== 'home' || this.isRegripping || this.arriving
      || this.wideSupport || this.markedMotion || this.singleMarkSeat) return 'separate';
    if (this.waitForPairReseat()) return 'wait';
    if (this.released.length) return 'separate';
    const ringHand = dir === 1 ? 'L' : 'R';
    const ring = this.hands[ringHand];
    if (!this.oppositePush) {
      if (ring.flickDecay || ring.reachT || this.active) return 'separate';
      if (this.prepareTwist('y', [2], dir, quarters)) return 'wait';
      const hint = this.pendingHint;
      if (quarters === 1 ? !hint?.indexHook : hint?.homeStroke?.gesture.finger2 !== 'middle') return 'separate';
      this.stageFollowing({ axis: 'y', layers: [2], dir, quarters }, undefined, carryReleased);
      this.oppositePush = { dir, ringHand, driving: false, ringReleased: false };
      ring.flickFinger = 'ring';
      ring.flickFinger2 = null;
      ring.flickAxis = 'y';
      ring.flickLayer = 'low';
      ring.flickStyle = 'lowerPush';
      ring.strokeLayers = [0];
      ring.strokeDirection = dir;
      ring.flickAmount = ring.flickDecay = 0;
      ring.reachTarget = 1;
    }
    // Refresh after a suspended tab resumes, before the next frame consumes the upper hint.
    if (this.pendingHint) this.pendingHint.at = performance.now();
    if (ring.reachT < 1 || this.upperThumbBrace < 1) return 'wait';
    const indexHand = ringHand === 'L' ? 'R' : 'L';
    const sign = ringHand === 'L' ? -1 : 1;
    const indexSeated = this.upperIndexTouches(indexHand, dir, false);
    const nail = preparedSticker(ring.model, 'ring', { axis: 'y', layers: [0], dir, quarters: 1 }, 3, true,
      { center: new THREE.Vector3(sign * 1.5 * SIZE, -SIZE, 0), normal: new THREE.Vector3(sign, 0, 0) },
      this.matrixWorld.clone().invert());
    if (!indexSeated || !nail || nail.hovering) {
      this.cancelOppositePushPreparation();
      return 'separate';
    }
    return 'ready';
  }

  // A pocket cube has no stationary middle row. Seat both middle fingers
  // outside the swept corners once and retain the seat between marked pushes.
  private pocketPushSupport = 0;
  private pocketPushTarget = 0;

  /** 转前提示(prepareTwist 登记,tick 建手势时按 (axis,cls,dir) 匹配消费):
   *  quarters ≥2 才连拨、push 表示 U/D 单转的显式推法。3s 过期防陈旧提示污染后续拖拽。 */
  private pendingHint: { fixedSupport?: HandSide; writtenArc?: boolean; axis: Axis; cls: LayerClass; layers: readonly number[]; dir: 1 | -1; quarters: number; push: boolean; nail: boolean; thumb: boolean; middleRelay: boolean; explicit: boolean; indexHook: boolean; homeStroke?: HomeStroke; libraryArc?: 1 | -1; at: number } | null = null;

  /** Compare contact on the actual entry pose, before the reach moves either candidate. */
  private resolveUpperEntry(planned: HomeStroke, grips: HandGripNames, dir: 1 | -1): HomeStroke {
    const hands = this.hands, hand = planned.gesture.hand;
    if (this.upperCornerPhase === 'held' && this.upperCornerHand === (dir > 0 ? 'R' : 'L') && grips[this.upperCornerHand] === 'up') {
      return { grip: 'up', upperEntry: 'upper-seated', gesture: { kind: 'flick', hand: this.upperCornerHand, finger: 'index', style: 'topPush' } };
    }
    if (!hands || planned.grip !== grips[hand]) return planned;
    const sidePush = planned.upperEntry === 'side-push';
    if (this.upperIndexTouches(hand, dir, sidePush)) {
      if (sidePush) return { ...planned, upperEntry: 'side-seated' };
      if (planned.upperEntry === 'upper-pad') return { ...planned, upperEntry: 'upper-seated' };
      return planned;
    }
    const other = hand === 'R' ? 'L' : 'R';
    if (!sidePush && grips[other] === 'home' && this.upperIndexTouches(other, dir, true))
      return { grip: 'home', upperEntry: 'side-seated', gesture: { kind: 'flick', hand: other, finger: 'index', style: 'upPush' } };
    return planned.upperEntry === 'back-pad' ? { ...planned, upperEntry: 'back-ready' } : planned;
  }

  /** A marked front thumb borrowed the home grip. Retain it only if the
   * opposite nail is already loaded and the next lesson accepts both wrists. */
  private canKeepFrontThumbGrip(side: HandSide): boolean {
    const arrival = this.arriving;
    if (this.cube?.order !== 3 || !arrival || arrival.release || arrival.overlay.weight < 1
      || this.wideSupport || this.singleMarkSeat || this.cornerPinch || this.leftHandedA) return false;
    const { next, overlay: { current, seat } } = arrival;
    const entry = next.entry;
    if (!entry || entry.hand !== seat.hand || entry.hand === side || !seat.upperSideNail
      || current.axis !== 'z' || !sameLayers(current.layers, [2]) || current.quarters !== 1
      || current.annotation?.finger !== 'thumb' || this.lessonSeat?.entry.hand !== side
      || next.pin || next.push || next.explicitPath || next.annotation?.contact !== 'nail') return false;
    const grips = this.gripNames();
    return grips[side] === 'home' && !needsLessonGrip(entry, side, grips) && !needsLessonGrip(entry, seat.hand, grips)
      && this.upperIndexTouches(seat.hand, next.dir, true)
      && this.fixedGripWithoutDriver(seat.hand, next, this.matrixWorld.clone().invert());
  }

  private seatedColumnNail(): boolean {
    const arrival = this.arriving, column = this.wideSupport;
    if (!arrival || arrival.release || !arrival.overlay.stationaryColumnNail || arrival.overlay.weight < .999
      || arrival.next.wideColumnHold || !column?.pinchColumns || !column.returning || column.shift.lengthSq()
      || this.singleMarkSeat || this.cornerPinch || this.leftHandedA || this.lessonSeat?.restore.length) return false;
    return this.upperIndexTouches(column.hand, arrival.next.dir, true);
  }

  /** A half-grip wrist can finish settling during the opposite nail stroke.
   * The ring can still be in the upper cut after the receiving nail touches. */
  private canOverlapColumnLanding(hands: Record<HandSide, HandState>) {
    const arrival = this.arriving, driver = this.wideSupport?.hand;
    if (!driver || this.wholeRegrip || this.active || this.cube?.order !== 3 || !arrival
      || !arrival.overlay.stationaryColumnNail || arrival.next.entry
      || !plainQuarter(arrival.next, 'y', [2], arrival.next.dir)
      || hands[driver].recoverT < 1) return false;
    const wrist = hands[driver === 'R' ? 'L' : 'R'];
    if (!wrist.halfSeatRelease || !atHalfTurn(wrist.gripAngle) || !this.seatedColumnNail()) return false;
    const surface = this.layerContact(wrist.model);
    return !!surface && this.fixedGripWithoutDriver(driver, arrival.next, this.matrixWorld.clone().invert())
      && FINGER_NAMES.every(name => surface.clearsTurnStart('y', [2], arrival.next.dir, 3, name));
  }

  private canStartDownFront(axis: Axis, layers: number[], dir: 1 | -1, quarters: number) {
    const column = this.wideSupport, arrival = this.arriving;
    // In the first half of the crossing the old thumb still touches the
    // wide column. Only accept the new fixed grip on the landing side.
    if (!column?.pinchColumns || !column.returning || column.progress > .5 || column.shift.lengthSq() || column.frontIndexPose
      || !arrival || arrival.release || arrival.overlay.weight < .999 || this.cube?.order !== 3
      || axis !== 'z' || quarters !== 1 || !sameLayers(layers, [2]) || !plainQuarter(arrival.next, axis, layers, dir)
      || this.singleMarkSeat || this.lessonSeat || this.cornerPinch || !this.hands) return false;
    const driver = dir > 0 ? 'R' : 'L', seat = arrival.overlay.seat;
    if (column.hand === driver || this.gripNames()[driver] !== 'down'
      || seat.hand !== driver || seat.finger !== 'index' || seat.nail || !seat.sticker) return false;
    const inverse = this.matrixWorld.clone().invert();
    const hit = preparedSticker(this.hands[driver].model, 'index', arrival.next, 3, false, seat.sticker, inverse);
    if (!hit || hit.hovering || !this.fixedGripWithoutDriver(driver, arrival.next, inverse)) return false;
    for (const side of ['R', 'L'] as const) {
      const surface = this.layerContact(this.hands[side].model);
      if (!surface || FINGER_NAMES.some(n => !(side === driver && n === 'index')
        && !surface.clearsTurnStart(axis, layers, dir, 3, n))) return false;
    }
    return true;
  }

  private upperIndexTouches(side: HandSide, dir: 1 | -1, sidePush: boolean) {
    // SkinnedMesh refreshes its inverse bind matrix in updateMatrixWorld.
    // A seek can change wrist frames before the renderer has run.
    this.updateWorldMatrix(true, false);
    this.updateMatrixWorld(true);
    const sign = side === 'R' ? 1 : -1;
    const center = new THREE.Vector3(sign * (sidePush ? 1.5 : 1), 1, sidePush ? 0 : -1.5).multiplyScalar(SIZE);
    const normal = sidePush ? new THREE.Vector3(sign, 0, 0) : new THREE.Vector3(0, 0, -1);
    const hit = preparedSticker(this.hands![side].model, 'index', { axis: 'y', layers: [2], dir, quarters: 1 }, 3,
      sidePush, { center, normal }, this.matrixWorld.clone().invert());
    return !!hit && !hit.hovering;
  }

  private takeHint(axis: Axis, cls: LayerClass, layers: number[], dir: 1 | -1): TwistHint | undefined {
    const hint = this.pendingHint;
    if (!hint || performance.now() - hint.at > 3000) return undefined;
    if (hint.axis !== axis || hint.cls !== cls || !sameLayers(hint.layers, layers) || hint.dir !== dir) return undefined;
    this.pendingHint = null;
    return { homeStroke: hint.homeStroke, quarters: hint.quarters, push: hint.push, nail: hint.nail, thumb: hint.thumb, middleRelay: hint.middleRelay };
  }

  /** 两手握姿名判读(grip 是精确四分转积,阈值只兜浮点;非标准积 = null)。 */
  gripNames(): HandGripNames {
    const hands = this.hands;
    if (!hands) return { R: null, L: null };
    return { R: settledGripName(hands.R.grip, hands.R.gripAngle), L: settledGripName(hands.L.grip, hands.L.gripAngle) };
  }

  /** 该手势是否走「前置伸指」(转动开始前指尖先到位;FINGERTRICKS §4.5/§4.2):
   *  topPush(F 族越顶 / S 族中层下按)/ upPush（就位于左右侧面上排）/ D2' 首指小指伸至 D 层。 */
  private needsReach(g: HandGesture, axis: Axis, layers: readonly number[]): boolean {
    if (g.kind !== "flick") return false;
    if (g.style === 'downPush') return this.cube?.order === 3 && axis === 'z' && layers.length === 1 && layers[0] === 2 && !g.finger2;
    return g.style === 'equatorNail' || g.style === 'backWideSeam' || g.style === 'bottomCornerPad' || g.style === 'downFrontIndexNail' || g.style === 'frontIndexNail' || g.style === 'frontThumbPad' || g.style === 'homeThumbLift' || g.style === 'backThumbPad' || g.style === 'upperRingRelay' || isHomePushStyle(g.style) || g.style === 'lowerHook' || g.style === 'pocketThumbLift' || g.style === "reverseIndexHook" || g.style === "reverseRingHook" || isMiddleSliceStroke(g.style) || isMixedPush(g.style) || g.style === "topPush" || (g.style === "hook" && g.finger === "pinky");
  }

  private upperSupportFor(axis: Axis, layers: readonly number[], quarters: number, driver: HandSide | undefined): HandSide | undefined {
    if (!driver || this.leftHandedA || this.cube?.order !== 3 || axis !== 'y'
      || !(quarters === 1 || quarters === 2 && layers.length === 1)
      || !layers.includes(2) || layers.includes(0)) return;
    const side = driver === 'L' ? 'R' : 'L';
    const grip = this.hands?.[side].grip;
    if (grip && (grip.angleTo(GRIP_Q_DOWN) < .01 || layers.length === 1 && grip.angleTo(GRIP_Q_UP) < .01)) return side;
  }

  private get fixedUpperSupport(): HandSide | undefined {
    if (this.active) return this.active.fixedSupport;
    const plan = this.markedMotion?.plan;
    return plan ? this.upperSupportFor(plan.request.axis, plan.request.layers, plan.request.quarters, plan.hand)
      : this.pendingHint?.fixedSupport;
  }

  private placeWideSupport(axis: Axis, high: boolean, g: HandGesture, homeUpper = false, rearRelay = false): WideSupport {
    const hand = (g.kind === 'weld' ? g.hands[0] : g.hand) === 'R' ? 'L' : 'R';
    const order = this.cube?.order ?? 3;
    const upperMiddle = isUpperWideRelay(order, axis, high, g) ? 'relay'
      : order === 3 && axis === 'y' && high && g.kind === 'flick' && g.finger === 'middle' ? 'single' : undefined;
    const backSeam = g.kind === 'flick' && g.style === 'backWideSeam';
    const frontHalf = order === 3 && axis === 'z' && high && g.kind === 'flick' && g.style === 'downPush' && g.finger2 === 'middle';
    const bothHome = this.hands!.R.grip.angleTo(GRIP_Q_HOME) < .01 && this.hands!.L.grip.angleTo(GRIP_Q_HOME) < .01;
    const frontUp = order === 3 && axis === 'z' && high && g.kind === 'flick' && g.style === 'topPush'
      && g.finger === 'index' && !g.finger2 && this.hands![hand].grip.angleTo(GRIP_Q_UP) < .01;
    const current = this.wideSupport;
    if (current?.backSeam === backSeam && current.frontHalf === frontHalf && current.frontUp === frontUp && current.hand === hand && current.axis === axis && current.high === high && current.homeUpper === homeUpper
      && current.rearRelay === rearRelay && current.upperMiddle === upperMiddle
      && current.fixedUpperRelay === (upperMiddle === 'relay' && bothHome) && !current.returning) return current;
    this.updateWorldMatrix(true, true);
    const h = this.hands![hand];
    const { anchors, travel } = inspectWideGrip(h.model, this.matrixWorld.clone().invert(), axis, high ? -1 : 1, order);
    return this.wideSupport = new WideSupport(axis, high, hand, g, h.grip, anchors, travel, this.gripNames()[hand], order, homeUpper, rearRelay, upperMiddle,
      order === 3 && axis === 'x' && g.kind === 'weld' && !this.leftHandedA && !this.hands![g.hands[0]].pinFinger,
      bothHome, backSeam, frontHalf, frontUp);
  }

  /** Once the front layer has settled, its index can withdraw while the
   * opposite palm slides across the two columns. The twist still waits for both. */
  private prepareColumnDuringRelease(layers: number[]) {
    const hands = this.hands!;
    const high = layers.includes(2);
    const driver = high ? 'R' : 'L', support = high ? 'L' : 'R';
    const finger = hands[support];
    if (this.active || this.wideSupport || this.singleMarkSeat || this.lessonSeat || this.cornerPinch
      || this.supportTransition || this.markedMotion || this.leftHandedA || this.isRegripping
      || hands[driver].pinFinger || hands[driver].flickFinger || finger.flickStyle !== 'topPush'
      || finger.flickAxis !== 'z' || finger.flickLayer !== 'high' || finger.flickFinger !== 'index'
      || finger.flickFinger2 || finger.grip.angleTo(GRIP_Q_HOME) > .01 || Math.abs(finger.flickAmount) < TOP_PUSH.retreatSplit
      || !(finger.flickDecay > 0 || finger.reachTarget === 0 && finger.reachT > 0)) return;
    const column = this.placeWideSupport('x', high, { kind: 'weld', hands: [driver] });
    // A moving support palm needs the regular sequential handover. Only
    // overlap when the stationary hand can seat its thumb without sliding.
    if (column.shift.lengthSq() || !column.pinchColumns) this.wideSupport = null;
    else column.prepareDuringIndexReturn = true;
  }

  private prepareWideDuringUpper(current: FollowingTurn, next: FollowingTurn) {
    const stroke = this.active, g = stroke?.gesture;
    if (this.cube?.order !== 3 || !stroke?.dir || g?.kind !== 'flick' || g.finger !== 'index'
      || current.entry || this.leftHandedA || this.singleMarkSeat || this.leftRelaySeat || this.lessonSeat || this.markedMotion
      || this.cornerPinch || this.supportTransition || this.isRegripping || this.cube.table.groups.y[2].isDragging) return;
    if (!isWidePair(next) || next.entry || next.push || next.pin || next.explicitPath
      || next.annotation?.finger || next.annotation?.contact) return;
    const single = g.style === 'indexHook' && !g.finger2 && stroke.upperEntry
      && plainQuarter(current, 'y', [2], stroke.dir);
    const relay = stroke.halfTurn && columnAfterUpperRelay(current, next, g);
    if (!single && !relay) return;
    const high = next.layers.includes(2);
    const front = next.axis === 'z' && high && next.quarters === 1;
    if (next.axis !== 'x' && !front) return;
    const driver = front ? (next.dir > 0 ? 'R' : 'L') : (high ? 'R' : 'L');
    const support = driver === 'R' ? 'L' : 'R';
    const sliding = front ? support : driver;
    // An index on the sliding palm keeps its wrist frame until it unloads.
    // During a double flick the index and middle keep their wrist frame.
    // The other palm can take both columns once the middle owns the second stroke.
    if (relay && (stroke.landing || this.pairedLayers)) return;
    const start = relay ? 90 : sliding === g.hand ? HOME_U_RELEASE_DEGREES : HOME_U_NAIL_DEGREES;
    const degrees = THREE.MathUtils.radToDeg(Math.abs(stroke.lastAngle));
    if (degrees <= start) return;
    let seat = this.wideSupport;
    if (!seat) {
      const grips = this.gripNames(), hand = this.hands![sliding];
      // On F′ U f the left index is still withdrawing. Its ring can brace the back
      // during the small front-wide slide without replacing the index's return pose.
      const withdrawingFront = front && hand.flickAxis === 'z' && hand.flickLayer === 'high'
        && hand.flickStyle === 'topPush' && hand.flickFinger === 'index' && !hand.flickFinger2
        && (hand.flickDecay > 0 || hand.reachTarget === 0);
      if (grips[g.hand] !== 'home' || grips[support] !== 'home' || !isBasicGrip(grips[driver])
        || front && grips[driver] !== 'home' || hand.pinFinger
        || sliding !== g.hand && hand.flickFinger && !withdrawingFront) return;
      if (relay) {
        const model = this.hands![support].model, inverse = this.matrixWorld.clone().invert();
        const opposed = opposedThumbFaces(model, inverse, current, stroke.lastAngle);
        if (!(supportFaces(model, 'ring', inverse, current, 3, stroke.lastAngle) & opposed)) return;
      }
      seat = this.placeWideSupport(next.axis, high, front
        ? { kind: 'flick', hand: driver, finger: 'index', style: 'topPush' }
        : { kind: 'weld', hands: [driver] });
      if (front ? !seat.frontHome : !seat.pinchColumns || seat.shift.lengthSq() > 0) {
        this.wideSupport = null;
        return;
      }
      seat.upperApproach = 'preparing';
    }
    if (seat.upperApproach === 'preparing')
      seat.progress = THREE.MathUtils.clamp(THREE.MathUtils.inverseLerp(start, relay ? 180 : 90, degrees), 0, 1);
  }

  /** Detached snapshots in cube axes; safe to retain after turning or seeking. */
  readHandGeometry() {
    const hands = this.hands;
    if (!hands) return null;
    this.updateWorldMatrix(true, true);
    const scale = (this.cube?.order ?? 3) / 3;
    const toCube = new THREE.Matrix4().makeScale(scale, scale, scale)
      .multiply(this.matrixWorld.clone().invert());
    const grips = this.gripNames();
    const read = (side: HandSide) => {
      const h = hands[side];
      const palm = toCube.clone().multiply(h.model.group.matrixWorld);
      return { grip: grips[side], wristAngle: this.currentWristAngle(h),
        position: new THREE.Vector3().setFromMatrixPosition(palm),
        quaternion: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(palm)),
        fingers: handBearings(h.model, toCube) };
    };
    return { L: read('L'), R: read('R') };
  }

  private createMarkedMotion(request: MarkedTurnRequest, carriedHalfGrip?: HandSide): MarkedFingerMotion | null {
    const hands = this.hands;
    if (!hands || request.layers.length === 1 && this.cube?.order !== 3) return null;
    this.updateWorldMatrix(true, true);
    const toCube = this.matrixWorld.clone().invert();
    const bearings = { L: handBearings(hands.L.model, toCube), R: handBearings(hands.R.model, toCube) };
    const home = {} as Record<HandSide, Record<FingerName, number[]>>;
    for (const side of ['L', 'R'] as const) {
      home[side] = {} as Record<FingerName, number[]>;
      for (const finger of ['thumb', 'index', 'middle', 'ring', 'pinky'] as const) {
        home[side][finger] = fingerChannels(hands[side].home.fingers[finger]);
      }
    }
    const grips = { L: hands.L.grip, R: hands.R.grip };
    if (carriedHalfGrip) grips[carriedHalfGrip] = gripQuat('halfDown');
    const plan = chooseMarkedFingerPlan(request, MARKED_FINGER_PROFILES, grips, bearings);
    return plan ? new MarkedFingerMotion(plan, home, plan.profile.nativeFront ? FRONT_MIDDLE_CLEARANCE : MARKED_CLEARANCE) : null;
  }

  /**
   * 播放前置伸指 + 转前提示:登记 (quarters, push) 提示(连拨 / 推法分类用),
   * 该转动若需前置就位(needsReach),启动/继续伸指动画并返回「还需等待」——
   * 调用方本轮不发 twist,等 isReachPreparing 落 false 再转。返回 false =
   * 无需前置或已到位。幂等,播放循环可 16ms 轮询重入。
   */
  prepareTwist(axis: Axis, layers: number[], dir: 1 | -1, quarters = 1, push = false, pin?: PinSpec, nextUpper: boolean | "U'" = false, writtenAnnotation?: FingerAnnotation, nextSupport?: MarkedTurnRequest | 'right-weld' | 'left-weld', explicitPath = false, lessonEntry = this.lessonSeat?.entry, wideColumnHold?: HandSide, writtenArc = false): boolean {
    const hands = this.hands;
    const cube = this.cube;
    if (!cube || !this.enabled || this.disposed || this.loadedHands === 'left-thumb') return false;
    const ordinaryRelay = ordinaryUnderlinedU2Prime(isOuterU2Prime(cube.order, axis, layers, dir, quarters),
      writtenAnnotation, !!(push || pin || explicitPath));
    const annotation = ordinaryRelay ? undefined : writtenAnnotation;
    const explicit = !!(push || pin || annotation?.finger || annotation?.contact || explicitPath);
    if (!hands) {
      if (this.loadState.hands !== 'error') return true;
      this.markedProblem = explicit ? 'model-unavailable' : null;
      return explicit;
    }
    this.settleCompletedGesture();
    this.releaseFinalFront();
    if (layers.length < cube.order && !this.isRegripping) {
      let seating = false;
      for (const side of ['R', 'L'] as const) {
        const h = hands[side];
        const seat = layerSeatAfterYaw(h.grip, h.gripAngle);
        if (seat) seating = this.startWristRegrip(h, seat, gripQuat(seat), gripWristAngle(seat), false) || seating;
      }
      if (seating) {
        this.wholeRegrip = this.regripFlag = true;
        return true;
      }
    }
    const heldColumns = this.wideSupport;
    if (heldColumns?.upperFingerReturn && (explicit || axis !== 'x' || layers.length !== 2
      || !layers.includes(1) || !layers.includes(heldColumns.high ? 2 : 0))) {
      // A different move was requested at the paused boundary. Finish the
      // displayed withdrawal before giving those fingers a new assignment.
      this.markedMotion = heldColumns.upperFingerReturn;
      heldColumns.upperFingerReturn = undefined;
      this.markedMotion.didDisplay();
    }
    if (this.lowerPushThumbsSeated && !(push && axis === 'y' && sameLayers(layers, [0]) && quarters === 1))
      this.lowerPushThumbsSeated = false;
    if (this.arriving && !this.arriving.release) {
      const next = this.arriving.next;
      this.arriving.release = next.axis !== axis || !sameLayers(next.layers, layers) || next.dir !== dir
        || next.quarters !== quarters || !!next.push !== push || next.annotation?.finger !== annotation?.finger
        || next.annotation?.contact !== annotation?.contact || !!next.explicitPath !== explicitPath || !!pin;
    }
    if (this.arriving?.release) {
      if (this.wideSupport?.frontIndexPose) this.wideSupport.returning = true;
      return true;
    }
    const pinchDriver = !explicit && this.cornerPinch?.driver(axis, layers, dir);
    if (pinchDriver) {
      if (cube.order === 3 && this.readyDrivers(pinchDriver)) return true;
      if (this.isReachRetreating) return true;
      this.pendingHint = null;
      return false;
    }
    const grips = this.gripNames();
    // Both middle half-turns seat the same two pads and drive the positive x arc.
    const middleHalf = axis === 'x' && quarters === 2 && (cube.order === 3 && sameLayers(layers, [1])
      || cube.order === 4 && sameLayers(layers, [1, 2]));
    if (middleHalf && !explicit) dir = 1;
    else if (!writtenArc && quarters === 2 && layers.length === 1) {
      if (this.libraryRelay && cube.order === 3 && !explicit && !this.cornerPinch && !this.leftHandedA
        && (axis === 'y' || axis === 'z') && (layers[0] === 0 || layers[0] === 2)) {
        // Measure from the original grip on every preflight tick, including
        // those after a temporary stroke regrip. A tie keeps the written arc.
        const seat = this.singleMarkSeat;
        const left = seat?.homeStroke && seat.hand === 'L' ? seat.original : grips.L;
        const right = seat?.homeStroke && seat.hand === 'R' ? seat.original : grips.R;
        dir = libraryRelayDirection(axis, left, right, dir);
      } else if (axis === 'x' || (cube.twister && !explicit)) dir = this.preferredHalfTurnDirection(axis, layers[0], !explicit) ?? dir;
    }
    // Gate the layer itself, including native preparation when the preview
    // has not finished. A seated receiver alone does not clear the front sweep.
    const arrival = this.arriving;
    if (arrival?.frontHandoff && this.indexOccupiesFront(arrival.overlay.current.dir > 0 ? 'R' : 'L')) return true;
    this.transferUpperFront();
    const handoff = this.preparedUpperHandoff();
    const column = this.wideSupport;
    const frontHandoff = !!(column?.frontIndexPose && arrival) && !explicit && axis === 'z'
      && sameLayers(layers, [2]) && quarters === 1 && dir === 1;
    // The seated index owns the corner. Either wrist can unload the two-column pinch.
    const upperDriver = dir > 0 ? 'R' : 'L';
    const nailReturn = !!arrival && this.seatedColumnNail();
    const upperReturn = !!column?.unloadIntoUpper && column.returning && !explicit
      && cube.order === 3 && axis === 'y' && sameLayers(layers, [2]) && quarters === 1
      && grips[upperDriver] === 'home' && grips[column.hand] === 'home' && !column.shift.lengthSq()
      && isBasicGrip(grips[column.hand === 'R' ? 'L' : 'R'])
      && !this.singleMarkSeat && !this.lessonSeat && !this.cornerPinch && !this.leftHandedA;
    if (column) column.unloadIntoUpper = upperReturn || nailReturn;
    const upperHandoff = nailReturn || upperReturn && this.upperIndexTouches(upperDriver, dir, false);
    if (column?.frontIndexPose) column.returning = true;
    if (!explicit && cube.order === 3 && axis === 'x' && layers.length === 2 && layers.includes(1))
      this.prepareColumnDuringRelease(layers);
    // An opposite wrist or upper flick can start while a front index is
    // withdrawing. Verify the unloaded finger against the receiving slab.
    let clearFrontIndex: HandSide | undefined;
    const sideTurn = axis === 'x' && (layers[0] === 0 || layers[0] === 2);
    const upperTurn = axis === 'y' && layers[0] === 2;
    const sliceTurn = quarters === 1 && layers[0] === 1 && (axis === 'z' || axis === 'x' && dir === 1);
    const upcoming = this.upcomingUpperMiddle?.motion;
    // An unmarked wide turn may resolve to the same calibrated middle-finger
    // stroke. Keep its automatic selection distinct from a written finger mark.
    const automaticApproach = !!upcoming?.plan.request.automatic;
    const carriedUpperMiddle = !!(upcoming && !upcoming.finished && !push && !pin && !explicitPath
      && (automaticApproach
        ? !explicit && grips[upcoming.plan.hand] === 'home' && grips[upcoming.plan.hand === 'L' ? 'R' : 'L'] === 'down'
        : !!annotation)
      && upcoming.matches({ axis, layers, dir, quarters, annotation: annotation ?? {}, automatic: automaticApproach }));
    if (upcoming && !carriedUpperMiddle) {
      if (upcoming.plan.request.layers.length === 2 && upcoming !== this.markedMotion && upcoming.preparation > 0 && !upcoming.done) {
        upcoming.finish();
        return true;
      }
      this.upcomingUpperMiddle = undefined;
    }
    if ((!explicit || carriedUpperMiddle) && cube.order === 3 && layers.length === 1 && (sideTurn || upperTurn || sliceTurn)
      && grips.L === 'home' && grips.R === 'home' && !this.cornerPinch && !this.singleMarkSeat && !this.leftHandedA) {
      const side = (sideTurn ? layers[0] === 2 : axis !== 'x' && dir > 0) ? 'L' : 'R';
      const finger = hands[side];
      // A parked slice index can stay on the opposite side of the wrist cut
      // while its native withdrawal path is recorded for later reuse.
      const parkedSlice = sideTurn && quarters === 1 && finger.flickLayer === 'mid' && finger.sliceSideExit
        && this.released.some(rest => rest.hand === side && rest.holdSliceExit && !rest.awaitingClearance && !rest.releasing)
        && this.wristHasSupport({ axis, layers, dir, quarters }, this.matrixWorld.clone().invert());
      if (finger.flickAxis === 'z' && (finger.flickLayer === 'high' || parkedSlice) && finger.flickStyle === 'topPush'
        && finger.flickFinger === 'index' && !finger.flickFinger2 && finger.reachT > 0
        && (finger.flickDecay > 0 || finger.reachTarget === 0)) {
        if (sideTurn) {
          const segments = segmentBounds(finger.model, 'index', this.matrixWorld.clone().invert());
          if (segments.length && segments.every(segment => layers[0] === 2
            ? segment.max[0] < SIZE / 2 - 1 : segment.min[0] > -SIZE / 2 + 1)) clearFrontIndex = side;
        } else if (this.layerContact(finger.model)?.clearsTurnStart(axis, layers, dir, cube.order, 'index')) {
          clearFrontIndex = side;
        }
      }
    }
    const sliceWrist = !explicit && sideTurn && layers.length === 1 && quarters === 1
      && !(nextUpper === true && dir === 1 && layers[0] === 2 && hands.R.sliceWristNext && hands.R.flickDecay > 0)
      ? this.clearedSliceWrist({ axis, layers, dir, quarters }) : undefined;
    const oppositeRelease = this.clearedOppositeRelease();
    const downFront = !explicit && this.canStartDownFront(axis, layers, dir, quarters);
    if (this.isRegripping || this.waitsForRetreat(handoff, frontHandoff || upperHandoff || downFront, clearFrontIndex ?? sliceWrist ?? oppositeRelease)) return true;
    if (this.leftHandedA) {
      this.leftWideTarget = Number(axis === 'x' && layers.length === 2 && layers.includes(0));
      if (this.leftWideTarget !== this.leftWideSeat) return true;
    }
    const leftHalfTurn = !explicit && axis === 'y' && layers.length === 1 && layers[0] === cube.order - 1
      && quarters === 2 && dir === -1;
    if (cube.twister && leftHalfTurn && !this.singleMarkSeat?.homeStroke && this.seatLeftForRelay(grips)) return true;
    // Playback can be paused or edited during preparation, before U2 starts.
    if (this.leftRelaySeat && !leftHalfTurn && !this.active) {
      this.regrip(this.leftRelaySeat.original, 'L', this.leftRelaySeat.wristAngle, this.cube?.order === 3 ? 'stroke-return' : undefined);
      return true;
    }
    const weldHand = axis === 'x' && layers.length === 1
      ? layers[0] === cube.order - 1 ? 'R' : layers[0] === 0 ? 'L' : null : null;
    const transition = this.supportTransition;
    const cls = classifyLayers(layers, cube.order);
    const evenFront = isEvenFrontQuarter(cube.order, axis, layers, quarters);
    const evenMark = !pin && !explicitPath && !push ? evenMarkedStroke(cube.order, axis, layers, dir, quarters, annotation) : undefined;
    const markedEven = evenMarkFitsGrip(evenMark, cube.order, dir, grips);
    const markedThumb = markedEven && evenMark === 'frontThumb';
    const pocketRelay = evenMark === 'upperRelay' && cube.order === 2;
    const upperHand = dir > 0 ? 'R' : 'L';
    const oppositeUpperHand = upperHand === 'R' ? 'L' : 'R';
    if (cube.order !== 3 && !markedEven && (annotation?.finger || annotation?.contact || pin || explicitPath)) {
      this.pendingHint = null;
      this.markedProblem = 'unsupported-grip';
      return true;
    }
    const nail = annotation?.contact === 'nail' && !annotation.finger;
    const readyPush = push && axis === 'y' && layers.length === 1 && quarters === 1
      && !!pushForGrip(cube.order, cls, dir, grips);
    if ((push && (!readyPush || explicitPath || pin || annotation?.finger || annotation?.contact))
      || (explicitPath && (!pin || grips[pin.hand] !== 'home' || annotation?.finger || annotation?.contact))) {
      this.pendingHint = null;
      this.markedProblem = 'unsupported-grip';
      return true;
    }
    this.pocketPushTarget = Number(cube.order === 2 && readyPush);
    if (this.pocketPushSupport !== this.pocketPushTarget) return true;
    const thumb = annotation?.finger === 'thumb' && !annotation.contact;
    const seat = this.singleMarkSeat;
    const outerBackThumb = cube.order === 3 && axis === 'z' && cls === 'low' && layers.length === 1
      && quarters === 1 && thumb && !push && !pin && !explicitPath && !!grips[upperHand];
    let singleMark: MixedPush | 'topPush' | 'homeThumbLift' | 'backThumbPad' | null = outerBackThumb ? 'backThumbPad' : null;
    if (cube.order === 3 && axis === 'z' && layers.length === 1
      && isBasicGrip(grips.L) && isBasicGrip(grips.R) && !push && !pin && !explicitPath) {
      if (thumb && quarters === 1 && cls === 'high') {
        singleMark = grips.L === 'home' && grips.R === 'home' && seat?.style !== 'thumbLift' ? 'homeThumbLift' : 'thumbLift';
      }
      if (nail && cls === 'mid' && (quarters === 1 || quarters === 2)) singleMark = quarters === 2 ? 'sliceNailDouble' : 'sliceNail';
      // Ordinary S prefers an existing home grip. With neither hand seated,
      // prepare the usual U5/U3 index-pad stroke and restore that wrist afterwards.
      if (!explicit && quarters === 1 && cls === 'mid' && ((grips.L !== 'home' && grips.R !== 'home') || seat?.style === 'topPush')) {
        singleMark = 'topPush';
      }
    }
    const mixedUpper = cube.order === 3 && axis === 'y' && cls === 'high' && layers.length === 1
      && quarters === 1 && !explicit && grips[oppositeUpperHand] === 'up'
      && (grips[upperHand] === 'down' || seat?.style === 'indexHook' && seat.hand === upperHand);
    const markedUpper = cube.order === 3 && axis === 'y' && cls === 'high' && layers.length === 1 && (quarters === 1 || quarters === 2)
      && annotation?.finger === 'middle' && !annotation.contact && !push && !pin && !explicitPath && isBasicGrip(grips.L) && isBasicGrip(grips.R);
    const markedWideUpper = cube.order === 3 && axis === 'y' && cls === 'high' && layers.length === 2
      && annotation?.finger === 'middle' && !push && !pin && !explicitPath;
    const wideMiddleRelay = markedWideUpper && quarters === 2 && !annotation.contact;
    const seatWideMiddle = markedWideUpper && quarters === 1 && isBasicGrip(grips.L) && isBasicGrip(grips.R);
    const seatFrontMiddle = cube.order === 3 && axis === 'z' && cls === 'high' && layers.length === 2 && quarters === 1
      && annotation?.finger === 'middle' && !push && !pin && !explicitPath && !!grips.L && !!grips.R;
    const backWideQuarter = cube.order === 3 && axis === 'z' && cls === 'low' && layers.length === 2
      && quarters === 1 && !push && !pin && !explicitPath && !!grips.L && !!grips.R;
    const seatBackThumb = backWideQuarter && thumb;
    const seatBackMiddle = backWideQuarter && annotation?.finger === 'middle';
    const slidingBackSupport = seatBackThumb && grips[oppositeUpperHand] !== 'home';
    const seatWideQuarter = seatWideMiddle || seatFrontMiddle || seatBackThumb || seatBackMiddle;
    const middleRelay = (markedUpper || wideMiddleRelay) && quarters === 2;
    // During repeated preflight calls the temporary seat already owns the
    // active wrist. Compare against its entry grip until the stroke finishes.
    const entry = seat?.homeStroke ? { ...grips, [seat.hand]: seat.original } : grips;
    const upperQuarter = cube.order === 3 && axis === 'y' && layers.length === 1 && cls === 'high' && quarters === 1;
    let ordinary = explicit && upperQuarter ? undefined : planHomeStroke(cube.order, entry, axis, layers,
      dir, quarters, this.leftHandedA && !explicit);
    if (ordinary?.upperEntry && !seat && !explicit) {
      const prior = this.pendingHint;
      ordinary = prior?.homeStroke?.upperEntry && prior.axis === axis && prior.dir === dir && sameLayers(prior.layers, layers)
        ? prior.homeStroke : this.resolveUpperEntry(ordinary, grips, dir);
    }
    if (pocketRelay) {
      ordinary = { grip: 'up', gesture: { kind: 'flick', hand: upperHand, finger: 'index', finger2: 'middle', style: 'topPush' } };
    }
    if (evenFront && (markedThumb || !explicit && (ordinary || entry.L === 'down' && entry.R === 'down'))) {
      const cached = seat?.selection?.dir === dir && seat.selection.thumbOnly === markedThumb ? seat.selection.stroke : (this.pendingHint?.axis === axis && this.pendingHint.dir === dir
        && this.pendingHint.quarters === quarters && this.pendingHint.explicit === explicit && sameLayers(this.pendingHint.layers, layers)
        ? this.pendingHint.homeStroke : undefined);
      if (cached?.candidates && (!markedThumb || cached.gesture.finger === 'thumb')) ordinary = cached;
      else {
        this.updateWorldMatrix(true, true);
        const inverse = this.matrixWorld.clone().invert();
        ordinary = frontCornerStroke(cube.order as 2 | 4, dir, entry,
          { L: handBearings(hands.L.model, inverse), R: handBearings(hands.R.model, inverse) }, markedThumb);
      }
    }
    const wide = (cube.order === 3 && layers.length === 2 || cube.order === 4 && layers.length === 3) && (cls === 'high' || cls === 'low');
    let automatic: MarkedFingerMotion | null = null;
    const nativeWide = ordinary?.slideUpper || ordinary?.gesture.style === 'backWideSeam' || ordinary?.gesture.style === 'bottomCornerPad';
    if (wide && cube.order === 3 && !explicit && !seat?.homeStroke && !nativeWide && axis !== 'x' && quarters === 1) {
      const candidate: MarkedTurnRequest = { axis, layers, dir, quarters, annotation: {}, automatic: true };
      const current = this.markedMotion;
      automatic = current?.matches(candidate) ? current
        : carriedUpperMiddle && automaticApproach ? upcoming! : this.createMarkedMotion(candidate);
    }
    const downFrontNail = lessonEntry?.downFrontNail && cube.order === 3 && nail && !push && !pin && !explicitPath
      && axis === 'z' && cls === 'high' && layers.length === 1 && dir === -1 && quarters === 1
      && grips.R === 'down' && grips.L === 'home';
    const downGripNail = nail && !push && !pin && !explicitPath && ordinary?.gesture.style === 'lowerRingNail';
    const stroke: HomeStroke | undefined = downFrontNail
      ? { grip: 'down', gesture: { kind: 'flick', hand: 'R', finger: 'index', style: 'downFrontIndexNail' } }
      : (explicit && !markedEven && !wideMiddleRelay && !downGripNail) || automatic ? undefined : ordinary;
    const seatStyle = stroke?.gesture.style ?? (middleRelay ? 'downPush' : markedUpper || seatWideQuarter ? 'marked' : mixedUpper ? 'indexHook' : singleMark);
    const reverseWideHand = seatBackMiddle || annotation?.contact === 'nail';
    const wideQuarterHand = wideFlickHand(dir, reverseWideHand);
    const hand = stroke?.gesture.hand ?? (seatWideQuarter ? wideQuarterHand
      : mixedUpper || markedUpper || singleMark === 'topPush' || outerBackThumb ? upperHand : oppositeUpperHand);
    const backMiddleGrip = annotation?.contact === 'nail' ? 'down' : 'up';
    const targetGrip = stroke?.grip ?? (seatBackMiddle ? backMiddleGrip : seatBackThumb || outerBackThumb ? 'up'
      : seatStyle === 'thumbLift' || seatFrontMiddle ? 'down' : 'home');
    if (seat && (seatStyle !== seat.style || hand !== seat.hand || !!seat.homeStroke !== !!stroke
      || grips[hand] !== targetGrip) && !this.active) {
      hands[seat.hand].reachTarget = 0;
      if (seat.style === 'marked') this.markedMotion?.finish();
      seat.returning = true;
      return true;
    }
    if (cube.order === 3 && axis === 'y' && layers.length === 1 && cls === 'high'
      && annotation?.finger === 'middle' && !markedUpper) {
      this.markedProblem = 'unsupported-grip';
      return true;
    }
    if (ordinary && (pin || explicitPath)) {
      this.pendingHint = null;
      // These flicks have no FTN pin trajectory. Keep the
      // written constraint visible to the player instead of borrowing a flick.
      this.markedProblem = 'unsupported-grip';
      return true;
    }
    if (seatStyle) {
      if (grips[hand] !== targetGrip) {
        const original = grips[hand]!, wristAngle = hands[hand].gripAngle;
        if (wide && stroke && !this.upperSupportFor(axis, layers, quarters, stroke.gesture.hand) && !isUpperWideRelay(cube.order, axis, cls === 'high', stroke.gesture) && this.placeWideSupport(axis, cls === 'high', stroke.gesture).progress < 1) return true;
        this.regrip(targetGrip, hand, gripWristAngle(targetGrip), 'stroke-seat');
        if (cube.order === 3 && stroke?.gesture.kind === 'flick' && stroke.gesture.style === 'lowerHook'
          && stroke.gesture.finger === 'ring' && stroke.gesture.finger2 === 'pinky') {
          // Entering the down grip for a back relay puts the index on
          // the fixed top corner. Share the wrist motion with that brace.
          if (axis === 'z' && targetGrip === 'down' && sameLayers(layers, [0])) {
            const brace = this.released.find(rest => rest.hand === hand && rest.finger === 'index');
            if (brace && !brace.awaitingClearance) brace.returnToGrip();
          }
          const lead = this.released.find(r => r.hand === hand && r.nextRingCorner?.axis === axis
            && r.nextRingCorner.dir === dir && sameLayers(r.nextRingCorner.layers, layers));
          if (lead && !lead.awaitingClearance) lead.releaseForReuse(3);
        }
        if (seatBackMiddle && annotation?.contact === 'nail') this.backNailSeat = { hand, originalAngle: wristAngle };
        this.singleMarkSeat = { hand, original, wristAngle, style: seatStyle, wideMiddle: seatWideQuarter, homeStroke: !!stroke,
          selection: stroke?.candidates ? { dir, thumbOnly: markedThumb, stroke } : undefined, returning: false };
        return true;
      }
    }
    const nailHint = nail && !markedEven && (quarters !== 2 || singleMark === 'sliceNailDouble' || axis === 'y' && cube.order === 3 && (cls === 'high' || cls === 'mid' && layers.length === 1));
    const thumbHint = singleMark === 'thumbLift' || singleMark === 'homeThumbLift' || outerBackThumb;
    const g = gestureForLayers(axis, layers, dir, grips, { homeStroke: stroke, quarters, push, nail: nailHint, thumb: thumbHint, middleRelay }, cube.order);
    const nativeMark = markedEven || g.kind === 'flick' && (middleRelay && g.finger2 === 'middle' || nail && isNativeNailStroke(g.style) || (thumb || nail) && g.style === 'backThumbPad' || g.style === 'frontThumbPad' || (singleMark === 'thumbLift' || singleMark === 'homeThumbLift') && g.style === singleMark);
    const marked = !!(annotation?.finger || annotation?.contact) && !nativeMark;
    const request = marked && annotation ? { axis, layers, dir, quarters, annotation } : automatic?.plan.request ?? null;
    if ((!request || cube.order !== 3) && this.readyDrivers(g, pin, { axis, layers }, 'pending-seat')) return true;
    if (!this.upperCornerPhase) {
      for (const side of ['L', 'R'] as const) {
        const h = hands[side];
        if (h.reachTarget !== 1 || (h.flickAxis !== 'z' && h.flickStyle !== 'lowerHook') || h.flickDecay || this.active?.gesture) continue;
        if (!request && g.kind === 'flick' && g.hand === side && h.flickStyle === g.style
          && h.flickAxis === axis && h.flickLayer === cls
          && ((h.flickStyle !== 'lowerHook' && h.flickStyle !== 'backWideSeam') || h.flickFinger === g.finger && h.flickFinger2 === (g.finger2 ?? null))) continue;
        h.reachTarget = 0;
        if (h.reachT > 0) return true;
      }
    }
    const driver = automatic?.plan.hand ?? ((seatBackThumb || seatBackMiddle || markedWideUpper && quarters === 1) ? wideQuarterHand : g.kind === 'weld' ? g.hands[0] : g.hand);
    const supportGrip = grips[driver === 'L' ? 'R' : 'L'];
    const pocketSupport = !explicit && isPocketLowerRelay(cube.order, axis, cls, g, supportGrip);
    const backRelay = !this.leftHandedA && isBackWideRelay(cube.order, axis, layers, g);
    if (backRelay && !this.wideSupport && hands[driver === 'R' ? 'L' : 'R'].flickDecay > 0) {
      // The previous driver finishes withdrawing before sliding onto the stationary half.
      return true;
    }
    // The shifted palm holds both columns. Its own ordinary upper flick is
    // calibrated one column farther out. Keep the pinch only when the other
    // hand supplies the actual stroke selected for these grips.
    const keepColumns = column?.pinchColumns && column.betweenColumnTurns && !column.returning
      && axis === 'y' && sameLayers(layers, [2])
      && (markedUpper ? upperHand === column.hand : !explicit && g.kind === 'flick' && driver === column.hand)
      && wideColumnHold === (column.high ? 'R' : 'L');
    const fixedSupport = this.upperSupportFor(axis, layers, quarters, driver);
    const needsSupport = !fixedSupport && !this.leftHandedA && (wide || pocketSupport || backRelay);
    if (this.wideSupport && !keepColumns && !frontHandoff && !upperHandoff && !downFront && (!needsSupport || automatic?.plan.profile.nativeFront
      || seatWideMiddle && grips.L === 'home' && grips.R === 'home'
      || marked && !markedWideUpper && !slidingBackSupport || this.wideSupport.hand === driver
      || this.wideSupport.axis !== axis || this.wideSupport.high !== (cls === 'high'))) {
      this.wideSupport.returning = true;
      if (this.wideSupport.moves && this.wideSupport.progress > 0) return true;
      this.wideSupport = null;
    }
    const pinchEntry = weldHand && dir === -1 && quarters === 2 && !marked
      && nextSupport && typeof nextSupport !== 'string' && grips[weldHand] === 'home';
    if (transition && transition.motion.topPinch !== null) {
      const entering = pinchEntry && transition.motion.matches(nextSupport);
      const continuing = request && transition.motion.matches(request) && grips[transition.motion.plan.hand === 'L' ? 'R' : 'L'] === 'halfDown';
      if (transition.releasing || !entering && !continuing) {
        transition.motion.finish();
        transition.releasing = true;
        return true;
      }
    }
    if (transition && !weldHand && !marked && !transition.motion.finished) transition.motion.finish();
    if (transition?.motion.finished && !weldHand) {
      transition.releasing = true;
      return true;
    }
    if (cube.order === 3 && weldHand && !marked && nextSupport && typeof nextSupport !== 'string' && !transition) {
      // The support hand carries the R2′/L2′ turn before the following marked flick.
      const preview = this.createMarkedMotion(nextSupport, pinchEntry ? weldHand : undefined);
      if (preview && !preview.plan.profile.singleUpper && !preview.plan.profile.opposingPinch && preview.plan.hand !== weldHand && preview.plan.profile.finger === 'middle') {
        if (pinchEntry && preview.plan.profile.id === 'middle-pad-wide') preview.topPinch = 0;
        this.supportTransition = { motion: preview, weldRadians: quarters * HALF_PI, releasing: false };
      }
    }
    if (pinchEntry && this.supportTransition?.motion.preparingPinch) return true;
    if (request) {
      // In the downward half grip the right thumb can slide down B onto B6
      // while the middle pad braces F8. Start that slide during the left reach.
      const bottomRowBrace = axis === 'y' && cls === 'high' && driver === 'L'
        && grips.L === 'home' && supportGrip === 'halfDown';
      const automaticWideSeat = !!automatic && !automatic.plan.profile.nativeFront && !bottomRowBrace;
      this.releaseUpperCorner();
      if ((['L', 'R'] as const).some(side => {
        const h = hands[side];
        return h.pinReachT > 0 || (!(carriedUpperMiddle && side === clearFrontIndex) && (h.flickDecay > 0 || h.reachT > 0));
      })) return true;
      const current = this.markedMotion;
      if (!current?.matches(request)) {
        if (current) { current.finish(); return true; }
        const motion = carriedUpperMiddle ? upcoming : automatic ?? this.createMarkedMotion(request);
        this.markedProblem = motion ? null : 'unsupported-grip';
        if (!motion) return true;
        if (arrival?.upperFront && motion.plan.profile.singleUpper) {
          motion.preparation = arrival.overlay.weight;
          motion.carriesFrontIndex = true;
        } else if (cube.order === 3 && motion.plan.profile.singleUpper && motion.plan.profile.finger === 'middle'
          && arrival && !arrival.release && arrival.overlay.weight === 1 && !this.wideSupport && !this.isRegripping
          && arrival.overlay.seat.hand === motion.plan.hand && arrival.overlay.seat.finger === 'middle'
          && !arrival.overlay.seat.standbyOnly && !arrival.overlay.seat.beforeRegrip
          && arrival.next.axis === axis && arrival.next.dir === dir && arrival.next.quarters === quarters
          && sameLayers(arrival.next.layers, layers)) {
          // A wrist turn can deliver the marked pad to its exact bearing.
          // Replaying the native reach would drag it off that sticker again.
          const hand = motion.plan.hand;
          const hit = markedStartContact(hands[hand].model, this, motion.plan);
          if (hit && hit.distance <= 3 && hit.facing <= -.9
            && this.fixedGripWithoutDriver(hand, arrival.next, this.matrixWorld.clone().invert(), true, 'middle'))
            motion.preparation = 1;
        }
        motion.seatRightThumbOnB6 = !!automatic && bottomRowBrace;
        motion.deferSupportSlide = automaticWideSeat && supportGrip !== 'home';
        motion.supportReady = transition?.motion.plan.profile === motion.plan.profile && !transition.motion.finished;
        if (motion.supportReady) motion.topPinch = transition!.motion.topPinch;
        motion.holdSupport = !((seatFrontMiddle || seatBackMiddle) && seat) && !motion.plan.profile.singleUpper && !motion.plan.profile.opposingPinch && motion.plan.profile.finger === 'middle'
          && nextSupport === (motion.plan.hand === 'L' ? 'right-weld' : 'left-weld');
        this.supportTransition = null;
        this.pendingHint = null;
        this.markedMotion = motion;
      }
      const motion = this.markedMotion!;
      if (cube.order === 3 && this.readyDrivers({ kind: 'flick', hand: motion.plan.hand, finger: motion.plan.profile.finger },
        undefined, undefined, motion.backMiddleNail ? 'back-nail' : undefined)) return true;
      this.lastActivityAt = performance.now();
      const supporting = hands[motion.plan.hand === 'R' ? 'L' : 'R'];
      // Half grips already have a bottom-row slide, including the Gc pinch transition.
      if (!this.upperSupportFor(axis, layers, quarters, motion.plan.hand) && !motion.plan.profile.opposingPinch && (automaticWideSeat || slidingBackSupport || markedWideUpper && !atHalfTurn(supporting.gripAngle))) {
        if (motion.deferSupportSlide && motion.preparing) return true;
        const support = this.placeWideSupport(axis, cls === 'high',
          { kind: 'flick', hand: motion.plan.hand, finger: motion.plan.profile.finger });
        if (support.progress < 1) return true;
      }
      if (motion.preparing) return true;
      const contact = markedStartContact(hands[motion.plan.hand].model, this, motion.plan);
      this.markedProblem = !contact || contact.distance > 3 || contact.facing > -.9 ? 'invalid-start' : null;
      return this.markedProblem !== null;
    }
    this.markedProblem = null;
    if (this.markedMotion) { this.markedMotion.finish(); return true; }
    const single = layers.length === 1 && quarters === 1 && !push && !pin;
    const cornerHand = nextUpper === "U'" ? 'L' : 'R';
    const prepareCorner = single && axis === 'x' && nextUpper && dir === 1 && !explicit
      && layers[0] === (cornerHand === 'R' ? cube.order - 1 : 0) && grips[cornerHand] === 'home'
      && (cornerHand === 'R' || cube.order === 3 && !this.leftHandedA);
    const continueCorner = single && !explicit && axis === 'y' && layers[0] === cube.order - 1
      && dir === (this.upperCornerHand === 'R' ? 1 : -1) && grips[this.upperCornerHand] === 'up'
      && g.kind === 'flick' && g.hand === this.upperCornerHand && g.finger === 'index' && g.style === 'topPush';
    if (this.upperCornerPhase && !prepareCorner && !continueCorner) {
      this.releaseUpperCorner();
      return this.isReachRetreating;
    }
    this.pendingHint = { fixedSupport, writtenArc, homeStroke: stroke, axis, cls, layers, dir, quarters, push, nail: nailHint, thumb: thumbHint, middleRelay, explicit, indexHook: g.kind === "flick" && g.style === "indexHook", at: performance.now() };
    if (this.libraryRelay && cube.order === 3 && !writtenArc && !explicit && !this.cornerPinch && !this.leftHandedA
      && quarters === 2 && layers.length === 1 && (layers[0] === 0 || layers[0] === 2)
      && (axis === 'y' || axis === 'z') && stroke?.gesture.finger2) this.pendingHint.libraryArc = dir;
    // U 族接续闸(2026-07-09 U2' 镜像连拨):对侧手上一步 U 族 hook(钉角端姿)
    // 的回撤未完时,下一步 y.high 必须等 —— 回撤走廊在 U 带扫掠环带内侧
    // (半径 ~107U < 96√2),层再次转动会犁到回撤中的指链(真实播放 oracle
    // U2'→U'p 实测 11U;F/S 族「decay 段吃 evade」先例是小幅姿态可解,这里
    // 是结构性重叠只能等,decay ≤ RECOVER_MS)。同手接续也等原有回撤结束，
    // 避免 beginGesture 清零幅度使指尖瞬跳；无冲突的对侧手仍可接续。
    const actingHands = g.kind === 'weld' ? g.hands : [g.hand];
    if (actingHands.some(side => hands[side].flickDecay > 0 && side !== handoff && !(g.kind === 'weld' && side === sliceWrist))) {
      this.lastActivityAt = performance.now();
      return true;
    }
    if (prepareCorner) {
      this.upperCornerHand = cornerHand;
      const h = hands[cornerHand];
      // Carry the seated pad on U8 (right) or U6 (left) through the wrist turn.
      if (arrival?.overlay.seat.upperCorner && arrival.overlay.seat.hand === cornerHand && !arrival.release) {
        if (arrival.overlay.weight < .999) {
          // Continue the partial reach instead of replaying it from home.
          h.reachT = Math.max(h.reachT, arrival.overlay.weight);
        } else {
          const contact = preparedSticker(h.model, 'index', arrival.next, cube.order, false,
            arrival.overlay.seat.sticker, this.matrixWorld.clone().invert());
          if (contact && !contact.hovering) { h.reachT = 1; this.arriving = undefined; }
        }
      }
      // Carry the finger with the wrist until the upper flick takes ownership.
      this.upperCornerPhase = 'preparing';
      // The upcoming upper flick needs this digit during the wrist turn.
      // Blend a retained index directly onto the approach as reachT advances.
      const parked = this.released.find(rest => rest.hand === cornerHand && rest.finger === 'index'
        && rest.upperIndexPhase === 'parked' && (!rest.cleared || rest.wideStroke));
      if (parked) parked.upperIndexPhase = 'approaching';
      const releasingIndex = this.readyDrivers({ kind: 'flick', hand: cornerHand, finger: 'index' });
      this.setUpperCornerReach(h);
      if (parked) h.reachT = 1;
      this.lastActivityAt = performance.now();
      return h.reachT < 1 || releasingIndex;
    }
    if (continueCorner) this.upperCornerPhase = null;
    if (axis === "y" && cls === "high" && g.kind === "flick") {
      const other = hands[g.hand === "R" ? "L" : "R"];
      if (other.flickDecay > 0 && other.flickAxis === "y" && (other.flickStyle === "hook" || other.flickStyle === "indexHook") && other.flickFinger === "index") {
        this.lastActivityAt = performance.now();
        return true;
      }
    }
    // FTN @pin(§7,首例 R[R2:@C]):weld 前置贴块钉指 —— 指尖先到贴纸再转,
    // weld 段随手刚体转。仅编排已标定组合(WELD_PIN 有值);上一钉指收指未完
    // 先等(同 reach 收指闸语义,防 weld 把收回中的指链烘着转)。
    if (pin && g.kind === "weld" && g.hands.includes(pin.hand) && WELD_PIN[pin.hand][pin.finger]) {
      const h = hands[pin.hand];
      if (h.pinReachT > 0 && h.pinReachTarget === 0) {
        this.lastActivityAt = performance.now();
        return true;
      }
      h.pinFinger = pin.finger;
      h.pinReachTarget = 1;
      this.lastActivityAt = performance.now();
      return h.pinReachT < 1;
    }
    // Seat the next driver while the opposite hand still has its original contact points.
    const seatDriverFirst = cube.order === 3 && wide && !stroke?.slideUpper && !isUpperWideRelay(cube.order, axis, cls === 'high', g) && supportGrip !== 'home'
      && g.kind === 'flick' && this.needsReach(g, axis, layers) && hands[g.hand].reachT < 1;
    // In a home front-wide grip the opposite index braces the stationary
    // back face. A parked flick can still be on the far side of the
    // corner after a wrist turn. Land that index before claiming the brace.
    const returningBrace = needsSupport && cube.order === 3 && axis === 'z' && cls === 'high' && supportGrip === 'home'
      ? this.released.find(rest => (rest.holdFrontExit || rest.upperIndexPhase === 'parked') && rest.finger === 'index' && rest.hand !== driver) : undefined;
    returningBrace?.returnToGrip();
    const widePreparing = !!returningBrace || seatDriverFirst || needsSupport && this.placeWideSupport(axis, cls === 'high', g, stroke?.slideUpper, backRelay).progress < 1;
    const fourPreparing = cube.order === 4 && !push && cls !== 'whole' && this.seatFour(axis, layers, dir, g).progress < 1;
    const waitingForSupport = widePreparing || fourPreparing;
    if (!this.needsReach(g, axis, layers) || g.kind !== "flick") {
      if (cube.order === 3 && axis === 'y' && layers.length === 1 && layers[0] === 2 && dir === 1 && quarters === 1
        && !push && !pin && !explicit && g.kind === 'flick' && !g.finger2 && g.finger === 'index') {
        this.emitDiagnostic('prepare-u', undefined, g);
      }
      return this.readyDrivers(g, pin, { axis, layers }) || waitingForSupport;
    }
    const h = hands[g.hand];
    // Retract before changing sticker, contact surface, or relay partner.
    if (h.reachT > 0 && h.reachTarget === 1 && (h.flickStyle === 'topPush' || isMixedPush(h.flickStyle) || isMiddleSliceStroke(h.flickStyle))
      && (h.flickAxis !== axis || h.flickLayer !== cls || h.flickStyle !== g.style
        || isMiddleSliceStroke(g.style) && h.flickFinger2 !== (g.finger2 ?? null))) {
      h.reachTarget = 0;
      this.lastActivityAt = performance.now();
      return true;
    }
    if (h.flickDecay > 0 && h.reachT > 0) {
      // 上一转的退场未完:清 flickAmount 会让手指从弧中段瞬移。轮询重入
      // 等 decay 走完(届时 reachT 仍为 1,下一轮直接从按压位起推)。
      this.lastActivityAt = performance.now();
      return true;
    }
    if (handoff === g.hand && this.arriving) {
      // Commit the transfer only when the next layer actually starts. A paused
      // queue may query preparation again, change the target or seek elsewhere.
      this.arriving.carryIndex = true;
      return waitingForSupport;
    }
    this.seatFlick(g, axis, layers, dir, single);
    // The idle pinky can take its own approach during the ring stroke.
    // Only transfer it to the relay clock after the actual first pad lands.
    if (cube.order === 3 && !explicit && !pin && !waitingForSupport && !this.leftHandedA
      && quarters === 2 && (axis === 'y' || axis === 'z') && sameLayers(layers, [0])
      && g.style === 'lowerHook' && g.finger === 'ring' && g.finger2 === 'pinky') {
      const partner = this.released.find(rest => rest.hand === g.hand && rest.finger === 'pinky');
      const turn: FollowingTurn = { axis, layers, dir, quarters };
      const stroke = axis === 'y' ? bottomBackCornerStroke(dir) : backOuterStroke(3, dir, 2);
      if (partner && !partner.releasing && !partner.awaitingClearance && !partner.cleared
        && stroke.grip === grips[g.hand] && !h.pinFinger && !this.isRegripping) {
        const inverse = this.matrixWorld.clone().invert();
        const hit = preparedSticker(h.model, 'ring', turn, 3, false, stroke.bearing, inverse);
        if (hit && !hit.hovering && !supportFaces(h.model, 'pinky', inverse, turn, 3, 0)
          && (supportFaces(h.model, 'index', inverse, turn, 3, 0) & 63)
          && this.layerContact(h.model)?.clearsTurnStart(axis, layers, dir, 3, 'pinky'))
          partner.relayHandoff = turn;
      }
    }
    const seatingReleased = this.readyDrivers(g, pin, { axis, layers });
    const held = this.arriving?.overlay, ready = held?.seat.readyHands;
    if (arrival && !arrival.release && held?.seat.frontReach && held.seat.hand === g.hand && held.seat.finger === g.finger) {
      // Resume at the sampled native reach, including when a fast wrist turn
      // ends before the pad lands. The normal gate finishes the remaining arc.
      const samples = held.seat.frontReach;
      const position = held.weight * (samples.length - 1), from = Math.floor(position);
      if (!held.unloadedPose || held.weight >= 1) {
        h.reachT = Math.max(h.reachT, THREE.MathUtils.lerp(samples[from], samples[Math.min(from + 1, samples.length - 1)], position - from));
        this.arriving = undefined;
      }
      // A short carrier beat may finish with the index still curled. Keep its
      // displayed pose while the native front reach takes over continuously.
    }
    if (arrival?.upperFront && held && held.seat.hand === g.hand && held.seat.finger === g.finger)
      h.reachT = Math.max(h.reachT, held.weight);
    if (arrival && !arrival.release && held?.seat.lowerPush && held.weight >= .999 && push
      && g.style === 'lowerPush' && g.hand === held.seat.hand && g.finger === held.seat.finger) {
      const contact = preparedSticker(h.model, g.finger, arrival.next, cube.order, true,
        held.seat.sticker, this.matrixWorld.clone().invert());
      if (contact && !contact.hovering) h.reachT = 1;
    }
    // The native grip already presents the ring pad to the first corner.
    if (frontHandoff || handoff || nailReturn || cube.order === 3 && !this.leftHandedA && !explicit
      && ((g.style === 'bottomCornerPad' || quarters === 2 && hasBottomBackRelay(h)) && grips[g.hand] === 'home'
        || axis === 'z' && cls === 'low' && layers.length === 1 && grips[g.hand] === 'down'
          && g.style === 'lowerHook' && g.finger === 'ring' && (quarters === 1 || g.finger2 === 'pinky'))) h.reachT = 1;
    else if (arrival && held && ready && !arrival.release && (held.weight > 0 || cube.order === 3) && held.seat.hand === g.hand && held.seat.finger === g.finger) {
      const slicePress = held.seat.slicePress;
      const front = cube.order === 3 && !explicit && axis === 'z' && sameLayers(layers, [2])
        && quarters === 1 && g.style === 'topPush' && g.finger === 'index' && !g.finger2;
      const parked = (side: HandSide, finger: FingerName) => !(side === g.hand && finger === g.finger)
        && this.released.some(rest => rest.hand === side && rest.finger === finger);
      const sides = ['L', 'R'] as const;
      const handsReady = sides.every(side => matchesHandSeat(hands[side].model, ready[side],
        finger => !!slicePress && (parked(side, finger) || side === oppositeRelease && finger === 'index')));
      // The receiving nail is already seated. A free index on the opposite
      // wrist may still be withdrawing below the cut during fast playback.
      const carriedNail = oppositeRelease && isSliceNail(hands[oppositeRelease].flickStyle) && held.seat.nail
        && matchesHandSeat(h.model, ready[g.hand]);
      // A locked support keeps its displayed fingers during the upcoming U/u.
      // Its parked index need not match the preview's neutral index. Verify
      // the receiver, both wrist frames, and actual fixed-layer support.
      const authored = held.seat.gesture;
      if (held.weight >= .98 && !handsReady && cube.order === 3 && fixedSupport && fixedSupport !== g.hand
        && authored?.kind === 'flick' && authored.style === g.style && authored.finger2 === g.finger2
        && matchesHandSeat(h.model, ready[g.hand]) && matchesHandSeat(hands[fixedSupport].model, ready[fixedSupport], () => true)) {
        const model = hands[fixedSupport].model, inverse = this.matrixWorld.clone().invert();
        const contact = preparedSticker(h.model, g.finger, arrival.next, cube.order, held.seat.nail, held.seat.sticker, inverse);
        if (contact && !contact.hovering && (Object.keys(model.fingers) as FingerName[]).some(name =>
          (supportFaces(model, name, inverse, arrival.next, cube.order, 0) & 63) !== 0)) h.reachT = 1;
      }
      const authoredDriver = authored?.kind === 'flick' && authored.style === g.style && authored.finger2 === g.finger2;
      const liveContact = () => {
        const contact = preparedSticker(h.model, g.finger, arrival.next, cube.order, held.seat.nail,
          held.seat.sticker, this.matrixWorld.clone().invert());
        return !!contact && !contact.hovering;
      };
      // The thumb and its top brace have separate paths. Once both are
      // seated, the back pads must still support the stationary block.
      if (g.style === 'homeThumbLift' && authoredDriver && !seatingReleased && !waitingForSupport
        && this.thumbAndBraceSeated()) h.reachT = 1;
      // A blend approaching its last key may already be physically seated.
      // Check the actual digit, including the relay partner, before taking over.
      const seatedEarly = held.weight < .98 && authoredDriver && !held.seat.standbyOnly && !held.seat.beforeRegrip
        && matchesHandSeat(h.model, ready[g.hand], finger => finger !== g.finger && finger !== g.finger2)
        && liveContact();
      if ((handsReady || carriedNail) && (held.weight >= .98 || seatedEarly)) {
        if (!slicePress || liveContact()) h.reachT = 1;
      } else if (cube.order === 3 && (held.weight >= .98 || seatedEarly) && authoredDriver && sides.every(side =>
          matchesHandSeat(hands[side].model, ready[side], name => parked(side, name) && !this.drivesDigit(g, side, name)))) {
        // A parked digit may differ from preflight when the authored bearings
        // are still covered. Outside the calibrated front handoff also prove
        // it clears the full swept volume of the receiving layer.
        const inverse = this.matrixWorld.clone().invert();
        const clear = front || this.released.every(rest => !parked(rest.hand, rest.finger)
          || clearsTurnSweep(hands[rest.hand].model, rest.finger, arrival.next, inverse));
        const contact = preparedSticker(h.model, g.finger, arrival.next, cube.order, held.seat.nail,
          held.seat.sticker, inverse);
        const expected = held.seat.fixedContacts;
        if (clear && contact && !contact.hovering && expected) {
          // A back pad and a top pad may be the authored brace after R′.
          // Preserve the fixed faces carried by each hand, including any
          // bearing normally supplied by a digit that is currently parked.
          let fixedFaces = 0, hasUnseatedReference = false;
          const braced = sides.every(side => {
            let required = 0, present = 0;
            for (const name of Object.keys(expected[side]) as FingerName[]) {
              required |= expected[side][name] ?? 0;
              if (!parked(side, name)) present |= supportFaces(hands[side].model, name, inverse, arrival.next, cube.order, 0) & 63;
            }
            fixedFaces |= present;
            if (!required) hasUnseatedReference = true;
            return present !== 0 && (present & required) === required;
          });
          // A preview can momentarily lose a brace as the wrist completes R′.
          // In that case require actual skin on two different stationary faces.
          if (braced && (!hasUnseatedReference || (fixedFaces & (fixedFaces - 1)) !== 0)) h.reachT = 1;
        }
      }
    }
    this.lastActivityAt = performance.now();
    if (cube.order === 3 && h.reachT === 1 && single && !explicit && axis === 'y' && !g.finger2 && g.finger === 'index') {
      this.emitDiagnostic('prepare-u', undefined, g);
    }
    if (column?.upperApproach === 'seated' && column.frontHome && arrival && !explicit
      && axis === 'z' && sameLayers(layers, [1, 2]) && quarters === 1 && g.style === 'topPush'
      && arrival.overlay.seat.hand === g.hand && arrival.overlay.seat.finger === g.finger) {
      // A preview can finish on the same tick as U snaps. Let the native
      // contact pose reach the actual sticker before rotating the wide layer.
      this.updateWorldMatrix(true, false);
      this.updateMatrixWorld(true);
      const hit = preparedSticker(h.model, g.finger, arrival.next, cube.order, false,
        arrival.overlay.seat.sticker, this.matrixWorld.clone().invert());
      if (!hit || hit.hovering) return true;
    }
    if ((arrival?.upperFront || arrival?.overlay.unloadedPose && arrival.overlay.seat.frontReach) && h.reachT === 1) {
      const contact = preparedSticker(h.model, g.finger, arrival.next, cube.order, false,
        arrival.overlay.seat.sticker, this.matrixWorld.clone().invert());
      if (!contact || contact.hovering) return true;
    }
    if (frontHandoff && arrival) {
      // The pad can graze U8 while the thumb is still carrying both
      // columns. Unload the pinch enough to clear the first front corner.
      if (column.progress > .40) return true;
      const contact = preparedSticker(h.model, g.finger, arrival.next, cube.order, false,
        arrival.overlay.seat.sticker, this.matrixWorld.clone().invert());
      if (!contact || contact.hovering) return true;
    }
    if (cube.order === 3 && !seatingReleased && !waitingForSupport && !this.isRegripping
      && h.reachT < 1 && quarters === 1 && axis === 'y' && sameLayers(layers, [2])
      && g.style === 'upPush' && g.finger === 'index' && !g.finger2
      && held?.seat.upperSideNail && held.seat.hand === g.hand && held.weight >= .999
      && arrival && !arrival.release && this.upperIndexTouches(g.hand, dir, true)
      && this.fixedGripWithoutDriver(g.hand, arrival.next, this.matrixWorld.clone().invert(),
        !this.wideSupport && held.current.axis === 'x')) {
      h.reachT = 1;
    }
    if (cube.order === 3 && !explicit && !seatingReleased && !waitingForSupport && !this.isRegripping
      && h.reachT < 1 && quarters === 1 && axis === 'z' && sameLayers(layers, [2])
      && g.style === 'downPush' && g.finger === 'index' && !g.finger2 && grips[g.hand] === 'down') {
      const turn: FollowingTurn = { axis, layers, dir, quarters };
      const inverse = this.matrixWorld.clone().invert();
      const bearing = { center: new THREE.Vector3(dir * SIZE, 1.5 * SIZE, SIZE), normal: new THREE.Vector3(0, 1, 0) };
      const contact = preparedSticker(h.model, 'index', turn, 3, false, bearing, inverse);
      if (contact && !contact.hovering && this.fixedGripWithoutDriver(g.hand, turn, inverse)) return false;
    }
    if (this.leftHandedA && cube.order === 3 && !seatingReleased && !waitingForSupport && !this.isRegripping
      && h.reachT < 1 && quarters === 2 && axis === 'z' && sameLayers(layers, [0])
      && g.hand === 'L' && g.style === 'lowerHook' && g.finger === 'pinky' && g.finger2 === 'ring') {
      const turn: FollowingTurn = { axis, layers, dir, quarters };
      const inverse = this.matrixWorld.clone().invert();
      const bearing = { center: new THREE.Vector3(-SIZE, SIZE, -1.5 * SIZE), normal: new THREE.Vector3(0, 0, -1), sidePad: true };
      const pad = preparedSticker(h.model, 'pinky', turn, 3, false, bearing, inverse);
      if (pad && !pad.hovering) {
        const thumb = supportFaces(h.model, 'thumb', inverse, turn, 3, 0) & 63;
        const brace = supportFaces(h.model, 'index', inverse, turn, 3, 0) | supportFaces(h.model, 'ring', inverse, turn, 3, 0);
        if (thumb && (brace & 63 & ~thumb)) return false;
      }
    }
    return seatingReleased || waitingForSupport || h.reachT < 1 || g.style === 'backThumbPad' && hands[g.hand === 'R' ? 'L' : 'R'].flickDecay > 0;
  }

  /** 标定入口:编排参数的活引用(浏览器坐标下降现场改,数值烘回源码)。 */
  get tuning(): {
    push: typeof TOP_PUSH; follow: typeof TOP_PUSH_FOLLOW; frontFollow: typeof FRONT_INDEX_FOLLOW;
    hook: typeof HOOK; hookFollow: typeof HOOK_FOLLOW; hookPrep: typeof HOOK_PREP;
    pinkyReach: typeof PINKY_REACH; downPush: typeof DOWN_PUSH;
    backEvade: typeof BACK_EVADE;
    hookIndexEvade: typeof HOOK_INDEX_EVADE; lowEvade: typeof LOW_EVADE;
    midEvade: typeof MID_EVADE; bEvade: typeof B_EVADE; fEvade: typeof F_EVADE;
    sEvade: typeof S_EVADE;
    retreatLift: typeof RETREAT_LIFT; retreatLiftStyled: typeof RETREAT_LIFT_STYLED;
    hookExit: typeof HOOK_EXIT; backExit: typeof BACK_EXIT; downExit: typeof DOWN_EXIT;
    weldPin: typeof WELD_PIN; weldPinTransit: typeof WELD_PIN_TRANSIT;
  } {
    return {
      push: TOP_PUSH, follow: TOP_PUSH_FOLLOW, frontFollow: FRONT_INDEX_FOLLOW,
      hook: HOOK, hookFollow: HOOK_FOLLOW, hookPrep: HOOK_PREP,
      pinkyReach: PINKY_REACH, downPush: DOWN_PUSH,
      backEvade: BACK_EVADE,
      hookIndexEvade: HOOK_INDEX_EVADE, lowEvade: LOW_EVADE,
      midEvade: MID_EVADE, bEvade: B_EVADE, fEvade: F_EVADE,
      sEvade: S_EVADE,
      retreatLift: RETREAT_LIFT, retreatLiftStyled: RETREAT_LIFT_STYLED,
      hookExit: HOOK_EXIT, backExit: BACK_EXIT, downExit: DOWN_EXIT,
      weldPin: WELD_PIN, weldPinTransit: WELD_PIN_TRANSIT,
    };
  }

  /** 前置伸指进行中(播放循环闸步,与 isRegripping 同款;手关着恒 false)。 */
  get isReachPreparing(): boolean {
    const hands = this.hands;
    if (!hands || !this.enabled) return false;
    if (this.pocketPushSupport !== this.pocketPushTarget) return true;
    if (this.fourSeat && !this.fourSeat.returning && this.fourSeat.progress < 1) return true;
    if (this.supportTransition?.motion.preparingPinch) return true;
    if (this.wideSupport && !this.wideSupport.returning && this.wideSupport.progress < 1) return true;
    if (this.markedMotion?.preparing) return true;
    return (["R", "L"] as const).some((s) => {
      const h = hands[s];
      return (h.flickFinger !== null && h.reachTarget === 1 && h.reachT < 1)
        || (h.pinFinger !== null && h.pinReachTarget === 1 && h.pinReachT < 1);
    });
  }

  /** reach 式手势收指进行中:下一步(尤其 weld,R'/L 等会把整手烘着转)必须等
   *  指链撤回,否则伸在魔方上方的手指被腕转扫进方块(真实播放 oracle −11U,
   *  2026-07-08)。非 reach 的 hook 类回撤已是安全的关节直线(见 applyHand
   *  decayK 注释),不闸。 */
  get isReachRetreating(): boolean {
    return !!this.lessonSeat?.returning || this.waitsForRetreat();
  }

  private waitsForRetreat(handoff?: HandSide, allowColumnReturn = false, clearFrontIndex?: HandSide): boolean {
    const hands = this.hands;
    if (!hands || !this.enabled) return false;
    if (this.upperIndexReturn) return true;
    if (this.fourSeat?.returning && this.fourSeat.progress > 0) return true;
    if (!allowColumnReturn && this.wideSupport?.returning && this.wideSupport.moves && this.wideSupport.progress > 0) return true;
    if (this.markedMotion?.retreating || this.singleMarkSeat?.returning || this.leftRelaySeat?.returning) return true;
    return (["R", "L"] as const).some((s) => {
      const h = hands[s];
      // decay 段也算「收指未完」:reach 式手势 decay 结束必然接 walk-back,若只
      // 看 reachTarget,下一步会在 decay 期间放行,retreat 与 weld 叠加(oracle
      // 实测 R' 把回撤中的食指烘着转进方块 −11U)。
      return (s !== handoff && h.flickAxis === 'y' && h.flickStyle === 'downPush' && h.flickDecay > 0)
        || (s !== clearFrontIndex && h.reachT > 0 && (h.reachTarget === 0 || h.flickDecay > 0))
        || (h.pinReachT > 0 && h.pinReachTarget === 0);
    });
  }

  setEnabled(on: boolean): void {
    if (this.disposed) return;
    if (!on && this.enabled) this.emitDiagnostic('disabled');
    if (!on) {
      this.pairedLayers = undefined;
      this.cancelOppositePushPreparation();
      this.oppositePush = undefined;
      this.released.length = 0;
      this.restPlan = undefined;
      this.lowerPushThumbsSeated = false;
      this.following = this.arriving = this.upcomingUpperMiddle = undefined;
      this.upperIndexReturn = undefined;
      this.cornerPinch = null;
      this.frontUpperGrip = null;
      const seat = this.singleMarkSeat;
      if (seat) this.regrip(seat.original, seat.hand, seat.wristAngle);
      if (this.leftRelaySeat) this.regrip(this.leftRelaySeat.original, 'L', this.leftRelaySeat.wristAngle, this.cube?.order === 3 ? 'stroke-return' : undefined);
      for (const previous of this.lessonSeat?.restore ?? []) this.regrip(previous.grip, previous.side, previous.angle);
      this.lessonSeat = undefined;
      this.fourSeat = null;
      this.wideSupport = null;
      this.supportTransition = null;
      this.releaseUpperCorner();
      this.markedMotion = null;
      this.markedProblem = null;
    }
    // visible 无条件跟 on 拉起(不能挂在 enabled-diff 后面:dt=0 帧曾把
    // visible 误置 false,若 enabled 未变就再也拉不起来)。
    if (on || this.fade === 0) this.visible = on;
    if (this.enabled === on) return;
    this.enabled = on;
    this.lastActivityAt = 0; // 让 tick 重新计 keepalive
    for (const mat of this.fadeMats()) {
      mat.transparent = !on || this.fade < 1; // A hidden fully faded-in rig can resume without another fade tick.
    }
  }

  private seatLeftForRelay(grips: HandGripNames): boolean {
    const order = this.cube?.order;
    if (!order || order < 2 || order > 4 || order === 3 && !this.leftHandedA || !prefersLeftUpperRelay(grips)
      || !grips.L || grips.L === 'home' || order === 2 && grips.L === 'up') return false;
    const wristAngle = this.hands!.L.gripAngle;
    this.regrip('home', 'L', gripWristAngle('home'), order === 3 ? 'stroke-seat' : undefined);
    this.leftRelaySeat = { original: grips.L, wristAngle, returning: false };
    return true;
  }

  private preferredHalfTurnDirection(axis: string, layer: number, ordinary = true): 1 | -1 | undefined {
    if (!this.isEnabled || !this.cube) return undefined;
    const { order } = this.cube;
    if (axis === 'x' && (layer === 0 || layer === order - 1) && ordinary && this.hands
      && !this.cornerPinch && !this.leftHandedA) {
      return outerWristHalfDirection(this.hands[layer === 0 ? 'L' : 'R'].gripAngle);
    }
    const current = this.gripNames(), seat = this.singleMarkSeat;
    const grips = seat?.homeStroke ? { ...current, [seat.hand]: seat.original } : current;
    if (axis === 'y' && order >= 2 && order <= 4 && layer === order - 1) {
      return (order !== 3 || this.leftHandedA) && prefersLeftUpperRelay(grips) ? -1 : undefined;
    }
    if (axis !== 'x' || layer !== 1 || order !== 3) return undefined;
    const hint = this.pendingHint;
    const preparedRelay = hint?.homeStroke?.gesture.style === 'middleSlicePad'
      && hint.axis === 'x' && hint.cls === 'mid' && hint.quarters === 2;
    return preparedRelay || grips.L === 'home' && grips.R === 'home' ? 1 : undefined;
  }

  private readonly animatedHalfTurnDirection = (axis: string, layer: number, _writtenDirection?: number, move?: string): 1 | -1 | undefined => {
    if (this.pairedLayers) return undefined;
    if (!this.isEnabled) return undefined;
    if (move === 'M' && (this.cube?.order === 3 || this.cube?.order === 4)) return 1;
    // A queued turn may start between the preceding R/L drop and the next rig tick.
    if (axis === 'x' && (layer === 0 || layer === (this.cube?.order ?? 0) - 1)) this.settleCompletedGesture();
    if (axis === 'y' && layer === (this.cube?.order ?? 0) - 1) {
      if (this.cornerPinch?.driver('y', [layer], -1)) return undefined;
      this.settleCompletedGesture();
      const marked = this.markedMotion?.plan.request;
      if (marked?.quarters === 2 && marked.axis === axis && marked.layers.length === 1 && marked.layers[0] === layer) return undefined;
      const hint = this.pendingHint;
      if (hint?.explicit && hint.quarters === 2 && hint.axis === axis && hint.layers.length === 1 && hint.layers[0] === layer
        && performance.now() - hint.at < 3000) return undefined;
    }
    const relay = this.pendingHint;
    if (relay?.writtenArc && relay.axis === axis && relay.quarters === 2 && sameLayers(relay.layers, [layer])
      && performance.now() - relay.at < 3000) return relay.dir;
    if (relay?.libraryArc && relay.axis === axis && relay.layers[0] === layer) {
      const direction = relay.libraryArc;
      delete relay.libraryArc;
      return direction;
    }
    const marked = this.markedMotion?.plan.request;
    const markedHalf = marked?.axis === axis && marked.quarters === 2 && sameLayers(marked.layers, [layer]);
    const explicitHalf = relay?.explicit && relay.axis === axis && relay.quarters === 2 && sameLayers(relay.layers, [layer])
      && performance.now() - relay.at < 3000;
    return this.preferredHalfTurnDirection(axis, layer, !markedHalf && !explicitHalf);
  };

  private readonly strokeEasing = (axis: string, layers: readonly number[], twist: number) => {
    const order = this.cube?.order;
    if (!this.isEnabled || !this.hands || this.markedMotion) return;
    if (this.pendingHint?.explicit) {
      // Let the seated index carry the sticker through the early part of the beat.
      // Both wide layers use the same clock through release and recovery.
      if (order === 3 && axis === 'z' && Math.abs(twist) === 1 && sameLayers(layers, [1, 2])
        && this.pendingHint.nail && this.pendingHint.dir === twist
        && this.hands[twist > 0 ? 'L' : 'R'].flickStyle === 'frontIndexNail')
        return wideFrontNailEasing;
      // Start the loaded nail from rest and ease into the stationary grip at the end.
      if (order === 3 && axis === 'x' && layers.length === 1 && layers[0] === 1
        && twist === -1 && this.hands.L.flickStyle === 'markedRingNail' && this.pendingHint.nail)
        return handCurves.marked;
      return;
    }
    // Both wrists travel with a whole half turn. Accelerate from rest and
    // settle at the far side in the same formula beat.
    if (layers.length === order && Math.abs(twist) === 2)
      return handCurves.wholeHalf;
    if (axis !== 'x' || (order !== 3 && order !== 4)
      || layers.length !== order - 2 || layers.includes(0) || layers.includes(order - 1)) return;
    if (order === 3) return Math.abs(twist) === 2 ? handCurves.relay : twist > 0 ? handCurves.middle : handCurves.middlePrime;
    return middleSliceTiming(order, twist, Math.abs(twist) === 2 ? 'relay' : 'single');
  };

  private detachHalfTurnDirection(): void {
    const twister = this.cube?.twister;
    if (twister?.halfTurnDirection === this.animatedHalfTurnDirection) twister.halfTurnDirection = undefined;
    if (twister?.strokeEasing === this.strokeEasing) twister.strokeEasing = undefined;
  }

  get isEnabled(): boolean {
    return this.enabled;
  }

  get hasPendingThumbTaps(): boolean {
    return this.thumbTapCount > 0;
  }

  queueReferenceThumbTaps(turns = 1): void {
    if (this.loadedHands === 'left-thumb' && this.enabled) this.thumbTapCount += turns;
  }

  private tickReferenceThumb(cube: HandsCubeLike, dt: number, holdOnSticker: boolean): boolean {
    const upper = cube.table.groups.y[cube.order - 1];
    const angle = upper?.angle ?? 0;
    const sweep = Math.abs(Math.cos(angle)) + Math.abs(Math.sin(angle)) - 1;
    const clearance = THREE.MathUtils.clamp(sweep / .24, 0, 1);
    const still = !cube.twister?.backlog && !upper?.isDragging && !clearance;
    const holdAfterTap = still && holdOnSticker && this.thumbTapCount <= 1;
    let reach = holdAfterTap ? 1 : 0;
    let finished = false;
    if (this.thumbTapCount && still) {
      this.thumbTapElapsed += dt;
      const next = REFERENCE_THUMB_TAP.findIndex(([time]) => time > this.thumbTapElapsed);
      // On a match, finish the last pair at the second tap and keep its contact pose.
      if (next < 0 || (holdAfterTap && next === REFERENCE_THUMB_TAP.length - 1)) {
        this.thumbTapCount--;
        this.thumbTapElapsed = 0;
        finished = true;
      } else {
        const [start, from] = REFERENCE_THUMB_TAP[next - 1];
        const [end, to] = REFERENCE_THUMB_TAP[next];
        reach = THREE.MathUtils.lerp(from, to, THREE.MathUtils.smoothstep(this.thumbTapElapsed, start, end));
      }
    }
    if (this.thumbReferenceSeated && reach === this.thumbTapReach && clearance === this.thumbGripClearance) return finished;
    this.thumbReferenceSeated = true;
    this.thumbTapReach = reach;
    this.thumbGripClearance = clearance;
    this.applyHand('L', false);
    return true;
  }

  tickFade(dtMs: number): boolean {
    if (!this.visible) return false;
    const dt = Math.min(dtMs, 100); // 掉帧保护
    let animating = false;

    // —— 淡入淡出 ——
    const fadeTarget = this.enabled ? 1 : 0;
    if (this.fade !== fadeTarget) {
      const step = dt / FADE_MS;
      this.fade = fadeTarget > this.fade ? Math.min(1, this.fade + step) : Math.max(0, this.fade - step);
      const eased = this.fade * this.fade * (3 - 2 * this.fade);
      for (const mat of [...this.fadeMats(), ...this.skelMats]) mat.opacity = eased;
      // 只在「淡出完成」隐藏 —— 淡入起点 fade=0 碰上 dt=0 帧不能误藏。
      if (this.fade === 0 && !this.enabled) this.visible = false;
      if (this.fade === 1) for (const mat of this.fadeMats()) mat.transparent = false;
      animating = true;
      this.lastActivityAt = performance.now();
    }
    return animating;
  }

  /** 每帧驱动;返回 true = 画面有变化需要重渲。 */
  tick(dtMs: number, holdReferenceThumb = false, allowIdleMotion = true): boolean {
    if (!this.visible) return false;
    const dt = Math.min(dtMs, 100);
    let animating = this.tickFade(dt);
    if (!this.visible) return true;
    // Both timed turns and scrub previews hold a target until the layers drop.
    // Do not infer a wrist gesture from these angles or bake it into the next grip.
    if (this.inspectionAxis) {
      if (this.cube?.table.groups[this.inspectionAxis].every(group => group.targetAngle !== undefined)) return animating;
      this.inspectionAxis = undefined;
    }
    const hands = this.hands;
    if (!hands) return animating; // GLTF 加载中:fade 照走,姿态等模型
    if (this.loadedHands === 'left-thumb') {
      return (!!this.cube && this.tickReferenceThumb(this.cube, dt, holdReferenceThumb)) || animating;
    }
    if (this.leftWideSeat !== this.leftWideTarget) {
      const delta = this.leftWideTarget - this.leftWideSeat;
      this.leftWideSeat += Math.sign(delta) * Math.min(Math.abs(delta), dt / REACH_MS);
      animating = true;
    }
    if (this.pocketPushSupport !== this.pocketPushTarget) {
      const distance = this.pocketPushTarget - this.pocketPushSupport;
      this.pocketPushSupport += Math.sign(distance) * Math.min(Math.abs(distance), dt / 180);
      animating = true;
    }
    if (this.frontUpperGrip?.advance(dt, this.cube?.table.groups.y[2]?.angle ?? 0)) animating = true;
    if (this.frontUpperGrip?.released) this.frontUpperGrip = null;
    if (this.cornerPinch?.advance(dt)) animating = true;
    if (this.cornerPinch?.released) this.cornerPinch = null;
    if (this.wideSupport) {
      const moving = this.wideSupport.returning || this.wideSupport.progress < 1;
      const driver = hands[this.wideSupport.hand === 'R' ? 'L' : 'R'];
      const waitForFingers = this.wideSupport.returning && (this.cube?.order === 2 && driver.flickDecay > 0
        || this.wideSupport.upperRelay && (driver.flickDecay > 0 || driver.reachT > 0));
      if (!waitForFingers) this.wideSupport.advance(dt, this.wideSupport.unloadIntoUpper ? this.cube?.table.groups.y[2].angle : undefined);
      if (this.wideSupport.returning && !this.wideSupport.progress) this.wideSupport = null;
      animating ||= moving;
    }
    if (this.upcomingUpperMiddle && this.upcomingUpperMiddle.motion !== this.markedMotion) {
      this.upcomingUpperMiddle.motion.advance(dt);
      if (this.upcomingUpperMiddle.motion.done) this.upcomingUpperMiddle = undefined;
      animating = true;
    }
    // Keep the support still through the final recovery sample.
    const completingMark = !!this.markedMotion;
    if (this.markedMotion) {
      this.markedMotion.advance(dt);
      if (this.markedMotion.done) {
        const completed = this.markedMotion;
        this.markedMotion = null;
        if (completed.holdSupport && completed.started) {
          completed.restartSupportReturn();
          this.supportTransition = { motion: completed, weldRadians: 0, releasing: false };
        }
      }
      animating = true;
    }

    // —— 轮询当前转动层 ——
    const now = performance.now();
    const cube = this.cube;
    // 外让/单指避让目标每帧重算(driveGesture 写入);无手势帧目标归零 → 衰减回落。
    hands.R.indexEvadeTarget = 0;
    hands.L.indexEvadeTarget = 0;
    hands.R.lowEvadeTarget = 0;
    hands.L.lowEvadeTarget = 0;
    hands.R.midEvadeTarget = 0;
    hands.L.midEvadeTarget = 0;
    hands.R.bEvadeTarget = 0;
    hands.L.bEvadeTarget = 0;
    hands.R.fEvadeTarget = 0;
    hands.L.fEvadeTarget = 0;
    hands.R.sEvadeTarget = 0;
    hands.L.sEvadeTarget = 0;
    if (cube && !this.pairedLayers) {
      let axis: Axis | null = null;
      let layers: number[] | null = null;
      let repAngle = 0;
      for (const a of ["x", "y", "z"] as const) {
        const gs = cube.table.groups[a];
        let ls: number[] | null = null;
        let best = 0;
        for (let l = 0; l < gs.length; l++) {
          const ang = gs[l].angle;
          if (ang !== 0) {
            (ls ??= []).push(l);
            if (Math.abs(ang) > Math.abs(best)) best = ang;
          }
        }
        if (a === 'y' && this.oppositePush && ls?.length === 2 && ls[0] === 0 && ls[1] === 2
          && Math.sign(gs[2].angle) === this.oppositePush.dir && Math.sign(gs[0].angle) === this.oppositePush.dir) {
          const pair = this.oppositePush;
          pair.driving = true;
          hands[pair.ringHand].flickAmount = gs[0].angle;
          const upper = hands[pair.ringHand === 'L' ? 'R' : 'L'];
          upper.lowEvadeTarget = Math.min(1, Math.abs(gs[0].angle) / .09);
          // The ordinary upper stroke keeps ownership of the index and wrist.
          ls = [2];
          best = gs[2].angle;
        } else if (a === 'y' && this.oppositePush?.driving && !this.oppositePush.ringReleased && gs[0].angle === 0 && gs[2].angle !== 0) {
          // The lower quarter has landed. Withdraw its nail while the upper middle finger drives on.
          const pair = this.oppositePush;
          const ring = hands[pair.ringHand];
          ring.flickAmount = pair.dir * HALF_PI;
          this.unloadOppositeRing(pair.ringHand);
          pair.ringReleased = true;
        }
        if (cube.order === 4 && ls && ls.length > 1) {
          // Simultaneous, independent drags may move disjoint layers or turn
          // adjacent layers in opposite directions. A wide stroke must be rigid.
          const peak = ls.find(layer => gs[layer].angle === best)!;
          let lo = peak, hi = peak;
          while (lo > 0 && gs[lo - 1].angle !== 0 && Math.abs(gs[lo - 1].angle - best) < 1e-5) lo--;
          while (hi + 1 < gs.length && gs[hi + 1].angle !== 0 && Math.abs(gs[hi + 1].angle - best) < 1e-5) hi++;
          ls = ls.filter(layer => layer >= lo && layer <= hi);
        }
        if (ls && (axis === null || Math.abs(best) > Math.abs(repAngle))) {
          axis = a;
          layers = ls;
          repAngle = best;
        }
      }

      if (axis && layers) {
        if (this.frontUpperGrip && !this.frontUpperGrip.acceptsUpper(axis, layers, repAngle) && !this.frontUpperGrip.driver(axis, layers, Math.sign(repAngle))) this.frontUpperGrip = null;
        if (this.cornerPinch && !this.cornerPinch.matches(axis, layers, repAngle)) this.cornerPinch = null;
        this.lastActivityAt = now;
        animating = true;
        const cls = classifyLayers(layers, cube.order);
        const group = cube.table.groups[axis][layers[0]];
        const pocketStroke = cube.order === 2 || isFourWide(cube.order, layers);
        const pocketUpper = pocketStroke && axis === 'y' && cls === 'high';
        const columnDrag = cube.order === 3 && axis === 'x' && layers.length === 2 && cls !== 'whole' && group.isDragging;
        // 招式队列是同步接续的(drop → 下一步 twist 在同一 tick),中间可能
        // 没有「零活动帧」—— 所以轴变 / 层类变 / 同类连发 / 方向反转四种切换
        // 都要在这里显式收尾旧手势,否则上一手的 weld 姿态永远悬着(踩过)。
        if (!this.active || this.active.axis !== axis || this.active.cls !== cls || !sameLayers(this.active.layers, layers)) {
          this.endGesture();
          this.active = { axis, cls, layers, dir: 0, gesture: null, lastAngle: 0 };
        } else if (this.active.gesture && !group.isPreviewing && !columnDrag && !((pocketUpper || cube.order === 4) && group.isDragging) && Math.abs(repAngle) < Math.abs(this.active.lastAngle) - 0.8) {
          // 同轴同类连发(U 接 U):角度从 ~π/2 跳回 ~0 = 新的一步。
          this.endGesture();
          this.active.gesture = null;
          this.active.landingHand = undefined;
          this.active.landing = undefined;
          this.active.dir = 0;
        }
        const act = this.active;
        // 已就位的 F 食指从第一帧非零层角开始跟随，不能等拖拽判向阈值。
        const preparedFront = ((axis === "z" && (cls === "high" || cls === "mid")) || (axis === "y" && cls === "high"))
          && ([hands.R, hands.L].some(h => (h.flickStyle === "topPush" || isMixedPush(h.flickStyle)) && h.reachTarget === 1
              && h.flickAxis === axis && h.flickLayer === cls)
            || (this.pendingHint?.axis === "z" && this.pendingHint.cls === "high"));
        const preparedHook = axis === 'y' && layers.length === 1 && this.pendingHint?.axis === axis
          && this.pendingHint.cls === cls && this.pendingHint.dir === Math.sign(repAngle)
          && (cls === 'high' && (this.pendingHint.indexHook || this.pendingHint.middleRelay || this.pendingHint.nail)
            || cls === 'low' && this.pendingHint.nail && this.pendingHint.quarters === 1);
        const preparedBack = cube.order === 3 && axis === 'z' && cls === 'low' && layers.length === 1
          && this.pendingHint?.axis === axis && this.pendingHint.cls === cls && this.pendingHint.dir === Math.sign(repAngle)
          && (this.pendingHint.indexHook || [hands.R, hands.L].some(h => h.reachTarget === 1 && h.flickAxis === axis && h.flickLayer === cls
            && (h.flickStyle === 'backThumbPad' || h.flickStyle === 'upPush')));
        const preparedWrist = axis === 'x' && (this.upperCornerPhase === 'preparing' && cls === (this.upperCornerHand === 'R' ? 'high' : 'low')
          || cls === 'high' && layers.length === 1 && this.supportTransition?.motion.topPinch === 1);
        // A seated half grip or a lateral two-layer pinch has the same driver
        // in either direction, including the first fraction of a degree.
        // Scripted wrists have a known direction before the drag dead zone.
        // Seat the carrying hand immediately, including during a warm replay.
        const scriptedOuter = cube.order === 3 && layers.length === 1 && !group.isDragging
          && group.targetAngle !== undefined && Math.sign(group.targetAngle) === Math.sign(repAngle)
          && this.restPlan?.turn.axis === 'x' && sameLayers(this.restPlan.turn.layers, layers);
        const seatedOuter = axis === 'x' && (cls === 'high' || cls === 'low')
          && (scriptedOuter || layers.length === 1 && atHalfTurn(hands[cls === 'high' ? 'R' : 'L'].gripAngle)
            || layers.length === 2 && cube.order === 3);
        const markedPlan = this.markedMotion?.plan;
        const preparedMarked = markedPlan && markedPlan.request.axis === axis
          && markedPlan.request.layers.length === layers.length && layers.every(layer => markedPlan.request.layers.includes(layer));
        const pocketHint = (pocketStroke || cube.order === 4 || this.pendingHint?.push || this.pendingHint?.homeStroke || axis === 'y' && cls === 'mid' && this.pendingHint?.nail) && this.pendingHint?.axis === axis && this.pendingHint.cls === cls
          && sameLayers(this.pendingHint.layers, layers) && this.pendingHint.dir === Math.sign(repAngle) && now - this.pendingHint.at < 3000;
        const preparedM = axis === 'x' && cls === 'mid' && isMiddleSliceStroke(hands.L.flickStyle)
          && this.pendingHint?.dir === Math.sign(repAngle);
        const innerSlice = cube.order === 4 && cls === 'mid' && layers.length === 1;
        const wristDriver = this.frontUpperGrip?.driver(axis, layers, Math.sign(repAngle));
        const pinchDriver = wristDriver ?? this.cornerPinch?.driver(axis, layers, Math.sign(repAngle));
        const bottomQuarter = cube.order === 3 && axis === 'y' && cls === 'low' && layers.length === 1
          && !this.leftHandedA && !this.pendingHint?.explicit
          && (this.pendingHint?.homeStroke?.gesture.style === 'bottomCornerPad'
            || !this.pendingHint && hands[repAngle < 0 ? 'L' : 'R'].grip.angleTo(HandsRig._qIdent) < .01);
        if (this.oppositePush?.driving || bottomQuarter || pinchDriver || innerSlice || preparedM || pocketHint || cls === "whole" || Math.abs(repAngle) >= COMMIT_ANGLE || preparedFront || preparedHook || preparedBack || preparedWrist || seatedOuter || preparedMarked) {
          const dir: 1 | -1 = repAngle > 0 ? 1 : -1;
          if (cls !== "whole" && act.gesture && act.dir !== 0 && act.dir !== dir && !(columnDrag && act.gesture.kind === 'weld')) {
            // 转向反转(拖拽回拉 / U 接 U'):换手重分类。
            this.endGesture();
            act.gesture = null;
          }
          if (!act.gesture) {
            // 握姿感知分类(grip 是精确四分转积,阈值只兜浮点;regrip() 提交即
            // 写 grip,动画途中判定也指向终态)+ 转前提示(连拨 / 推法)消费。
            const marked = preparedMarked && markedPlan.request.dir === dir;
            const singleUpper = axis === 'y' && cls === 'high' && layers.length === 1;
            const middleSlice = axis === 'x' && cls === 'mid' && layers.length === 1;
            const singleBack = axis === 'z' && cls === 'low' && layers.length === 1;
            const bottomStroke = cube.order === 3 && axis === 'y' && cls === 'low'
              && group.targetAngle !== undefined && (Math.abs(Math.abs(group.targetAngle) - HALF_PI) < 1e-6
                || (layers.length === 2 || dir === -1) && Math.abs(Math.abs(group.targetAngle) - Math.PI) < 1e-6);
            const frontHalf = cube.order === 3 && axis === 'z' && cls === 'high'
              && group.targetAngle !== undefined && Math.abs(Math.abs(group.targetAngle) - Math.PI) < 1e-6;
            let grips = this.gripNames();
            const wideBackSeam = cube.order === 3 && axis === 'z' && cls === 'low' && layers.length === 2
              && backWideSeamGrip(grips, dir) && group.targetAngle !== undefined && (Math.abs(group.targetAngle - dir * HALF_PI) < 1e-6
                || Math.abs(group.targetAngle - dir * Math.PI) < 1e-6);
            const timedArc = wideBackSeam || frontHalf || pocketUpper || cube.order === 4 || (cube.order === 3 && singleUpper) || middleSlice || singleBack || bottomStroke
              ? group.targetAngle : undefined;
            // A pointer has no target angle yet. Stage the second finger while
            // the index drives the first quarter so crossing 90° stays continuous.
            if (!pinchDriver && !marked && !this.pendingHint?.explicit && singleUpper
              && timedArc !== undefined && Math.abs(timedArc + Math.PI) < 1e-6 && this.seatLeftForRelay(grips)) {
              grips = this.gripNames();
            }
            // Direct keyboard turns have a target arc but no preparation frame.
            // Use the same temporary working grip and restoration as formula playback.
            let prepared = marked ? undefined : this.takeHint(axis, cls, layers, dir);
            const timedHalf = timedArc !== undefined && Math.abs(Math.abs(timedArc) - Math.PI) < 1e-6;
            const middleBand = axis === 'x' && (cube.order === 3 && middleSlice || cube.order === 4 && sameLayers(layers, [1, 2]));
            if (middleBand && timedHalf && prepared && (prepared.quarters !== 2
              || prepared.homeStroke?.gesture.finger2 !== 'middle')) prepared = undefined;
            let timedStroke = (middleBand && timedHalf || wideBackSeam || frontHalf || bottomStroke || cube.order === 3 && singleUpper || singleBack && timedHalf && cube.order >= 2 && cube.order <= 4) && (middleBand || !this.leftHandedA) && !pinchDriver && !marked
              && !prepared && (timedHalf || timedArc !== undefined && Math.abs(Math.abs(timedArc) - HALF_PI) < 1e-6)
              ? planHomeStroke(cube.order, grips, axis, layers, dir, timedHalf ? 2 : 1) : undefined;
            if (timedStroke?.upperEntry) timedStroke = this.resolveUpperEntry(timedStroke, grips, dir);
            if (timedStroke) {
              const hand = timedStroke.gesture.hand, original = grips[hand];
              if (original && original !== timedStroke.grip) {
                const wristAngle = hands[hand].gripAngle;
                this.regrip(timedStroke.grip, hand, gripWristAngle(timedStroke.grip), 'stroke-seat');
                this.singleMarkSeat = { hand, original, wristAngle, style: timedStroke.gesture.style!, homeStroke: true, returning: false };
                grips = this.gripNames();
              }
            }
            const dragGrip = grips[dir > 0 ? 'R' : 'L'];
            const innerUpperRelay = cube.order === 4 && axis === 'y' && layers.length === 1 && layers[0] === 2
              && grips.R === 'home' && grips.L === 'home';
            const dragRelay = group.isDragging && (innerUpperRelay
              || pocketUpper && (dragGrip === 'up' || dragGrip === 'home' || dragGrip === 'down'));
            const hint = marked ? undefined : prepared
              ?? (timedStroke || dragRelay || timedHalf ? { quarters: timedHalf || dragRelay ? 2 : 1, homeStroke: timedStroke } : undefined);
            act.halfTurn = hint?.quarters === 2;
            act.upperEntry = hint?.homeStroke?.upperEntry;
            act.candidates = hint?.homeStroke?.candidates;
            act.bearing = marked ? { center: markedPlan.start, normal: markedPlan.normal,
              tangent: strokeTangent(axis, dir, markedPlan.start) } : hint?.homeStroke?.bearing;
            act.gesture = pinchDriver ?? (marked
              ? { kind: 'flick', hand: markedPlan.hand, finger: markedPlan.profile.finger, style: 'marked' }
              : gestureForLayers(axis, layers, dir, grips, hint, cube.order));
            if (!act.bearing && cube.order === 3 && !this.leftHandedA && axis === 'y' && cls === 'low'
              && act.gesture.kind === 'flick' && (act.gesture.style === 'backWideSeam' || act.gesture.style === 'lowerHook' && act.gesture.finger2 === 'pinky'))
              act.bearing = bottomBackCornerStroke(dir, 2, layers.length === 2).bearing;
            if (!act.bearing && cube.order === 3 && !this.leftHandedA && axis === 'z' && cls === 'low' && layers.length === 1
              && act.gesture.kind === 'flick' && act.gesture.style === 'lowerHook' && act.gesture.finger === 'ring')
              act.bearing = backOuterStroke(3, dir, act.gesture.finger2 ? 2 : 1).bearing;
            if (!act.bearing && act.gesture.kind === 'flick' && act.gesture.style === 'bottomCornerPad')
              act.bearing = bottomBackCornerStroke(dir, 1).bearing;
            act.bearing ??= frontQuarterBearing(cube.order, axis, layers, act.gesture, dir);
            const other = act.gesture.kind === 'flick' && act.gesture.hand === 'L' ? 'R' : 'L';
            const upperQuarters = marked ? markedPlan.request.quarters : hint?.quarters
              ?? (!group.isDragging && group.targetAngle ? Math.abs(group.targetAngle) / HALF_PI : 1);
            act.fixedSupport = this.upperSupportFor(axis, layers, upperQuarters,
              act.gesture.kind === 'flick' ? act.gesture.hand : undefined);
            if (!act.fixedSupport && !wristDriver && !this.leftHandedA && !marked && cls !== 'whole' && (cube.order === 3 && layers.length === 2 || cube.order === 4 && layers.length === 3
              || isBackWideRelay(cube.order, axis, layers, act.gesture) || isPocketLowerRelay(cube.order, axis, cls, act.gesture, grips[other])))
              this.placeWideSupport(axis, cls === 'high', act.gesture, hint?.homeStroke?.slideUpper, isBackWideRelay(cube.order, axis, layers, act.gesture));
            act.dir = dir;
            this.beginGesture(act.gesture, axis);
            const planned = this.restPlan;
            if (!group.isDragging && planned && layers.length === 1 && planned.turn.axis === axis
              && sameLayers(planned.turn.layers, layers) && planned.turn.quarters === upperQuarters
              && (planned.turn.dir === dir || upperQuarters === 2) && (axis === 'y' || axis === 'z' && cls === 'high')) {
              const landing = this.upperLanding(planned.turn, act.gesture, planned.next);
              if (landing) {
                const { side, target } = landing;
                act.landing = landing;
                act.landingHand = side;
                act.fixedSupport = undefined;
                this.startWristRegrip(hands[side], target, gripQuat(target), gripWristAngle(target), false);
                this.regripFlag = true;
              }
            }
            // Direct M half-turn input starts on a moving frame. Seat the lead pad as in preflight.
            if (timedStroke?.gesture.style === 'middleSlicePad' && timedStroke.gesture.finger2 === 'middle')
              hands[timedStroke.gesture.hand].reachT = 1;
          }
        }
        if (act.gesture) {
          if (cube.order === 4 && cls !== 'whole' && !(act.gesture.kind === 'flick' && isHomePushStyle(act.gesture.style))) {
            const seat = this.seatFour(axis, layers, act.dir, act.gesture);
            seat.angle = repAngle;
            // Pointer drags and directly queued turns lack a pre-turn interval.
            // Display the seated grip from the first moving frame.
            if (innerSlice) seat.progress = 1;
          }
          this.driveGesture(act.gesture, axis, repAngle);
        }
        act.scriptedQuarters = !group.isDragging && group.targetAngle !== undefined
          ? Math.abs(group.targetAngle) / HALF_PI : undefined;
        act.lastAngle = repAngle;
      } else if (this.active) {
        // 层已 drop(角度归零 & bake)→ 手势进入回位。
        this.endGesture(true);
        this.active = null;
        this.lastActivityAt = now;
        animating = true;
      }
    }

    const rest = this.restPlan, stroke = this.active, next = rest?.next;
    if (rest && !rest.sampled && cube?.order === 3 && stroke?.gesture?.kind === 'flick'
      && stroke.gesture.style === 'indexHook' && stroke.gesture.finger === 'index' && !stroke.gesture.finger2
      && stroke.axis === 'y' && sameLayers(stroke.layers, [2]) && rest.turn.axis === 'y' && sameLayers(rest.turn.layers, [2])
      && rest.turn.quarters === 1 && !rest.turn.pin && !rest.turn.push && !rest.turn.explicitPath
      && !rest.turn.annotation?.finger && !rest.turn.annotation?.contact
      && Math.abs(stroke.lastAngle) >= THREE.MathUtils.degToRad(HOME_U_RELEASE_DEGREES)
      && !this.cornerPinch && !this.leftHandedA && !this.singleMarkSeat) {
      const side = stroke.gesture.hand;
      const outer = side === 'R' ? 2 : 0;
      const wrist = next?.axis === 'x' && !next.push && !next.pin && !next.explicitPath
        && !next.annotation?.finger && !next.annotation?.contact && (next.quarters === 1 || next.quarters === 2);
      const laterFront = rest.turn.upperFrontRelay === 'unload';
      const leftFrontRelay = laterFront && side === 'L' && hands.R.grip.angleTo(HandsRig._qIdent) < .01
        && Math.abs(stroke.lastAngle) >= THREE.MathUtils.degToRad(LEFT_UPPER_STANDBY_DEGREES);
      const wristCarriesIndex = wrist && (next.layers.length === 1 && next.layers[0] !== 1
        || isWidePair(next) && next.layers.includes(outer));
      // Keep the calibrated front handoff on its own release key. Otherwise
      // an idle index can stay curled even when the next driver is on a different layer.
      // A marked front thumb may be waiting on its lesson grip before the
      // preview can resolve. The opposite index has already unloaded.
      const oppositeThumb = !rest.nextGesture && next?.axis === 'z' && sameLayers(next.layers, [2])
        && next.quarters === 1 && !next.pin && !next.push && !next.explicitPath && next.annotation?.finger === 'thumb'
        && next.entry?.hand === (side === 'L' ? 'R' : 'L');
      // The outgoing hook and the wide-front push use the same index.
      // Capture the unloaded curl before the native U track seats it on B.
      const receiver = rest.nextGesture;
      const wideFrontReuse = receiver?.kind === 'flick' && receiver.hand === side && receiver.style === 'topPush'
        && receiver.finger === 'index' && !receiver.finger2 && !next?.entry
        && plainQuarter(next, 'z', [1, 2], side === 'R' ? 1 : -1);
      const retainIndex = !laterFront && (!next || rest.continuesWithoutLookahead || oppositeThumb || wideFrontReuse || !!receiver
        && !this.needsReleasedDigit(next, side, 'index'));
      if (hands[side].grip.angleTo(HandsRig._qIdent) < .01 && (laterFront ? wrist && leftFrontRelay : wristCarriesIndex || retainIndex))
        rest.captureUpperIndex = side;
    }

    if (rest && next && stroke?.axis === 'y') this.prepareWideDuringUpper(rest.turn, next);
    // A column transition explicitly slides the receiving palm during U.
    // A parked index from an earlier turn must still travel with its wrist.
    const columnSeat = this.wideSupport, fixedWrist = stroke?.fixedSupport;
    if (fixedWrist && columnSeat?.pinchColumns && columnSeat.hand !== fixedWrist
      && (columnSeat.upperApproach === 'preparing' || columnSeat.unloadIntoUpper)
      && !this.released.some(f => f.hand === fixedWrist && f.untilFormulaEnd && !f.releasing)) {
      stroke.fixedSupport = undefined;
    }
    const previousBrace = this.upperThumbBrace;
    const awaitingRingPush = !this.active && this.arriving && !this.arriving.release && this.arriving.overlay.seat.lowerPush;
    if (this.active?.upperEntry || this.lowerPushThumbsSeated || (awaitingRingPush && previousBrace === 1))
      this.upperThumbBrace = 1;
    else if (!this.active && this.pendingHint && (this.oppositePush || this.pendingHint.homeStroke?.upperEntry) && now - this.pendingHint.at < 3000)
      this.upperThumbBrace = Math.min(1, previousBrace + dt / REACH_MS);
    else this.upperThumbBrace = Math.max(0, previousBrace - dt / RECOVER_MS);
    animating ||= previousBrace !== this.upperThumbBrace;

    // The finishing frame starts both finger decay and seat withdrawal.
    // Advancing the seat before observing the drop delays it by one frame.
    if (this.fourSeat) {
      const seat = this.fourSeat;
      const previous = seat.progress;
      const ringRelayReturn = seat.returning && this.usesFittedRingRelay(seat);
      seat.progress = THREE.MathUtils.clamp(previous + (seat.returning ? -dt : dt) / (ringRelayReturn ? RECOVER_MS : 160), 0, 1);
      if (!seat.progress && seat.returning) this.fourSeat = null;
      animating ||= seat.progress !== previous;
    }

    const transition = this.supportTransition;
    if (transition) {
      if (transition.motion.topPinch !== null && !transition.motion.finished)
        transition.motion.topPinch = Math.min(1, transition.motion.topPinch + dt / 320);
      const supportTurn = this.active?.axis === 'x' && this.active.cls === (transition.motion.plan.hand === 'L' ? 'high' : 'low');
      if (transition.motion.finished) {
        if (supportTurn) transition.releasing = true;
        if (transition.releasing) transition.motion.advance(dt);
        if (transition.motion.done) this.supportTransition = null;
      } else if (supportTurn) {
        const t = Math.min(1, Math.abs(this.active!.lastAngle) / transition.weldRadians);
        transition.motion.preparation = t * t * (3 - 2 * t);
      }
      animating = true;
    }

    const pair = this.pairedLayers;
    const wasTurning = pair?.state === 'turn';
    const handoff = !!(pair && cube && pair.advance(dt, cube));
    if (pair?.homeFrontSlice && cube) {
      for (const side of ['L', 'R'] as const) {
        const h = hands[side], drive = pair.handDrivers[side];
        if (pair.state === 'turn') h.flickAmount = cube.table.groups.z[drive.layer].angle;
        if (pair.state === 'return' && wasTurning) {
          h.flickAmount = drive.sign * HALF_PI;
          if (!handoff) {
            if (drive.face === 'S') h.reachTarget = 0;
            else h.flickDecay = 1;
          }
        } else if (pair.state === 'return' && h.flickAmount === 0) h.reachTarget = 0;
      }
    }

    if (this.wideSupport?.upperFingerReturn && this.active?.axis === 'x' && this.active.gesture?.kind === 'weld') {
      this.wideSupport.upperFingerReturn.followWristReturn(this.active.lastAngle);
    }
    // —— 回位 / 残留衰减 / 待机微动 ——
    this.idleClock += dt;
    // F 层单指/双指动作包含前置与回撤:对侧手也保持握持,不能叠待机呼吸。
    const fFingerMotion = ([hands.R, hands.L]).some(h => h.flickFinger !== null
      && (isMixedPush(h.flickStyle) || h.flickStyle === "topPush" || h.flickStyle === "downPush"))
      || (this.pendingHint?.axis === "z" && this.pendingHint.cls === "high" && now - this.pendingHint.at < 3000);
    // D 层准备、转动和收指期间，两手拇指不能被支撑手的待机呼吸带动。
    const dFingerMotion = (this.active?.axis === "y" && this.active.cls === "low")
      || ([hands.R, hands.L]).some(h => h.flickFinger !== null && h.flickAxis === "y" && h.flickLayer === "low")
      || (this.pendingHint?.axis === "y" && this.pendingHint.cls === "low" && now - this.pendingHint.at < 3000);
    // The resting hand still supports the cube while the other seats or
    // releases a half grip. Keep breathing offsets off both sets of pads.
    const halfRecovery = [hands.R, hands.L].some(h => h.recoverT < 1 && (h.halfSeatRelease
      || atHalfTurn(h.gripAngle) || atHalfTurn(h.gripAngle + h.recoverWristAngle)));
    const middleSliceMotion = isMiddleSliceStroke(hands.L.flickStyle);
    const backRelay = [hands.L, hands.R].some(h => h.flickAxis === 'z' && h.flickStyle === 'lowerHook' && h.flickFinger2 === 'pinky');
    const keepalive = allowIdleMotion && !completingMark && !this.released.length && !backRelay && !middleSliceMotion && !this.markedMotion && !fFingerMotion && !dFingerMotion && now - this.lastActivityAt < IDLE_KEEPALIVE_MS;
    // On a whole half turn the hands finish on opposite sides. Return
    // one quarter at a time, alternating support before their paths cross.
    const seats = this.wholeRegrip ? this.wholeReturnSeats(hands.R) : 1;
    const staggeredYaw = this.wholeRegrip && this.homeYawQuarter(hands.R);
    const rightAtSeat = hands.R.recoverT >= YAW_HANDOFF;
    const stop = staggeredYaw ? (rightAtSeat ? 1 : YAW_HANDOFF)
      : Math.min(seats, Math.floor(hands.L.recoverT * seats + 1e-8) + 1) / seats;
    const returningHand = staggeredYaw
      ? (rightAtSeat && hands.L.recoverT < 1 ? 'L' : 'R')
      : (hands.R.recoverT < stop ? 'R' : 'L');
    // Hold the visible support pose through the opposite middle finger's
    // temporary regrip, single U stroke and withdrawal.
    const upperMiddleDriver = this.markedMotion?.plan.profile.singleUpper ? this.markedMotion.plan.hand
      : this.singleMarkSeat?.style === 'marked' && !this.singleMarkSeat.wideMiddle ? this.singleMarkSeat.hand : this.upperMiddleRestoreHand;
    if (this.upperIndexReturn) {
      this.upperIndexReturn.remaining -= dt / RECOVER_MS;
      if (this.upperIndexReturn.remaining <= 0) this.upperIndexReturn = undefined;
      animating = true;
    }
    // A retained digit can still be posed after the native support and its
    // collision checks. Resolve the displayed skin against that accepted pose.
    const heldIndexSurfaces: Partial<Record<HandSide, { refresh?: (sliceWeight?: number) => void }>> = {};
    const frontSlice = pair?.pair.family === 'FS' && !pair.homeFrontSlice;
    const nextTurn = this.arriving?.next ?? this.following?.next;
    const preparingHomeF = cube?.order === 3 && nextTurn && plainQuarter(nextTurn, 'z', [2], nextTurn.dir)
      && hands[nextTurn.dir === 1 ? 'R' : 'L'].grip.angleTo(HandsRig._qIdent) < .01;
    const preparingSlice = cube?.order === 3 && nextTurn?.axis === 'z' && nextTurn.quarters === 1 && sameLayers(nextTurn.layers, [1]);
    const turningSlice = cube?.order === 3 && this.active?.axis === 'z' && this.active.cls === 'mid' && !this.active.halfTurn;
    if (frontSlice) { heldIndexSurfaces.L = {}; heldIndexSurfaces.R = {}; }
    for (const rest of this.released) {
      if ((preparingSlice || turningSlice) && rest.finger === 'index') rest.sliceIndexSkin ??= 'support';
      if (rest.sliceIndexSkin || rest.holdHomeFrontExit || rest.waitingForFront || rest.upperIndexPhase === 'parked') heldIndexSurfaces[rest.hand] ??= {};
    }
    const finishBeforeReach = this.arriving?.overlay.wideHandoff || this.following?.wideHandoff
      || this.arriving?.overlay.seat.upperCorner || this.following?.overlay?.seat.upperCorner || preparingSlice || preparingHomeF;
    const wideSkin: WidePreparationSkin | undefined = finishBeforeReach ? {} : undefined;
    const finishSurfaces: (() => void)[] | undefined = this.following || this.arriving ? [] : undefined;
    // The D2 brace uses the driver's reach and release clocks in this frame.
    const driverFirst = cube?.order === 3 && !this.leftHandedA && hasBottomBackRelay(hands.L);
    // A long formula playback frame must still show the intermediate hand
    // poses. Direct manipulation and the preparation preview use elapsed time.
    const returnDt = this.libraryRelay && !this.posePreview && cube?.order === 3 ? Math.min(dt, 32) : dt;
    for (const side of driverFirst ? ['L', 'R'] as const : ['R', 'L'] as const) {
      const h = hands[side];
      if (h.recoverT < 1 && (!this.wholeRegrip || side === returningHand)) {
        // Returning a hand around the cube sweeps a longer arc than a wrist regrip.
        const angle = h.recoverQuat.angleTo(HandsRig._qIdent);
        const duration = staggeredYaw ? (side === 'R' ? 900 : 400) : this.wholeRegrip ? Math.max(RECOVER_MS, angle * 390)
          : this.isHalfBranchSwitch(h) ? 400 : RECOVER_MS;
        if (this.active?.landingHand === side) {
          const quarters = this.restPlan?.turn.quarters ?? 1;
          const progress = Math.min(1, Math.abs(this.active.lastAngle) / (quarters * HALF_PI));
          // A bottom or front corner sweeps past the resting pad at the start
          // of a double flick. Clear the edge early, then settle into the grip.
          const fromHalf = this.active.landing?.original === 'halfDown' || this.active.landing?.original === 'half';
          const towardWrist = (this.active.dir > 0) === (side === 'R');
          const clearsCorner = this.active.axis === 'y' && (this.active.cls === 'low' && (quarters === 2 || fromHalf)
            || this.active.cls === 'high' && fromHalf && towardWrist)
            || this.active.axis === 'z' && quarters === 2;
          h.recoverT = clearsCorner ? 1 - (1 - progress) ** 3 : progress;
        } else {
          h.recoverT = this.wideSupport?.regripLanding && !this.wideSupport.returning
            ? this.wideSupport.progress : Math.min(this.wholeRegrip ? stop : 1, h.recoverT + returnDt / duration);
        }
        if (h.recoverT === 1) h.halfSeatRelease = undefined;
        animating = true;
      }
      const withdrawingFront = h.flickStyle === 'topPush' && h.flickAxis === 'z' && h.flickLayer === 'high'
        && Math.abs(h.flickAmount) >= TOP_PUSH.retreatSplit;
      const middleHalfReturn = h.flickStyle === 'middleSlicePad' && h.flickFinger2 === 'middle';
      const returnMs = middleHalfReturn ? 330
        : (isSliceNail(h.flickStyle) || h.flickStyle === 'backThumbPad') && cube?.order === 3 ? 460 : RECOVER_MS;
      const reachElapsed = withdrawingFront ? Math.max(0, returnDt - h.flickDecay * RECOVER_MS) : returnDt;
      if (h.flickDecay > 0) {
        const parking = h.flickStyle === 'topPush' && this.released.some(r => r.hand === side && !r.releasing
          && (h.flickAxis === 'y' && r.upperIndexPhase === 'unloading'
            || h.flickAxis === 'z' && (r.parkedFrontIndex && r.awaitingClearance
              || r.wideStroke && r.upperIndexPhase === 'unloading' && h.flickDecay > UPPER_INDEX_PARK_DECAY)));
        const pocket = cube?.order === 2 && !h.flickFinger2 && h.flickLayer === 'low' && h.grip.angleTo(HandsRig._qIdent) < .01
          ? pocketWithdrawal[side] : undefined;
        const clock = pocket && (h.flickStyle === 'backHook' && h.flickAxis === 'z' && h.flickFinger === 'index' ? pocket.back
          : h.flickStyle === 'hook' && h.flickAxis === 'y' && h.flickFinger === 'ring' ? pocket.bottom : undefined);
        const decay = clock ? clock(h.flickDecay, returnDt) : h.flickDecay - returnDt / returnMs;
        h.flickDecay = Math.max(parking ? UPPER_INDEX_PARK_DECAY : 0, decay);
        if (h.flickDecay === 0) {
          h.sliceWristNext = undefined;
          if ((h.flickStyle === 'downPush' && !h.flickFinger2 && h.reachTarget) || h.flickStyle === 'equatorNail' || h.flickStyle === 'backWideSeam' || h.flickStyle === 'bottomCornerPad' || h.flickStyle === 'frontIndexNail' || h.flickStyle === 'frontThumbPad' || h.flickStyle === 'homeThumbLift' || h.flickStyle === 'backThumbPad' || h.flickStyle === 'upperRingRelay' || isHomePushStyle(h.flickStyle) || h.flickStyle === 'lowerHook' || isMiddleSliceStroke(h.flickStyle) || isMixedPush(h.flickStyle)) {
            h.reachT = h.reachTarget = 0;
            h.flickAmount = 0;
          } else if (h.flickStyle === "topPush" || h.reachT > 0) {
            // 带前置伸指的样式(topPush/upPush/D2' 小指):完全收回(下方
            // reachT=0 清理)才清字段,退场走完才收指(串行)。topPush 的
            // flickAmount 不清(收指段姿态靠它判定终点:release 走满/缩回
            // 按压位);其余 reach 样式 decay 已沿弧退到起手位,清零防
            // decayK 回 1 时姿态弹回。
            if (h.flickStyle !== "topPush") h.flickAmount = 0;
            h.reachTarget = 0;
          } else {
            h.flickFinger = null; h.flickFinger2 = null; h.flickAxis = null; h.flickLayer = null; h.flickStyle = null;
          }
        }
        animating = true;
      }
      // 前置伸指/收指(时间驱动);完全收回后才清 flick 状态。
      if (h.reachT !== h.reachTarget && !(side === 'R' && this.upperCornerPhase === 'half-turn')) {
        const reaching = h.reachTarget > h.reachT;
        // When the next seat and the held digit share this chain, advance
        // both clocks together so the target cannot jump ahead of the return.
        const sharedReturn = reaching && this.released.some(rest => rest.releasing && rest.hand === side
          && (rest.finger === h.flickFinger || rest.finger === h.flickFinger2));
        const elapsed = reaching ? (sharedReturn ? returnDt : dt) : -reachElapsed;
        const frontApproach = !this.active && h.flickStyle === "topPush" && h.flickAxis === "z" && h.flickLayer !== "mid";
        const upperDoubleReturn = !reaching && h.flickStyle === 'topPush' && h.flickAxis === 'y' && Math.abs(h.flickAmount) > HALF_PI;
        // Give the index time to approach the side face before the front layer starts.
        const sideApproach = h.flickStyle === 'frontIndexNail' && h.strokeDirection === (side === 'L' ? 1 : -1);
        // The S index withdraws around the top edge before it can settle.
        const sliceReturn = !reaching && h.flickStyle === 'topPush' && h.flickAxis === 'z' && h.flickLayer === 'mid'
          && (cube?.order === 4 || cube?.order === 3 && !h.flickFinger2) && Math.abs(h.flickAmount) >= HALF_PI - .001;
        let progress = h.reachT + elapsed / (sideApproach || sliceReturn ? 380 : REACH_MS);
        const upperApproach = reaching && !!h.upperIndexRoll;
        if (upperApproach || (frontApproach && !withdrawingFront))
          progress = advanceIndexApproach(h.reachT, elapsed, upperApproach);
        if (upperDoubleReturn) progress = advanceFrontIndexReach(h.reachT, elapsed);
        h.reachT = reaching ? Math.min(h.reachTarget, progress) : Math.max(h.reachTarget, progress);
        animating = true;
      }
      if (h.flickFinger && h.flickStyle && h.reachTarget === 0 && h.reachT === 0 && h.flickDecay === 0 && this.active?.gesture?.kind !== "flick") {
        h.flickFinger = null; h.flickFinger2 = null; h.flickAxis = null; h.flickLayer = null; h.flickStyle = null;
        h.flickAmount = 0;
      }
      // FTN @pin 钉指就位/收指(时间驱动,同 reachT 节拍);收回后清指名。
      if (h.pinReachT !== h.pinReachTarget) {
        const step = dt / REACH_MS;
        h.pinReachT = h.pinReachTarget > h.pinReachT
          ? Math.min(h.pinReachTarget, h.pinReachT + step)
          : Math.max(h.pinReachTarget, h.pinReachT - step);
        animating = true;
      }
      if (h.pinFinger && h.pinReachTarget === 0 && h.pinReachT === 0) h.pinFinger = null;
      // Keep finger clearance inherited from the preceding turn while only the thumb moves.
      const clearanceStep = hands.R.flickStyle === 'backThumbPad' || hands.L.flickStyle === 'backThumbPad' ? 0 : dt / RECOVER_MS;
      if (h.indexEvadeTarget > h.indexEvade) {
        h.indexEvade = h.indexEvadeTarget;
        animating = true;
      } else if (h.indexEvade > h.indexEvadeTarget) {
        h.indexEvade = Math.max(h.indexEvadeTarget, h.indexEvade - clearanceStep);
        animating = true;
      }
      // D 族静止手「无名指 + 拇指」单指避让:同上时序。
      if (h.lowEvadeTarget > h.lowEvade) {
        h.lowEvade = h.lowEvadeTarget;
        animating = true;
      } else if (h.lowEvade > h.lowEvadeTarget) {
        h.lowEvade = Math.max(h.lowEvadeTarget, h.lowEvade - clearanceStep);
        animating = true;
      }
      // E 族双手「拇指 + 中指(+ 弹指无名指)」单指避让:同上时序。
      if (h.midEvadeTarget > h.midEvade) {
        h.midEvade = h.midEvadeTarget;
        animating = true;
      } else if (h.midEvade > h.midEvadeTarget) {
        h.midEvade = Math.max(h.midEvadeTarget, h.midEvade - clearanceStep);
        animating = true;
      }
      // B 族静止手「食指 + 中指」单指避让:同上时序。
      if (h.bEvadeTarget > h.bEvade) {
        h.bEvade = h.bEvadeTarget;
        animating = true;
      } else if (h.bEvade > h.bEvadeTarget) {
        h.bEvade = Math.max(h.bEvadeTarget, h.bEvade - clearanceStep);
        animating = true;
      }
      // S 族 up/down 握「拇指 + 中指」单指避让(按握姿选指):同上时序。
      if (h.sEvadeTarget > h.sEvade) {
        h.sEvade = h.sEvadeTarget;
        animating = true;
      } else if (h.sEvade > h.sEvadeTarget) {
        h.sEvade = Math.max(h.sEvadeTarget, h.sEvade - clearanceStep);
        animating = true;
      }
      // F 族遗留分支单指避让(按握姿选指):同上时序。
      if (h.fEvadeTarget > h.fEvade) {
        h.fEvade = h.fEvadeTarget;
        animating = true;
      } else if (h.fEvade > h.fEvadeTarget) {
        h.fEvade = Math.max(h.fEvadeTarget, h.fEvade - clearanceStep);
        animating = true;
      }
      // Keep the displayed landing pose, even if the preceding wrist turn
      // still has a settling clock. Rebuilding it here moves the finger roots.
      const holdsUpper = this.fixedUpperSupport === side
        || upperMiddleDriver && upperMiddleDriver !== side && h.recoverT >= 1 && !h.flickDecay && !h.reachT && !h.weldAxis;
      if (!holdsUpper) this.applyHand(side, keepalive && !halfRecovery, dt, finishSurfaces, false, heldIndexSurfaces[side], wideSkin);

    }
    // Record the native withdrawal before the next step's preparation can
    // replace these joints. Otherwise its reach gets replayed a second time.
    for (const rest of this.released) {
      const h = hands[rest.hand];
      if (rest.holdSliceExit && h.sliceSideExit && h.flickStyle === 'topPush' && h.reachTarget === 0 && h.reachT > 0)
        rest.recordSliceReturn(1 - h.reachT);
    }
    if (this.backNailSeat && !this.singleMarkSeat && hands[this.backNailSeat.hand].recoverT >= 1) this.backNailSeat = undefined;
    if (this.upperMiddleRestoreHand && hands[this.upperMiddleRestoreHand].recoverT >= 1) this.upperMiddleRestoreHand = undefined;
    if (finishSurfaces) {
      // Wide grips finish seating individual support pads and clearing the
      // moving strip on both hands. Use those displayed surfaces for the reach.
      if (!finishBeforeReach) this.advanceFollowing(dt);
      for (const finish of finishSurfaces) finish();
      if (finishBeforeReach) this.advanceFollowing(dt, wideSkin);
      animating ||= !!this.arriving?.release;
    }
    const column = this.wideSupport;
    const indexPose = column?.frontIndexPose;
    if (column && indexPose) {
      fingerJoints(hands.R.model, 'index').forEach((joint, i) => joint.quaternion.slerp(indexPose[i], column.weight));
      // The pad lowers onto U8 as the thumb unloads, then the native F
      // stroke takes over the bend. Both endpoints retain their authored pose.
      const angle = this.active?.axis === 'z' ? Math.abs(this.active.lastAngle) : 0;
      const load = 1 - THREE.MathUtils.smoothstep(angle, 0, .08);
      hands.R.model.fingers.index.mid.rotateY(-.041 * 4 * column.weight * (1 - column.weight) * load);
      if (column.returning) this.layerContact(hands.R.model)?.clearSurface(
        { axis: 'z', layers: [2], angle: this.active?.axis === 'z' ? this.active.lastAngle : 0 }, 3, 'index', true, true);
      hands.R.model.group.updateWorldMatrix(true, true);
    }
    const plan = this.restPlan, active = this.active;
    if (active && cube) this.shadowSlabs.set({ axis: active.axis, layers: active.layers, angle: active.lastAngle }, cube.order);
    else { this.shadowSlabs.sin = 0; this.shadowSlabs.cos = 1; }
    if (plan && !plan.sampled && !plan.leadSampled && cube?.order === 3 && active?.gesture?.kind === 'flick'
      && active.gesture.finger2 && plan.turn.quarters === 2 && Math.abs(active.lastAngle) >= HALF_PI
      && active.axis === plan.turn.axis && sameLayers(active.layers, plan.turn.layers)) {
      this.takeReleasedPose(active.gesture, true, true);
    }
    if (plan?.captureUpperIndex) {
      const side = plan.captureUpperIndex;
      const held = new ReleasedFinger(side, 'index', hands[side].model, false, 'formulaEnd');
      held.outgoingStroke = plan.turn;
      held.waitingForFront = plan.turn.upperFrontRelay === 'unload';
      held.heldAcrossOppositeGrip = !!plan.turn.landingGrips?.length && plan.turn.landingGrips.every(mark => mark.side !== side);
      this.released.push(held);
      plan.captureUpperIndex = undefined;
      plan.sampled = true;
    }
    if (plan && !plan.sampled && cube?.order === 3 && active?.gesture?.kind === 'flick'
      && active.axis === plan.turn.axis && sameLayers(active.layers, plan.turn.layers) && active.layers.length === 1
      && !plan.turn.pin && !plan.turn.push && !plan.turn.explicitPath
      && hands.L.grip.angleTo(HandsRig._qIdent) < .01 && hands.R.grip.angleTo(HandsRig._qIdent) < .01) {
      const angle = Math.abs(THREE.MathUtils.radToDeg(active.lastAngle));
      // These exits are calibrated in the home grip. Other supports can enter
      // the web during recovery, so leave their native withdrawal in control.
      const outerRelay = active.axis === 'y' && active.cls !== 'mid' && plan.turn.quarters === 2
        && !plan.turn.annotation?.finger && !plan.turn.annotation?.contact
        && active.gesture.finger2 && (active.gesture.style === 'downPush' || active.gesture.style === 'lowerHook');
      // Underlined M unloads at 42°. Allow time for the nail to clear D7 and
      // the stationary pinky before retaining the ring finger's withdrawal.
      const ringNail = active.axis === 'x' && active.cls === 'mid' && plan.turn.quarters === 1 && plan.turn.dir === -1
        && !plan.turn.annotation?.finger && plan.turn.annotation?.contact === 'nail'
        && active.gesture.hand === 'L' && active.gesture.finger === 'ring';
      // The single bottom flick has already unloaded by the time the next
      // corner passes the proximal segment. Keep the bend once the pad clears.
      const model = hands[active.gesture.hand].model;
      const bottomRingClear = active.gesture.style === 'bottomCornerPad' && angle >= 76
        && ReleasedFinger.relaxed(model, 'ring')
        && !(supportFaces(model, 'ring', this.matrixWorld.clone().invert(), plan.turn, 3, active.lastAngle) >> 6);
      if ((outerRelay && angle >= 168) || (ringNail && angle >= 78) || bottomRingClear) this.takeReleasedPose(active.gesture, true);
    }
    if (pair && cube) {
      pair.apply(cube, hands);
      if (handoff) {
        // Capture the actual unloaded joints before the pair starts walking home.
        // Ordinary preflight now owns reuse, support and moving-layer clearance.
        for (const side of ['L', 'R'] as const) {
          const model = hands[side].model;
          const driver = pair.drivingFinger(side);
          const sliceExit = pair.homeFrontSlice && pair.handDrivers[side].face === 'S';
          const releasedDriver = new ReleasedFinger(side, driver, model, false, sliceExit ? 'pairedSliceExit' : 'paired');
          if (pair.pair.family === 'FS' && driver === 'index') releasedDriver.sliceIndexSkin = 'driver';
          this.released.push(releasedDriver);
          if (sliceExit) {
            // Record the ordinary slice withdrawal underneath its retained index.
            hands[side].reachTarget = 0;
          } else if (pair.homeFrontSlice) {
            const hand = hands[side];
            hand.reachT = hand.reachTarget = hand.flickAmount = hand.flickDecay = 0;
            hand.flickFinger = hand.flickFinger2 = hand.flickStyle = hand.flickAxis = hand.flickLayer = null;
          }
        }
        this.stationaryRest = false;
      }
      if (pair.state === 'return' && (!pair.weight || handoff && pair.homeFrontSlice)) this.pairedLayers = undefined;
      animating = true;
    }
    if (this.released.length) {
      const stationary = !animating && !active && !plan && !this.arriving && !this.following
        && !this.markedMotion && !this.supportTransition && !this.wideSupport && !this.singleMarkSeat && !this.fourSeat
        && !this.released.some(r => r.releasing || r.awaitingClearance);
      if (stationary && this.stationaryRest) {
        for (const rest of this.released) rest.restore();
      } else {
        this.advanceReleased(dt);
        animating = true;
      }
      this.stationaryRest = stationary;
    }
    // The S index has reached its next support. Its old walk back to the
    // rear grip no longer owns a joint and must not block the thumb.
    const thumb = this.arriving?.overlay;
    if (!active && thumb?.thumbBrace && thumb.current.axis === 'z') {
      const h = hands[thumb.seat.hand];
      if (h.flickStyle === 'topPush' && h.flickLayer === 'mid' && !h.flickDecay && !h.reachTarget
        && h.reachT > 0 && this.thumbAndBraceSeated()) h.reachT = 0;
    }
    for (const side of ['L', 'R'] as const) {
      const heldIndex = this.released.some(rest => rest.hand === side
        && (rest.sliceIndexSkin || rest.holdHomeFrontExit || rest.upperIndexPhase === 'parked'));
      heldIndexSurfaces[side]?.refresh?.(frontSlice ? pair?.weight : heldIndex ? 1 : undefined);
    }
    wideSkin?.afterRelease?.();
    // The retained index surface is already present on the fixed hand.
    // Blending it again on a frozen mesh progressively creases the web.
    for (const rest of this.released) if (rest.hand !== this.fixedUpperSupport) rest.showFrontSurface();
    // Late collision relief and release can still move hinges after the
    // pose corrective. Refit only their bones, retaining solved skin offsets.
    hands.L.model.refreshFingerBones?.();
    hands.R.model.refreshFingerBones?.();
    if (this.skelMatMap.L.line.visible) for (const hand of Object.values(hands)) hand.model.updatePalmLinks?.();
    // onepiece 全身傀儡:两手姿态(applyHand 含 poseCorrective)全部落定后,
    // 手骨逐骨解析同步 —— 傀儡手区表面与活手表面逐点重合(见 smplxBody)。
    if (this.body && this.body.visible) this.body.syncHands(dt);
    if (this.regripFlag && (hands.R.recoverT >= 1 && hands.L.recoverT >= 1 || this.canOverlapColumnLanding(hands))) {
      this.regripFlag = false;
      this.wholeRegrip = false;
    }
    const seat = this.singleMarkSeat;
    // The unloaded index can brace the back after U snaps. A middle pad
    // on the same fixed face can supply that contact independently.
    if (seat?.returning && seat.bottomBrace && !this.active && !this.isRegripping) {
      const model = hands[seat.hand].model, next = seat.bottomBrace;
      const inverse = this.matrixWorld.clone().invert();
      const free = (name: FingerName) => !this.released.some(r => r.hand === seat.hand && r.finger === name);
      const pads = supportFaces(model, 'index', inverse, next, 3, 0)
        | (free('middle') ? supportFaces(model, 'middle', inverse, next, 3, 0) : 0);
      if (free('thumb') && (opposedThumbFaces(model, inverse, next, 0) & pads)
        && clearsTurnSweep(model, 'index', next, inverse)) this.singleMarkSeat = null;
    }
    const returningUpperWide = this.wideSupport?.returning && (seat?.wideMiddle || this.wideSupport.upperRelay);
    if (seat?.returning && this.singleMarkSeat === seat && !returningUpperWide && !this.active && !this.markedMotion && !this.fourSeat && !hands[seat.hand].flickDecay && !hands[seat.hand].reachT) {
      this.regrip(seat.original, seat.hand, seat.wristAngle, 'stroke-return');
      animating = true;
    }
    // Wait for both digits to leave the top before rotating the palm back.
    if (this.leftRelaySeat?.returning && !this.active && !hands.L.flickDecay && !hands.L.reachT) {
      this.regrip(this.leftRelaySeat.original, 'L', this.leftRelaySeat.wristAngle, this.cube?.order === 3 ? 'stroke-return' : undefined);
      animating = true;
    }
    // The lesson's own finger return and any native wrist seat finish first.
    const lesson = this.lessonSeat;
    if (lesson?.returning && !this.active && !this.isRegripping && !this.waitsForRetreat()
      && !this.markedMotion && !hands.L.flickDecay && !hands.R.flickDecay) {
      const previous = lesson.restore.pop();
      if (previous && (lesson.restore.length || !this.canKeepFrontThumbGrip(previous.side)))
        this.regrip(previous.grip, previous.side, previous.angle);
      else this.lessonSeat = undefined;
      animating = true;
    }
    if (keepalive) animating = true;
    this.emitDiagnostic('frame');
    this.markedMotion?.didDisplay();
    return animating;
  }

  // ================= 手势生命周期 =================

  private seatFlick(g: Extract<HandGesture, { kind: 'flick' }>, axis: Axis, layers: number[], dir: 1 | -1, single: boolean) {
    const h = this.hands![g.hand];
    h.strokeLayers = layers;
    h.strokeDirection = dir;
    h.upperIndexRoll = single && isUpperIndexRoll(this.cube!.order, axis, layers, g, false)
        ? h.reachT > 0 && h.upperIndexRoll === 'carried' ? 'carried' : 'direct'
        : false;
    h.flickFinger = g.finger;
    h.flickFinger2 = g.finger2 ?? null;
    h.flickAxis = axis;
    h.flickLayer = classifyLayers(layers, this.cube!.order);
    h.flickStyle = g.style ?? null;
    h.flickAmount = 0;
    h.flickDecay = 0;
    h.reachTarget = 1;
  }

  private heldFrontHand?: HandSide;

  // The press poses all four metacarpals and fits their shared skin together.
  // Holding just the index while the palm returns pinches the web at its root.
  private holdFinalFront({ hand, finalFront }: FinalFrontPress) {
    this.seatFlick({ kind: 'flick', hand, finger: 'index', style: 'topPush' }, 'z', finalFront.layers, finalFront.dir, true);
    const h = this.hands![hand];
    h.reachT = 1;
    h.flickAmount = finalFront.dir * HALF_PI;
    this.heldFrontHand = hand;
  }

  // Only a new command (including a backwards step) starts the usual
  // withdrawal. A seek instead replaces the entire pose in setGrips.
  private releaseFinalFront() {
    if (!this.heldFrontHand || !this.hands) return;
    this.hands[this.heldFrontHand].flickDecay = 1;
    this.heldFrontHand = undefined;
  }

  private beginGesture(g: HandGesture, axis: Axis): void {
    this.releaseFinalFront();
    // Direct drags can bypass preflight. The actual driver owns its joints
    // from the first driven frame, even when it interrupts a paused formula.
    if (g.kind === 'flick') {
      for (let i = this.released.length - 1; i >= 0; i--) {
        const r = this.released[i];
        if (r.hand !== g.hand || r.finger !== g.finger && r.finger !== g.finger2) continue;
        const handoff = r.relayHandoff;
        if (!r.releasing && r.finger === g.finger2 && handoff?.axis === axis && this.active?.halfTurn
          && sameLayers(this.active.layers, handoff.layers)) continue;
        this.released.splice(i, 1);
      }
    }
    const ahead = this.following;
    const active = this.active;
    if (this.upperCornerPhase === 'half-turn') {
      if (axis === 'x' && active?.dir === 1 && sameLayers(active.layers, [2]) && g.kind === 'weld'
        && g.hands.includes('R') && !this.cube?.table.groups.x[2].isDragging)
        this.setUpperCornerReach(this.hands!.R);
      else this.releaseUpperCorner();
    }
    if (active) active.frontHandoff = false;
    if (active && this.cube?.order === 3 && g.kind === 'flick' && g.finger === 'index' && !g.finger2) {
      if (axis === 'y' && g.style === 'indexHook' && ahead && !active.halfTurn && sameLayers(active.layers, [2])
        && ahead.current.dir === active.dir && !ahead.current.push && !ahead.current.annotation?.finger && !ahead.current.annotation?.contact
        && ahead.next.axis === 'z' && sameLayers(ahead.next.layers, [2]) && ahead.next.quarters === 1
        && ahead.next.dir === -active.dir && !ahead.next.push && !ahead.next.annotation?.finger && !ahead.next.annotation?.contact) {
        const grips = this.gripNames();
        active.frontHandoff = grips.L === 'home' && grips.R === 'home';
      } else if (axis === 'z' && g.style === 'topPush') {
        active.frontHandoff = !!this.arriving?.frontHandoff && !this.arriving.release;
      }
    }
    // U2 / U2′ use the index–middle relay rather than a quarter-turn entry.
    // Establish the same thumb support when the opposite ring will push next.
    const relayToRing = ahead && axis === 'y' && this.active?.halfTurn && sameLayers(this.active.layers, [2])
      && g.kind === 'flick' && g.style === 'downPush' && g.finger2 === 'middle'
      && ahead.next.axis === 'y' && sameLayers(ahead.next.layers, [0]) && ahead.next.quarters === 1
      && ahead.next.push && ahead.next.dir === this.active.dir && !ahead.next.annotation?.finger && !ahead.next.annotation?.contact
      && !this.singleMarkSeat && !this.leftRelaySeat && this.gripNames().L === 'home' && this.gripNames().R === 'home';
    this.lowerPushThumbsSeated = this.cube?.order === 3 && (!!this.oppositePush || !!relayToRing
      || (this.upperThumbBrace === 1 && g.kind === 'flick' && g.style === 'lowerPush'));
    if (g.kind !== 'flick' || !isHomePushStyle(g.style)) this.pocketPushTarget = 0;
    if (g.kind === 'flick' && g.style === 'marked') return;
    const hands = this.hands;
    if (!hands) return;
    if (g.kind === "weld") {
      if (this.upperCornerPhase === 'preparing' && axis === 'x' && g.hands.includes(this.upperCornerHand)) this.upperCornerPhase = 'turning';
      for (const s of g.hands) {
        const h = hands[s];
        h.halfThumbReturn = 0;
        h.halfSeatRelease = undefined;
        h.weldAxis = null; // driveGesture 里设,先清残留
        h.weldAngle = 0;
        h.weldRawAngle = 0;
        h.weldWhole = false;
        h.recoverT = 1; // weld 直接接管,丢弃未完的回位
      }
    } else {
      const h = hands[g.hand];
      if (this.arriving?.carryIndex && !this.arriving.release && this.arriving.overlay.seat.hand === g.hand
        && g.style === 'lowerPush' && h.flickStyle === 'indexHook' && h.flickDecay > 0) {
        this.upperIndexReturn = { hand: g.hand, degrees: THREE.MathUtils.radToDeg(Math.abs(h.flickAmount)), remaining: h.flickDecay };
        h.reachT = 1;
      }
      h.sliceSideExit = false;
      const next = this.restPlan?.next, grips = this.gripNames();
      h.sliceWristNext = this.cube?.order === 3 && g.style === 'sliceNail' && axis === 'z' && this.active?.cls === 'mid'
        && g.finger === 'index' && !g.finger2 && next && !next.entry && !this.lessonSeat?.restore.length
        && grips.L === 'home' && grips.R === 'home'
        && (plainQuarter(next, 'x', [0], next.dir) || plainQuarter(next, 'x', [2], next.dir)) ? next : undefined;
      h.strokeLayers = this.active?.layers ?? [];
      h.strokeDirection = this.active?.dir ?? 0;
      h.upperIndexRoll = isUpperIndexRoll(this.cube?.order, axis, h.strokeLayers, g, this.active?.halfTurn)
        ? h.reachT > 0 && h.upperIndexRoll === 'carried' ? 'carried' : 'direct'
        : false;
      h.flickFinger = g.finger;
      h.flickFinger2 = g.finger2 ?? null;
      h.flickAxis = axis;
      h.flickLayer = this.active?.cls ?? null;
      h.flickStyle = g.style ?? null;
      h.flickAmount = 0;
      h.flickDecay = 0;
      // 前置伸指样式(topPush/upPush/D2' 小指):播放路径 prepareTwist 已前置
      // (reachT 到 1);拖拽/键盘没有前置窗口,这里补触发,伸指与层角并发。
      // reachT 不清零 —— 已到位的连发(F 接 F)指尖全程停在贴纸上。
      if (g.style === 'bottomCornerPad' && h.reachTarget === 0 && h.recoverT >= 1) {
        // Keyboard turns and drags can start on a moving frame with no preflight.
        h.reachT = 1;
      }
      if (this.needsReach(g, axis, h.strokeLayers)) h.reachTarget = 1;
    }
  }

  /** A down-grip hand keeps all five contacts while the opposite ring turns the bottom layer. */
  private bottomQuarterSupport(): HandSide | undefined {
    const turn = this.active, driver = turn?.gesture;
    if (!this.hands || this.cube?.order !== 3 || turn?.axis !== 'y' || !sameLayers(turn.layers, [0])
      || driver?.kind !== 'flick' || (driver.style !== 'bottomCornerPad' && driver.style !== 'lowerRingNail')) return;
    const support = driver.hand === 'L' ? 'R' : 'L';
    if (this.hands[support].grip.angleTo(GRIP_Q_DOWN) < .01) return support;
  }

  private driveGesture(g: HandGesture, axis: Axis, angle: number): void {
    if (g.kind === 'flick' && g.style === 'marked') { this.markedMotion?.turn(angle); return; }
    const hands = this.hands;
    if (!hands) return;
    const plan = this.restPlan;
    if (this.cube?.order === 3 && axis === 'z' && this.active?.cls === 'mid' && plan?.next && plan.nextGesture
      && plan.turn.quarters === 1 && g.kind === 'flick' && g.style === 'topPush' && g.finger === 'index'
      && !g.finger2 && Math.abs(angle) <= THREE.MathUtils.degToRad(SLICE_PRESS_END_DEGREES)
      && !this.needsReleasedDigit(plan.next, g.hand, g.finger)) hands[g.hand].sliceSideExit = true;
    if (g.kind === "weld") {
      const whole = this.active?.cls === "whole";
      const rotation = whole && plan?.turn.axis === axis && plan.turn.layers.length === this.cube?.order;
      for (const s of g.hands) {
        const h = hands[s];
        h.weldAxis = axis;
        h.weldWhole = whole;
        const written = rotation && plan.turn.landingGrips?.find(mark => mark.side === s);
        const carriesToMark = written && axis === 'x'
          && Math.abs(h.gripAngle + plan.turn.dir * plan.turn.quarters * HALF_PI - gripWristAngle(written.grip)) < .01;
        const exchange = rotation && !carriesToMark ? rotationGrip(axis, angle, s) : undefined;
        h.rotationOpen = exchange?.open;
        h.weldAngle = exchange?.angle ?? angle;
        h.weldRawAngle = angle;
        if (s === 'R' && this.upperCornerPhase === 'half-turn')
          h.reachT = THREE.MathUtils.smootherstep(angle, Math.PI / 4, THREE.MathUtils.degToRad(165));
      }
    } else {
      const h = hands[g.hand];
      if (g.style || g.finger2) {
        // 样式化指法(FINGERTRICKS.md):手根不动 —— 禁腕借力(借力绕 y/z 会把
        // 静止的中指/无名指沿 ~130U 弧转进 B 面,dodge 已按接触规格砍掉后
        // oracle 实测 pen −5.7);接触/连拨编排全在 applyHand 随层角展开。
        // flickAmount 存未钳制原角(release / 连拨象限拆分依赖真实层角)。
        h.flickAmount = angle;
      } else {
        h.flickAmount = softClampAngle(angle);
        // 弹指时手腕轻微借力(跟层角),applyHand 里通过 weld 通道叠加。系数按轴:
        // x 族(M)必须为 0 —— 绕 x 借力会把贴 B 面的指腹沿 ~118U 半径圆弧转进
        // 角块区(对角线处 Chebyshev 内陷 >15U,oracle 实测);y/z 借力在 2.7U
        // 贴面间隙下对角线擦过量 <0(指腹接触半径 ~136U ≥ 角柱 135.8U,且旧
        // 扫法带 dodge 外让)。y.mid(E 族)也必须 0 —— 上述安全论证只覆盖
        // 外层带(接触半径 ~136U);E 带贴面指(拇指/中指)半径只 ~119-130U,
        // 且整手 dodge 已废,借力旋转会把弹指手食指腹沿 B 面切向压进静止 U 带
        // 箱体(dodge=0 裸基线 oracle 实测 ~3U)。z.high(F 族遗留拇指分支,
        // 只在 up/down/混合握持出现)也必须 0 —— 该借力绕 z 旋转弹指手,up 握
        // 下会把中指/食指末节切向压进静止箱体角柱(dodge=0 裸基线 oracle 实测
        // 中指 6.0U/食指 2.8U@θ≈1.2-1.6),home 握下也把食指腹压进 BUR 角
        // ~1.4U;旧安全论证同样依赖已废的整手 dodge。归零后弹指手根更稳
        // (总原则),残余受害由 F_EVADE 单指避让兜。z.mid(S 族)同理必须 0:
        // up 握下借力把弹指手拇指(z 探进 S 带、径向 ~119U)切向压进转动域,
        // 真实播放 R S R' S' 实测 10.5U(借力是该拇指唯一运动通道,归零即清
        // 借力分量);home 握借力本安全(指肉全在 S 带外)但同享手根更稳,
        // 静态扫掠残余受害由 S_EVADE 单指避让兜。
        h.weldAxis = axis;
        h.weldWhole = false;
        // D 族非双中握也不借腕，保证拇指保持本手原握姿。
        const pocketSupportGrip = (this.cube?.order === 2 || isFourWide(this.cube?.order ?? 3, h.strokeLayers)) && axis === "y"
          && (atHalfTurn(h.gripAngle) || h.grip.angleTo(GRIP_Q_DOWN) < .01);
        h.weldAngle = softClampAngle(angle)
          * (pocketSupportGrip || axis === "x" || (axis === "y" && (this.active?.cls === "mid" || this.active?.cls === "low"))
            || (axis === "z" && (this.active?.cls === "high" || this.active?.cls === "mid")) ? 0 : 0.1);
        h.weldRawAngle = 0; // 借力不烘入握姿
      }
    }
    // These turns use one digit and retain the supporting grips.
    if (g.kind === 'flick' && (g.style === 'frontIndexNail' || g.style === 'frontThumbPad' || g.style === 'homeThumbLift' || g.style === 'backThumbPad' || g.style === 'backWideSeam')) return;
    // A down-grip support index rests on U6/U8. The same front corner passes
    // under it whether the opposite index starts its stroke from home or down.
    if (axis === 'z' && this.active?.cls === 'high' && g.kind === 'flick'
      && (g.style === 'topPush' || g.style === 'downPush')) {
      const support = hands[g.hand === 'R' ? 'L' : 'R'];
      if (support.grip.angleTo(GRIP_Q_DOWN) < .01) {
        if (this.cube?.order === 3 && this.active.layers.length === 1) {
          support.fEvadeTarget = Math.abs(Math.sin(2 * angle)) * 2;
        } else if (this.cube?.order === 2 || isFourWide(this.cube?.order ?? 3, hands[g.hand].strokeLayers)) {
          support.fEvadeTarget = Math.min(1, Math.abs(angle) / .09);
        }
      }
      return;
    }
    if (this.cube?.order === 3 && axis === 'z' && this.active?.cls === 'high'
      && this.active.layers.length === 1 && g.kind === 'flick' && hands[g.hand].grip.angleTo(GRIP_Q_DOWN) < .01) return;
    // U 族(y.high,含 hook 单/连拨与 upPush)静止手改食指单指避让(见
    // HOOK_INDEX_EVADE 注释):静止手食指尖在 B 面上部(BUL/BUR)正处 U 层
    // 扫掠带(upPush 真实播放 oracle 曾测 −1.7U,2026-07-08),整手 dodge 已
    // 废(DODGE_MAG.y.high=0),只写另一手的单指避让目标;弹指手不避
    // (指尖要贴面)。
    if (g.kind === "flick" && axis === "y" && this.active?.cls === "high") {
      const other = hands[g.hand === "R" ? "L" : "R"];
      // In the right half grip the index already rests on the lower row.
      if (this.active.fixedSupport || this.rightHalfSupportsUpperRelay() || this.active.upperEntry && atHalfTurn(other.gripAngle)) return;
      const t = Math.min(1, Math.abs(angle) / 0.09);
      if (t > other.indexEvadeTarget) other.indexEvadeTarget = t;
    }
    // D 族(y.low,含 hook 单/连拨)只让支撑手无名指避让，双手拇指保持原位。
    if (g.kind === "flick" && axis === "y" && this.active?.cls === "low") {
      if (this.bottomQuarterSupport() || this.cube?.order === 3 && !this.leftHandedA && hasBottomBackRelay(hands[g.hand])) return;
      const other = hands[g.hand === "R" ? "L" : "R"];
      const t = Math.min(1, Math.abs(angle) / 0.09);
      if (t > other.lowEvadeTarget) other.lowEvadeTarget = t;
    }
    // E 族(y.mid)双手单指避让(见 MID_EVADE 注释):E 带扫掠犁**两只手**的
    // 贴 F 面拇指与贴 B 面中指(受害不分弹指手,窗口首尾相接),整手 dodge
    // 已废(DODGE_MAG.y.mid=0),两手都写目标;弹指手无名指的扫掠抬离也由
    // 同一进度驱动(applyHand role===1 分支)。
    if (g.kind === "flick" && axis === "y" && this.active?.cls === "mid") {
      const t = Math.min(1, Math.abs(angle) / 0.09);
      if (t > hands.R.midEvadeTarget) hands.R.midEvadeTarget = t;
      if (t > hands.L.midEvadeTarget) hands.L.midEvadeTarget = t;
    }
    // B 族(z.low)静止手改「食指 + 中指」单指避让(见 B_EVADE 注释):整手
    // dodge 已废(DODGE_MAG.z.low=0),只写另一手目标;弹指手本侧的静止中/
    // 无名指避让走 BACK_EVADE(既有通道,保留)。
    if (g.kind === "flick" && axis === "z" && this.active?.cls === "low" && !(g.style === 'lowerHook' && g.finger2 === 'pinky')) {
      const other = hands[g.hand === "R" ? "L" : "R"];
      const t = Math.min(1, Math.abs(angle) / 0.09);
      if (t > other.bEvadeTarget) other.bEvadeTarget = t;
    }
    // F 族(z.high 遗留拇指分支;topPush/downPush 已在上方整段 return)单指
    // 避让(见 F_EVADE 注释):受害不分弹指手(up 握弹指手的无名指同样被扫),
    // 两手都写目标,施加端按各手握姿选指(home 握手在 applyHand 里不动)。
    if (g.kind === "flick" && axis === "z" && this.active?.cls === "high") {
      const t = Math.min(1, Math.abs(angle) / 0.09);
      if (t > hands.R.fEvadeTarget) hands.R.fEvadeTarget = t;
      if (t > hands.L.fEvadeTarget) hands.L.fEvadeTarget = t;
    }
    // S 族(z.mid)up/down 握「拇指 + 中指」单指避让(见 S_EVADE 注释):
    // 受害不分弹指手(弹指手拇指同样被扫),两手都写目标,施加端按各手握姿
    // 选指(home 握手在 applyHand 里不动 —— home 握 S 全程干净)。
    if (g.kind === "flick" && axis === "z" && this.active?.cls === "mid") {
      const t = Math.min(1, Math.abs(angle) / 0.09);
      if (t > hands.R.sEvadeTarget) hands.R.sEvadeTarget = t;
      if (t > hands.L.sEvadeTarget) hands.L.sEvadeTarget = t;
    }

  }

  private withdrawsInnerWrist(seat: typeof this.fourSeat, hand: HandSide) {
    return seat?.gesture.kind === 'flick' && seat.gesture.hand === hand
      && (this.usesFittedRingRelay(seat) || seat.axis === 'x' && seat.gesture.style === 'middleSliceNail' && !seat.gesture.finger2);
  }

  private usesFittedRingRelay(seat: typeof this.fourSeat): boolean {
    if (!seat || seat.gesture.kind !== 'flick'
      || seat.gesture.finger !== 'ring' || seat.gesture.finger2 !== 'pinky') return false;
    if (seat.axis === 'x') return seat.layers.length === 1 ? seat.layers[0] === 1 || seat.layers[0] === 2
      : seat.layers.length === 2 && seat.layers.includes(1) && seat.layers.includes(2);
    if (seat.layers.length !== 1) return false;
    const hand = this.hands?.[seat.gesture.hand];
    return seat.axis === 'y' && seat.layers[0] === 1 && !!hand && hand.grip.angleTo(HandsRig._qIdent) < .01;
  }

  /** Keep the two unloaded fingers on their return path while the opposite palm takes the columns. */
  private carryMarkedUpperReturn(next: FollowingTurn) {
    const motion = this.markedMotion;
    if (this.cube?.order !== 3 || !motion?.started || !motion.plan.profile.singleUpper
      || next.axis !== 'x' || !isWidePair(next) || next.entry || next.pin || next.push || next.explicitPath
      || next.annotation?.finger || next.annotation?.contact || this.singleMarkSeat || this.lessonSeat?.restore.length
      || this.leftHandedA || this.cornerPinch || this.supportTransition || this.isRegripping) return;
    const high = next.layers.includes(2), wrist = high ? 'R' : 'L';
    const side = motion.plan.hand;
    if (side === wrist || this.gripNames()[side] !== 'home' || !isBasicGrip(this.gripNames()[wrist])) return;
    const model = this.hands![side].model, inverse = this.matrixWorld.clone().invert();
    for (const finger of ['index', 'middle'] as const) {
      const segments = segmentBounds(model, finger, inverse);
      if (!segments.length || segments.some(s => high ? s.max[0] >= -SIZE / 2 : s.min[0] <= SIZE / 2)) return;
    }
    const existing = this.wideSupport;
    if (!existing) {
      const opposed = opposedThumbFaces(model, inverse, next, 0);
      if (!(supportFaces(model, 'ring', inverse, next, 3, 0) & opposed)) return;
    }
    const columns = existing ?? this.placeWideSupport('x', high, { kind: 'weld', hands: [wrist] });
    if (!columns.pinchColumns || columns.hand !== side || columns.returning || !existing && columns.shift.lengthSq()) {
      if (!existing) this.wideSupport = null;
      return;
    }
    motion.completeTurn();
    columns.upperFingerReturn = motion;
    // The marked trajectory owns the middle until it lands. A deferred
    // generic hold must not sample and pin that same finger on the way back.
    const pending = this.released.findIndex(rest => rest.hand === side && rest.finger === 'middle' && rest.awaitingClearance);
    if (pending >= 0) this.released.splice(pending, 1);
    this.markedMotion = null;
    this.lessonSeat = undefined;
  }

  private endGesture(dropped = false): void {
    const hands = this.hands;
    const gesture = this.active?.gesture;
    if (!hands || !gesture) return;
    if (this.oppositePush?.driving) {
      const { ringHand, ringReleased } = this.oppositePush;
      if (!ringReleased) this.unloadOppositeRing(ringHand);
      this.oppositePush = undefined;
    }
    if (this.lessonSeat?.seated) this.lessonSeat.returning = true;
    const plan = this.restPlan;
    const completed = plan && this.active?.axis === plan.turn.axis && sameLayers(this.active.layers, plan.turn.layers)
      && (Math.abs(this.active.lastAngle) >= plan.turn.quarters * HALF_PI - .22
        || this.cube?.order === 3 && dropped && this.active.scriptedQuarters === plan.turn.quarters);
    if (this.active?.gesture?.kind === 'weld') {
      for (const rest of this.released) rest.nextWrist = undefined;
    }
    if (!completed && this.active?.landing) {
      const { side, original, angle } = this.active.landing;
      this.startWristRegrip(hands[side], original, gripQuat(original), angle, false);
      this.regripFlag = true;
    }
    if (!completed && plan?.turn.axis === 'x' && this.upcomingUpperMiddle && this.upcomingUpperMiddle.next === plan.next)
      this.upcomingUpperMiddle.motion.finish();
    let retainRelaySeat = false;
    if (completed) {
      const mark = this.markedMotion;
      if (mark?.carriesFrontIndex && gesture.kind === 'flick' && gesture.hand === mark.plan.hand
        && !this.drivesDigit(plan.nextGesture, gesture.hand, 'index')
        && !this.released.some(rest => rest.hand === gesture.hand && rest.finger === 'index')) {
        // The middle finger has finished. Preserve the index's last safe
        // clearance until its own next stroke or a measured support demand.
        const rest = new ReleasedFinger(gesture.hand, 'index', hands[gesture.hand].model, false, 'formulaEnd');
        rest.outgoingStroke = plan.turn;
        this.released.push(rest);
      }
      if (this.active?.landing) {
        this.finishUpperLanding(this.active.landing);
      }
      if (this.wideSupport?.pinchColumns && gesture.kind === 'weld' && isWidePair(plan.turn)
        && this.cube?.order === 3 && plan.next && !plan.next.wideColumnHold && !plan.next.entry && plainQuarter(plan.next, 'y', [2], plan.next.dir)) {
        this.wideSupport.unloadIntoUpper = true;
      }
      // A following wrist carries just the index out of a wide turn. At the
      // end of a single front press the whole grip can stay on the cube.
      const exit = this.cube?.order === 3
        ? dropped && !plan.next && !plan.continuesWithoutLookahead
          ? finalFrontPress(plan.turn) : frontCornerExit(plan.turn, plan.next)
        : undefined;
      if (exit && gesture.kind === 'flick' && gesture.hand === exit.hand
        && gesture.finger === 'index' && !gesture.finger2 && gesture.style === 'topPush'
        && this.gripNames()[exit.hand] === 'home' && !this.leftHandedA && !this.singleMarkSeat
        && !this.released.some(rest => rest.hand === exit.hand && rest.finger === 'index')) {
        if ('finalFront' in exit) this.holdFinalFront(exit);
        else this.retainFrontCornerExit(exit);
        plan.sampled = true;
      }
      // Carry the unloaded upper index back with its own wrist (U R′ or U′ L).
      // Keep its local flexion until another stroke, brace or clearance needs it.
      if (this.cube?.order === 3 && gesture.kind === 'flick' && gesture.style === 'topPush'
        && gesture.finger === 'index' && !gesture.finger2 && !this.singleMarkSeat && !this.cornerPinch && !this.leftHandedA
        && plainQuarter(plan.turn, 'y', [2], gesture.hand === 'R' ? 1 : -1)
        && plainQuarter(plan.next, 'x', [gesture.hand === 'R' ? 2 : 0], -1)
        && this.gripNames()[gesture.hand] === 'up' && this.gripNames()[gesture.hand === 'R' ? 'L' : 'R'] === 'home') {
        const rest = new ReleasedFinger(gesture.hand, 'index', hands[gesture.hand].model, true, 'formulaEnd');
        rest.upperIndexPhase = 'unloading';
        this.released.push(rest);
        plan.sampled = true;
      }
      retainRelaySeat = this.takeReleasedPose(gesture) === true;
      const next = plan.next;
      if (this.cube?.order === 3 && this.wideSupport?.pinchColumns && this.wideSupport.upperApproach === 'preparing'
        && gesture.kind === 'flick' && plainQuarter(plan.turn, 'y', [2], plan.turn.dir)
        && next && next.axis === 'x' && isWidePair(next) && plainQuarter(next, 'x', next.layers, next.dir)) {
        const wrist = next.layers.includes(2) ? 'R' : 'L';
        const parked = this.released.find(r => r.hand === wrist && r.hand !== gesture.hand
          && r.finger === 'index' && r.untilFormulaEnd && !r.releasing && !r.awaitingClearance);
        // The other hand has prepared its fixed strip. This palm was still
        // bracing U and can move in after its curled index clears the corner.
        if (parked && this.active?.fixedSupport === wrist) {
          parked.returnWithWrist = true;
          this.wideSupport.driverColumnTravel = 0;
        }
      }
    }
    if (plan && !plan.next && !plan.continuesWithoutLookahead) {
      this.releaseFormulaSupports();
    }
    this.restPlan = undefined;
    const ahead = this.following;
    if (ahead?.started) {
      if (ahead.overlay && (ahead.overlay.weight > 0 || ahead.overlay.unloadedPose && ahead.overlay.seat.frontReach)) {
        const { seat } = ahead.overlay;
        const upperFirst = ahead.current.axis === 'y';
        const upperFront = this.cube?.order === 3 && upperFrontPair(ahead.current, ahead.next)
          && gesture.kind === 'flick' && gesture.hand === seat.hand && this.gripNames()[gesture.hand] === 'home'
          && gesture.finger === (upperFirst ? 'middle' : 'index') && seat.finger === (upperFirst ? 'index' : 'middle');
        if (this.cube?.order === 3 && ahead.overlay.unloadedPose && ahead.overlay.weight < 1 && seat.finger === 'index'
          && gesture.kind === 'weld' && gesture.hands.includes(seat.hand) && ahead.current.axis === 'x'
          && plainQuarter(ahead.next, 'z', [2], ahead.next.dir) && seat.gesture?.kind === 'flick'
          && seat.gesture.style === 'downPush' && !this.released.some(r => r.hand === seat.hand && r.finger === seat.finger)) {
          // A partially cleared reach is still the visible start of the
          // next stroke. Dropping its weight to zero would skip that arc.
          const rest = new ReleasedFinger(seat.hand, seat.finger, hands[seat.hand].model, false, 'formulaEnd');
          rest.outgoingStroke = ahead.current;
          rest.releaseForReuse(3);
          this.released.push(rest);
        } else {
          this.arriving = { overlay: ahead.overlay, next: ahead.next, release: false, upperFront,
            frontHandoff: this.active?.axis === 'y' && this.active.frontHandoff };
        }
      }
      this.following = undefined;
    }
    const borrowed = this.singleMarkSeat;
    if (borrowed && gesture.kind === 'flick' && gesture.hand === borrowed.hand && gesture.style === borrowed.style) {
      const next = plan?.next;
      // A top or bottom stroke may have borrowed the neutral grip. Keep that
      // settled palm as the stationary brace for an independent outer wrist.
      const canContinue = completed && this.cube?.order === 3 && borrowed.homeStroke
        && !this.lessonSeat && !this.wideSupport && !this.leftHandedA && !this.cornerPinch
        && next
        && !next.entry && !next.pin && !next.explicitPath && !next.push && !next.annotation?.finger && !next.annotation?.contact;
      const canKeep = canContinue && plan.turn.axis === 'y' && plan.turn.layers.length === 1 && plan.turn.layers[0] !== 1;
      // F′ → B and its mirror can share one borrowed down grip. Transfer
      // the return to the ring stroke, keeping its original wrist target.
      const back = canContinue && gesture.style === 'downPush' && gesture.finger === 'index' && !gesture.finger2
        && plainQuarter(plan.turn, 'z', [2], plan.turn.dir) && plainQuarter(next, 'z', [0], plan.turn.dir)
        && this.gripNames()[borrowed.hand] === 'down'
        && planHomeStroke(3, { ...this.gripNames(), [borrowed.hand]: borrowed.original }, next.axis, next.layers, next.dir, next.quarters);
      const stationary = canKeep && next.axis === 'x'
        && (sameLayers(next.layers, [gesture.hand === 'L' ? 2 : 0])
          || plan.turn.layers[0] === 2 && gesture.finger2 === 'middle' && isWidePair(next)
            && !next.layers.includes(gesture.hand === 'L' ? 0 : 2))
        && plan.nextGesture?.kind === 'weld' && !plan.nextGesture.hands.includes(gesture.hand);
      if (canKeep && plan.turn.layers[0] === 2 && gesture.finger === 'index' && !gesture.finger2
        && plainQuarter(next, 'y', [0], next.dir) && this.gripNames()[gesture.hand] === 'home'
        && (next.dir > 0 ? 'R' : 'L') !== gesture.hand) borrowed.bottomBrace = next;
      const inverse = stationary && this.matrixWorld.clone().invert();
      const model = hands[gesture.hand].model;
      const stationaryPads = stationary ? FINGER_NAMES.filter(finger => finger !== gesture.finger && finger !== gesture.finger2
        && !this.released.some(rest => rest.hand === gesture.hand && rest.finger === finger)) : undefined;
      if (back && back.grip === 'down' && back.gesture.hand === borrowed.hand && back.gesture.style === 'lowerHook') {
        borrowed.middleBrace = this.released.some(rest => rest.hand === borrowed.hand && rest.finger === 'ring' && rest.cleared);
        borrowed.style = back.gesture.style;
        borrowed.returning = false;
      } else if (inverse && this.wristHasSupport(next, inverse, 0, 3, undefined, stationaryPads)
        && clearsTurnSweep(model, gesture.finger, next, inverse)
        && (!gesture.finger2 || clearsTurnSweep(model, gesture.finger2, next, inverse))) {
        this.singleMarkSeat = null;
      } else borrowed.returning = true;
    }
    if (this.leftRelaySeat && gesture.kind === 'flick' && gesture.hand === 'L'
      && gesture.finger === 'index' && gesture.finger2 === 'middle') this.leftRelaySeat.returning = true;
    if (this.fourSeat) this.fourSeat.returning = true;
    if (!this.wideSupport && dropped && completed && plan.next) this.carryMarkedUpperReturn(plan.next);
    if (this.wideSupport) {
      const next = plan?.next;
      // r′ from an upper right wrist lands in the native home F grip.
      // Keep its column pinch on a paused boundary; the requested F releases
      // the pinch while the already approaching index finishes seating.
      const prepared = ahead?.overlay;
      const directFront = prepared && prepared.weight > .5 && prepared.seat.hand === 'R' && prepared.seat.finger === 'index'
        && gesture.kind === 'weld' && this.wideFrontContinuation(plan?.turn, next);
      if (directFront) this.wideSupport.frontIndexPose = fingerPose(hands.R.model, 'index');
      const landed = this.wideSupport.upperApproach === 'preparing' && dropped && !!plan?.next && !!completed;
      if (this.wideSupport.upperApproach === 'preparing') this.wideSupport.finishUpperApproach(landed);
      const columns = this.wideSupport;
      const side = columns.high ? 'R' : 'L';
      const nextWide = next?.axis === 'x' && isWidePair(next) && next.layers.includes(columns.high ? 2 : 0)
        && !next.pin && !next.push && !next.explicitPath && !next.annotation?.finger && !next.annotation?.contact;
      columns.betweenColumnTurns = !!(dropped && columns.pinchColumns && plan && next
        && (next.wideColumnHold === side || plan.turn.wideColumnHold === side && nextWide));
      if (gesture.kind === 'weld') columns.upperFingerReturn = undefined;
      if (completed && nextWide && columns.betweenColumnTurns && plan.turn.wideColumnHold === side)
        this.carryMarkedUpperReturn(next);
      const carriedBrace = dropped && completed && plan.earlyBrace === columns;
      columns.returning = !columns.upperFingerReturn && !directFront && !landed && !carriedBrace && !columns.betweenColumnTurns;
    }
    if (gesture.kind === 'flick' && gesture.style === 'marked') { this.markedMotion?.completeTurn(); return; }
    if (this.active?.axis === 'y' && this.active.cls === 'high' && this.active.dir === 1
      && gesture.kind === 'flick' && gesture.finger === 'index'
      && !gesture.finger2) this.emitDiagnostic('end-u');
    for (const side of ["R", "L"] as const) {
      const h = hands[side];
      if (h.weldAxis) {
        const exchange = h.weldWhole && h.rotationOpen !== undefined;
        h.rotationOpen = undefined;
        const carryWhole = completed && this.active?.dir === plan.turn.dir && h.weldWhole && plan.turn.layers.length === this.cube?.order;
        if (exchange && carryWhole) h.weldAngle = 0;
        if (h.weldWhole && !carryWhole && Math.abs(h.weldAngle) > .01) {
          this.wholeRegrip = true;
          this.regripFlag = true;
          h.regripArmWeight = h.appliedArmWeight;
        }
        // Keep the displayed thumb pose on an interrupted drag, then unwind
        // it on the recovery clock along with the wrist.
        h.halfThumbReturn = h.weldAxis === 'x' && !h.weldWhole && atHalfTurn(h.gripAngle)
          ? carriedThumbWeight(h.gripAngle, h.weldAngle) : 0;
        const snap = carryWhole ? plan.turn.quarters * plan.turn.dir : Math.round(h.weldRawAngle / HALF_PI);
        if (side === this.upperCornerHand && (this.upperCornerPhase === 'turning' || this.upperCornerPhase === 'half-turn')) {
          const expected = this.upperCornerPhase === 'half-turn' ? 2 : 1;
          if (snap === expected && h.weldAxis === 'x' && !h.weldWhole) this.upperCornerPhase = 'held';
          else this.releaseUpperCorner();
        }
        if (carryWhole && exchange) {
          h.recoverWristAngle = 0;
          h.recoverQuat.identity();
        } else if (carryWhole) {
          h.grip.premultiply(HandsRig._qTmp2.setFromAxisAngle(AXIS_VEC[h.weldAxis], snap * HALF_PI));
          if (h.weldAxis === 'x') h.gripAngle = wrapWristAngle(h.gripAngle + snap * HALF_PI);
          h.recoverWristAngle = 0;
          h.recoverQuat.identity();
        } else if (snap !== 0 && h.weldAxis === "x" && !h.weldWhole) {
          const source = h.gripAngle;
          h.gripAngle = wrapWristAngle(source + snap * HALF_PI);
          if (atHalfTurn(source) || atHalfTurn(h.gripAngle)) {
            h.halfSeatRelease = { source, layerAngle: snap * HALF_PI };
            if (completed && this.cube?.order === 3 && plan.next && atHalfTurn(h.gripAngle)
              && plainQuarter(plan.next, 'z', [2], side === 'R' ? 1 : -1)
              && (!plan.nextGesture || this.drivesDigit(plan.nextGesture, side, 'index'))) {
              // Start opening the held upper hook as the wrist settles.
              // Otherwise the half grip sweeps the curled fingertip into the rim.
              const parked = this.released.find(r => r.hand === side && r.finger === 'index'
                && r.outgoingStroke?.axis === 'y' && !r.awaitingClearance && !r.releasing);
              parked?.releaseForReuse(3);
            }
            h.regripArmWeight = h.appliedArmWeight;
            this.regripFlag = true;
          }
          // The cube has baked the exact turn. Suppress sub-pixel residuals
          // from the last displayed angle before the next stationary contact.
          const residual = h.weldAngle - snap * HALF_PI;
          h.recoverWristAngle = Math.abs(residual) < .001 ? 0 : residual;
          h.grip.premultiply(HandsRig._qTmp2.setFromAxisAngle(AXIS_VEC[h.weldAxis], snap * HALF_PI));
          h.recoverQuat.setFromAxisAngle(AXIS_VEC[h.weldAxis], h.recoverWristAngle);
        } else {
          h.recoverWristAngle = h.weldAxis === "x" && !h.weldWhole ? h.weldAngle : 0;
          h.recoverQuat.setFromAxisAngle(AXIS_VEC[h.weldAxis], h.weldAngle);
        }
        h.recoverT = carryWhole ? 1 : 0;
        // Keep the displayed world orientation and settle directly into the
        // written grip. A hand already carried there by x/x′ stays in place.
        const landing = dropped && h.weldWhole && plan?.turn.axis === h.weldAxis
          && plan.turn.layers.length === this.cube?.order && this.active?.dir === plan.turn.dir
          && (this.active.scriptedQuarters === plan.turn.quarters || snap === plan.turn.dir * plan.turn.quarters)
          ? plan.turn.landingGrips?.find(mark => mark.side === side) : undefined;
        if (landing) {
          const target = gripQuat(landing.grip);
          h.recoverQuat.multiply(h.grip).multiply(HandsRig._qTmp2.copy(target).invert());
          const carriedAngle = h.gripAngle + (!carryWhole && h.weldAxis === 'x' ? h.weldAngle : 0);
          h.grip.copy(target);
          h.gripAngle = gripWristAngle(landing.grip);
          h.recoverWristAngle = carriedAngle - h.gripAngle;
          h.recoverT = h.recoverQuat.angleTo(HandsRig._qIdent) < .01 && Math.abs(h.recoverWristAngle) < .01 ? 1 : 0;
          if (h.recoverT === 0) this.wholeRegrip = this.regripFlag = true;
        }
        h.weldAxis = null;
        h.weldAngle = 0;
        h.weldRawAngle = 0;
        h.weldWhole = false;
        // FTN @pin 钉指:weld 提交即收指(与回位并行;收指闸挡下一步)。
        if (h.pinFinger) h.pinReachTarget = 0;
      }
      if (gesture.kind === 'flick' && gesture.hand === side && h.flickFinger) {
        if (this.heldFrontHand === side) continue;
        // The slice snaps to 180° between render frames. Start the withdrawal
        // from that same endpoint at both slow scrub and normal playback speeds.
        if (this.cube?.order === 3 && gesture.style === 'middleSlicePad' && gesture.finger2 === 'middle'
          && Math.abs(h.flickAmount) > Math.PI - .22) h.flickAmount = Math.sign(h.flickAmount) * Math.PI;
        h.flickDecay = this.active?.frontHandoff && this.active.axis === 'y'
          ? 1 - frontHandoffRelease(Math.abs(h.flickAmount)) : 1;
        if (gesture.style === 'indexHook' && this.released.some(rest =>
          rest.untilFormulaEnd && rest.hand === side && rest.finger === 'index' && !rest.releasing)) {
          // The collision-checked rest now owns the index. The following weld
          // can start as soon as the cube snaps to the completed quarter.
          h.flickDecay = 0;
        }
        if (this.usesFittedRingRelay(this.fourSeat)) {
          // The inner relay owns its return while the palm leaves the strip.
          h.flickDecay = h.reachTarget = h.reachT = 0;
        }
        if (h.flickStyle === 'reverseIndexHook' || h.flickStyle === 'reverseRingHook') {
          // Keep the last driven angle through release, including a partial drag.
          h.flickDecay = h.reachTarget = 0;
        }
        if ((h.flickStyle === 'thumbLift' || h.flickStyle === 'sliceNail' && this.cube?.order !== 3)
          && Math.abs(h.flickAmount) >= HALF_PI - .001) {
          h.flickDecay = h.reachTarget = h.reachT = 0;
        }
        if (h.flickStyle === 'topPush' && h.flickAxis === 'z' && h.flickLayer === 'mid'
          && Math.abs(h.flickAmount) >= HALF_PI - .001) {
          // S has already withdrawn over the final part of the turn. Return immediately
          // instead of waiting through F's extra release window above the cube.
          h.flickDecay = 0;
          h.reachTarget = 0;
        }
        if (h.flickStyle === 'topPush' && h.flickAxis === 'y' && Math.abs(h.flickAmount) > HALF_PI) {
          // Finish just the unplayed part of the withdrawal if the last rendered
          // frame preceded the snapped half turn. A full turn can retract now.
          h.flickDecay = Math.max(0, (Math.PI - Math.abs(h.flickAmount)) / HALF_PI);
          if (h.flickDecay === 0) h.reachTarget = 0;
        }
        if (retainRelaySeat && (h.flickStyle === 'middleSlicePad' || h.flickStyle === 'topPush')) {
          // These relays need the seated palm and neighbouring braces to keep
          // their unloaded fingers clear. A subsequent reach owns the change.
          h.flickDecay = 0;
          h.reachTarget = 1;
        }
        // flickAmount 保留为残留幅度,由 flickDecay 衰减。
        // topPush:flickAmount 保留提交原角(退场姿态由 applyHand 的 effRaw
        // 统一推导,见 TOP_PUSH.retreatSplit 注释)。收指**串行**:reach 钳在 1,
        // decay 段跑虚拟续转 release / 原地缩回,tick 里 decay 归零才 reachTarget=0。
      }
    }
  }

  // ================= 每帧姿态合成 =================

  private static _qTmp = new THREE.Quaternion();
  private static _qTmp2 = new THREE.Quaternion();
  private static _qIdent = new THREE.Quaternion();
  private static _eTmp = new THREE.Euler();
  private static _vTmp = new THREE.Vector3();
  private static _vTmp2 = new THREE.Vector3();
  private static _vTmp3 = new THREE.Vector3();
  private static _vTmp4 = new THREE.Vector3();
  private static _mTmp = new THREE.Matrix4();
  private static _relayOffset = new THREE.Vector3();
  private static _elbowTarget = new THREE.Vector3();
  private static _armDirection = new THREE.Vector3();
  private static _armHome = new THREE.Vector3();
  private static _armNatural = new THREE.Vector3();
  private static _armTurn = new THREE.Quaternion();
  private static readonly WRIST_COMFORT = THREE.MathUtils.degToRad(38);
  private static readonly HALF_WRIST_COMFORT = THREE.MathUtils.degToRad(24);

  private homeYawQuarter(h: HandState): boolean {
    return this.cube?.order === 3 && Math.abs(h.recoverQuat.y) > .6 && Math.abs(h.recoverQuat.z) < .01
      && h.recoverQuat.angleTo(HandsRig._qIdent) < HALF_PI + .01 && !!this.hands
      && this.hands.R.grip.angleTo(GRIP_Q_HOME) < .01 && this.hands.L.grip.angleTo(GRIP_Q_HOME) < .01;
  }

  private wholeReturnSeats(h: HandState): number {
    const halfTurn = h.recoverQuat.angleTo(HandsRig._qIdent) > HALF_PI + .01;
    const yaw = Math.abs(h.recoverQuat.y) > .6 && Math.abs(h.recoverQuat.z) < .01;
    // With both hands at home a yaw can land the support at each full quarter.
    if (yaw && this.hands && [this.hands.L, this.hands.R].every(hand => hand.grip.angleTo(GRIP_Q_HOME) < .01))
      return halfTurn ? 2 : 1;
    const upperRoll = this.hands && this.hands.L.grip.angleTo(GRIP_Q_UP) < .01
      && this.hands.R.grip.angleTo(GRIP_Q_UP) < .01 && Math.abs(h.recoverQuat.z) > .6;
    const sideHandoff = this.cube?.order === 3 && Math.abs(h.recoverQuat.x) < .01 && (yaw || halfTurn || upperRoll);
    // At the rear edge, a whole quarter of separation puts both hands on
    // the same strip. Alternate shorter reaches while one hand supports.
    return (halfTurn ? 2 : 1) * (sideHandoff ? 4 : 1);
  }

  private handRecoveryProgress(h: HandState): number {
    const t = h.recoverT;
    if (this.wholeRegrip) {
      if (this.homeYawQuarter(h)) return h === this.hands?.R ? THREE.MathUtils.smoothstep(t, 0, YAW_HANDOFF) : THREE.MathUtils.smoothstep(t, 0, 1);
      const seats = this.wholeReturnSeats(h);
      if (seats > 1) {
        const phase = Math.min(seats - 1, Math.floor(t * seats));
        return (phase + THREE.MathUtils.smoothstep(t * seats - phase, 0, 1)) / seats;
      }
    }
    // Starting the next flick must not change the landing's easing curve.
    return this.regripFlag || h.halfSeatRelease ? t * t * (3 - 2 * t) : 1 - (1 - t) ** 3;
  }

  private isLateralHandoff(right: HandState): boolean {
    return this.wholeRegrip && Math.abs(right.recoverQuat.x) < .01
      && right.recoverQuat.angleTo(HandsRig._qIdent) > HALF_PI + .01;
  }

  private recoverOrientation(q: THREE.Quaternion, h: HandState, neutralHandoff: boolean): void {
    const t = this.handRecoveryProgress(h);
    if (this.wholeRegrip && h === this.hands?.R && this.homeYawQuarter(h)) {
      // Land across the top and bottom while the other hand holds the sides.
      const supportSeat = h.recoverQuat.y < 0 ? YAW_FRONT_SEAT : GRIP_Q_DOWN;
      if (h.recoverT <= YAW_HANDOFF) {
        const phase = h.recoverT / YAW_HANDOFF;
        q.copy(h.recoverQuat).slerp(supportSeat, phase);
      } else q.copy(supportSeat).slerp(HandsRig._qIdent, (h.recoverT - YAW_HANDOFF) / (1 - YAW_HANDOFF));
      return;
    }
    q.copy(h.recoverQuat).slerp(HandsRig._qIdent, t);
    if (neutralHandoff) {
      // The hands use opposite top and bottom strips at the intermediate seat.
      const roll = -h.model.side * HALF_PI * Math.sin(Math.PI * t);
      q.multiply(HandsRig._qTmp2.setFromAxisAngle(AXIS_VEC.x, roll));
    }
  }

  private currentWristAngle(h: HandState): number {
    if (h.weldAxis) return h.gripAngle + (h.weldAxis === 'x' && !h.weldWhole ? h.weldAngle : 0);
    const residual = 1 - this.handRecoveryProgress(h);
    return h.gripAngle + h.recoverWristAngle * residual;
  }

  private isHalfBranchSwitch(h: HandState): boolean {
    return this.regripFlag && Math.abs(h.recoverWristAngle) > Math.PI
      && Math.abs(Math.abs(h.gripAngle) - Math.PI) < 1e-6 && Math.abs(h.recoverQuat.w) > 1 - 1e-6;
  }

  /** Keep the hand and wrist pivot fixed. Only redirect the forearm toward a
   * neutral continuation of the hand. No inward/outward branch-specific bias. */
  private aimForearm(h: HandState, wrist: THREE.Vector3, elbow: THREE.Vector3, weight: number, relief: number, halfAim: number): THREE.Vector3 {
    const g = h.model.group;
    const turn = HandsRig._armTurn.copy(h.home.quat).invert().premultiply(g.quaternion).normalize();
    h.appliedArmWeight = weight;
    const direction = HandsRig._armDirection.copy(elbow).sub(wrist).normalize();
    if (weight > 0) {
      // Gradually let the elbow follow the hand's turn. Leaving the home elbow
      // fixed at 180° bent the wrist by about 135° and folded the skin over itself.
      const homeBack = HandsRig._armHome.copy(h.model.forearm?.bindDir ?? HandsRig._armNatural.set(-1, 0, 0)).applyQuaternion(h.home.quat);
      direction.lerp(homeBack, weight).normalize();
      turn.slerp(HandsRig._qIdent, 1 - weight);
      direction.applyQuaternion(turn);
    }
    const natural = HandsRig._armNatural.copy(h.model.forearm?.bindDir ?? HandsRig._armHome.set(-1, 0, 0))
      .applyQuaternion(g.quaternion).normalize();
    if (weight > 0) {
      // Keep the forearm nearer its home elbow rather than forcing it straight
      // behind the palm. Cap the flexed wrist at 80° (10° shy of a right angle).
      const bent = HandsRig._armHome.copy(elbow).sub(wrist).normalize();
      const bend = bent.angleTo(natural), limit = WRIST_BEND_MAX;
      if (bend > limit) {
        turn.setFromUnitVectors(bent, natural).slerp(HandsRig._qIdent, limit / bend);
        bent.applyQuaternion(turn);
      }
      direction.lerp(bent, weight).normalize();
    }
    // Enforce the existing wrist bend envelope on the final blended aim,
    // including single turns and the intermediate frames of a regrip.
    const bend = direction.angleTo(natural);
    const maxBend = WRIST_BEND_MAX;
    if (bend > maxBend) {
      turn.setFromUnitVectors(natural, direction);
      turn.slerp(HandsRig._qIdent, 1 - maxBend / bend);
      direction.copy(natural).applyQuaternion(turn);
    }
    if (h.model.radialAxis) {
      const radial = HandsRig._armHome.copy(h.model.radialAxis).applyQuaternion(g.quaternion).normalize();
      // direction points from wrist back to elbow, hence a negative projection
      // corresponds to radial deviation of the hand. Bound that component
      // independently of forearm roll and preserve the sagittal-plane aim.
      const lateral = THREE.MathUtils.clamp(direction.dot(radial), -1, 1);
      const limited = THREE.MathUtils.clamp(lateral, -WRIST_RADIAL_SIN, WRIST_ULNAR_SIN);
      if (limited !== lateral) {
        direction.addScaledVector(radial, -lateral).normalize()
          .multiplyScalar(Math.sqrt(1 - limited * limited)).addScaledVector(radial, limited);
      }
    }
    // Lead with the elbow while keeping the wrist pivot and all finger
    // contacts fixed. Ease the assistance in only on strongly bent wrists.
    let wristBend = direction.angleTo(natural);
    if (relief > 0) {
      const comfort = THREE.MathUtils.lerp(HandsRig.WRIST_COMFORT, HandsRig.HALF_WRIST_COMFORT, weight);
      const amount = relief * Math.max(0, wristBend - comfort) * THREE.MathUtils.smoothstep(wristBend, comfort, Math.PI / 3);
      if (amount > 0) {
        turn.setFromUnitVectors(direction, natural).slerp(HandsRig._qIdent, 1 - amount / wristBend);
        direction.applyQuaternion(turn);
        wristBend -= amount;
      }
    }
    if (halfAim > 0) {
      const extended = HandsRig._armHome.copy(h.halfPalm.extendedBack).applyQuaternion(g.quaternion).normalize();
      // Let the elbow follow part of the palm tilt instead of fixing the
      // seated forearm parallel to the cube edge. Both windings retain their
      // own extension and the wrist pivot stays on the authored grip.
      extended.applyQuaternion(turn.setFromUnitVectors(extended, natural).slerp(HandsRig._qIdent, .81));
      turn.setFromUnitVectors(direction, extended).slerp(HandsRig._qIdent, 1 - halfAim);
      direction.applyQuaternion(turn);
      wristBend = direction.angleTo(natural);
    }
    h.forearmAim.copy(wrist).addScaledVector(direction, elbow.distanceTo(wrist));
    h.appliedForearmRoll = 0;
    h.wristBend = wristBend;
    return direction;
  }

  // A settled half grip holds its material contacts while the other hand
  // plays. Re-evaluate on a signed grip change, a body toggle or any motion.
  private readonly settledHalf: Record<HandSide, { angle: number; body: SmplxBody | null; holding: MarkedFingerMotion | null } | null> = { L: null, R: null };

  private rightHalfSupportsUpperRelay(): boolean {
    const turn = this.active, order = this.cube?.order, right = this.hands?.R;
    return !!(turn && order && order >= 2 && order <= 4 && right && atHalfTurn(right.gripAngle)
      && turn.axis === 'y' && turn.layers.length === 1 && turn.layers[0] === order - 1 && turn.dir === -1
      && turn.gesture?.kind === 'flick' && turn.gesture.hand === 'L'
      && turn.gesture.finger === 'index' && turn.gesture.finger2 === 'middle');
  }

  private applyHand(side: HandSide, idle: boolean, dtMs = 0, finishSurfaces?: (() => void)[], restoreUpperStandby = false,
    heldIndexSurface?: { refresh?: (sliceWeight?: number) => void }, wideSkin?: WidePreparationSkin): void {
    const hands = this.hands;
    if (!hands) return;
    const h = hands[side];
    const g = h.model.group;
    const upcoming = this.upcomingUpperMiddle?.motion;
    const columnReturn = this.wideSupport?.upperFingerReturn;
    const stagedMark = this.markedMotion ?? (columnReturn?.plan.hand === side ? columnReturn : null)
      ?? (upcoming?.plan.hand === side ? upcoming : null);
    const keepingSupport = stagedMark?.deferSupportSlide && stagedMark.plan.hand !== side && stagedMark.preparing
      && !this.wideSupport && !stagedMark.supportReady;
    const mark = keepingSupport || this.fixedUpperSupport === side ? null : stagedMark ?? (this.supportTransition?.motion.plan.hand === side ? this.supportTransition.motion : null);
    // A signed half grip can pinch the stationary bottom row during a marked
    // upper-wide turn. Preserve its fingers while sliding the pads along F/B.
    const wide = this.wideSupport?.hand === side ? this.wideSupport : null;
    const stillBackSupport = mark?.backMiddleNail && side !== mark.plan.hand;
    const backThumbBrace = mark?.backThumbHomeBrace && side !== mark.plan.hand;
    const fixedRelay = this.wideSupport?.fixedUpperRelay ? this.wideSupport : null;
    const columnPinch = !wide && this.wideSupport?.pinchColumns ? this.wideSupport : null;
    const wideWeight = wide?.poseProgress ?? 0;
    const lowerSupport = !wide && mark && mark.plan.hand !== side && atHalfTurn(h.gripAngle)
      && mark.plan.request.axis === 'y' && mark.plan.request.layers.includes(2);
    const supportMotion = this.markedMotion ?? this.supportTransition?.motion;
    const pinchMotion = supportMotion?.plan.hand !== side ? supportMotion : null;
    const pinch = pinchMotion?.topPinch != null ? THREE.MathUtils.smoothstep(pinchMotion.topPinch, 0, 1)
      * (1 - THREE.MathUtils.smoothstep(pinchMotion.returning, .20, 1)) : 0;
    const clearing = h.indexEvade || h.lowEvade || h.midEvade || h.bEvade || h.fEvade || h.sEvade;
    if (this.fourSeat || wide || fixedRelay || columnPinch || mark || pinchMotion?.topPinch != null || this.active || clearing) idle = false;
    // During a marked wide turn the other hand finishes clearing the layers
    // before the turn starts. Its clearance pose is constant until release.
    const holding = mark && mark.plan.hand !== side && mark.preparation === 1 && !mark.finished ? mark : null;
    const halfRelaySupport = side === 'R' && this.rightHalfSupportsUpperRelay();
    const order = this.cube?.order ?? 3;
    const turn = this.active;
    const partner = hands[side === 'R' ? 'L' : 'R'];
    const partnerHoldingBottom = order === 3 && !this.leftHandedA && partner.strokeLayers.length === 1
      && (hasBottomBackRelay(partner) || partner.flickStyle === 'bottomCornerPad' && atHalfTurn(h.gripAngle));
    const holdsBackRelay = partner.flickAxis === 'z' && partner.flickStyle === 'lowerHook' && partner.flickFinger2 === 'pinky';
    const sweep = !partnerHoldingBottom && !holdsBackRelay && turn?.gesture?.kind === 'flick' && turn.gesture.hand !== side && turn.layers.length === 1
      && !mark && !wide && !halfRelaySupport
      ? halfSupportClearance(order, h.gripAngle, turn.axis, turn.cls) : undefined;
    const lateralHandoff = this.isLateralHandoff(hands.R);
    const mixedHandoff = lateralHandoff && Math.abs(hands.R.gripAngle - hands.L.gripAngle) > .01;
    const settled = !mixedHandoff && !halfRelaySupport && Math.abs(Math.abs(h.gripAngle) - Math.PI) < 1e-8 && Math.abs(h.grip.x) > 1 - 1e-8
      && !wide && (!mark || holding) && !pinch && h.recoverT >= 1 && !h.weldAxis && !h.flickFinger && !h.pinFinger
      && !clearing;
    // A held digit overlays the authored support pose. Reusing those displayed
    // bones as the next frame's collision reference hides a sweeping corner.
    if (settled && !partnerHoldingBottom && !columnPinch && !sweep && !this.fourSeat && !this.cornerPinch
      && !(order === 3 && this.released.some(rest => rest.hand === side && (turn || rest.releasing)))) {
      idle = false;
      const body = this.body?.visible ? this.body : null;
      const cached = this.settledHalf[side];
      if (!h.forearmRotation.settling && cached && cached.angle === h.gripAngle && cached.body === body && cached.holding === holding) return;
      this.settledHalf[side] = { angle: h.gripAngle, body, holding };
    } else this.settledHalf[side] = null;
    h.halfPalm.contactSkin.restore();
    const sideSign = h.model.side;
    const frontNailPath = h.strokeLayers.length === 2 ? 'seam'
      : (h.strokeDirection > 0) === (side === 'L') ? 'side-up' : 'top-down';
    const q = HandsRig._qTmp;

    // 手根变换 = 偏移旋转(weld 实时 / 回位余量) ∘ 持久握姿基座 ∘ home。
    if (h.weldAxis) {
      q.setFromAxisAngle(AXIS_VEC[h.weldAxis], h.weldAngle);
    } else if (h.recoverT < 1) {
      // Explicit regrips ease both ends; turn overshoot decays from release.
      this.recoverOrientation(q, h, lateralHandoff && !mixedHandoff && Math.abs(h.gripAngle) < .01);
    } else {
      q.identity();
    }
    q.multiply(h.grip);
    g.quaternion.copy(q).multiply(h.home.quat);
    g.position.copy(h.home.pos).applyQuaternion(q);
    const referenceGrip = side === 'L' && this.loadedHands === 'left-thumb';
    if (referenceGrip) g.position.x += 20 * SIZE / 64;

    // topPush 有效原角(活跃 = 本值;提交后退场 = 虚拟续转 release / 原地缩回;
    // 收指段钳各自终点。姿态推导统一走它,见 TOP_PUSH.retreatSplit 注释)。
    let topEffRaw = 0;
    if (h.flickStyle === "topPush" && h.flickFinger) {
      const amt = Math.abs(h.flickAmount);
      if (h.flickDecay === 0 && h.reachTarget === 1) {
        topEffRaw = amt; // 活跃手势(driveGesture 每帧喂原角)
      } else if (amt >= TOP_PUSH.retreatSplit) {
        // 虚拟续转:原角推进到 release 走满(F2 提交本就 ≥ 该值,无缝)
        topEffRaw = amt + (1 - h.flickDecay)
          * Math.max(0, TOP_PUSH.releaseAt + TOP_PUSH.releaseLen * 1.2 - amt);
      } else {
        topEffRaw = amt * h.flickDecay; // 小角度残余原地缩回
      }
    }
    const pushFinger = h.flickStyle === 'upPush' ? 'index' : h.flickStyle === 'lowerPush' || h.flickStyle === 'lowerRingNail' ? 'ring' : null;
    // Leave room for the free palm to pass the corner. On yaw the right
    // thumb passes outside the left thumb while they exchange support.
    const rotationOpen = h.weldWhole ? h.rotationOpen ?? 0 : 0;
    let regripOpen = rotationOpen, pinchOpen = rotationOpen;
    if (rotationOpen) g.position.x -= sideSign * SIZE * .32 * rotationOpen;
    const transfer = h.weldWhole && h.rotationOpen !== undefined ? Math.sin(2 * h.weldRawAngle) ** 2 : 0;
    if (rotationOpen && h.weldAxis === 'y' && side === 'R') g.position.x += 50 * transfer * rotationOpen;
    if (!h.weldAxis && h.recoverT < 1) {
      const angle = 2 * Math.acos(Math.min(1, Math.abs(h.recoverQuat.w)));
      if (angle > .3) {
        const progress = this.handRecoveryProgress(h);
        // Close on the intermediate seat before the other hand releases.
        const seats = this.wholeRegrip ? this.wholeReturnSeats(h) : 1;
        const reach = seats > 1 ? (seats * progress) % 1 : progress;
        const travel = Math.min(1, angle / HALF_PI);
        // A short handoff needs only enough lift for its own arc. Close the
        // fingers on each intermediate seat as the other hand takes over.
        const shortYawReach = seats > 2 && Math.abs(h.recoverQuat.y) > .6;
        pinchOpen = Math.sin(Math.PI * reach) * (shortYawReach ? travel / 4 : travel);
        regripOpen = shortYawReach ? pinchOpen : Math.sin(Math.PI * progress) * travel;
        if (this.wholeRegrip && side === 'R' && this.homeYawQuarter(h)) {
          const phase = h.recoverT <= YAW_HANDOFF ? h.recoverT / YAW_HANDOFF : (h.recoverT - YAW_HANDOFF) / (1 - YAW_HANDOFF);
          regripOpen = pinchOpen = Math.sin(Math.PI * phase);
        }
      }
    }

    // A quarter roll leaves the two hands holding adjacent edges during the
    // handoff. Lift the returning hand's fingers that share the back corner.
    const quarterRoll = order === 3 && this.wholeRegrip && side === 'R'
      && Math.abs(h.recoverQuat.x) + Math.abs(h.recoverQuat.y) < .01
      && Math.abs(Math.abs(h.recoverQuat.z) - Math.SQRT1_2) < .01;
    const edgeLift = quarterRoll ? THREE.MathUtils.smoothstep(
      this.handRecoveryProgress(hands.R) - this.handRecoveryProgress(hands.L), .45, 1) : 0;
    if (mixedHandoff) {
      const separation = Math.abs(this.handRecoveryProgress(hands.R) - this.handRecoveryProgress(hands.L));
      regripOpen = Math.max(regripOpen, Math.sin(Math.PI * separation));
    }

    // 待机微动:极轻的呼吸浮动(位移 ±1.0,相位左右手错开)。禁走 z —— 那是
    // B/F 接触法向,肉面标定间隙只 ~0.8U,呼吸会周期性吃穿;改沿本侧外向 x
    // (掌与 R/L 面之间本就留 ~97U 空腔,纯切向安全)。换手回位途中(recoverT<1)
    // 禁全部;y 呼吸只在 home 握走 —— up/down 握下 y 变成拇指/指列的 U/D 接触
    // 法向(L 拇指间隙只 1.25U,旧 ±2.64U 呼吸周期性吃穿 1.4U,oracle 2026-07-07
    // 现形,存量 bug);外向 x 在任意绕 x 握姿下都切向安全,保留。指弹进行中
    // (flickFinger)也禁全部 —— topPush 无 weld,呼吸会叠在按压接触上抖
    // (±2U 噪声 > 1.2U 接触间隙,标定/oracle 全被污染,2026-07-07 现形)。
    // Seat the supporting fingers as the wrists enter the grip, before F starts.
    // Between the two half-grip windings the palm stays on the same face.
    // The interpolated wrist angle passes through down without taking a down grip.
    // Only the driver changes grip for a back-wide middle-nail stroke. Keep the
    // passive ring and thumb braced as they were before that temporary regrip.
    const partnerAngle = this.backNailSeat && this.backNailSeat.hand !== side
      ? this.backNailSeat.originalAngle : this.currentWristAngle(partner);
    const supportedByLower = this.cube?.order === 3 && !this.isHalfBranchSwitch(partner)
      ? Math.max(0, -Math.sin(partnerAngle)) : 0;
    const wristAngle = this.currentWristAngle(h);
    const upperBrace = supportedByLower * Math.max(0, Math.sin(wristAngle));
    const homeBrace = supportedByLower * Math.max(0, Math.cos(wristAngle));
    const partnerStyle = partner.flickStyle;
    const canBreathe = !partner.flickFinger && !partnerHoldingBottom && !this.lowerPushThumbsSeated && !this.pocketPushSupport && !isHomePushStyle(partnerStyle) && partnerStyle !== 'frontIndexNail' && partnerStyle !== 'frontThumbPad' && partnerStyle !== 'homeThumbLift' && partnerStyle !== 'backThumbPad' && idle && !this.singleMarkSeat && !this.wideSupport?.homeUpper && !this.wideSupport?.backSeam && !h.weldAxis && !h.flickFinger && h.recoverT >= 1;
    h.idleBlend = canBreathe ? Math.min(1, h.idleBlend + dtMs / 180) : 0;
    if (canBreathe) {
      const blend = THREE.MathUtils.smoothstep(h.idleBlend, 0, 1) * (1 - supportedByLower);
      const t = this.idleClock / 1000;
      const ph = side === "R" ? 0 : 1.7;
      // y 呼吸幅度 0.4(旧 1.0):2026-07-09 拇指 home 抬进 E 层带后可见肉
      // y∈[−30.9,30.9],距 ±32 带界只剩 ~1.1U —— 旧 ±2.2U 呼吸会周期性把
      // 拇指肉推出 E 带(L 相位 1.7 起手即 +2.18,实测 33.2)。
      if (h.grip.w > 0.9999) g.position.y += Math.sin(t * 1.1 + ph) * 0.4 * HAND_SCALE * blend;
      g.position.x += Math.cos(t * 0.9 + ph) * 0.8 * HAND_SCALE * blend * (sideSign === -1 ? 1 : -1);
    }

    const elbowTarget = HandsRig._elbowTarget.copy(h.elbow);
    if (this.leftHandedA) {
      if (side === 'L') {
        // Index pad on the middle column; thumb and ring pad on the left.
        const shift = HandsRig._vTmp.set(52, 0, .14).applyAxisAngle(AXIS_VEC.x, wristAngle)
          .multiplyScalar(SIZE / 64 * THREE.MathUtils.smoothstep(this.leftWideSeat, 0, 1));
        g.position.add(shift);
        elbowTarget.add(shift);
      } else {
        // Rest the unused hand clear of the cube, also in full-body view.
        g.position.x += SIZE * 3;
        elbowTarget.x += SIZE * 3;
        g.position.z -= 2 * SIZE;
        elbowTarget.z -= 2 * SIZE;
      }
    }
    const bottomBackCorner = order === 3 && !this.leftHandedA && hasBottomBackRelay(h);
    const backRingLead = h.flickAxis === 'z' && h.flickStyle === 'lowerHook' && h.flickFinger === 'ring' && h.flickFinger2 === 'pinky';
    const downCornerStroke = h.flickAxis === 'z' && h.flickStyle === 'lowerHook' && h.flickFinger === 'ring' && order === 3 && h.flickLayer === 'low' && h.strokeLayers.length === 1
      && !this.leftHandedA && !mark;
    const backSingle = downCornerStroke && !h.flickFinger2;
    const sharedCornerRelay = bottomBackCorner || downCornerStroke;
    if (h.flickStyle === 'backWideSeam') {
      const offset = .75 * SIZE * THREE.MathUtils.smoothstep(h.reachT, 0, 1) * (h.flickDecay || 1);
      // The same seam stroke in a home grip acts on B instead of U.
      const slideAxis = h.flickAxis === 'y' ? 'y' : 'z';
      g.position[slideAxis] += offset;
      elbowTarget[slideAxis] += offset;
    }
    if (h.flickStyle === 'upperRingRelay') {
      const seat = THREE.MathUtils.smoothstep(h.reachT, 0, 1) * (h.flickDecay || 1);
      // Approach the back sticker from behind and withdraw from the driving side.
      const releasing = h.flickDecay > 0;
      const clearance = releasing ? .25 + .75 * (1 - seat) ** 2 : .32;
      const arc = 4 * seat * (1 - seat) * clearance;
      const offset = HandsRig._relayOffset.set(
        -sideSign * (13 * seat + (releasing ? 100 : 65) * arc),
        53 * seat,
        -8 * seat - (releasing ? 39 : 10) * arc,
      );
      g.position.add(offset);
      elbowTarget.add(offset);
    }
    const nailStroke = isSliceNail(h.flickStyle) && this.cube?.order === 3 && h.flickFinger
      ? mixedGripPose(h.flickStyle, h.reachT, THREE.MathUtils.radToDeg(Math.abs(h.flickAmount)),
        h.flickDecay > 0 ? 1 - h.flickDecay : 0) : null;
    if (nailStroke) {
      const nailAxis = HandsRig._vTmp.copy(AXIS_VEC.z).applyQuaternion(h.grip);
      // After nail contact ends, reseat the wrist before the side layer starts.
      // The index keeps following its own withdrawal curve across the boundary.
      const wristWeight = h.sliceWristNext ? 1 - THREE.MathUtils.smootherstep(Math.abs(h.flickAmount), Math.PI / 3, Math.PI / 2) : 1;
      const roll = HandsRig._qTmp2.setFromAxisAngle(nailAxis, nailStroke[6] * sideSign * wristWeight);
      g.position.applyQuaternion(roll);
      g.quaternion.premultiply(roll);
      elbowTarget.applyQuaternion(roll);
    }
    const opposite = hands[side === 'L' ? 'R' : 'L'];
    let sliceBrace = 0;
    if (this.cube?.order === 3 && isSliceNail(opposite.flickStyle) && opposite.flickFinger && h.grip.angleTo(GRIP_Q_DOWN) < .01) {
      sliceBrace = THREE.MathUtils.smoothstep(opposite.reachT, 0, .85)
        * (opposite.flickDecay > 0 ? THREE.MathUtils.smoothstep(opposite.flickDecay, 0, .35) : 1);
      const offset = sideSign * lowerSliceBrace.lateral * sliceBrace;
      g.position.x -= offset;
      elbowTarget.x -= offset;
    }
    const four = this.fourSeat;
    const innerRelay = four?.axis === 'x' && four.gesture.kind === 'flick' && four.gesture.hand === side && this.usesFittedRingRelay(four);
    const innerRelayRelease = this.cube?.order === 4 && h.flickAxis === 'x' && h.strokeLayers.length === 1
      && (h.strokeLayers[0] === 1 || h.strokeLayers[0] === 2);
    const middlePrimeRelay = (order === 3 || order === 4 && sameLayers(h.strokeLayers, [1, 2])) && side === 'L' && !mark && h.flickStyle === 'middleSlicePad' && h.flickFinger2 === 'middle';
    const middleRelaySeat = innerRelay ? THREE.MathUtils.smoothstep(four.progress, 0, 1)
      : !middlePrimeRelay && !innerRelayRelease && h.flickStyle === 'middleSlicePad' && !!h.flickFinger2
        ? THREE.MathUtils.smoothstep(h.reachT, 0, 1) * THREE.MathUtils.smoothstep(h.flickDecay || 1, 0, 1) : 0;
    const primeSeat = middlePrimeRelay ? THREE.MathUtils.smootherstep(h.reachT * (h.flickDecay || 1), 0, 1) : 0;
    if (primeSeat) seatMiddlePrimePalm(h.model, elbowTarget, primeSeat);
    if (middleRelaySeat) {
      const delta = HandsRig._vTmp.set((side === 'R' ? -1 : 1) * M_RELAY_SHIFT.x, M_RELAY_SHIFT.y, 0);
      if (innerRelay) delta.applyQuaternion(h.grip);
      delta.multiplyScalar(middleRelaySeat);
      g.position.add(delta);
      elbowTarget.add(delta);
    }
    let braceProfile: InnerBraceProfile | undefined;
    if (four?.axis === 'x' && four.gesture.kind === 'weld' && four.gesture.hands.includes(side)) {
      // Bring the palm over the moving block before the wrist starts turning.
      // A single face retains its original wrist position.
      const inside = four.layers.length === 3 ? SIZE * 1.25 : four.layers.length === 2 ? SIZE / 2 : 0;
      const shift = (side === 'R' ? -1 : 1) * inside * THREE.MathUtils.smoothstep(four.progress, 0, 1);
      g.position.x += shift;
      elbowTarget.x += shift;
    }
    if (four?.gesture.kind === 'flick' && !four.layers.includes(3) && !four.layers.includes(0)) {
      const driver = four.gesture.hand === side;
      let shift = 0;
      if (four.layers.length === 1 || four.axis === 'x' && this.usesFittedRingRelay(four)) {
        braceProfile = innerBraceProfile(four, h.grip, driver, this.usesFittedRingRelay(four));
        if (braceProfile === 'innerX' || braceProfile === 'innerXRelay') shift = side === 'R' ? -20 : 20;
        if (braceProfile === 'lowerY' || braceProfile === 'upperY') shift = four.layers[0] === 2 ? -38 : 38;
      } else if (driver && four.axis === 'y') {
        const row = four.gesture.finger2 === 'middle' ? 2 : (Math.min(...four.layers) + Math.max(...four.layers)) / 2;
        const center = (row - 1.5) * SIZE * .75;
        shift = center - (four.gesture.finger === 'index' ? 62 : -62);
      }
      shift *= THREE.MathUtils.smoothstep(four.progress, 0, 1);
      g.position[four.axis] += shift;
      elbowTarget[four.axis] += shift;
    }
    if (four?.returning && four.axis === 'y' && four.layers.length === 1 && four.layers[0] === 2
      && four.gesture.kind === 'flick' && four.gesture.hand === side && four.gesture.finger === 'index' && !four.gesture.finger2) {
      // Peel the driving hand off the outer side face before raising the index
      // past the baked inner layer. Both endpoints retain the authored grip.
      const retreat = (side === 'R' ? 1 : -1) * (SIZE * .40) * Math.sin(Math.PI * four.progress) ** 2;
      g.position.x += retreat;
      elbowTarget.x += retreat;
    }
    if (four && four.progress > 0 && four.progress < 1 && four.gesture.kind === 'flick' && this.withdrawsInnerWrist(four, side)) {
      // Approach outside the fixed shell. Fade the arc to zero before either
      // digit drives its sticker and retrace it as the seated palm withdraws.
      const p = four.progress;
      const arc = 4 * p * (1 - p) * THREE.MathUtils.smoothstep(Math.min(p, 1 - p), 0, .12);
      const clearance = HandsRig._vTmp.fromArray(innerRingApproachOffset(four.axis, four.dir, !!four.gesture.finger2, side));
      g.position.addScaledVector(clearance, arc);
      elbowTarget.addScaledVector(clearance, arc);
    }
    const carryForearm = mark?.applyWrist(side, g, elbowTarget) ?? false;

    // 手指姿态 = home 弯曲 + flick 偏移。
    const sm = (t: number): number => t * t * (3 - 2 * t);
    const decayK = h.flickDecay > 0 ? h.flickDecay : 1;
    const flickA = h.flickFinger ? h.flickAmount * decayK : 0;
    // 连拨(FINGERTRICKS §4.1):未钳制原角按象限拆两指 —— 首指扫 [0,90°] 后保持
    // 末姿不恢复,次指前 90° 就位、[90°,180°] 接力;drop 后 decayK 同乘,两指
    // 一起恢复(用户硬规则)。
    const isDouble = h.flickFinger2 !== null;
    const upperMiddleRelay = order === 3 && h.flickStyle === 'downPush' && h.flickAxis === 'y'
      && h.flickLayer === 'high' && h.flickFinger2 === 'middle'
      ? (h.strokeLayers.length === 1 ? 'outer' : this.wideSupport?.upperRelay ? 'wide' : undefined) : undefined;
    const indexMiddleRelay = h.flickFinger === 'index' && h.flickFinger2 === 'middle';
    const frontDownRelay = indexMiddleRelay && h.flickStyle === 'downPush' && h.flickAxis === 'z' && h.flickLayer === 'high';
    const frontRelay = frontDownRelay && order === 3;
    const frontThumbSeat = this.wideSupport?.frontHalf && !wide && h.grip.angleTo(GRIP_Q_DOWN) < .01
      ? this.wideSupport.weight * this.handRecoveryProgress(h) : 0;
    const seatForRelay = this.singleMarkSeat;
    const seatedHandoff = upperMiddleRelay === 'outer' && !mark && !this.leftRelaySeat
      && (!seatForRelay || seatForRelay.hand === side && seatForRelay.style === 'downPush' && isBasicGrip(seatForRelay.original))
      && h.grip.angleTo(HandsRig._qIdent) < .01 && isBasicGrip(settledGripName(opposite.grip, opposite.gripAngle));
    const doubleHomeLead = seatedHandoff && !seatForRelay && opposite.grip.angleTo(HandsRig._qIdent) < .01;
    h.model.preserveMiddleHinge = seatedHandoff;
    h.model.preserveIndexShaft = frontRelay;
    const rawAbs = Math.abs(h.flickAmount);
    const sliceDegrees = THREE.MathUtils.radToDeg(rawAbs);
    const pocketPose = order === 2 || (this.active ? isFourWide(order, this.active.layers)
      : !!h.flickFinger && isFourWide(order, h.strokeLayers));
    const pocketRelay = pocketPose && isDouble
      && (h.flickStyle === 'backHook' || h.flickStyle === 'hook' && h.flickFinger === 'pinky');
    const strokeSide = pocketRelay ? 'L' : side;
    const strokeMirror = pocketRelay && side === 'R' ? -1 : 1;
    const rawSign = h.flickAmount < 0 ? -1 : 1;
    const amt1 = isDouble ? Math.min(rawAbs, HALF_PI) * decayK : 0;
    const amt2 = isDouble ? Math.max(0, Math.min(rawAbs - HALF_PI, HALF_PI)) * decayK : 0;
    // 回撤禁倒放(2026-07-08 真实播放 oracle 现形 −27U):fit 是「贴面路径」,
    // decay 若把 s 缩小 = 沿接触曲线倒放,而提交后层角已归零(魔方恢复整体),
    // 倒放中段的贴面姿态直接穿进复位的层。改为 s 取未缩层角、decayK 只乘 fit
    // 输出 —— 回撤变成关节空间直线回 home(末端 fit(1)≈0 由 endHome 正则拉住,
    // 起点即终姿,途中不再重返扫掠带)。
    const sRaw1 = Math.min(rawAbs, HALF_PI) / HALF_PI;
    const sRaw2 = Math.max(0, Math.min(rawAbs - HALF_PI, HALF_PI)) / HALF_PI;
    const prep = sm(sRaw1);
    const prep2T = isDouble ? prep * decayK : 0;
    const indexHookRelay = h.flickStyle === 'hook' && h.flickFinger === 'index' && h.flickFinger2 === 'middle';
    // F 族遗留分支避让按本手握姿选指(见 F_EVADE 注释):up = 拇指+无名指在
    // F 带内 / down = 食指在 F 带内 / home 与非标准握的指肉都在带外,不动。
    // Hold the support pose throughout the marked turn. Seat it while the
    // driving index approaches, then let it recover as that finger withdraws.
    const frontSupport = opposite.flickStyle === 'frontIndexNail' ? sm(opposite.reachT) * (opposite.flickDecay || 1) : 0;
    // Seat the down-grip index before the left thumb starts F′. Keep it
    // clear through the full quarter, including the thumb's early release.
    const thumbStrokeClearance = opposite.flickStyle === 'frontThumbPad' && h.grip.angleTo(GRIP_Q_DOWN) < .01
      ? .62 * THREE.MathUtils.smoothstep(opposite.reachT, 0, .9) * sm(opposite.flickDecay || 1) : 0;
    const supportEvade = Math.max(h.fEvade, frontSupport, thumbStrokeClearance);
    let fEvadeGrip: GripName | null = null;
    if (supportEvade > 0) {
      if (h.grip.angleTo(GRIP_Q_UP) < 0.01) fEvadeGrip = "up";
      else if (h.grip.angleTo(GRIP_Q_DOWN) < 0.01) fEvadeGrip = "down";
    }
    // S 族避让同款握姿选指(见 S_EVADE 注释):up/down 握拇指+中指探进 S 带,
    // home 与非标准握的指肉都在带外,不动。
    let sEvadeGrip: GripName | null = null;
    const sliceClearance = Math.max(h.sEvade, sliceBrace);
    if (sliceClearance > 0) {
      if (h.grip.angleTo(GRIP_Q_UP) < 0.01) sEvadeGrip = "up";
      else if (h.grip.angleTo(GRIP_Q_DOWN) < 0.01) sEvadeGrip = "down";
    }
    // A lower 2×2 turn sweeps the corners underneath both front and back
    // support pads. Open those digits as the square's projected width grows.
    const pocketTurn = pocketPose && !backRingLead && !holdsBackRelay ? this.active : null;
    const pushDriver = pushFinger ? h : isHomePushStyle(partnerStyle) ? partner : null;
    const equatorDriver = h.flickStyle === 'equatorNail' ? h : partnerStyle === 'equatorNail' ? partner : null;
    const equatorGrip = equatorDriver ? settledGripName(h.grip, h.gripAngle) : null;
    const equatorThumbWeight = equatorDriver && canBraceEquator(equatorGrip)
      ? sm(equatorDriver.reachT) * (equatorDriver.flickDecay || 1) : 0;
    const pocketPushSeat = sm(this.pocketPushSupport);
    let lowerClearance = 0, frontClearance = 0, upperPhase: number | undefined;
    if (pocketTurn && pocketTurn.axis !== 'x' && pocketTurn.cls !== 'whole') {
      const angle = pocketTurn.lastAngle;
      const sweep = (Math.abs(Math.cos(angle)) + Math.abs(Math.sin(angle)) - 1) / (Math.SQRT2 - 1);
      // Convert the moving face normal to the resting hand's frame. A wrist
      // turn changes which world face borders its thumb and middle pads.
      const normal = HandsRig._vTmp.copy(AXIS_VEC[pocketTurn.axis])
        .multiplyScalar(pocketTurn.cls === 'high' ? -1 : 1)
        .applyQuaternion(HandsRig._qTmp2.copy(h.grip).invert());
      if (normal.y > .99) {
        const direction = Math.sign(angle) * (pocketTurn.cls === 'high' ? 1 : -1);
        const phase = THREE.MathUtils.radToDeg(Math.abs(angle)) % 90;
        upperPhase = direction === (side === 'R' ? 1 : -1) ? 90 - phase : phase;
      }
      if (normal.y < -.99) lowerClearance = sweep * (2 - sweep);
      if (normal.z > .99) frontClearance = sweep;
    }
    const homeFront = order === 3 && side === 'R' && h.flickStyle === 'topPush' && h.flickAxis === 'z'
      && h.strokeDirection === 1 && sameLayers(h.strokeLayers, [2]) && h.flickFinger === 'index' && !isDouble
      && h.grip.angleTo(HandsRig._qIdent) < .01 && !mark && !turn?.halfTurn;
    let frontPadWeight = 1;
    let homeUpperIndex = false;
    let upperIndexDegrees = 0, upperIndexLoad = 0;
    for (const name of ["thumb", "index", "middle", "ring", "pinky"] as const) {
      const f = h.model.fingers[name];
      const pose = h.home.fingers[name];
      let c1 = pose.curl[0];
      let c2 = pose.curl[1];
      if (name === 'ring' && upperBrace > 0) {
        c1 += F_EVADE[side].ring.c1 * upperBrace;
        c2 += F_EVADE[side].ring.c2 * upperBrace;
      } else if (name === 'thumb') {
        // Seat the pad clear of the top corner as the wrist reaches up grip.
        if (order === 3) c2 -= .001 * Math.max(0, Math.sin(h.weldAxis ? h.gripAngle : wristAngle));
        if (h.flickStyle === 'frontIndexNail' && h.strokeLayers.length === 2) {
          // Give the moving front edge clearance past the driving hand's thumb pad.
          c2 -= .003 * Math.sin(2 * Math.min(HALF_PI, rawAbs)) * decayK;
        }
        if ((partnerStyle === 'frontThumbPad' || partnerStyle === 'homeThumbLift') && Math.abs(h.grip.w) > .99999) {
          // Seat the resting pad just outside the sweep before the layer moves.
          c1 += .006 * THREE.MathUtils.smoothstep(partner.reachT, 0, .9) * (partner.flickDecay || 1);
        }
        // The neutral thumb pad sits just clear of the front plane, including
        // when both hands start at home and the corner passes the resting pad.
        const frontStroke = partnerStyle === 'frontIndexNail';
        const pairedHome = frontStroke && this.cube?.order === 3 ? Math.max(0, Math.cos(this.currentWristAngle(partner))) * Math.max(0, Math.cos(wristAngle)) : 0;
        if (!wide?.backSeam || this.singleMarkSeat?.original !== 'home') c2 -= .001 * Math.max(homeBrace, pairedHome);
        if (nailStroke && Math.abs(h.grip.w) > .99999) c2 -= .0015 * sm(h.reachT) * (h.flickDecay || 1);
      }
      let c3 = pose.curl[2];
      let splay = pose.splay * sideSign;
      if (h.flickStyle === 'upperRingRelay') {
        const raised = sm(h.reachT) * decayK;
        if (name === 'thumb') c1 -= .65 * raised;
        if (name === 'middle') {
          // Keep the passage open until the ring finger has withdrawn.
          const support = h.flickDecay > 0 ? Math.sqrt(raised) : raised;
          c1 -= .13 * support;
          splay += .11 * sideSign * support;
        }
      }
      // r11 轴向扭转(FingerCurl.twist,Euler x 槽,此前恒 0):拇指 CMC 旋前 /
      // 四指指柱滚转。topPush 叠加标定的食指 twist，其余动作保持姿态层值。
      let twist = (pose.twist ?? 0) * sideSign;
      let metaCurl = 0, metaSplay = 0, metaTwist = 0;
      if (h.flickStyle === 'upperRingRelay' && name === 'middle') {
        // Open the web as the index nail rounds the rear bevel. Share
        // clearance with the palm so the middle misses the ring as well.
        const lead = sm(h.reachT) * decayK * (1 - THREE.MathUtils.smoothstep(rawAbs, .14, .52));
        splay -= .28 * sideSign * lead;
        metaSplay -= .026 * lead;
        metaCurl -= .08 * lead;
      }
      // topPush 伸指是时间驱动(reachT),层角为零的前置/回收期间也要摆位。
      let hookPose: number[] | undefined;
      let pm = pose.mid;
      if (referenceGrip) {
        const reach = this.thumbTapReach;
        const clearance = this.thumbGripClearance;
        // Keep the palm in home grip. Only the pads near U yield to its corners.
        if (name === 'thumb' && pm) {
          // Keep the middle joint flexed as the pad reaches the UFL/F sticker.
          c1 += .027 - .3348 * reach;
          c2 -= .0665 * reach;
          c3 = .03 + .2925 * reach;
          splay += .022 + .0315 * reach;
          twist += .3280 * reach;
          pm = [pm[0] - .1694 * reach, pm[1] + .1310 * reach];
        } else if (name === 'index') {
          c1 -= .18 * clearance;
          splay += .16 * clearance ** 2;
        } else if (name === 'middle') {
          splay -= .11 * clearance;
        }
      }
      if (pocketPushSeat && name === 'middle') {
        // Seat the pad once on the B-side corner before pushing. Both hands
        // hold the same pose throughout the layer turn, in either direction.
        const seat = pocketPushMiddle;
        c1 += (seat[0] - c1) * pocketPushSeat;
        c2 += (seat[1] - c2) * pocketPushSeat;
        c3 += (seat[2] - c3) * pocketPushSeat;
        splay += (seat[3] * sideSign - splay) * pocketPushSeat;
        twist += (seat[4] * sideSign - twist) * pocketPushSeat;
        pm = [THREE.MathUtils.lerp(pm?.[0] ?? 0, seat[5], pocketPushSeat),
          THREE.MathUtils.lerp(pm?.[1] ?? 0, seat[6], pocketPushSeat)];
      }
      const secondTopPush = h.flickStyle === 'topPush' && h.flickFinger2 === name;
      const topPush = h.flickStyle === "topPush" && (h.flickFinger === name || secondTopPush);
      // 本指角色与负担扫角(带符号):单指 = 全量;连拨首指钳 90°、次指接后半。
      const role = h.flickFinger === name ? 1 : h.flickFinger2 === name ? 2 : 0;
      if (pocketPose) {
        if (name === 'middle') {
          if (!pushDriver) c1 -= .18 * lowerClearance;
          if (secondTopPush) {
            // The relay is fitted from its raised seat. Interpolate from the
            // relaxed lower corner without moving its contact in quarter two.
            c1 += (.03 - POCKET_MIDDLE_CURL) * prep2T * h.reachT;
            splay += (-.105 - POCKET_MIDDLE_SPLAY) * prep2T * h.reachT * sideSign;
          }
          if (role === 2 && !secondTopPush) {
            // The relay reaches the original upper corner. Blend from the
            // lower pocket seat into its calibrated second-finger trajectory.
            c1 -= POCKET_MIDDLE_CURL * prep2T;
            if (indexHookRelay) c1 -= .003 * Math.sin(Math.PI * sRaw2) * decayK;
            if (h.flickDecay > 0) c1 -= .048 * Math.sin(Math.PI * prep2T);
            splay -= POCKET_MIDDLE_SPLAY * prep2T * sideSign;
          }
        } else if (name === 'thumb') {
          splay += .13 * lowerClearance * sideSign;
          if (role === 0) c2 -= .030 * frontClearance;
        }
      }
      // B 族静止指避让(见 BACK_EVADE 注释):backHook 期间静止的中/无名指抬离 B 面。
      if ((name === "middle" || name === "ring") && role === 0 && h.flickStyle === "backHook") {
        const ev = BACK_EVADE[side];
        const tEv = sm(Math.min(1, rawAbs / 0.12)) * decayK;
        c1 += ev.c1 * tEv;
        c2 += ev.c2 * tEv;
        c3 += ev.c3 * tEv;
        splay += ev.splay * tEv;
      }
      // U 族静止手食指离面避让(见 HOOK_INDEX_EVADE 注释):弹指发生在另一只
      // 手上,本手无 flick 状态,进度走 tick 推进的 indexEvade(role===0 兜住
      // 「上一步避让还在回落、本手食指已开始弹下一步」的重叠帧)。
      if (name === "index" && role === 0 && h.indexEvade > 0) {
        const ev = HOOK_INDEX_EVADE[side];
        c1 += ev.c1 * h.indexEvade;
        c2 += ev.c2 * h.indexEvade;
        c3 += ev.c3 * h.indexEvade;
        splay += ev.splay * h.indexEvade;
      }
      // FTN @pin 钉指(weld 前置贴块,见 WELD_PIN):就位/收指时间驱动,weld
      // 段 pinReachT 保持 1,姿态随手刚体转。transit = sin(π·t) 转移凸包。
      if (name === h.pinFinger && h.pinReachT > 0) {
        const pinPose = WELD_PIN[side][name];
        if (pinPose) {
          const t = sm(h.pinReachT);
          c1 += pinPose.c1 * t;
          c2 += pinPose.c2 * t;
          c3 += pinPose.c3 * t;
          splay += pinPose.splay * t;
          const tr = Math.sin(Math.PI * h.pinReachT);
          c1 += WELD_PIN_TRANSIT.c1 * tr;
          c2 += WELD_PIN_TRANSIT.c2 * tr;
          c3 += WELD_PIN_TRANSIT.c3 * tr;
          splay += WELD_PIN_TRANSIT.splay * tr;
        }
      }
      // @pin 期间中指收避(见 WELD_PIN_MID_TUCK):weld 静区扫掠安全前提。
      if (name === "middle" && h.pinFinger === "index" && h.pinReachT > 0) {
        c1 += WELD_PIN_MID_TUCK * sm(h.pinReachT);
      }
      // D 族静止手无名指避让(见 LOW_EVADE 注释):弹指发生在
      // 另一只手上,进度走 tick 推进的 lowEvade(role===0 兜重叠帧,同上)。
      // splay 两手镜像符号已烘入表内,不 ×sideSign。
      if (name === "ring" && role === 0 && h.lowEvade > 0) {
        const ev = LOW_EVADE[side][name];
        c1 += ev.c1 * h.lowEvade;
        c2 += ev.c2 * h.lowEvade;
        c3 += ev.c3 * h.lowEvade;
        splay += ev.splay * h.lowEvade;
      }
      // B 族静止手「食指 + 中指」单指避让(见 B_EVADE 注释):弹指发生在另一只
      // 手上,进度走 tick 推进的 bEvade。`role===0 || flickDecay>0` 同 F/S 族:
      // 上一步本手弹指还在回落时 role 仍是 1/2,只认 role===0 会漏掉这段 ——
      // 2026-07-25 真实播放 "U2 B2" 相接实测 R 食指被 B 层扫 3.3U(3 帧)。
      if ((name === "index" || name === "middle") && (role === 0 || h.flickDecay > 0) && h.bEvade > 0) {
        const ev = B_EVADE[side][name];
        c1 += ev.c1 * h.bEvade;
        c2 += ev.c2 * h.bEvade;
        c3 += ev.c3 * h.bEvade;
        splay += ev.splay * h.bEvade;
      }
      // F 族遗留分支单指避让(见 F_EVADE 注释):受害不分弹指手,两手同走
      // tick 推进的 fEvade,按本手握姿选指;splay 镜像符号已烘入表内,不
      // ×sideSign。role===0 兜重叠帧;弹指手指自身在 decay 段(flickDecay>0)
      // 也要吃 evade —— 同类连发(F 接 F')时上一步的弹指拇指正随 decayK 回落
      // 回 home 位,恰落进下一步的扫掠区(真实播放 oracle 实测 10.6U),且
      // decay 清零瞬间 role 0 才生效会造成单帧姿态跳变;正在扫的弹指
      // (flickDecay===0)不避,指尖要沿面扫。
      if ((role === 0 || h.flickDecay > 0) && supportEvade > 0 && fEvadeGrip !== null
        && (fEvadeGrip === "up" ? name === "thumb" || name === "ring" : name === "index")) {
        const ev = F_EVADE[side][name as "thumb" | "ring" | "index"];
        c1 += ev.c1 * supportEvade;
        c2 += ev.c2 * supportEvade;
        c3 += ev.c3 * supportEvade;
        splay += ev.splay * supportEvade;
      }
      // S 族 up/down 握「拇指 + 中指」单指避让(见 S_EVADE 注释):受害不分
      // 弹指手,两手同走 tick 推进的 sEvade,按本手握姿选指(home 握不动);
      // splay 镜像符号已烘入表内,不 ×sideSign。role===0 兜重叠帧;弹指手指
      // 自身在 decay 段(flickDecay>0)也吃 evade(同 F_EVADE:同类连发时
      // 上一步弹指中指随 decayK 回落恰落进下一步扫掠区,且免 decay 清零瞬间
      // 的单帧姿态跳变);正在扫的弹指中指(flickDecay===0)不避,自己扫开。
      if ((role === 0 || h.flickDecay > 0) && sliceClearance > 0 && sEvadeGrip !== null
        && (name === "thumb" || name === "middle")) {
        const ev = S_EVADE[side][name];
        c1 += ev.c1 * sliceClearance;
        c2 += ev.c2 * sliceClearance;
        c3 += ev.c3 * sliceClearance;
        splay += ev.splay * sliceClearance;
      }
      // E 族双手「拇指 + 中指」单指避让(见 MID_EVADE 注释):受害不分弹指手,
      // 两手同走 tick 推进的 midEvade(role===0 兜重叠帧,同上)。
      if ((name === "thumb" || name === "middle") && role === 0 && h.midEvade > 0) {
        const ev = MID_EVADE[side][name];
        const weight = h.midEvade * (name === 'thumb' ? 1 - equatorThumbWeight : 1);
        c1 += ev.c1 * weight;
        c2 += ev.c2 * weight;
        c3 += ev.c3 * weight;
        splay += ev.splay * weight;
      }
      // E 族弹指无名指扫掠抬离(见 MID_EVADE 注释):legacy 勾弯标定于旧整手
      // dodge=62 之下,dodge 归零后扫掠中段 / softClamp 保持段 / 回撤会探进
      // E 带(裸基线 4.3~4.8U),叠一层沿 B 面外法线(−z)的基节伸展偏置。
      // !flickStyle 挡掉 styled hook(D 族无名指有自己的贴面 fit)。
      if (name === "ring" && role === 1 && !h.flickStyle && h.midEvade > 0) {
        const ev = MID_EVADE[side].ring;
        c1 += ev.c1 * h.midEvade;
        c2 += ev.c2 * h.midEvade;
        c3 += ev.c3 * h.midEvade;
        splay += ev.splay * h.midEvade;
      }
      const share = !isDouble ? (role === 1 ? flickA : 0) : (role === 1 ? amt1 : amt2) * rawSign;
      const engaged = role === 1
        ? (h.reachT > 0 || share !== 0)
        : role === 2 && (prep2T > 0 || share !== 0 || (isMiddleSliceStroke(h.flickStyle) && h.reachT > 0));
      const release = name === 'index' && this.upperIndexReturn?.hand === side ? this.upperIndexReturn : undefined;
      if (release) {
        homeUpperIndex = true;
        hookPose = homeIndexHook(release.degrees, 1 - release.remaining, true, 3);
        [c1, c2, c3] = hookPose;
        splay = hookPose[3] * sideSign;
        twist = hookPose[4] * sideSign;
        [metaCurl, metaSplay, metaTwist] = hookPose.slice(5, 8);
      } else if (!middlePrimeRelay && (engaged || backRingLead && name === 'pinky') && h.flickStyle !== 'pocketThumbLift') {
        // 弹指(前后钳形握姿)分扫法,匹配接触点处层面的真实运动方向:
        //  拇指(F 族):折叠的中节展开 → 沿 F 面向上大扫幅;
        //  y 轴(U/D/E,食指/无名指)与 hook/backHook:层动水平朝本手掌心 →
        //  向掌心勾弯横拉(真实拨 U 是「勾」;反向伸展会向手背过伸 —— 用户报障);
        //  downPush/upPush:压面推层(FINGERTRICKS §4.3/§4.5);
        //  x/z 轴中指(M/B/S 族):接触立柱处层动是竖直的 → splay 竖扫为主。
        const open = Math.min(1, Math.abs(share) / HOOK.open);
        const angle = THREE.MathUtils.radToDeg(rawAbs);
        if (h.flickStyle === 'downFrontIndexNail' && name === 'index') {
          hookPose = nailPushPose('index', angle, sm(h.reachT), decayK, fingerChannels(pose));
        } else if (h.flickStyle === 'frontIndexNail' && name === 'index') {
          hookPose = frontIndexNailPose(angle, sm(h.reachT), h.flickDecay, frontNailPath);
        } else if (h.flickStyle === 'backThumbPad' && name === 'thumb') {
          hookPose = backThumbPadPose(angle, sm(h.reachT), h.flickDecay);
        } else if (h.flickStyle === 'homeThumbLift' && name === 'thumb') {
          hookPose = homeThumbLiftPose(angle, sm(h.reachT), h.flickDecay);
        } else if (h.flickStyle === 'frontThumbPad' && name === 'thumb') {
          hookPose = frontThumbPadPose(angle, sm(h.reachT), h.flickDecay);
        } else if (h.flickStyle === 'upperRingRelay' && (name === 'index' || name === 'ring')) {
          hookPose = upperRingRelayPose(name, angle, sm(h.reachT) * decayK, fingerChannels(pose));
        } else if (h.flickStyle === 'equatorNail' && name === 'index' || h.flickStyle === 'bottomCornerPad' && name === 'ring' || h.flickStyle === 'backWideSeam' && (name === 'ring' || name === 'pinky')) {
          hookPose = fingerChannels(pose);
        } else if (h.flickStyle === 'lowerRingNail' && name === 'ring') {
          hookPose = nailPushPose('ring', angle, sm(h.reachT), decayK, fingerChannels(pose));
        } else if (pushFinger && name === pushFinger && h.flickFinger === pushFinger) {
          hookPose = homePushPose(pushFinger, angle, sm(h.reachT), decayK, fingerChannels(pose), order);
        } else if (h.flickStyle === 'lowerHook' && (name === 'ring' || name === 'pinky')) {
          const bottomRelay = isDouble && h.flickAxis === 'y' && h.strokeLayers.length === 1 && h.flickLayer === 'low';
          hookPose = backRingLead || sharedCornerRelay ? fingerChannels(pose)
            : lowerHookPose(name, angle, isDouble, sm(h.reachT), decayK, fingerChannels(pose), bottomRelay ? order : 0);
        }
        if (hookPose) {
          [c1, c2, c3] = hookPose;
          splay = hookPose[3] * sideSign;
          twist = hookPose[4] * sideSign;
          [metaCurl, metaSplay, metaTwist] = hookPose.slice(5, 8);
        } else if (isMiddleSliceStroke(h.flickStyle) && !(order === 3 && role === 2 && name === 'middle')) {
          const reverseFour = order === 4 && h.flickStyle === 'middleSliceNail' && !isDouble;
          const p = reverseFour
            ? middleSlicePose('middleSlicePad', false, false, Math.max(0, 90 - sliceDegrees), h.reachT, decayK, fingerChannels(pose), order)
            : middleSlicePose(h.flickStyle, role === 2, isDouble, sliceDegrees, h.reachT, decayK, fingerChannels(pose), order);
          [c1, c2, c3, splay, twist, metaCurl, metaSplay, metaTwist] = p;
          if (p.length > 8) pm = [p[8], p[9]];
          if (side === 'R') { splay = -splay; twist = -twist; }
        } else if (nailStroke) {
          [c1, c2, c3] = nailStroke;
          splay = nailStroke[3] * sideSign;
          [metaCurl, metaSplay] = nailStroke.slice(4, 6);
        } else if (isMixedPush(h.flickStyle)) {
          const release = h.flickDecay > 0 ? 1 - h.flickDecay : 0;
          const p = mixedGripPose(h.flickStyle, h.reachT, THREE.MathUtils.radToDeg(rawAbs), release, order);
          [c1, c2, c3] = p;
          splay = p[3] * sideSign;
          twist = p[4] * sideSign;
          pm = [p[5], p[6]];
        } else if (h.flickStyle === 'reverseRingHook' && name === 'ring') {
          const fit = HOOK_FOLLOW[side].hook_ring;
          const travel = 1 - sRaw1;
          const reach = sm(h.reachT);
          c1 += fitAt(fit, 'c1', travel) * reach;
          c2 += fitAt(fit, 'c2', travel) * reach;
          c3 += fitAt(fit, 'c3', travel) * reach;
          splay += fitAt(fit, 'splay', travel) * reach;
        } else if ((h.flickStyle === 'indexHook' || h.flickStyle === 'reverseIndexHook') && name === 'index') {
          const reverse = h.flickStyle === 'reverseIndexHook';
          const degrees = reverse ? Math.max(0, 90 - THREE.MathUtils.radToDeg(rawAbs)) : THREE.MathUtils.radToDeg(rawAbs);
          const release = reverse ? 1 - h.reachT : h.flickDecay > 0 ? 1 - h.flickDecay
            : turn?.frontHandoff && turn.axis === 'y' ? frontHandoffRelease(rawAbs) : 0;
          homeUpperIndex = order === 3 && !reverse && !isDouble
            && h.flickAxis === 'y' && h.strokeLayers.length === 1 && h.strokeLayers[0] === 2
            && h.grip.angleTo(HandsRig._qIdent) < .01 && opposite.grip.angleTo(HandsRig._qIdent) < .01;
          const upperQuarter = !reverse && !isDouble && h.flickAxis === 'y'
            && h.strokeLayers.length === 1 && h.flickLayer === 'high';
          // A render frame can cross the release key. Sample the fitted nail pose
          // at that key before recording it, even if the layer is already further along.
          const sampleDegrees = this.restPlan?.captureUpperIndex === side ? (this.restPlan.turn.upperFrontRelay === 'unload' ? LEFT_UPPER_STANDBY_DEGREES : HOME_U_RELEASE_DEGREES) : degrees;
          hookPose = this.restPlan?.captureUpperIndex === side && sampleDegrees === HOME_U_RELEASE_DEGREES && release === 0
            ? waitingIndexPose : homeIndexHook(sampleDegrees, release, homeUpperIndex, upperQuarter ? order : 0);
          [c1, c2, c3] = hookPose;
          if (sampleDegrees >= HOME_U_RELEASE_DEGREES && (restoreUpperStandby
            || side === 'L' && turn?.axis === 'y' && this.restPlan?.turn.upperFrontRelay === 'unload')) {
            // Once the nail unloads, keep the phalanges curled while the
            // knuckle clears the upper edge. F′ takes over from that shape.
            const hold = THREE.MathUtils.smootherstep(sampleDegrees, 74, LEFT_UPPER_STANDBY_DEGREES);
            c1 = THREE.MathUtils.lerp(c1, .66, hold);
            c2 = THREE.MathUtils.lerp(c2, .88, hold);
            c3 = THREE.MathUtils.lerp(c3, 1.05, hold);
          }
          splay = hookPose[3] * sideSign;
          if (pocketPose) {
            // The larger corner sticker has a wider margin at its outer edge.
            // Keep the pad seated as contact rolls toward the nail.
            const contact = THREE.MathUtils.smoothstep(degrees, 15, 28)
              * (1 - THREE.MathUtils.smoothstep(degrees, 37, 47));
            c1 += .004 * contact * (1 - release);
            splay -= .015 * contact * (1 - release) * sideSign;
            const handoff = THREE.MathUtils.smoothstep(degrees, 49, 54)
              * (1 - THREE.MathUtils.smoothstep(degrees, 56, 62));
            c1 += .001 * handoff * (1 - release);
          }
          twist = hookPose[4] * sideSign;
          [metaCurl, metaSplay, metaTwist] = hookPose.slice(5, 8);
        } else if (topPush && h.flickAxis === 'z' && h.flickLayer === 'mid') {
          // The slice uses the pad, then the nail edge, before the index folds back.
          const home = [pose.curl[0], pose.curl[1], pose.curl[2], pose.splay, 0, 0, 0, 0];
          const returning = h.flickDecay > 0 ? 1 - h.flickDecay
            : h.reachTarget === 0 && rawAbs > 0 ? 1 : 0;
          const p = sliceIndexPose(rawAbs * 180 / Math.PI, returning, h.reachT, home, TOP_PUSH, order, h.sliceSideExit, this.cube?.instancedRenderer?.stickerSurfaceHeight);
          [c1, c2, c3] = p;
          splay = p[3] * sideSign;
          twist = ((pose.twist ?? 0) + p[4]) * sideSign;
          [metaCurl, metaSplay, metaTwist] = p.slice(5);
        } else if (topPush) {
          // 食指下按(home 握 F 族及上手 U):reach(时间驱动)先抬(splay 竖直离开
          // B 面)后卷(c1 大幅前卷 + 中末节拉直,指链横越 U 面上方),指尖
          // 落到起拨贴纸上方。转动段物理跟随:press 从转动
          // 一开始压满(推动=接触),食指关节跟随、手掌固定;释放段
          // (releaseAt 后)press 渐出 + releaseLift 抬离扫掠区,层滑行收尾。
          // 收指 reachT 倒放同路径。
          // Upper-grip U has a different supporting thumb and contact plane.
          const frontStroke = h.flickAxis === 'z';
          const upperIndexStroke = !frontStroke && h.upperIndexRoll;
          const FW = frontStroke ? FRONT_INDEX_FOLLOW : upperIndexStroke ? UP_INDEX_FOLLOW : TOP_PUSH_FOLLOW[side];
          const strokeAngle = secondTopPush ? sRaw2 * HALF_PI : rawAbs;
          const frontReturn = strokeAngle >= TOP_PUSH.retreatSplit
            && (strokeAngle > HALF_PI || h.flickDecay > 0 || h.reachTarget === 0);
          const homeFrontRelease = homeFront || side === 'L' && order === 3 && frontStroke && !mark && !isDouble
            && h.strokeDirection === -1 && sameLayers(h.strokeLayers, [2]) && h.grip.angleTo(HandsRig._qIdent) < .01
            && (this.restPlan?.nextGesture?.kind === 'weld' && !this.restPlan.nextGesture.hands.includes(side)
              || this.restPlan && !this.restPlan.next && !this.restPlan.continuesWithoutLookahead);
          const earlyExit = homeFrontRelease && strokeAngle >= THREE.MathUtils.degToRad(HOME_F_RELEASE_DEGREES);
          const pathAngle = frontReturn ? Math.min(strokeAngle, HALF_PI) : secondTopPush ? strokeAngle : topEffRaw;
          const reach = frontReturn && h.reachTarget === 0 ? 1 : secondTopPush ? prep * h.reachT : h.reachT;
          // Start the front sweep while the finger is still rising. This keeps
          // the tip moving over the edge instead of pausing at the top.
          const initialLift = sm(Math.min(1, reach / TOP_PUSH.liftIn));
          const liftT = frontStroke ? (initialLift + sm(reach)) / 2 : initialLift;
          const sweepT = sm(Math.max(0, (reach - TOP_PUSH.sweepStart) / (1 - TOP_PUSH.sweepStart)));
          // reach 早段微伸(sin 包络):抬升弧面稍向内斜,顶着 B 面上沿滑会
          // 蹭进 2.65U(oracle),c1 退一点让指腹离面爬升。
          const backOffPhase = Math.min(1, reach / .35);
          const backOff = Math.sin(Math.PI * backOffPhase) * TOP_PUSH.backOff
            * (1 - THREE.MathUtils.smoothstep(backOffPhase, .62, 1));
          // 接触跟随:指腹跟随起拨处的实体贴纸(全程接触规格),knot 曲线随
          // 弧位置 φ_eff 展开(knot0 即按压姿,reach 到位即贴住);release(F2
          // 第二象限)/ 收指沿同曲线倒放 —— φ_eff 退回 = 手指原路撤离,见
          // topPushArcPhi 注释。
          const phi = topPushArcPhi(pathAngle);
          // As the nail rolls down the sticker, leave the web between the
          // stationary middle and active index room to fold.
          frontPadWeight = 1 - THREE.MathUtils.smoothstep(phi,
            THREE.MathUtils.degToRad(50), THREE.MathUtils.degToRad(68));

          // U first withdraws beneath the fixed U5 thumb, then lifts away. An
          // immediate lift intersects the thumb with the index nail on release.
          const relLift = upperIndexStroke ? topPushReleaseLift(pathAngle, .75, .25) : topPushReleaseLift(pathAngle, .4);
          const followGate = sm(reach);
          if (upperIndexStroke) {
            upperIndexDegrees = THREE.MathUtils.radToDeg(phi);
            upperIndexLoad = followGate * (1 - topPushRelease(pathAngle));
            pm = [followAt(UP_INDEX_FOLLOW.midTwist, phi) * followGate, followAt(UP_INDEX_FOLLOW.midSplay, phi) * followGate];
          }
          c1 += sweepT * TOP_PUSH.c1 - backOff + followAt(FW.c1, phi) * followGate;
          c2 += sweepT * TOP_PUSH.c2 + followAt(FW.c2, phi) * followGate;
          c3 += sweepT * TOP_PUSH.c3 + followAt(FW.c3, phi) * followGate;
          // 抬升方向 = 世界 +y;splay 局部符号在镜像资产下左右相反,×sideSign
          // (R 实测 splay 负=抬升;L 反之)。releaseLift 挂 followGate:活跃段
          // 恒 1 无影响,收指段随 reach 渐出(从带抬离的按压位平滑归位)。
          const releaseLift = upperIndexStroke ? TOP_PUSH.releaseLift : .235 - .125 * THREE.MathUtils.smoothstep(topPushRelease(pathAngle), .65, 1);
          splay += (liftT * TOP_PUSH.lift + relLift * releaseLift * followGate
            + (upperIndexStroke ? .18 : .075) * Math.sin(Math.PI * reach) ** 2
            + followAt(FW.splay, phi) * followGate) * sideSign;
          twist += followAt(FW.twist, phi) * followGate * sideSign;
          metaCurl = followAt(FW.metaCurl, phi) * followGate;
          metaSplay = followAt(FW.metaSplay, phi) * followGate;
          metaTwist = followAt(FW.metaTwist, phi) * followGate;
          if (!upperIndexStroke) metaSplay += .055 * relLift * followGate;
          if (homeFront) {
            const degrees = THREE.MathUtils.radToDeg(phi);
            // Share the approach between the hinges. Ease into the measured
            // sticker path over the first few degrees of the stroke.
            const approach = followGate * (1 - THREE.MathUtils.smootherstep(phi, 0, HOME_FRONT_APPROACH_END));
            c1 -= .039 * approach;
            c2 += .09 * approach;
            c3 -= .048 * approach;
            const cornerClearance = THREE.MathUtils.smootherstep(degrees, 3, 3.7)
              * (1 - THREE.MathUtils.smootherstep(degrees, 4, 5.5));
            // Keep the knuckle low in transit, then clear the stationary edge as the pad loads U8.
            const spread = THREE.MathUtils.lerp(-.035, .0176, sweepT) + .0016 * cornerClearance;
            splay += spread * approach * sideSign;
            const roll = homeFrontNailRoll(degrees);
            c2 += .07 * roll.curl * followGate;
            c3 += .22 * roll.curl * followGate;
            splay += roll.splay * sideSign * followGate;
            frontPadWeight = 1 - THREE.MathUtils.smoothstep(degrees, 35, HOME_F_NAIL_DEGREES);
          }
          if (frontReturn || earlyExit) {
            // F2 uses the second quadrant for most of its withdrawal. A
            // quarter starts here on commit; both finish on the recovery clock.
            const upperDouble = h.flickAxis === 'y' && strokeAngle > HALF_PI;
            const layerTravel = THREE.MathUtils.clamp((strokeAngle - HALF_PI) / HALF_PI, 0, 1);
            // Upper U2 only spends the unplayed part of quadrant two on its decay clock.
            const travel = .8 * (upperDouble && h.flickDecay > 0 ? 1 - h.flickDecay : layerTravel);
            const retreat = secondTopPush ? 1 - h.reachT
              : h.reachTarget === 0 ? 1 - (upperDouble ? 1 : .4) * h.reachT
              : !upperDouble && h.flickDecay > 0 ? .6 * (1 - h.flickDecay) : 0;
            const withdrawal = sm(travel + (1 - travel) * retreat);
            const early = earlyExit ? .24 * THREE.MathUtils.smoothstep(THREE.MathUtils.radToDeg(strokeAngle), HOME_F_RELEASE_DEGREES, 90) : 0;
            const t = early + (1 - early) * withdrawal;
            if (upperIndexStroke) upperIndexLoad = 1 - t;
            const departure = [c1, c2, c3, splay * sideSign, twist * sideSign - (pose.twist ?? 0),
              metaCurl, metaSplay, metaTwist];
            const p = frontIndexReturn(pose, departure, t);
            [c1, c2, c3] = p;
            splay = p[3] * sideSign;
            twist = ((pose.twist ?? 0) + p[4]) * sideSign;
            [metaCurl, metaSplay, metaTwist] = p.slice(5);
            frontPadWeight = THREE.MathUtils.lerp(frontPadWeight, 1, THREE.MathUtils.smoothstep(t, 0, .28));
          }
        } else if (h.flickStyle === "downPush") {
          // Absolute author-space finger poses; the other fingers and palm stay fixed.
          const finger = name === "middle" ? "middle" : "index";
          const home = [pose.curl[0], pose.curl[1], Math.max(.03, pose.curl[2]), pose.splay, 0, 0, 0, 0];
          const retreat = h.flickDecay > 0 ? 1 - h.flickDecay : 0;
          const p = frontDownPose(finger, rawAbs * 180 / Math.PI, isDouble, retreat, home, upperMiddleRelay, frontRelay, seatedHandoff);
          const downFrontSingle = order === 3 && !isDouble && name === 'index' && h.flickAxis === 'z' && sameLayers(h.strokeLayers, [2]);
          if (downFrontSingle && h.reachT > 0) {
            // Shape the fingertip before the pad takes the load and join the
            // calibrated contact path as the front corner starts to turn.
            const seat = sm(h.reachT) * (1 - sm(retreat)) * (1 - THREE.MathUtils.smoothstep(angle, 0, 15));
            p[0] -= (.112 - .018 * THREE.MathUtils.smoothstep(angle, 0, 12)) * seat;
            p[1] += .09 * seat;
            p[2] += .20 * seat;
          }
          if (downFrontSingle && side === 'R' && (this.restPlan?.next || this.restPlan?.continuesWithoutLookahead)
            && !this.hasHalfTurnReturn(side) && !this.needsReleasedDigit(this.restPlan.next, side, 'index')) {
            // Fold the unloaded fingertip before the wrist carries its last F pose.
            const tuck = THREE.MathUtils.smootherstep(rawAbs, THREE.MathUtils.degToRad(72), HALF_PI);
            p[1] += .03 * tuck;
            p[2] += .17 * tuck;
            p[3] += .18 * tuck;
          }
          if (retreat > 0 && downFrontSingle) {
            // Once the nail is unloaded, open the knuckle and let the two
            // finger hinges curl around the corner before the wrist carries it.
            const curl = THREE.MathUtils.smoothstep(retreat, 0, FRONT_INDEX_CLEARANCE_END)
              * (1 - THREE.MathUtils.smoothstep(retreat, FRONT_INDEX_CLEARANCE_END, .8))
              * THREE.MathUtils.smoothstep(rawAbs, Math.PI / 3, Math.PI / 2);
            p[0] -= .23 * curl;
            p[1] += .26 * curl;
            p[2] += .21 * curl;
          }
          [c1, c2, c3] = p;
          splay = p[3] * sideSign;
          twist = ((pose.twist ?? 0) + p[4]) * sideSign;
          [metaCurl, metaSplay, metaTwist] = p.slice(5);
          if (this.wideSupport?.upperRelay && !this.wideSupport.fixedUpperRelay && h.flickDecay > 0) {
            // At middle-row height the side and back faces extend above the fingertips.
            // Withdraw the middle around the side first, then the index around the back corner.
            const t = 1 - h.flickDecay;
            metaCurl -= finger === 'middle'
              ? .085 * THREE.MathUtils.smoothstep(t, 0, .13) * (1 - THREE.MathUtils.smoothstep(t, .16, .31))
              : .007 * THREE.MathUtils.smoothstep(t, .61, .70) * (1 - THREE.MathUtils.smoothstep(t, .78, .87));
          }
        } else if (name === "thumb") {
          c1 -= open * 0.25;
          c2 -= open * 0.9;
          c3 -= open * 0.35;
        } else if (h.flickStyle === "hook" || h.flickStyle === "backHook" || h.flickAxis === "y") {
          // 「勾」的合成(y 族默认;双中手接触样式 hook 含连拨;B'/B 背钩
          // backHook 同族 —— B 面顶带在 z 旋转下切向水平移动,勾法同 U):
          // 基节伸展把指尖抬离层面(位置上退,不扎进转动层),中/末节加弯给出
          // 可见的向掌心勾弯(用户规格:拨 U 手指要弯,禁向手背反弓)。
          if (role === 2 && prep2T > 0) {
            // 连拨次指就位(U2 中指上探 / D2' 无名指让位 / B2 中指上探顶带);
            // 键按样式区分(hook 与 backHook 的中指就位目标不同)。
            const p = HOOK_PREP[strokeSide][`${h.flickStyle}_${name}`];
            if (p) {
              c1 += p.c1 * prep2T;
              c2 += p.c2 * prep2T;
              c3 += p.c3 * prep2T;
              splay += p.splay * prep2T * sideSign;
              // 中指准备时侧让；起点和交接点的附加侧展都为零。
              if (indexHookRelay) splay -= .85 * prep2T * (1 - prep) * sideSign;
            }
          }
          if (name === "pinky" && h.reachT > 0) {
            // D2' 首指小指:前置伸至 D 层 BDR 接触位(prepareTwist reach)
            const smR = sm(h.reachT);
            c1 += PINKY_REACH.c1 * smR;
            c2 += PINKY_REACH.c2 * smR;
            c3 += PINKY_REACH.c3 * smR;
            splay += PINKY_REACH.splay * smR * sideSign;
          }
          // 接触样式且有标定跟随曲线 → 二次型跟随(贴面);否则回退旧勾弯。
          const fit = h.flickStyle
            ? HOOK_FOLLOW[strokeSide][`${h.flickStyle}_${name}${role === 2 ? "2" : ""}`] : undefined;
          if (fit) {
            const s = role === 2 ? sRaw2 : (isDouble ? sRaw1 : Math.min(rawAbs, HALF_PI) / HALF_PI);
            // 钉角 M 端姿的 per-style 回撤覆盖(见 RETREAT_LIFT_STYLED):贴块
            // 提交姿 pad 离贴纸只 ~1.4U,fit(1)×decayK 的第一帧就往贴纸里拉
            // (oracle 实测 0.8U)—— 攻窗(decayK ∈ [0.88,1])先钳 kFit=1 保持
            // 提交姿,等回撤凸包升满再沿直线衰减;凸包包络仍走 decayK。
            const returningLead = indexHookRelay && role === 1 && h.flickDecay > 0;
            const rlS = h.flickDecay > 0
              ? RETREAT_LIFT_STYLED[side][returningLead ? 'hook_indexRelay'
                : `${h.flickStyle}_${name}${role === 2 ? "2" : ""}`] : undefined;
            const fitHold = rlS ? Math.min(1, decayK / .88) : decayK;
            // 首指已离块，接近中握时平滑收去退场姿，避免指尖沿直线切过块角。
            const kFit = returningLead ? sm(fitHold) : fitHold;
            c1 += fitAt(fit, "c1", s) * kFit;
            c2 += fitAt(fit, "c2", s) * kFit;
            c3 += fitAt(fit, "c3", s) * kFit;
            splay += fitAt(fit, "splay", s) * kFit * strokeMirror; // 每手独立标定,含侧向符号
            // U2 首指沿较短的弧线提前让开角 M，给接力中指留出空间。
            // 此后保持到提交，避免来料角块扫过食指。
            if (role === 1 && isDouble && h.flickStyle === "hook" && name === "index") {
              const ex = sm(Math.min(1, sRaw2 / HOOK_EXIT.window)) * kFit;
              c1 += HOOK_EXIT.c1 * ex;
              c2 += HOOK_EXIT.c2 * ex;
              c3 += HOOK_EXIT.c3 * ex;
              splay += HOOK_EXIT.splay * ex * sideSign;
            }
            // B2/B2' 连拨首指退场(BACK_EXIT 注释):Q1 末端姿在角柱扫掠环带
            // 内(径向 ~105U),Q2 前 20% 内沿 −z 拉出;splay 符号已烘入表。
            if (role === 1 && isDouble && h.flickStyle === "backHook" && name === "index") {
              const bx = BACK_EXIT[strokeSide];
              const ex = sm(Math.min(1, sRaw2 / HOOK_EXIT_IN)) * kFit;
              c1 += bx.c1 * ex;
              c2 += bx.c2 * ex;
              c3 += bx.c3 * ex;
              splay += bx.splay * ex * strokeMirror;
            }
            if (h.flickDecay > 0) {
              // 包络说明见 downPush 分支同款注释;非钉角样式回落默认 RETREAT_LIFT。
              // 首指已让位，可以放慢抬离；中指仍按贴块端姿的时序退回。
              const attack = returningLead ? .25 : .12;
              const lift = sm(Math.min(1, (1 - decayK) / attack)) * sm(Math.min(1, decayK / .15)) * s;
              const rl: { c1: number; c2: number; c3: number; splay?: number } = rlS ?? RETREAT_LIFT;
              c1 += rl.c1 * lift;
              c2 += rl.c2 * lift;
              c3 += rl.c3 * lift;
              splay += (rl.splay ?? 0) * lift;
            }
          } else {
            c1 += HOOK.c1 * open;
            c2 += HOOK.c2 * open;
            c3 += HOOK.c3 * open;
            splay += softClampAngle(share) * HOOK.drift * (side === "R" ? 1 : -1) * sideSign;
          }
        } else {
          // x/z 族竖扫。世界系扫向:z 族(B/S)两手各推自己那根立柱,方向随
          // dir 与手绑定(右列 down=dir 正);x 族(M/E' 同轴)绕 x 转时整个
          // B 面同向竖移,与手无关 —— 先算世界竖向 vy,再按「右手 splay 正
          // = 世界向下 / 左手相反」换算符号(不能用镜像对称公式:绕 x 的旋转
          // 在 x=0 镜像下不变,两手需求会打架,推导见 memory)。
          c1 -= open * 0.15;
          c2 -= open * 0.25;
          c3 -= open * 0.3;
          const vy = (h.flickAxis === "z" && side === "L" ? 1 : -1) * Math.sign(share);
          splay += (side === "R" ? -1 : 1) * vy * 0.45 * Math.abs(share);
        }
      }
      // 换手张手:行程中段把弯曲压掉大半(见 regripOpen 注释),指尖伸展
      // 离开抓握半径;splay 不动(横向散开会互相打架)。
      // The thumb and a support finger take the intermediate hold. Free fingers
      // remain clear while the opposite hand passes around that corner.
      const supportDigit = mixedHandoff && side === 'L' ? 'ring' : 'index';
      const sharedCorner = h.recoverQuat.z < 0 ? name === 'index' : name === 'ring' || name === 'pinky';
      const opening = Math.max(name === 'thumb' || name === supportDigit ? pinchOpen : regripOpen,
        sharedCorner ? edgeLift : 0);
      if (transfer && h.weldAxis === 'y' && name === 'thumb' && side === 'L') {
        c1 -= .95 * Math.sqrt(transfer);
        splay += .36 * Math.sqrt(transfer);
      }
      if (transfer && h.weldAxis === 'z' && side === 'R') {
        // Clear the opposite fingertips while retaining the middle pad.
        if (name === 'index') c1 -= .76 * transfer ** 4;
        if (name === 'middle') c1 += .009 * Math.min(1, transfer * 4);
      }
      const upper = this.wideSupport?.homeUpper ? this.wideSupport : null;
      const upperPose = upper?.homeUpperPose(name, side !== upper.hand);
      const openSeatedPose = opening > 0 && upper?.regripLanding && upperPose;
      if (opening > 0 && !openSeatedPose)
        [c1, c2, c3, splay] = openForRegrip(name, sideSign, opening, c1, c2, c3, splay);
      if (pocketTurn?.axis === 'z' && h.flickStyle === 'backHook' && name === 'index' && role === 1) {
        // Clear the far corner near the end of a back flick.
        const degrees = THREE.MathUtils.radToDeg(rawAbs);
        c1 -= .006 * THREE.MathUtils.smoothstep(degrees, 55, 70)
          * (1 - THREE.MathUtils.smoothstep(degrees, 80, 90));
      }
      const clearance = stillBackSupport && backNailSupportLift[mark.plan.clearance[side]][name];
      if (clearance) {
        const weight = mark.backBraceWeight;
        c1 += clearance[0] * weight;
        splay += clearance[1] * sideSign * weight;
      }
      const restingBackIndex = mark?.backMiddleNail && name === 'index';
      // The marked stroke moves the middle finger and lifts its neighbouring index.
      // The thumb and ring retain the stationary column while these two follow the stroke.
      const columnStrokeFinger = (wide?.betweenColumnTurns || wide?.upperFingerReturn) && mark?.plan.profile.singleUpper
        && mark.plan.hand === side && (name === 'middle' || name === 'index');
      let markedPose = equatorThumbWeight > 0 && equatorGrip === 'home' && name === 'thumb'
        ? fingerChannels(pose).map((v, i) => THREE.MathUtils.lerp(v, widePinchRest.thumb[i], equatorThumbWeight))
        : frontThumbSeat > 0 && name === 'thumb'
        ? fingerChannels(pose).map((v, i) => THREE.MathUtils.lerp(v, frontDownThumb[i], frontThumbSeat))
        : fixedRelay ? fixedRelay.fixedUpperPose(name, side !== fixedRelay.hand)
        : upper ? upperPose : backThumbBrace
          ? backThumbBracePose(name, pose, mark.backBraceWeight)
          : (wide && !columnStrokeFinger) || stillBackSupport || restingBackIndex ? undefined : mark?.pose(side, name, !!lowerSupport || pinch > 0);
      // Keep both relay phalange chains on their authored paths through withdrawal.
      const columnRelayFinger = wide?.pinchColumns && wide.upperApproach && role
        && h.flickAxis === 'y' && h.flickStyle === 'downPush' && h.flickFinger2 === 'middle';
      if (wide && !columnRelayFinger && !(wide.betweenColumnTurns && h.flickAxis === 'y' && role) && !((wide.unloadIntoUpper || wide.upperApproach === 'preparing') && turn?.axis === 'y' && name === 'index')) {
        const p = wide.pose(name);
        if (wide.frontHome && name === 'thumb') {
          splay += .004 * sideSign * wide.weight;
        } else if (p) {
          [c1, c2, c3] = p;
          splay = p[3] * sideSign;
          twist = p[4] * sideSign;
          pm = [p[5], p[6]];
        } else if (wide.anchors.includes(name) && !(wide.pinchColumns && h.flickFinger === name && h.flickStyle === 'topPush')) {
          [c1, c2, c3] = pose.curl;
          splay = pose.splay * sideSign;
          twist = (pose.twist ?? 0) * sideSign;
        }
      }
      if (middleRelaySeat && (name === 'thumb' || name === 'index' || name === 'middle')) {
        const p = middleSliceSupport(name, middleRelaySeat);
        [c1, c2, c3, splay, twist, metaCurl, metaSplay, metaTwist] = p;
        if (name === 'thumb') pm = [p[8], p[9]];
        if (side === 'R') { splay = -splay; twist = -twist; }
      }
      // The released front index and the marked upper middle share a lane.
      // As the front reach unwinds, land directly in the middle stroke's
      // calibrated index clearance and carry that clearance through its setup.
      const entry = this.arriving;
      if (name === 'index' && entry?.upperFront && !entry.release && entry.next.axis === 'y'
        && entry.overlay.seat.hand === side && !this.active && !h.flickDecay && h.reachTarget === 0) {
        const weight = THREE.MathUtils.smootherstep(1 - h.reachT, 0, 1);
        if (weight > 0) {
          const current = markedPose ?? [c1, c2, c3, splay * sideSign, twist * sideSign,
            metaCurl + (pose.meta?.[0] ?? 0), metaSplay + (pose.meta?.[1] ?? 0), metaTwist + (pose.meta?.[2] ?? 0)];
          markedPose = upperParkedIndex.map((value, i) => THREE.MathUtils.lerp(current[i] ?? value, value, weight));
        }
      }
      if (markedPose) {
        [c1, c2, c3] = markedPose;
        if (name === 'ring' && upperBrace && order === 3 && mark?.plan.profile.id === 'thumb-pad-wide-down' && mark.retreating) {
          // The calibrated exit ends at neutral. Blend in the native support
          // curl before the marked pose hands control back to the upper grip.
          const brace = upperBrace * THREE.MathUtils.smootherstep(mark.returning, .65, 1);
          c1 += F_EVADE[side].ring.c1 * brace;
          c2 += F_EVADE[side].ring.c2 * brace;
        }
        splay = markedPose[3] * sideSign;
        if (openSeatedPose)
          [c1, c2, c3, splay] = openForRegrip(name, sideSign, opening, c1, c2, c3, splay);
        twist = markedPose[4] * sideSign;
        metaCurl = markedPose[5] - (pose.meta?.[0] ?? 0);
        metaSplay = markedPose[6] - (pose.meta?.[1] ?? 0);
        metaTwist = markedPose[7] - (pose.meta?.[2] ?? 0);
      }
      if (h.flickStyle === 'lowerHook' && !backRingLead && !sharedCornerRelay && name === 'pinky') {
        // Open the ulnar side of the palm as the ring takes over. Keep the
        // little finger's contact through its own quarter, then clear its base.
        const takingOver = isDouble ? THREE.MathUtils.smoothstep(rawAbs, 1.566, 1.72) : 1;
        metaSplay -= .16 * takingOver * sm(h.reachT) * decayK;
      }
      if (h.flickStyle === 'lowerHook' && !backRingLead && !sharedCornerRelay && name === 'ring' && isDouble) {
        const handoff = THREE.MathUtils.smoothstep(rawAbs, 1.45, 1.54) * (1 - THREE.MathUtils.smoothstep(rawAbs, 1.64, 1.76));
        metaSplay += .070 * handoff * decayK;
      }
      const limits = strokeLimits(name, h.flickStyle === 'frontIndexNail');
      const freeSweep = role && !h.flickStyle && !markedPose && !hookPose && name !== 'thumb';
      // Flexion acts in the binding segment's x/z plane. Use its measured
      // rest bend when applying these rig envelopes (radians). CMC opposition
      // and thumb MCP out-of-plane rotation have separate calibrated channels.
      // When the middle slab turns too, its leading corner reaches the
      // resting thumb early and the middle finger late in each quarter.
      if (order === 3 && h.strokeLayers.length === 2 && !upperMiddleRelay && (h.flickStyle === 'downPush' || h.flickStyle === 'lowerHook')) {
        const degrees = THREE.MathUtils.radToDeg(rawAbs), phase = degrees % 90;
        if (name === 'thumb' && !this.wideSupport?.frontHalf) c1 += .20 * THREE.MathUtils.smoothstep(phase, 0, 6)
          * (1 - THREE.MathUtils.smoothstep(phase, 17, 27)) * decayK;
        if (name === 'middle' && frontRelay && degrees > 150)
          c1 -= .09 * THREE.MathUtils.smootherstep(degrees, 154, 168) * (1 - THREE.MathUtils.smootherstep(degrees, 175, 180)) * decayK;
        if (name === 'middle' && (h.flickStyle === 'lowerHook' || degrees < 90))
          c1 -= .09 * THREE.MathUtils.smoothstep(phase, 61, 68) * (1 - THREE.MathUtils.smoothstep(phase, 77, 90)) * decayK;
      }
      const downRing = role === 1 && name === 'ring' && order === 3 && !isDouble && h.flickStyle === 'middleSliceNail';
      const [middleRest, distalRest] = f.restBend ?? [0, 0];
      // The D-side reach uses the measured extension limits of the bound ring finger.
      const middleMin = downRing ? -THREE.MathUtils.degToRad(3) - middleRest : limits.middleMin;
      const distalMin = downRing ? -THREE.MathUtils.degToRad(10) - distalRest : .03;
      c2 = THREE.MathUtils.clamp(c2, middleMin, limits.middleMax - middleRest);
      // Couple excursions from the resting grip, leaving each calibrated
      // contact and support finger's independently fitted DIP intact.
      if (freeSweep) {
        const coupled = pose.curl[2] + limits.coupling * (c2 - pose.curl[1]);
        c3 = THREE.MathUtils.lerp(c3, coupled, .2);
      }
      c3 = THREE.MathUtils.clamp(c3, distalMin, limits.distalMax - distalRest);
      // Transport the surface only as far as this finger has articulated
      // away from its resting grip. A wrist rotation alone has zero weight.
      if (name === 'index' || name === 'middle' || name === 'ring') {
        const excursion = Math.max(Math.abs(c1 - pose.curl[0]), Math.abs(c2 - pose.curl[1]),
          Math.abs(splay - pose.splay * sideSign), Math.abs(twist - (pose.twist ?? 0) * sideSign));
        h.skinStroke[name] = role && !markedPose ? THREE.MathUtils.smoothstep(excursion, .04, .38) : 0;
      }
      // 指根 = 基座朝向 ∘ (curl/splay/twist)。四指基座为 identity;拇指基座是
      // 对掌位四元数 —— 直接写 rotation 会抹掉它(踩过),必须叠加。
      // Euler 序 'YZX':R = Ry(curl)·Rz(splay)·Rx(twist),twist 最内层 = 先绕
      // 作者系长轴旋转、再随屈曲侧摆带走。最终骨长轴扭转见 finalPose.root.axialTwist。'XYZ' 的
      // twist 是绕**绑定**轴的定轴旋转,大幅 swing 后语义漂成进动,r11 踩过。
      // twist=0 时两序等价(Ry·Rz),历史姿态逐位不变。
      HandsRig._eTmp.set(twist, -c1, splay, "YZX");
      f.root.quaternion.setFromEuler(HandsRig._eTmp).premultiply(f.rootBase);
      if (freeSweep) limitFreeKnuckle(f, name);
      // Light thumb opposition on the stationary block during left-only flicks.
      // Fade into the separately fitted L/M clamp as the wrist seats for l.
      if (this.leftHandedA && side === 'L' && name === 'thumb') {
        f.root.rotateY(-.004 * (1 - THREE.MathUtils.smoothstep(this.leftWideSeat, 0, 1)));
      }
      if (this.leftHandedA && side === 'L' && name === 'ring' && isDouble
        && h.flickStyle === 'lowerHook' && h.flickAxis === 'z' && h.flickLayer === 'low') {
        const seat = leftBackRelayCorrection(THREE.MathUtils.radToDeg(rawAbs));
        if (seat) {
          const weight = sm(h.reachT) * decayK;
          HandsRig._eTmp.set(0, seat[0] * weight, seat[1] * weight, 'XYZ');
          f.root.quaternion.multiply(HandsRig._qTmp.setFromEuler(HandsRig._eTmp));
        }
      }
      // 中节:默认纯铰链;姿态层可给出平面通道(拇指 MCP 外展+旋前,r11)。
      const calibrated = markedPose ?? hookPose;
      if (calibrated) pm = [calibrated[8], calibrated[9]];
      if (pm) {
        f.mid.rotation.set(pm[0] * sideSign, -c2, pm[1] * sideSign, "YZX");
      } else {
        f.mid.rotation.set(0, -c2, 0);
      }
      // The inward-leaning wide index keeps the nail seated on both stickers.
      if (h.flickStyle === 'frontIndexNail' && frontNailPath === 'seam' && name === 'index' && hookPose && hookPose.length >= 12) {
        f.tip.rotation.set(hookPose[10] * sideSign, -c3, hookPose[11] * sideSign, "YZX");
      } else {
        f.tip.rotation.set(0, -c3, 0);
      }
      const gripDistal = THREE.MathUtils.clamp(pose.curl[2], distalMin, limits.distalMax - distalRest);
      // Calibrated contact strokes carry their own pad/nail orientation.
      // Free flicks and the fixed-palm pinch bend in the entry grip plane.
      const gripPlane = mark?.plan.profile.opposingPinch || mark?.plan.profile.thumbPull === 'back' && mark.plan.hand === side || (role && !h.flickStyle && !calibrated)
        || (upperMiddleRelay === 'outer' && name === 'index');
      if (gripPlane && f.tipOffset && Math.abs(gripDistal - c3) > 1e-8) {
        // The MANO distal shaft is oblique to the authoring axis. Keep the
        // bend and the fingertip endpoint, removing only roll from the grip.
        const axis = HandsRig._vTmp.copy(f.tipOffset).normalize();
        HandsRig._eTmp.set(0, gripDistal - c3, 0);
        const bend = HandsRig._qTmp.setFromEuler(HandsRig._eTmp);
        const roll = segmentAxialRotation(bend, axis) ?? 0;
        f.tip.rotateOnAxis(axis, -roll);
      }
      // 掌骨关节(r11 掌弓通道):euler 在掌骨作者系解读,手系共轭施加
      // (meta rest 局部 = identity → 缺省姿态与旧「焊死」行为逐位一致)。
      if (f.meta && f.metaBase) {
        const m = pose.meta;
        if (m || metaCurl !== 0 || metaSplay !== 0 || metaTwist !== 0) {
          HandsRig._eTmp.set(((m?.[2] ?? 0) + metaTwist) * sideSign,
            -((m?.[0] ?? 0) + metaCurl), ((m?.[1] ?? 0) + metaSplay) * sideSign, "YZX");
          f.meta.quaternion.setFromEuler(HandsRig._eTmp).premultiply(f.metaBase)
            .multiply(HandsRig._qTmp2.copy(f.metaBase).invert());
        } else {
          f.meta.quaternion.identity();
        }
      }
      if (this.leftHandedA && side === 'L' && name === 'pinky' && f.tipOffset && isDouble
        && h.flickStyle === 'lowerHook' && h.flickAxis === 'z' && h.flickLayer === 'low') {
        // Roll the pad onto the back surface while keeping its outer skin
        // clear of the cubie. Blend back into the authored ring handoff.
        const roll = leftBackPinkyRoll(THREE.MathUtils.radToDeg(rawAbs)) * sm(h.reachT) * decayK;
        if (roll > 0) {
          const reach = f.root.worldToLocal(f.tip.localToWorld(HandsRig._vTmp.copy(f.tipOffset))).normalize();
          const back = HandsRig._vTmp2.set(0, 0, -1).transformDirection(this.matrixWorld)
            .transformDirection(HandsRig._mTmp.copy(f.root.matrixWorld).invert());
          f.root.rotateOnAxis(reach.cross(back).normalize(), roll);
        }
      }
      if (sliceBrace && (name === 'thumb' || name === 'index')) {
        // Extend to the static row after the palm clears the corner.
        const contactWeight = sliceBrace ** 5;
        applyPocketFingerPose(f, lowerSliceBrace[name], contactWeight, sideSign);
        f.root.rotateZ(-.006 * sliceBrace * sideSign);
        if (name === 'thumb') {
          f.mid.rotateX(lowerSliceBrace.thumbMid[0] * contactWeight * sideSign);
          f.mid.rotateZ(lowerSliceBrace.thumbMid[1] * contactWeight * sideSign);
        }
      }
    }
    if (wide?.frontUp) {
      // Keep the index on the fixed back row. Oppose it with the thumb on U
      // and open only the two pads underneath the rotating rows.
      const { thumb, middle, ring } = h.model.fingers;
      const weight = wide.weight;
      // Clear the bevel on the way to the back sticker, then lower the pad.
      applyPocketFingerPose(thumb, [-.056 + .08 * (1 - weight), .188, -.05], weight, -sideSign);
      applyPocketFingerPose(middle, [.057, 0, .032], weight, -sideSign);
      applyPocketFingerPose(ring, [.033, 0, .003], weight, -sideSign);
    }
    if (wide?.backSeam) {
      if (wide.axis === 'y') {
        const grip = settledGripName(h.grip, h.gripAngle);
        if (grip) {
          const thumb = sampleFingerPose(lowerWideSupportThumb[grip], wide.weight, .04);
          applyPocketFingerPose(h.model.fingers.thumb, thumb, 1, -sideSign);
        }
      }
      for (const finger of ['index', 'middle', 'ring', 'pinky'] as const) {
        if (wide.axis === 'y' && finger === 'index') continue;
        // A little IP flexion clears the middle pad from the passing Dw2 corner.
        const pose = wide.axis === 'y' && finger === 'middle' ? [.024, .012, .045, 0, .065] : [.020, 0, .014];
        applyPocketFingerPose(h.model.fingers[finger], pose, wide.weight, -sideSign);
      }
    }
    if (h.flickStyle === 'backWideSeam') {
      const weight = sm(h.reachT) * decayK;
      const degrees = THREE.MathUtils.radToDeg(rawAbs);
      const relay = h.flickFinger2 === 'ring';
      for (const digit of ['thumb', 'index', 'middle'] as const)
        applyPocketFingerPose(h.model.fingers[digit], backWideSeat[digit], weight, -sideSign);
      const parked = relay ? THREE.MathUtils.smootherstep(degrees, 50, 85) : 1;
      applyPocketFingerPose(h.model.fingers.pinky, backWideSeat.pinky, parked * weight, -sideSign);
      // Clear the raised bottom sticker bevel on the approach and the same path back.
      h.model.fingers.thumb.root.rotateY(weight * (.0015 + .064 * (1 - weight)));
      const ringDegrees = relay ? Math.max(0, degrees - 90) : degrees;
      if (relay) {
        const pinky = bottomBackCornerPose('pinky', 90 + degrees, 0);
        const pinkyWeight = weight * THREE.MathUtils.smoothstep(weight, .30, .90);
        applyPocketFingerPose(h.model.fingers.pinky, pinky, pinkyWeight, -sideSign);
        // Roll the little pad clear of the top bevel while it drives the rear corner.
        const lift = (.012 - .006 * THREE.MathUtils.smootherstep(degrees, 16, 26))
          * -Math.expm1(-degrees / 5) * (1 - THREE.MathUtils.smootherstep(degrees, 40, 46));
        h.model.fingers.pinky.root.rotateY(weight * (lift + .105 * (1 - weight)));
      }
      applyPocketFingerPose(h.model.fingers.ring, backSingleRingPose(ringDegrees), weight, -sideSign);
      applyPocketFingerPose(h.model.fingers.ring, sampleFingerPose(backWideRing, ringDegrees, .6), weight, -sideSign);
      if (relay && degrees < 90) {
        const waiting = -Math.expm1((degrees - 90) / 14);
        applyPocketFingerPose(h.model.fingers.ring, backWideRingWait, weight * waiting, -sideSign);
      }
    }
    if (equatorThumbWeight && equatorGrip === 'down') {
      seatDownEquatorThumb(h.model.fingers.thumb, equatorThumbWeight, -sideSign);
    }
    if (h.flickStyle === 'equatorNail' && equatorGrip) {
      const pose = equatorNailPose(equatorGrip, sliceDegrees, sm(h.reachT), !!turn?.halfTurn || sliceDegrees > 90);
      applyPocketFingerPose(h.model.fingers.index, pose, decayK, -sideSign);
    }
    if (h.flickStyle === 'homeThumbLift') {
      // Arch over the rear edge during placement and release. The pad holds
      // the stationary top corner throughout the thumb stroke on the front.
      const seat = sm(h.reachT) * decayK;
      const arc = 4 * (1 - seat);
      applyPocketFingerPose(h.model.fingers.index, [
        -.2181 + .1207 * arc, -.2644 - .1185 * arc, -.0089 - .0199 * arc,
        .0950 + .0465 * arc, .3474 - .0272 * arc,
      ], seat, -sideSign);
    }
    if (h.flickStyle === 'bottomCornerPad') {
      const weight = sm(h.reachT) * decayK;
      applyPocketFingerPose(h.model.fingers.ring, bottomCornerPadPose(THREE.MathUtils.radToDeg(rawAbs)),
        weight, -sideSign);
    }
    if (sharedCornerRelay) {
      const degrees = THREE.MathUtils.radToDeg(rawAbs);
      const weight = sm(h.reachT) * decayK;
      if (backSingle) {
        applyPocketFingerPose(h.model.fingers.ring, backSingleRingPose(degrees), weight, -sideSign);
      } else {
        for (const digit of ['pinky', 'ring'] as const) {
          const pose = bottomBackCornerPose(digit, degrees, 1 - decayK);
          applyPocketFingerPose(h.model.fingers[digit], pose, weight, -sideSign);
        }
      }
    }
    if (backRingLead && !downCornerStroke) {
      // Capture the down grip before applying either finger’s stroke offsets.
      if (h.recoverT >= 1) h.halfPalm.contactSkin.captureBackRingGrip();
      const degrees = THREE.MathUtils.radToDeg(rawAbs);
      if (order === 2 && atHalfTurn(partner.gripAngle)) {
        // The mirrored MANO rigs share the local finger bend axes. Ease the
        // supporting middle finger out as each rear corner passes.
        const phase = degrees % 90;
        const clearance = THREE.MathUtils.smootherstep(phase, 36, 65) * (1 - THREE.MathUtils.smootherstep(phase, 84, 90));
        h.model.fingers.middle.root.rotateY(.15 * clearance * sm(h.reachT) * decayK);
      }
      for (const digit of ['ring', 'pinky'] as const) {
        const pose = backRelayPose(digit, order, degrees, !!h.model.extendedLittleFinger);
        applyPocketFingerPose(h.model.fingers[digit], pose, sm(h.reachT) * decayK, -sideSign);
      }
    }
    // These down-push relays share the F2 clearance plane. Other strokes
    // have their own metacarpal targets, especially the seated inner slices.
    if (frontDownRelay || upperMiddleRelay === 'wide') limitFrontRelayPalm(h.model.fingers.index, THREE.MathUtils.radToDeg(rawAbs));
    let indexSkin = 0, middleSkin = 0, indexSkinRoll = 0, gripStretchWeight = 0;
    // Lifting with the index nail swings the index out of the home web. Match the
    // proximal skin to the approach/return while the nail follows its own arc.
    h.skinStroke.frontIndexNailLoad = order === 3 && h.flickStyle === 'frontIndexNail'
      && h.flickFinger === 'index' && frontNailPath !== 'top-down'
      ? THREE.MathUtils.smoothstep(sm(h.reachT) * decayK, 0, .28) : 0;
    h.skinStroke.wideFrontNail = frontNailPath === 'seam' && !!h.skinStroke.frontIndexNailLoad;
    if (h.skinStroke.frontIndexNailLoad) {
      const releaseAngle = frontNailPath === 'seam' ? WIDE_FRONT_NAIL_RELEASE_DEGREES : FRONT_CORNER_NAIL_RELEASE;
      const push = Math.min(1, THREE.MathUtils.radToDeg(rawAbs) / releaseAngle);
      if (h.skinStroke.wideFrontNail) {
        const unloaded = THREE.MathUtils.smootherstep(THREE.MathUtils.radToDeg(rawAbs), releaseAngle, releaseAngle + 6);
        easeFingerKnuckle(h.model.fingers.index, sm(h.reachT) * decayK * (1 - unloaded));
        const seated = THREE.MathUtils.smootherstep(sm(h.reachT), .59, .99);
        const withdraw = 1 - THREE.MathUtils.smootherstep(THREE.MathUtils.radToDeg(rawAbs), releaseAngle, releaseAngle + 12);
        sweepWideIndexBack(h.model.fingers.index, -sideSign * THREE.MathUtils.degToRad(35) * seated * withdraw * decayK);
      }
      // Carry the knuckle surface with the loaded proximal bone, easing out at detachment.
      h.skinStroke.frontIndexKnuckleLoad = h.flickDecay > 0
        ? sm(1 - h.flickDecay) : .45 * Math.sin(Math.PI * push) ** 2;
    }
    const frontPress = h.flickLayer === 'high' && (h.flickStyle === 'topPush'
      || h.flickStyle === 'downPush');
    if (frontPress) {
      const relay = h.flickFinger2 === 'middle';
      const weight = relay ? 1 - .85 * THREE.MathUtils.smoothstep(rawAbs, HALF_PI, Math.PI) : 1;
      const surfaceWeight = h.flickStyle === 'topPush' ? sm(h.reachT)
        : THREE.MathUtils.smoothstep(rawAbs, 0, .26) * (h.flickDecay > 0 ? sm(Math.min(1, 5 * h.flickDecay)) : 1);
      if (h.flickFinger === 'index') {
        easeFingerKnuckle(h.model.fingers.index, weight);
        if (h.flickAxis === 'z' || h.flickStyle === 'downPush') {
          h.skinStroke.index = surfaceWeight;
          const edge = h.flickStyle === 'topPush' ? THREE.MathUtils.smoothstep(rawAbs, 1.25, HALF_PI) : 0;
          indexSkinRoll = alignFrontIndex(h.model.fingers.index, h.home.fingers.index, sideSign, 1 - .8 * edge);
        }
        // Both proximal surfaces approach the same web at the relay.
        const handoff = relay ? .15 + .85 * THREE.MathUtils.smoothstep(Math.abs(rawAbs - HALF_PI), .045, .24) : 1;
        indexSkin = surfaceWeight * handoff;
        if (h.flickAxis === 'z' && h.flickStyle === 'topPush')
          gripStretchWeight = homeFront ? indexSkin : indexSkin * THREE.MathUtils.smoothstep(rawAbs, 1.30, HALF_PI);
      }
      if (relay) {
        easeFingerKnuckle(h.model.fingers.middle, weight);
        const middleReturn = h.flickDecay > 0 ? THREE.MathUtils.smoothstep(h.flickDecay, .35, .58) : 1;
        middleSkin = indexSkin * middleReturn * THREE.MathUtils.smoothstep(rawAbs, .7 * HALF_PI, HALF_PI);
        if (h.flickAxis === 'z' || h.flickStyle === 'downPush') h.skinStroke.middle = middleSkin;
      }
    }
    if ((h.flickStyle === 'indexHook' || h.flickStyle === 'reverseIndexHook') && h.flickFinger === 'index') {
      const movement = h.flickStyle === 'reverseIndexHook' ? (HALF_PI - rawAbs) * h.reachT : rawAbs;
      const moving = THREE.MathUtils.smoothstep(movement, .25, .75);
      // The hook is fitted directly to the online curl and distal contact.
      // Smooth the proximal skin without counter-rotating the PIP.
      indexSkin = moving * (h.flickDecay > 0 ? sm(h.flickDecay) : 1);
      gripStretchWeight = indexSkin;
    }
    if (this.wideSupport?.homeUpper && this.wideSupport.hand !== side) {
      // During the support slide the next layer is still at zero. The
      // previous index flick can leave its last angle in flickAmount.
      const degrees = h.flickStyle === 'indexHook' && (turn || this.wideSupport.returning) ? THREE.MathUtils.radToDeg(rawAbs) : 0;
      this.wideSupport.seatIndex(h.model.fingers.index, side === 'R' ? 1 : -1, degrees, decayK);
    }
    const palmTurn = HandsRig._armTurn.copy(h.home.quat).invert().premultiply(g.quaternion).normalize();
    const displayedPalmWeight = halfGripWeight(2 * Math.acos(Math.min(1, Math.abs(palmTurn.w))));
    const targetPalmWeight = halfGripWeight(2 * Math.acos(Math.min(1, Math.abs(h.grip.w))));
    // Explicit regrips let the arm join immediately; live layer turns blend
    // in after 90°. Derive this once, before the corrective palm rotation.
    // Marked turns already calibrate the wrist and all five fingers together.
    // Keep the starting grip's correction; treating their wrist delta as a
    // new half grip applies a second bend and makes the free fingers cross.
    const palmWeight = h.weldWhole || nailStroke || backRingLead || mark?.plan.hand === side ? targetPalmWeight
      : (this.regripFlag || h.halfSeatRelease) && h.recoverT < 1
      ? THREE.MathUtils.lerp(h.regripArmWeight, targetPalmWeight, this.handRecoveryProgress(h))
      : displayedPalmWeight;
    const winding = THREE.MathUtils.clamp(wristAngle / Math.PI, -1, 1);
    // Face turns with calibrated contact paths still use their authored
    // support. Signed half turns seat the entire gripping hand as one unit.
    const switching = this.isHalfBranchSwitch(h);
    const carrying = h.weldAxis && this.active?.gesture?.kind === 'weld' && this.active.gesture.hands.includes(side);
    const release = h.recoverT < 1 ? h.halfSeatRelease : undefined;
    const signedHalf = atHalfTurn(h.gripAngle) || !!release
      || h.recoverT < 1 && atHalfTurn(h.gripAngle + h.recoverWristAngle);
    let halfAim = signedHalf ? palmWeight : 0, seatWinding = winding;
    let transport: THREE.Quaternion | undefined;
    if (carrying) {
      // Carry the current grip in the moving frame until the turn commits.
      halfAim = atHalfTurn(h.gripAngle) ? 1 : 0;
      seatWinding = Math.sign(h.gripAngle);
      transport = HandsRig._qTmp2.setFromAxisAngle(AXIS_VEC[h.weldAxis!], h.weldAngle);
    } else if (release) {
      const leaving = atHalfTurn(release.source), t = this.handRecoveryProgress(h);
      halfAim = leaving ? 1 - t : t;
      seatWinding = Math.sign(leaving ? release.source : h.gripAngle);
      if (leaving) transport = HandsRig._qTmp2.setFromAxisAngle(AXIS_VEC.x, release.layerAngle);
    } else if (this.wholeRegrip && h.recoverT < 1 && signedHalf) {
      transport = HandsRig._qTmp2.copy(h.recoverQuat).slerp(HandsRig._qIdent, this.handRecoveryProgress(h));
    }
    h.halfPalm.apply(signedHalf || carrying && h.weldAxis === 'x' ? 0 : palmWeight, winding);
    const thumbRoll = (four?.upperHalfWide && four.gesture.kind === 'weld' && four.gesture.hands.includes(side) ? 0
      : carrying && h.weldAxis === 'x' && !h.weldWhole && atHalfTurn(h.gripAngle)
      ? carriedThumbWeight(h.gripAngle, h.weldAngle)
      : h.recoverT < 1 ? h.halfThumbReturn * (1 - this.handRecoveryProgress(h)) : 0) * (1 - (columnPinch?.weight ?? 0));
    const slide = lowerSupport ? THREE.MathUtils.smoothstep(mark.preparation, 0, .85)
      * (1 - THREE.MathUtils.smoothstep(mark.returning, 0, .65)) : 0;
    if (wide?.moves) halfAim *= 1 - wideWeight;
    if (braceProfile && four) halfAim *= 1 - THREE.MathUtils.smoothstep(four.progress, 0, 1);
    halfAim *= 1 - pinch;
    if (halfAim > 0) {
      h.halfPalm.placeStandard(halfAim, seatWinding, switching, transport, !!release || pinch > 0, Math.abs(thumbRoll));
      if (lowerSupport && pinchMotion?.topPinch == null) {
        h.halfPalm.slideToBottomRow(halfAim * slide, seatWinding);
        if (mark.seatRightThumbOnB6) {
          // Close the remaining pad gap only after crossing the B3/B6 seam.
          h.model.fingers.thumb.mid.rotateY(-.012 * halfAim * THREE.MathUtils.smoothstep(slide, .85, 1));
        }
      } else if (!wide && !lowerSupport && mark && mark.plan.hand !== side && mark.plan.request.axis === 'y') {
        // Both front and back pads border the rotating layer. Release the
        // grip laterally before the turn, then return on the same path.
        const support = THREE.MathUtils.smoothstep(mark.preparation, 0, .4)
          * (1 - THREE.MathUtils.smoothstep(mark.returning, 0, .3));
        g.position.x -= h.model.side * halfAim * support * 1.5 * SIZE;
      }
    }
    if (this.wideSupport?.homeUpper || this.wideSupport?.upperRelay && !this.wideSupport.fixedUpperRelay && !wide) {
      // Translating the outer U2 relay by one row puts both contacts on the
      // middle row of the moving slab without changing their 90-degree handoff.
      const slide = this.wideSupport.upperRelay ? -SIZE * this.wideSupport.weight
        : this.wideSupport.shift.y * this.wideSupport.upperSlideWeight(side !== this.wideSupport.hand);
      g.position.y += slide;
      elbowTarget.y += slide;
    } else if (wide?.moves) {
      g.position.addScaledVector(wide.shift, wide.slideWeight);
      elbowTarget.addScaledVector(wide.shift, wide.slideWeight);
      g.position.x += wide.lateralClearance;
      elbowTarget.x += wide.lateralClearance;
    }
    if (pinch) {
      const clearance = this.markedMotion ? THREE.MathUtils.smoothstep(this.markedMotion.preparation, 0, .8)
        * (1 - THREE.MathUtils.smoothstep(this.markedMotion.returning, 0, .35)) : 0;
      h.halfPalm.liftPinch(pinch, wristAngle, clearance, elbowTarget, halfAim);
    }
    if (thumbRoll) {
      const layerAngle = carrying ? h.weldAngle
        : (release?.layerAngle ?? 0) + h.recoverWristAngle * (1 - this.handRecoveryProgress(h));
      h.halfPalm.rollCarriedThumb(thumbRoll, layerAngle);
    }
    // The even-order half grip straddles the equatorial seam even when the
    // next move is a single outer layer. Use its seated pads during idle too.
    if ((order === 2 || order === 4) && !mark && halfAim > 0) {
      const { index, middle, thumb } = h.model.fingers;
      if (seatWinding > 0) {
        const turningTop = pocketTurn?.axis === 'y' && pocketTurn.cls === 'high' && pocketTurn.lastAngle * (side === 'R' ? 1 : -1) > 0;
        const degrees = turningTop ? THREE.MathUtils.radToDeg(Math.abs(pocketTurn.lastAngle)) % 90 : 0;
        // The thumb follows the passing corner while the opposite pads support the grip.
        seatPocketFinger(thumb, halfThumb, degrees, halfAim, side === 'R' ? 1 : -1);
        if (thumbRoll) thumb.root.rotateY(.004 * Math.abs(thumbRoll));
        middle.root.rotateY(.014 * halfAim);
        h.model.fingers.ring.root.rotateY(.006 * halfAim);
        if (pocketTurn?.axis === 'z' && pocketTurn.cls === 'high' && !h.flickFinger) {
          const phase = THREE.MathUtils.radToDeg(Math.abs(pocketTurn.lastAngle)) % 90;
          const roll = THREE.MathUtils.smoothstep(phase, 45, 64) * (1 - THREE.MathUtils.smoothstep(phase, 78, 90));
          index.root.rotateY(.019 * halfAim * roll);
        }
        if (turningTop && h.flickFinger === 'index') {
          const lift = THREE.MathUtils.smoothstep(degrees, 0, 16)
            * (1 - THREE.MathUtils.smoothstep(degrees, 39, 58));
          index.root.rotateY(.052 * lift * halfAim);
        }
      } else if (seatWinding < 0) {
        const driven = pocketTurn?.axis === 'y' && pocketTurn.cls === 'low'
          && pocketTurn.gesture?.kind === 'flick' && pocketTurn.gesture.style === 'reverseRingHook';
        const degrees = driven ? THREE.MathUtils.radToDeg(Math.abs(pocketTurn.lastAngle)) : 0;
        const mirror = side === 'R' ? 1 : -1;
        seatPocketFinger(index, halfDownIndex, degrees, halfAim, mirror);
        seatPocketFinger(thumb, halfDownThumb, degrees, halfAim, mirror);
        middle.root.rotateY(.013 * halfAim);
      }
    }
    if (pocketPose && !mark) {
      const { index, middle, thumb } = h.model.fingers;
      const faceStroke = h.flickStyle === 'pocketThumbLift' ? pocketFrontThumb
        : pocketRelay ? (h.flickStyle === 'backHook' ? pocketBackRelay : pocketBottomRelay) : null;
      if (order === 2 && pocketTurn?.axis === 'z' && pocketTurn.cls === 'high' && partnerStyle === 'downPush'
        && !h.flickFinger && h.grip.angleTo(GRIP_Q_UP) < .01) {
        const travel = THREE.MathUtils.radToDeg(Math.abs(pocketTurn.lastAngle)) % 90;
        const clearCorner = THREE.MathUtils.smoothstep(travel, 71, 80) * (1 - THREE.MathUtils.smoothstep(travel, 84, 90));
        h.model.fingers.ring.root.rotateY(.09 * clearCorner);
        h.model.fingers.ring.mid.rotateY(.045 * clearCorner);
      }
      if (faceStroke) {
        const reach = faceStroke === pocketBackRelay ? 1 : THREE.MathUtils.smoothstep(h.reachT, 0, 1);
        applyPocketFaceStroke(faceStroke, THREE.MathUtils.radToDeg(rawAbs), decayK, reach,
          side === 'L' ? 1 : -1, h.model.fingers, g.position, elbowTarget);
        if (order === 2 && faceStroke === pocketBottomRelay) {
          rollPocketBottomRing(h.model.fingers.ring, THREE.MathUtils.radToDeg(rawAbs), reach, decayK, side === 'L' ? 1 : -1);
        }
      }
      if (!pushDriver && upperPhase !== undefined && halfAim === 0 && h.flickFinger2 !== 'middle' && h.flickFinger !== 'middle') {
        // Support the lower row below the moving edge, including F from a down grip.
        seatPocketFinger(middle, homeMiddleClearance, upperPhase, 1, side === 'R' ? 1 : -1);
      }
      if (h.flickStyle === 'hook' && h.flickFinger === 'ring' && !isDouble && h.flickLayer === 'low') {
        seatPocketFinger(h.model.fingers.ring, side === 'L' ? leftDownRing : rightDownRing,
          THREE.MathUtils.radToDeg(rawAbs), decayK);
        if (side === 'R' && h.flickDecay > 0) {
          const release = 1 - decayK;
          const lift = THREE.MathUtils.smoothstep(release, 0, .024) * (1 - THREE.MathUtils.smoothstep(release, .032, .07));
          h.model.fingers.ring.root.rotateY(-.009 * lift);
        }
      }
      if (h.flickStyle === 'reverseRingHook') {
        const degrees = THREE.MathUtils.radToDeg(rawAbs);
        const mirror = side === 'L' ? 1 : -1;
        seatPocketFinger(h.model.fingers.ring, reverseRingContact, degrees, h.reachT, mirror);
        seatPocketFinger(middle, reverseRingSupport, degrees, h.reachT, mirror);
        // Curl around the stationary lower corner before making contact.
        seatPocketFinger(h.model.fingers.ring, reverseRingApproach, h.reachT * 100, 1 - sRaw1, mirror);
      }
      if (!isDouble && !h.flickStyle && h.flickFinger === 'index' && h.flickAxis === 'y'
        && h.flickLayer === 'high' && h.grip.angleTo(GRIP_Q_DOWN) < .01) {
        const angle = THREE.MathUtils.radToDeg(rawAbs);
        const lift = THREE.MathUtils.smoothstep(angle, 0, 6) * (1 - THREE.MathUtils.smoothstep(angle, 16, 27));
        index.root.rotateY(.021 * lift * decayK);
        index.mid.rotateY(.012 * lift * decayK);
        if (h.flickDecay > 0) {
          // Retract around the stationary lower corner after the layer commits.
          const release = 1 - decayK;
          const clearance = THREE.MathUtils.smoothstep(release, .20, .45)
            * (1 - THREE.MathUtils.smoothstep(release, .72, 1));
          index.root.rotateY(.078 * clearance);
          index.mid.rotateY(.025 * clearance);
        }
      }
      if (h.flickAxis === 'z' && h.flickLayer === 'low' && !h.flickStyle && h.flickFinger === 'middle') {
        thumb.mid.rotateY(.012 * Math.min(1, rawAbs / Math.PI) * decayK);
      }
    }
    // All three orders have the same displayed edge length. Keep the pocket
    // relay's arc, adjusting flexion where the narrower outer cuts pass the pad.
    const supportGrip = this.hands!.R.grip;
    const leftTopRelay = indexHookRelay && (order === 3 || order === 4) && side === 'L' && h.strokeLayers.length === 1 && h.strokeLayers[0] === order - 1
      && (order === 4 || supportGrip.angleTo(HandsRig._qIdent) >= .01);
    if (!mark && (pocketPose || leftTopRelay) && isDouble && h.flickAxis === 'y'
      && h.flickLayer === 'high' && h.flickFinger2 === 'middle') {
      const { index, middle, thumb } = h.model.fingers;
      const degrees = THREE.MathUtils.radToDeg(rawAbs);
      if (h.flickStyle === 'topPush') {
        const mirror = side === 'R' ? 1 : -1;
        seatPocketFinger(middle, upperMiddle, degrees, h.reachT, mirror);
        seatPocketFinger(index, upperIndexClearance, degrees, h.reachT, mirror);
        seatPocketFinger(h.model.fingers.ring, upperRingClearance, degrees, h.reachT, mirror);
        seatPocketFinger(thumb, upperThumbClearance, degrees, h.reachT, mirror);
      } else if (indexHookRelay) {
        seatPocketFinger(index, side === 'R' ? homeIndex : leftIndex, degrees, leftTopRelay ? 1.32 * decayK : decayK);
        if (side === 'R' && h.flickDecay > 0) {
          const unwind = THREE.MathUtils.smoothstep(decayK, .26, .39)
            * (1 - THREE.MathUtils.smoothstep(decayK, .44, .56));
          middle.root.rotateZ(-.013 * unwind);
          middle.mid.rotateY(-.010 * unwind);
        }
        seatPocketFinger(middle, side === 'R' ? homeMiddle : leftMiddle, degrees, leftTopRelay ? 1.18 * decayK : decayK);
        if (order === 2 && side === 'L') seatPocketFinger(middle, pocketLeftUpperPad, degrees, decayK);
        if (leftTopRelay && order === 4) {
          seatPocketFinger(middle, FOUR_U_RELAY_MIDDLE, degrees, decayK);
          seatPocketFinger(middle, FOUR_U_RELAY_PAD, degrees, decayK);
        }
      }
    }
    if (sweep && halfAim > 0 && turn) {
      // The corner sweeps out and back once per quarter. Only lift the pad
      // in that strip, leaving the other contact points on the fixed layer.
      const weight = halfAim * Math.abs(Math.sin(2 * turn.lastAngle));
      const mirror = side === 'R' ? 1 : -1;
      for (const { finger, pose } of sweep) applyPocketFingerPose(h.model.fingers[finger], pose, weight, mirror);
    }
    if (halfRelaySupport) h.halfPalm.clearUpperRelay(order, seatWinding, this.active!.lastAngle, halfAim);
    const halfRelief = palmWeight * THREE.MathUtils.smoothstep(Math.abs(winding), 0, 1);
    // Establish forearm support as the outer layer reaches upper grip. Once
    // settled, the thumb can prepare, push and retract with the same wrist bend.
    const upGripDistance = Math.abs(THREE.MathUtils.euclideanModulo(wristAngle + HALF_PI, 2 * Math.PI) - Math.PI) / Math.PI;
    const upGripRelief = 1 - THREE.MathUtils.smoothstep(upGripDistance, .06, .36);
    const thumbRelief = mark?.plan.hand === side && mark.plan.profile.finger === 'thumb'
      ? THREE.MathUtils.smoothstep(mark.preparation, 0, 1) * (1 - THREE.MathUtils.smoothstep(mark.returning, .5, 1))
      : 0;

    const columnAngle = turn?.axis === 'x' && turn.layers.length === 2 && turn.gesture?.kind === 'weld'
      && turn.gesture.hands.includes(side) ? Math.abs(turn.lastAngle) : 0;
    columnPinch?.seatColumnThumb(h.model, elbowTarget, halfAim, seatWinding, columnAngle);

    // 前臂 IK:随手掌自然接顺，不额外设置内收/外拐方向。
    // 腕转/弹指/回位时前臂自然摆动而不是整条手臂绕魔方
    // 公转。目标正交基 +x=肘→腕、+z≈手系掌法向(setFromUnitVectors 最小旋转
    // 的滚转会随肘-腕方位漂,扁截面转离腕背 → 现台阶,故锚定掌平面)。
    // @4 融合前臂:前臂缝在手网格里,摆动 = forearm 骨绕腕的手局部旋转
    // Δ = 目标基 · 绑定基⁻¹(全程手局部)。
    const cornerPinch = this.cornerPinch;
    if (cornerPinch && this.restorePinchFingers) {
      // At the AUF boundary, blend from/to the ordinary authored pose before solving the arm.
      const native = cornerPinch.seatWeight < 1 ? handSeat(h.model) : undefined;
      if (side === cornerPinch.hand) cornerPinch.apply(h.model, h.home, this.restorePinchFingers[side]);
      else cornerPinch.applySupportHome(h.model, h.home, h.flickStyle === 'topPush' ? h.reachT : 0);
      if (native) {
        const weight = 1 - cornerPinch.seatWeight;
        g.position.lerp(native.position, weight);
        g.quaternion.slerp(native.orientation, weight);
        let i = 0;
        for (const f of Object.values(h.model.fingers)) {
          for (const joint of [f.meta, f.root, f.mid, f.tip]) {
            if (joint) joint.quaternion.slerp(native.joints[i++], weight);
          }
        }
      }
      h.halfPalm.baseQuaternion.copy(g.quaternion);
      elbowTarget.copy(h.elbow);
    }
    const fixedGrip = this.restorePinchFingers && this.frontUpperGrip?.owns(side) && this.frontUpperGrip;
    if (fixedGrip) {
      fixedGrip.apply(side, h.model, h.home, this.restorePinchFingers![side]);
      h.halfPalm.baseQuaternion.copy(g.quaternion);
      elbowTarget.copy(h.elbow);
    }
    const wrist = HandsRig._vTmp.copy(WRIST_LOCAL).applyQuaternion(g.quaternion).add(g.position);
    const upperTurnSupport = h.weldAxis === 'x' && !h.weldWhole || h.grip.angleTo(GRIP_Q_UP) < .01;
    const armDirection = this.aimForearm(h, wrist, elbowTarget, palmWeight,
      Math.max(halfRelief, upperTurnSupport ? upGripRelief : 0, thumbRelief), halfAim);
    if (h.model.forearm && h.armBindFrameInv) {
      const qInv = HandsRig._qTmp.copy(g.quaternion).invert();
      const xT = HandsRig._vTmp2.copy(armDirection).negate().applyQuaternion(qInv).normalize();
      // Palm tilt is a wrist motion, not extra forearm axial roll. Keep the
      // pre-tilt palm reference so a flexed wrist cannot amplify roll near 90°.
      const zT = HandsRig._vTmp3.set(0, 0, 1).applyQuaternion(h.halfPalm.baseQuaternion).applyQuaternion(qInv);
      zT.addScaledVector(xT, -zT.dot(xT));
      if (zT.lengthSq() < 1e-6) zT.set(0, 0, 1); // 臂轴撞上掌法向的退化兜底
      zT.normalize().applyAxisAngle(xT, h.appliedForearmRoll);
      const yT = HandsRig._vTmp4.crossVectors(zT, xT);
      const dq = HandsRig._qTmp2.setFromRotationMatrix(HandsRig._mTmp.makeBasis(xT, yT, zT)).multiply(h.armBindFrameInv);
      // The elbow direction fixes swing. Near a settled half turn, unwind
      // the residual roll at the wrist while keeping that same forearm axis.
      if (palmWeight > 0) {
        const neutralSwing = HandsRig._armTurn.setFromUnitVectors(h.model.forearm.bindDir, xT.negate());
        dq.slerp(neutralSwing, palmWeight);
      }
      if (!this.body?.visible && h.model.radialAxis) {
        const fore = HandsRig._vTmp2.copy(armDirection).negate();
        const towardShoulder = HandsRig._vTmp3.subVectors(h.virtualShoulder, wrist)
          .addScaledVector(fore, .25 * h.model.unitScale);
        const rotation = HandsRig._armTurn.copy(g.quaternion).multiply(dq);
        const thumb = HandsRig._vTmp4.copy(h.model.radialAxis).applyQuaternion(rotation);
        const angle = h.forearmRotation.angle(fore, towardShoulder, thumb, side);
        h.virtualRoll = h.forearmRotation.apply(rotation, fore, angle, side, dtMs);
        dq.copy(qInv).multiply(rotation);
      }
      h.model.forearm.bone.quaternion.copy(dq).multiply(h.model.forearm.bindQuat);
      // SMPL-X 全身焊臂:体前臂目标世界旋转 = gq·dq·frameQuat(体系→模板系
      // 的解析刚性对应,推导见 smplxBody.updateArm),体腕点钉在手腕点 ——
      // 位置/朝向/扭转三者全对齐,体残段与融合前臂表面严格重合(手不再断开)。
      if (this.body && this.body.visible && h.model.forearm.frameQuat) {
        const geoQ = HandsRig._qTmp.copy(g.quaternion).multiply(dq).multiply(h.model.forearm.frameQuat);
        const lowerGripSupport = side === 'R' && (mark?.plan.profile.id === 'thumb-pad-wide-down')
          ? THREE.MathUtils.smoothstep(-wristAngle, 0, HALF_PI) : 0;
        const fixedSupport = !!clearing || !!mark && (mark.plan.hand !== side
          || mark.plan.profile.id === 'thumb-pad-wide' || mark.supportReady || mark.started)
          || !!this.active && !h.weldAxis && !h.flickFinger;
        // Start freeing the elbow on the way up, before the rotating palm
        // reaches the high grip. Ease away along the same path on reversal.
        const bodyHalfSupport = winding > 0
          ? Math.max(palmWeight, THREE.MathUtils.smoothstep(palmWeight, 0, .12)) : palmWeight;
        // Playback can prepare a half turn before the quarter mark. A free
        // drag reveals the same intent gradually as it passes that mark.
        const outer = carrying && h.weldAxis === 'x' && !h.weldWhole;
        const turn = Math.abs(wrapWristAngle(wristAngle));
        const turnShare = signedHalf || (outer && this.active?.halfTurn)
          ? Math.max(halfAim, THREE.MathUtils.smoothstep(turn, 0, Math.PI / 4))
          : outer ? halfGripWeight(turn) : 0;
        this.body.updateArm(side, wrist, geoQ, Math.max(bodyHalfSupport, upGripRelief, thumbRelief, lowerGripSupport),
          lowerGripSupport, fixedSupport, carryForearm, bodyHalfSupport, halfAim, turnShare);
      }
    } else if (h.forearm) {
      h.forearm.position.copy(wrist);
      const dir = HandsRig._vTmp2.copy(armDirection).negate();
      const zF = HandsRig._vTmp3.set(0, 0, 1).applyQuaternion(h.halfPalm.baseQuaternion);
      zF.addScaledVector(dir, -zF.dot(dir));
      if (zF.lengthSq() < 1e-6) zF.set(0, 0, 1); // 臂轴撞上掌法向的退化兜底
      zF.normalize().applyAxisAngle(dir, h.appliedForearmRoll);
      const yF = HandsRig._vTmp4.crossVectors(zF, dir);
      h.forearm.quaternion.setFromRotationMatrix(HandsRig._mTmp.makeBasis(dir, yF, zF));
    }

    if (fixedGrip) {
      h.halfPalm.contactSkin.restore();
      h.model.poseCorrective?.();
      h.halfPalm.contactSkin.apply();
      return;
    }
    // MANO posedirs 姿态修正(指关节局部旋转驱动;系数不变时内部早退,待机
    // 呼吸只动手根零开销,只有指弹帧真正重写绑定几何)。
    const seat = this.fourSeat;
    const fittedUpperRelay = leftTopRelay && seat?.axis === 'y' && seat.layers.length === 1 && seat.layers[0] === 3
      && seat.gesture.kind === 'flick' && seat.gesture.hand === side;
    if (this.cube?.order === 4 && seat && !middlePrimeRelay && !fittedUpperRelay && !backRingLead && !holdsBackRelay) {
      const contact = this.fourContacts.get(h.model);
      const flick = seat.gesture.kind === 'flick' ? seat.gesture : undefined;
      // A directly queued half turn can start before fourSeat finishes
      // preparing. The supporting pads must clear its corners on frame one.
      const weight = halfRelaySupport ? 1 : THREE.MathUtils.smoothstep(seat.progress, 0, 1);
      contact?.apply(seat, seat.gesture.kind === 'weld' ? seat.gesture.hands[0] : seat.gesture.hand,
        flick?.finger, flick?.finger2, weight, side, h.grip.angleTo(HandsRig._qIdent) < .01,
        this.hands![side === 'R' ? 'L' : 'R'].grip.angleTo(HandsRig._qIdent) < .01, braceProfile, mark ? undefined : flick?.style);
      if (wide && isBackWideRelay(order, seat.axis, seat.layers, seat.gesture)) {
        // Roll the two stationary pads onto the front strip after the support hand has slid into place.
        const grip = settledGripName(h.grip, h.gripAngle);
        const load = weight * wide.weight, mirror = side === 'R' ? 1 : -1;
        if (grip === 'home') {
          // Lift the index over the upper edge as the stationary hand slides in or out.
          const slide = wide.progress;
          const clearance = THREE.MathUtils.smoothstep(slide, .79, .91) * (1 - THREE.MathUtils.smoothstep(slide, .95, 1));
          h.model.fingers.index.root.rotateY(.039 * clearance);
        } else if (grip === 'half' || grip === 'halfDown') {
          applyPocketFingerPose(h.model.fingers.thumb, [-.01756, .01955, .061, -.0114, -.074], load, mirror);
          h.model.fingers.index.root.rotateX(.101 * load * mirror);
        } else if (grip === 'up') {
          applyPocketFingerPose(h.model.fingers.thumb, [-.00148, -.0559, -.06018, .04121, .12547], load, mirror);
          // Open the supporting thumb as it passes the front edge, then seat
          // the pad before the first flick. The same arc clears the edge on return.
          const slide = wide.progress;
          h.model.fingers.thumb.root.rotateY(.095 * 4 * slide * (1 - slide));
        }
      }
    }
    if (order === 3 && mark?.plan.hand === side && mark.plan.request.axis === 'y'
      && mark.plan.request.layers.length === 2 && mark.plan.request.layers.includes(2)
      // The stationary-palm pinch already carries the final DIP bend in its sampled poses.
      && !mark.plan.profile.opposingPinch
      && mark.plan.profile.finger === 'middle' && mark.plan.profile.contact === 'pad') {
      flexUpperWideMiddle(h.model.fingers.middle, 'single', mark.degrees, mark.holdSupport ? 0 : mark.returning, sideSign);
    } else if (upperMiddleRelay === 'wide') {
      flexUpperWideMiddle(h.model.fingers.middle, 'relay', THREE.MathUtils.radToDeg(rawAbs) - 90, 1 - decayK, sideSign);
    }
    if (order === 4 && seat?.axis === 'z' && seat.gesture.kind === 'flick' && seat.gesture.hand === side
      && (seat.gesture.finger2 === 'middle' || seat.layers.length === 1 && seat.layers[0] === 3)) {
      relieveDistalExtension(h.model.fingers[seat.gesture.finger2 ?? seat.gesture.finger]);
    }
    if (!mark && (h.flickStyle === 'middleSlicePad' || h.flickStyle === 'middleSliceNail' || h.flickStyle === 'backHook'
      || order === 4 && seat?.gesture.kind === 'flick' && seat.gesture.hand === side)) {
      for (const name of ['index', 'middle', 'ring', 'pinky'] as const) {
        // The back relay already shares the nail roll between the ring knuckle and metacarpal.
        if (name === 'ring' && backRingLead) continue;
        unloadStrokeKnuckle(h.model.fingers[name]);
      }
    }
    if (order === 4 && wide) {
      wide.clearRearMiddle(h.model.fingers.middle, 1 - THREE.MathUtils.smoothstep(seat?.progress ?? 0, 0, 1));
    }
    if (order === 2 && pocketTurn?.axis === 'y' && pocketTurn.cls === 'high' && pocketTurn.halfTurn) {
      const thumb = h.model.fingers.thumb;
      const excess = thumb.tip.rotation.y - (thumb.restBend?.[1] ?? 0) - THREE.MathUtils.degToRad(9);
      if (excess > 0) thumb.tip.rotateY(-excess);
    }
    if (seat && seat.progress > 0 && seat.progress < 1) {
      const p = seat.progress, mirror = side === 'R' ? 1 : -1;
      if (seat.axis === 'x' && seat.layers.length === 3 && seat.gesture.kind === 'weld'
        && seat.gesture.hands.includes(side) && Math.abs(h.gripAngle - Math.PI) < .01) {
        // Roll the thumb off the outer corner before carrying all three rows.
        applyPocketFingerPose(h.model.fingers.thumb, [.079, -.028, .045, -.005], 4 * p * (1 - p), mirror);
      } else if (seat.returning && seat.axis === 'y' && seat.layers.length === 1 && seat.layers[0] === 1
        && seat.gesture.kind === 'flick' && seat.gesture.hand === side && side === 'R' && seat.gesture.finger === 'ring'
        && !seat.gesture.finger2 && opposite.grip.angleTo(HandsRig._qIdent) < .01) {
        // Peel the driving nail off the stationary corner early in withdrawal.
        const lift = releaseLift(p, 4);
        applyPocketFingerPose(h.model.fingers.ring, [-.127, -.015, -.077, .012], lift, mirror);
      }
    }
    // The layer is already baked. Let the driving pad clear the stationary
    // corner throughout its own recovery clock, including after fourSeat ends.
    const backPair = order === 4 && !mark && h.flickStyle === 'backHook' && h.flickFinger === 'index' && !isDouble
      && h.flickAxis === 'z' && h.strokeLayers.length === 2 && h.strokeLayers.includes(0)
      && h.grip.angleTo(HandsRig._qIdent) < .01;
    if (order === 4 && !pushFinger && h.flickDecay > 0 && (h.flickAxis === 'y' || h.flickAxis === 'z') && h.flickFinger === 'index'
      && h.grip.angleTo(HandsRig._qIdent) < .01 && (backPair || h.flickStyle === 'backHook' && h.strokeLayers.includes(0)
        || opposite.grip.angleTo(HandsRig._qIdent) < .01
        || h.flickFinger2 === 'middle' && (isEquatorBand(h.flickAxis, h.strokeLayers)
          || h.flickStyle === 'hook' && isUpperInnerRelayLayer(h.flickAxis, h.strokeLayers)))) {
      this.fourContacts.get(h.model)?.releaseFlick(h.flickAxis, h.strokeLayers, h.flickFinger2 === 'middle', rawAbs, 1 - h.flickDecay, side, backPair);
    }
    if (side === 'L' && h.flickStyle === 'lowerPush' && order === 4) {
      const pass = THREE.MathUtils.smootherstep(rawAbs, .6, .94) * decayK;
      h.model.fingers.pinky.root.rotateZ(-sideSign * .15 * pass);
    }
    if (!isDouble && !backSingle && h.flickStyle === 'lowerHook' && h.reachT > 0 && h.reachT < 1) {
      const seat = sm(h.reachT);
      applyPocketFingerPose(h.model.fingers.ring, [.033, .10, -.036, -.14],
        4 * seat * (1 - seat), -sideSign);
    }
    if (backPair) {
      // After releasing the back corner, bring the index past the outside of the ring and middle fingers.
      const release = h.flickDecay > 0 ? 1 - decayK : 0;
      const degrees = THREE.MathUtils.radToDeg(rawAbs);
      const travel = THREE.MathUtils.smoothstep(degrees, 70, 77);
      const ringSpace = THREE.MathUtils.smoothstep(degrees, 59, 68) * (1 - THREE.MathUtils.smoothstep(degrees, 75, 83));
      h.model.fingers.ring.root.rotateZ(-sideSign * .09 * ringSpace * decayK);
      const retreat = THREE.MathUtils.smoothstep(release, .12, .32) * (1 - THREE.MathUtils.smoothstep(release, .55, .88));
      const lateRetreat = THREE.MathUtils.smoothstep(release, .42, .6) * (1 - THREE.MathUtils.smoothstep(release, .86, 1));
      const clearance = travel * (.25 * decayK + .24 * retreat + .14 * lateRetreat);
      h.model.fingers.index.root.rotateZ(sideSign * clearance);
    }
    if (order === 4 && !mark && isMiddleSliceStroke(h.flickStyle) && !isDouble) {
      // Keep the free little finger outside the ring's pad-to-nail roll.
      h.model.fingers.pinky.root.rotateZ(-sideSign * .15 * sm(h.reachT) * decayK);
    }
    if (h.flickDecay > 0 && !mark) {
      // Lift the driving pad around the baked corner while the other hand
      // supports the cube. Both endpoints stay on the authored trajectory.
      const release = 4 * decayK * (1 - decayK);
      const mirror = side === 'R' ? 1 : -1;
      if (pocketRelay && h.flickStyle === 'hook') {
        h.model.fingers.pinky.root.rotateZ(mirror * .34 * release);
        h.model.fingers.pinky.root.rotateY(-.10 * release);
        h.model.fingers.index.root.rotateY(.025 * release);
      } else if (h.flickStyle === 'lowerHook' && !backRingLead && !sharedCornerRelay) {
        if (order === 3 && h.flickAxis === 'z' && h.flickLayer === 'low' && h.strokeLayers.length === 2
          && h.flickFinger === 'pinky' && h.flickFinger2 === 'ring') {
          // Keep the lead pinky outside the ring as both unload around the back corner.
          h.model.fingers.pinky.root.rotateZ(-sideSign * .20 * release);
        }
        if (h.model.extendedLittleFinger && !isDouble && h.flickAxis === 'z') {
          h.model.fingers.pinky.root.rotateZ(-sideSign * .20 * release);
        }
        const ringTravel = rawAbs - (isDouble ? HALF_PI : 0);
        const finished = THREE.MathUtils.smoothstep(ringTravel, 0, HALF_PI);
        applyPocketFingerPose(h.model.fingers.ring, [.156, .094, -.003, -.354], release * finished, mirror);
        if (order === 4 && isDouble && h.strokeLayers.length === 3) {
          applyPocketFingerPose(h.model.fingers.ring, [-.080, .014, -.052, .002], releaseLift(decayK, 8) * finished, mirror);
        }
      } else if (order === 4 && h.flickStyle === 'downPush' && h.flickAxis === 'z' && h.flickFinger2 === 'middle') {
        applyPocketFingerPose(h.model.fingers.middle, [.029, -.057, -.004, .028],
          release * THREE.MathUtils.smoothstep(rawAbs, HALF_PI, Math.PI), mirror);
      } else if (order === 4 && h.flickAxis === 'y' && h.strokeLayers.length === 1 && h.strokeLayers[0] === 2
        && h.flickFinger === 'index' && !isDouble && h.grip.angleTo(HandsRig._qIdent) < .01) {
        applyPocketFingerPose(h.model.fingers.index, [.091, -.493, -.071, .170],
          release * THREE.MathUtils.smoothstep(rawAbs, 0, HALF_PI), mirror);
      }
    }
    const rightUpperRelay = order === 4 && indexHookRelay && h.flickAxis === 'y' && side === 'R'
      && (sameLayers(h.strokeLayers, [3]) || sameLayers(h.strokeLayers, [2, 3])) && h.grip.angleTo(HandsRig._qIdent) < .01;
    if (rightUpperRelay) {
      const degrees = THREE.MathUtils.radToDeg(rawAbs);
      seatPocketFinger(h.model.fingers.middle, FOUR_RIGHT_UPPER_PAD, degrees, decayK);
      const release = THREE.MathUtils.smoothstep(degrees, 105, 118) * (1 - THREE.MathUtils.smoothstep(degrees, 134, 146));
      h.model.fingers.index.root.rotateY(-.055 * release * decayK);
    }
    const relayBlend = .63 + .37 * (h.flickAxis === 'z' && h.flickDecay > 0 ? THREE.MathUtils.smoothstep(1 - h.flickDecay, 0, .55) : 0);
    const frontBlend = frontPress ? indexSkin * (h.flickFinger2 ? relayBlend : frontPadWeight) : undefined;
    const slicePress = h.flickStyle === 'topPush' && h.flickAxis === 'z' && h.flickLayer === 'mid'
      && h.flickFinger === 'index' && !h.flickFinger2;
    const sliceIndex = order === 3 && (slicePress || h.flickStyle === 'sliceNail');
    if (sliceIndex) {
      // Carry the proximal skin with the bending knuckle from approach through unloading.
      gripStretchWeight = sm(h.reachT) * (slicePress ? 1 : decayK);
      h.skinStroke.index = gripStretchWeight;
    }
    // Fade the seated web gradually as the carried pad rolls onto the nail.
    const upperCornerFade = 1 - (h.upperIndexRoll === 'carried'
      ? THREE.MathUtils.smootherstep(upperIndexDegrees, 20, 65)
      : THREE.MathUtils.smootherstep(upperIndexDegrees, 8, 35));
    const foldRegion = homeFront || homeUpperIndex || sliceIndex ? 'knuckle' : frontPress && h.flickAxis === 'z' && h.flickStyle === 'topPush' ? 'proximal'
      : indexHookRelay || upperMiddleRelay && rawAbs > HALF_PI ? 'pip' : undefined;
    h.skinStroke.frontMiddleHinge = mark?.plan.hand === side && mark.plan.profile.id === 'middle-nail-front-wide'
      ? sm(mark.preparation) * (1 - sm(mark.returning)) : 0;
    // Seat the proximal skin before the loaded index rolls onto its nail.
    // Keep it wrapped around the same bones through the middle finger handoff.
    h.skinStroke.frontIndexSpan = order === 3 && h.flickStyle === 'topPush' && h.flickAxis === 'z'
      && sameLayers(h.strokeLayers, [2]) && !isDouble && h.flickFinger === 'index';
    h.skinStroke.homeFrontKnuckle = homeFront ? indexSkin : 0;
    // Support the web as the pad approaches U8, before the proximal skin is fully loaded.
    const cornerSupport = upperIndexLoad + .35 * upperIndexLoad * (1 - upperIndexLoad);
    h.skinStroke.upperCornerSeat = cornerSupport * upperCornerFade;
    h.skinStroke.upperCornerSpan = THREE.MathUtils.smootherstep(upperIndexLoad, 0, .04) * upperCornerFade;
    h.skinStroke.frontApproach = homeFront && !h.flickDecay
      ? 1 - THREE.MathUtils.smootherstep(topPushArcPhi(rawAbs), 0, HOME_FRONT_APPROACH_END) : 0;
    h.skinStroke.frontIndexClearance = frontRelay ? h.skinStroke.index
      * THREE.MathUtils.smootherstep(rawAbs, 24 * Math.PI / 180, 54 * Math.PI / 180)
      * THREE.MathUtils.smootherstep(decayK, .025, .18) : 0;
    // A top push holds its reach through the coast and then withdraws.
    // Its reach clock stays continuous when the separate coast clock ends.
    const releaseLoad = h.flickStyle === 'topPush' ? sm(h.reachT) : THREE.MathUtils.smootherstep(decayK, .025, .24);
    const webLoad = frontRelay ? h.skinStroke.frontIndexClearance : indexMiddleRelay ? releaseLoad : 0;
    h.skinStroke.relayWebRelease = webLoad * THREE.MathUtils.smootherstep(rawAbs, HALF_PI, HALF_PI + .18);
    // Let the skin on the finger side follow the MCP during the loaded first
    // flick, before the nail passes the front edge. The thumb saddle stays seated.
    const backNailBrace = mark?.backMiddleNail && mark.plan.hand === side;
    h.skinStroke.backThumbSeat = backNailBrace ? mark.backNailSeat : 0;
    h.skinStroke.frontThumbSeated = frontThumbSeat > 0 || !!backNailBrace;
    h.skinStroke.frontKnuckleCarry = frontRelay
      ? .85 * decayK * THREE.MathUtils.smootherstep(rawAbs, THREE.MathUtils.degToRad(17), THREE.MathUtils.degToRad(77))
      : undefined;
    h.skinStroke.crease = undefined;
    if (order === 3) {
      if (h.flickStyle === 'middleSlicePad' && !h.flickFinger2) h.skinStroke.crease = 'ring';
      else if (h.flickStyle === 'sliceNailDouble') h.skinStroke.crease = 'index';
      else if (frontRelay || backNailBrace) h.skinStroke.crease = 'frontWeb';
      else if (h.flickStyle === 'backThumbPad' || (wide && !wide.high && wide.axis === 'z' && !isDouble)
        || (mark?.plan.profile.finger === 'thumb' && mark.plan.request.axis === 'y'
          && mark.plan.request.layers.length === 2 && mark.plan.request.layers.includes(0) && mark.plan.request.quarters === 1))
        h.skinStroke.crease = 'web';
      h.skinStroke.creaseLoad = frontRelay
        ? 1
        : wide ? wide.weight : mark ? sm(mark.preparation) * (1 - sm(mark.returning)) : sm(h.reachT) * decayK;
      // Engage the thumb web as the thumb settles on the stationary front corner.
      if (backNailBrace) h.skinStroke.creaseLoad = .72 * h.skinStroke.backThumbSeat;
      // The index moves away from a bracing thumb during the side-face nail push.
      if (h.skinStroke.frontIndexNailLoad) {
        h.skinStroke.crease = 'web';
        h.skinStroke.creaseLoad = h.skinStroke.frontIndexNailLoad;
      }
      if (h.skinStroke.crease === 'ring') {
        // The ring and little fingers pass palm-side to palm-side here. Fade
        // back to the fitted contact skin while their side walls are touching.
        const degrees = THREE.MathUtils.radToDeg(rawAbs);
        const besidePinky = THREE.MathUtils.smoothstep(degrees, 32, 35)
          * (1 - THREE.MathUtils.smoothstep(degrees, 40, 44));
        h.skinStroke.creaseLoad *= 1 - .75 * besidePinky;
      }
    }
    h.skinStroke.frontDistalHinge = frontRelay ? h.skinStroke.frontIndexClearance : 0;
    h.skinStroke.upperRelayShape = upperMiddleRelay === 'outer' ? h.skinStroke.index : 0;
    h.skinStroke.upperRelayUnload = h.skinStroke.upperRelayShape
      ? h.skinStroke.upperRelayShape * THREE.MathUtils.smootherstep(THREE.MathUtils.radToDeg(rawAbs) - 90,
        OUTER_MIDDLE_CONTACT.nail, OUTER_MIDDLE_CONTACT.release)
      : 0;
    // A temporarily seated wrist uses the same MCP skin as a hand that started
    // at home. The supporting wrist can keep any of the three basic grips.
    h.skinStroke.homeUpperReturn = seatedHandoff && h.flickDecay > 0
      ? THREE.MathUtils.smootherstep(rawAbs, HALF_PI, Math.PI) * THREE.MathUtils.smootherstep(1 - decayK, 0, .24)
        * THREE.MathUtils.smootherstep(decayK, 0, .24) : 0;
    h.skinStroke.homeUpperReturnMs = h.skinStroke.homeUpperReturn ? (1 - decayK) * RECOVER_MS : undefined;
    h.skinStroke.mixedUpperHandoff = seatedHandoff && !doubleHomeLead;
    h.skinStroke.handoffKnuckles = seatedHandoff
      ? h.skinStroke.index * THREE.MathUtils.smoothstep(rawAbs, Math.PI / 3, HALF_PI * .9)
        * (1 - THREE.MathUtils.smoothstep(rawAbs, HALF_PI * 1.16, HALF_PI * 1.4)) : 0;
    // Once the hook is parked, the contact shape can unload while the
    // knuckle itself stays still. Finish before the moving top layer locks.
    h.skinStroke.parkedIndexContact = side === 'L' && this.restPlan?.turn.upperFrontRelay === 'unload'
      && this.active?.gesture?.kind === 'flick' && this.active.gesture.style === 'indexHook'
      ? 1 - THREE.MathUtils.smootherstep(Math.abs(this.active.lastAngle),
        THREE.MathUtils.degToRad(LEFT_UPPER_STANDBY_DEGREES), HALF_PI) : undefined;
    h.skinStroke.upperIndexWeb = upperMiddleRelay === 'outer'
      ? indexSkin * THREE.MathUtils.smoothstep(rawAbs, HALF_PI, 1.9) : 0;
    if (backRingLead && !downCornerStroke) {
      // Carry the MCP skin with the withdrawing ring while the little finger seats.
      const degrees = THREE.MathUtils.radToDeg(rawAbs);
      const release = BACK_RELAY_RELEASE.ring;
      const loaded = .15 * THREE.MathUtils.smootherstep(degrees, 46, release - 2);
      const returning = .85 * THREE.MathUtils.smootherstep(degrees, release, release + 10);
      h.skinStroke.ring = sm(h.reachT) * decayK * (loaded + returning);
    }
    h.skinStroke.bottomRelayLoad = sharedCornerRelay ? THREE.MathUtils.smootherstep(sm(h.reachT) * decayK, 0, .42) : 0;
    h.skinStroke.backCornerFrame = downCornerStroke;
    h.skinStroke.bottomLayerRadians = sharedCornerRelay ? rawAbs : undefined;
    const bottomDegrees = sharedCornerRelay ? THREE.MathUtils.radToDeg(rawAbs) : 0;
    h.skinStroke.bottomRingHold = sharedCornerRelay && !backSingle
      ? THREE.MathUtils.smootherstep(bottomDegrees, D2_BACK_CORNER_RELEASE, D2_RING_WEB_TRANSFER_END) : 0;
    h.skinStroke.backRingReturn = backRingLead && !downCornerStroke ? h.skinStroke.ring : 0;
    h.skinStroke.pinkyRelay = backRingLead && !downCornerStroke || order === 3 && h.flickStyle === 'middleSlicePad' && h.flickFinger2 === 'pinky';
    h.skinStroke.middleSlice = h.flickStyle === 'middleSlicePad' || (order === 3 && isMiddleSliceStroke(h.flickStyle));
    if (order === 4 && indexHookRelay && h.flickAxis === 'y' && h.flickLayer === 'high' && h.strokeLayers.length > 1) {
      // The middle passes the unloaded index twice on the wide upper block.
      // Leave a little lateral space at the MCP while keeping the fingertip low.
      const degrees = THREE.MathUtils.radToDeg(rawAbs);
      const clearance = THREE.MathUtils.smootherstep(degrees, 92, 116)
        * (1 - THREE.MathUtils.smootherstep(degrees, 167, 180)) * decayK;
      h.model.fingers.index.root.rotateZ(.12 * sideSign * clearance);
      if (h.strokeLayers.length === 3 && opposite.grip.angleTo(HandsRig._qIdent) > .01) {
        // Open the waiting middle PIP as it passes the resting ring finger.
        const preposition = THREE.MathUtils.smootherstep(degrees, 10, 22)
          * (1 - THREE.MathUtils.smootherstep(degrees, 36, 55));
        h.model.fingers.middle.mid.rotateY(.32 * preposition * decayK);
      }
    }
    const homeMiddleRelay = order === 3 && side === 'L' && !mark && h.flickAxis === 'x'
      && h.flickStyle === 'middleSlicePad' && h.flickFinger === 'ring' && h.flickFinger2 === 'pinky'
      && h.grip.angleTo(HandsRig._qIdent) < .01;
    const finish = () => {
      const turn = this.active;
      if (partnerHoldingBottom) {
        const grip = settledGripName(h.grip, h.gripAngle);
        if (grip) {
          const degrees = THREE.MathUtils.radToDeg(Math.abs(partner.flickAmount));
          const sweep = THREE.MathUtils.smoothstep(degrees, 0, 4)
            * (1 - THREE.MathUtils.smoothstep(degrees, 176, 180));
          const cornerPad = partner.flickStyle === 'bottomCornerPad';
          const clearanceWeight = (cornerPad || grip === 'up' ? partner.reachT : sweep) * (partner.flickDecay || 1);
          for (const digit of ['thumb', 'index', 'ring'] as const) {
            const clearance = D2_SUPPORT_FINGERS[grip][digit];
            // The D2 support thumb stays planted through the driving finger's return arc.
            const weight = digit === 'thumb' && !cornerPad ? partner.reachT : clearanceWeight;
            if (clearance) applyPocketFingerPose(h.model.fingers[digit], clearance, weight, -sideSign);
          }
        }
      }
      // MANO and the knuckle skin must see the same local rotations as the rendered index.
      if (upperIndexLoad > 0) alignUpperIndexRoll(h.model.fingers.index, upperIndexDegrees, upperIndexLoad, h.upperIndexRoll === 'carried', side);
      if (sharedCornerRelay && rawAbs > 0) {
        limitFingerHinges(h.model.fingers.pinky, 'pinky', 'fixedMetacarpal');
        limitFingerHinges(h.model.fingers.ring, 'ring', 'fixedMetacarpal');
      }
      h.skinStroke.frontIndexPress = 0;
      if (order === 3 && frontPress && h.flickAxis === 'z' && h.flickStyle === 'topPush'
        && h.flickFinger === 'index' && !isDouble && !mark && h.strokeLayers.length === 1
        && h.grip.angleTo(GRIP_Q_HOME) < .01) {
        // Keep the rear-edge clearance of the approach. Blend into the
        // loaded index as it reaches U6/U8, then ease out with the release.
        h.skinStroke.frontIndexPress = h.reachTarget ? THREE.MathUtils.smootherstep(h.reachT, .48, 1) * sm(decayK) : 0;
        poseFrontIndex(h.model, THREE.MathUtils.radToDeg(rawAbs), h.skinStroke.frontIndexPress, side);
      }
      if (frontRelay) {
        limitFingerHinges(h.model.fingers.index, 'index');
        seatFrontFlick(h.model.fingers.index, THREE.MathUtils.radToDeg(rawAbs), decayK, side === 'R' ? 1 : -1);
      }
      if (doubleHomeLead) limitFingerHinges(h.model.fingers.index, 'index');
      if (seatedHandoff || frontRelay) limitFingerHinges(h.model.fingers.middle, 'middle');
      if (doubleHomeLead && turn?.axis === 'y' && turn.layers.length === 1 && turn.layers[0] === 2
        && turn.gesture?.kind === 'flick' && turn.gesture.hand === side && turn.gesture.style === 'downPush'
        && turn.gesture.finger === 'index' && turn.gesture.finger2 === 'middle') {
        coordinateUpperLead(h.model.fingers.index, THREE.MathUtils.radToDeg(Math.abs(turn.lastAngle)), side === 'R' ? 1 : -1);
      }
      const pinkyDetail = decayK * THREE.MathUtils.smootherstep(bottomDegrees, 90, 120)
        * (1 - THREE.MathUtils.smootherstep(bottomDegrees, 176, 180));
      h.model.poseCorrective?.(false, pinkyDetail);
      // Only joints are consumed along these preview paths. The settled
      // surface is always rebuilt before measuring the receiving sticker.
      const previewPath = this.samplingApproach && !this.active && order === 3 && !mark && !this.wideSupport
        && (this.upperCornerPhase === 'preparing' && this.upperCornerHand === side
          || h.flickStyle === 'topPush' && h.flickAxis === 'z' && h.flickLayer === 'high'
            && h.strokeLayers.length === 1 && h.flickFinger === 'index' && !h.flickFinger2 && h.reachTarget === 1);
      if (!previewPath) h.halfPalm.contactSkin.apply(indexSkin, middleSkin, frontBlend, indexSkinRoll, gripStretchWeight, h.skinStroke, foldRegion);
      if (wideSkin || heldIndexSurface) {
        // The wide receiver is posed after both native supports have settled.
        // Rebuild from the same material base to avoid accumulating corrections.
        const refreshSkin = (finger?: FingerName, weight = 0, homeFrontHold = 0, frontApproach = 0, frontIndexSpan = false) => {
          h.halfPalm.contactSkin.restore(finger !== undefined);
          h.model.poseCorrective?.(false, pinkyDetail);
          const preparedIndex = finger === 'index' ? weight : 0;
          let stroke = h.skinStroke;
          if (preparedIndex) stroke = { ...stroke, index: Math.max(stroke.index, preparedIndex) };
          if (frontIndexSpan || homeFrontHold) stroke = { ...stroke, frontIndexSpan: true };
          if (homeFrontHold) stroke = { ...stroke, homeFrontKnuckle: homeFrontHold, frontApproach };
          const receiver = this.arriving?.overlay ?? this.following?.overlay;
          const seat = receiver?.seat;
          const corner = seat?.upperCorner && seat.hand === side ? preparedIndex : 0;
          // Carry the unloaded knuckle skin into the reach along with its bones.
          const parkedLoad = preparedIndex && seat?.hand === side && receiver?.fromParkedUpperIndex
            ? 1 - THREE.MathUtils.smootherstep(receiver.weight, 0, .35) : 0;
          if (parkedLoad) stroke = { ...stroke, index: Math.max(stroke.index, parkedLoad) };
          // Engage the knuckle skin as the index clears the back edge, before the pad seats.
          if (corner) stroke = { ...stroke, upperCornerSeat: 1 - (1 - corner) ** 6,
            upperCornerSpan: THREE.MathUtils.smootherstep(corner, 0, .04), upperCornerApproach: corner };
          // Once the lead index leaves the relay, its skin follows the new
          // pose. Keep the middle finger's loaded skin and its support.
          const relayShare = receiver?.fromUpperRelay ? (1 - corner) ** 3 : 1;
          if (relayShare < 1) stroke = { ...stroke,
            upperIndexWeb: (stroke.upperIndexWeb ?? 0) * relayShare,
            upperRelayShape: (stroke.upperRelayShape ?? 0) * relayShare,
            upperRelayUnload: (stroke.upperRelayUnload ?? 0) * relayShare,
            homeUpperReturn: (stroke.homeUpperReturn ?? 0) * relayShare,
            handoffKnuckles: (stroke.handoffKnuckles ?? 0) * relayShare,
          };
          if (finger === 'ring' && weight && !stroke.ring)
            stroke = { ...stroke, ring: weight, preparingRing: weight };
          // A parked index arrives on U8 with its pad loaded for the wrist.
          // Transfer the skin load along with the bones before the weld starts.
          const seatedPad = corner && receiver?.current.axis === 'z' ? THREE.MathUtils.smootherstep(corner, .9, 1) : 0;
          h.halfPalm.contactSkin.apply(Math.max(indexSkin * relayShare, seatedPad), middleSkin,
            seatedPad ? Math.max(frontBlend ?? 0, seatedPad) : frontBlend, indexSkinRoll * relayShare,
            Math.max(gripStretchWeight, parkedLoad, preparedIndex * (1 - seatedPad)), stroke, preparedIndex ? 'knuckle' : foldRegion);
        };
        let preparedIndexWeight = 0;
        if (wideSkin) wideSkin[side] = (finger, weight) => {
          if (finger === 'index') preparedIndexWeight = weight;
          const seat = this.arriving?.overlay.seat ?? this.following?.overlay?.seat;
          const next = this.arriving?.next ?? this.following?.next;
          const front = finger === 'index' && order === 3 && next && plainQuarter(next, 'z', [2], next.dir)
            && h.grip.angleTo(HandsRig._qIdent) < .01 && seat?.gesture?.kind === 'flick' && seat.gesture.style === 'topPush';
          const frontHold = front && side === 'R' && next.dir === 1 ? weight : 0;
          refreshSkin(finger, weight, frontHold, frontHold, !!front);
        };
        if (heldIndexSurface) {
          const { root, mid, tip } = h.model.fingers.index;
          const native = [root, mid, tip].map(joint => joint.quaternion.clone());
          heldIndexSurface.refresh = sliceWeight => {
            const displacement = Math.max(...[root, mid, tip].map((joint, i) => joint.quaternion.angleTo(native[i])));
            if (displacement < 1e-6) return;
            // A parked finger can finish releasing on the same frame that the
            // next seat takes over. Preserve the skin load of that displayed seat.
            const weight = Math.max(preparedIndexWeight, (sliceWeight ?? 0) * THREE.MathUtils.smoothstep(displacement, 0, .35));
            const frontHold = this.released.find(rest => rest.hand === side && rest.holdHomeFrontExit);
            refreshSkin(weight ? 'index' : undefined, weight, frontHold ? (frontHold.releasing ? weight : 1) : 0);
          };
        }
      }
      const mirror = side === 'R' ? 1 : -1;
      if (order === 3 && h.flickAxis === 'y' && h.flickLayer === 'high' && h.strokeLayers.length === 2
        && h.flickStyle === 'topPush' && h.grip.angleTo(GRIP_Q_UP) < .01 && !mark && opposite.grip.angleTo(HandsRig._qIdent) > .01) {
        // Keep the upper and lower pads seated while the other hand slides into its wide grip.
        const hold = THREE.MathUtils.smoothstep(h.reachT, 0, .4) * (1 - THREE.MathUtils.smoothstep(rawAbs, 0, .3));
        applyPocketFingerPose(h.model.fingers.thumb, [0, -.0213, 0, -.005], hold, mirror);
        h.model.fingers.middle.root.rotateX(.0693 * hold * mirror);
      } else if (order === 4 && seat?.returning && seat.axis === 'y' && seat.layers.length === 1 && seat.layers[0] === 2
        && seat.gesture.kind === 'flick' && seat.gesture.hand !== side && settledGripName(h.grip, h.gripAngle) === 'down') {
        seatPocketFinger(h.model.fingers.thumb, innerUpperSupportReturn.thumb, seat.progress, 1, mirror);
        seatPocketFinger(h.model.fingers.middle, innerUpperSupportReturn.middle, seat.progress, 1, mirror);
      }
      if (order === 4 && seat?.axis === 'y' && seat.layers.length === 1 && seat.layers[0] === 1
        && seat.gesture.kind === 'flick' && seat.gesture.finger2 === 'pinky') {
        if (seat.gesture.hand !== side && h.grip.angleTo(HandsRig._qIdent) < .01 && opposite.grip.angleTo(HandsRig._qIdent) < .01) {
          h.model.fingers.ring.root.rotateZ(.060 * mirror * THREE.MathUtils.smoothstep(seat.progress, 0, .45));
        }
        if (!seat.returning && seat.progress < 1) {
          this.fourContacts.get(h.model)?.clearSurface(seat, order, 'thumb', true, true);
        }
      }
      if (order === 4 && seat?.returning && seat.axis === 'y' && seat.layers.length === 1 && seat.layers[0] === 1
        && seat.gesture.kind === 'flick' && seat.gesture.finger2 === 'pinky' && seat.gesture.hand !== side) {
        const grip = settledGripName(h.grip, h.gripAngle);
        if (grip === 'home' || grip === 'down') {
          const path = lowerInnerSupportReturn[grip];
          const load = THREE.MathUtils.smoothstep(seat.progress, .15, .34);
          seatPocketFinger(h.model.fingers.thumb, path.thumb, seat.progress, load, mirror);
          seatPocketFinger(h.model.fingers.middle, path.middle, seat.progress, load, mirror);
          const contact = this.fourContacts.get(h.model);
          contact?.clearSurface({ axis: 'y', layers: seat.layers, angle: 0 }, order, 'thumb', true, grip === 'home');
        }
      }
      if (order === 4 && h.grip.angleTo(HandsRig._qIdent) < .01 && seat?.gesture.kind === 'flick'
        && seat.gesture.style === 'hook' && seat.gesture.hand === side && seat.axis === 'y'
        && seat.gesture.finger === 'index' && seat.gesture.finger2 === 'middle'
        && isUpperInnerRelayLayer(seat.axis, seat.layers) && !mark) {
        this.fourContacts.get(h.model)?.seatUpperInnerRelay(seat, seat.progress, mirror);
        if (seat.layers.length === 1 && opposite.grip.angleTo(HandsRig._qIdent) > .01) {
          const degrees = THREE.MathUtils.radToDeg(rawAbs);
          const clearance = THREE.MathUtils.smootherstep(degrees, 115, 133)
            * (1 - THREE.MathUtils.smootherstep(degrees, 143, 162)) * decayK;
          h.model.fingers.index.root.rotateZ(.14 * sideSign * clearance);
        }
      }
      if (wide?.rearRelay && !mark && h.grip.angleTo(HandsRig._qIdent) < .01) {
        const turn = !wide.returning && wide.progress >= 1 ? this.active : null;
        const phase = wide.returning ? 'recover' : turn ? 'turn' : 'prepare';
        this.fourContacts.get(h.model)?.seatRearRelaySupport(phase, turn?.lastAngle ?? 0, wide.progress, mirror);
      }
      if (order === 4 && !mark && h.flickAxis === 'y' && h.flickStyle === 'hook' && h.flickFinger === 'pinky'
        && h.flickFinger2 === 'ring' && h.strokeLayers.length === 2 && h.strokeLayers.includes(0)
        && h.grip.angleTo(HandsRig._qIdent) < .01) {
        const phase = h.flickDecay > 0 || h.reachTarget === 0 ? 'recover' : rawAbs > 0 ? 'turn' : 'prepare';
        const progress = phase === 'recover' ? 1 - h.flickDecay : phase === 'prepare' ? h.reachT : THREE.MathUtils.radToDeg(rawAbs);
        const contact = this.fourContacts.get(h.model);
        contact?.seatLowerWideRelay(side, phase, progress, h.strokeLayers, this.active?.lastAngle ?? 0);
      }
      const middleRelay = order === 3 && h.flickAxis === 'x' && h.flickStyle === 'middleSlicePad'
        && h.flickFinger === 'ring' && !!h.flickFinger2;
      const homeSlice = order === 3 && h.flickAxis === 'x' && !mark && side === 'L'
        && h.grip.angleTo(HandsRig._qIdent) < .01;
      const singleHomeM = homeSlice && h.flickStyle === 'middleSliceNail' && !isDouble;
      const degrees = THREE.MathUtils.radToDeg(rawAbs);
      if (singleHomeM) clearSingleMNeighbors(h.model, degrees, h.reachT * decayK);
      if (middlePrimeRelay || homeSlice && h.flickStyle === 'middleSlicePad' && !isDouble && h.flickFinger === 'ring')
        clearReverseMPinky(h.model, h.reachT, decayK);
      const surface = middleRelay ? this.layerContact(h.model) : this.fourContacts.get(h.model);
      if (!surface) return;
      if (order === 2 && h.flickAxis === 'z' && h.strokeLayers[0] === 0 && h.flickFinger === 'index'
        && h.flickStyle === 'backHook' && !h.flickFinger2 && h.grip.angleTo(HandsRig._qIdent) < .01) {
        const returning = h.flickDecay > 0;
        const phase = returning ? 'withdrawal' : 'turn';
        const progress = returning ? 1 - h.flickDecay : THREE.MathUtils.radToDeg(rawAbs);
        for (const finger of ['middle', 'ring'] as const) {
          seatPocketFinger(h.model.fingers[finger], pocketBackClearance[side][finger][phase], progress, 1);
          surface.clearSurface({ axis: 'z', layers: h.strokeLayers, angle: this.active?.lastAngle ?? 0 }, order, finger);
        }
      }
      if (middlePrimeRelay) return;
      if (middleRelay) {
        const bearing = !h.flickDecay && rawAbs <= HALF_PI;
        if (bearing) {
          // Keep the loaded ring on B7; use its release pose once the middle finger takes over.
          seatPocketFinger(h.model.fingers.ring, relayRingClearance, sliceDegrees, h.reachT);
        } else {
          surface.clearSurface({ axis: 'x', layers: h.strokeLayers, angle: this.active?.lastAngle ?? 0 }, order, 'ring');
        }
        return;
      }
      if (order === 2 && h.flickAxis === 'y' && h.flickStyle === 'hook' && h.flickFinger === 'ring'
        && h.flickLayer === 'low' && !isDouble) {
        if (h.flickDecay > 0 && h.grip.angleTo(HandsRig._qIdent) < .01) {
          seatPocketFinger(h.model.fingers.ring, lowerRingWithdrawal[side], 1 - h.flickDecay, 1);
          // The unloaded little finger opens as the ring passes its middle joint.
          h.model.fingers.pinky.root.rotateZ(-sideSign * .19 * Math.sin(Math.PI * h.flickDecay));
        }
        surface.clearSurface({ axis: 'y', layers: h.strokeLayers, angle: this.active?.lastAngle ?? 0 }, order, 'ring');
      } else if (order === 2 && h.flickAxis === 'y' && h.flickLayer === 'low' && h.flickStyle === 'hook'
        && h.flickFinger === 'pinky' && h.flickFinger2 === 'ring') {
        // Both lower drivers are busy. The free index can prepare the next front stroke above them.
        surface.clearSurface({ axis: 'y', layers: h.strokeLayers, angle: this.active?.lastAngle ?? 0 }, order, 'index');
      } else if (seat?.gesture.kind === 'flick' && seat.gesture.hand === side) {
        const frontQuarter = seat.axis === 'z' && seat.layers.length === 1 && seat.layers[0] !== 0
          && (seat.layers[0] !== 3 || opposite.grip.angleTo(HandsRig._qIdent) > .01)
          && seat.gesture.style === 'topPush' && seat.gesture.finger === 'index' && !seat.gesture.finger2;
        const loadedInner = frontQuarter && seat.layers[0] !== 3;
        const travel = Math.abs(seat.angle);
        const incomingEdge = seat.layers[0] === 1 && travel > .14 && travel < .26;
        if (rightUpperRelay || frontQuarter && (!loadedInner || incomingEdge || travel > Math.PI / 4)) {
          surface.clearSurface(seat, order, 'index', loadedInner);
        }
        if (seat.gesture.style === 'topPush' && seat.gesture.finger2 === 'middle' && (
          seat.axis === 'z' && seat.layers.every(layer => layer === 1 || layer === 2)
          || seat.axis === 'y' && seat.layers.length === 2 && seat.layers.includes(3))) {
          surface.clearSurface(seat, order, 'index');
          surface.clearSurface(seat, order, 'middle');
        }
      }
      // The driving digit can meet a bevelled corner during the stroke or
      // the blend back to the grip. Keep both calibrated hinges fixed.
      if (order === 4 && !mark && !isDouble && h.strokeLayers.length === 1
        && (h.strokeLayers[0] === 1 || h.strokeLayers[0] === 2)
        && (h.flickAxis === 'y' || h.flickAxis === 'z')
        && (h.flickFinger === 'index' || h.flickFinger === 'ring')
        && (seat?.gesture.kind === 'flick' && seat.gesture.hand === side || h.flickDecay > 0)) {
        const angle = this.active?.lastAngle ?? 0;
        const loaded = seat && !seat.returning && (seat.axis === 'y' || Math.abs(angle) <= Math.PI / 4);
        surface.clearSeatedQuarter({ axis: h.flickAxis, layers: h.strokeLayers, angle }, h.flickFinger, loaded ? seat.dir : undefined);
      }
    };
    const finalize = () => {
      finish();
      for (const name of ['thumb', 'index', 'middle', 'ring', 'pinky'] as const) {
        if (sharedCornerRelay && (name === 'pinky' || name === 'ring')
          || name === 'middle' && (seatedHandoff || frontRelay) || name === 'index' && (doubleHomeLead || frontRelay)) continue;
        limitFingerHinges(h.model.fingers[name], name, h.flickStyle === 'frontIndexNail' ? 'frontNail' : undefined);
      }
      if (rightUpperRelay && turn?.axis === 'y' && turn.gesture?.kind === 'flick' && turn.gesture.hand === side
        && rawAbs > HALF_PI * .70 && rawAbs < HALF_PI * 1.78) {
        const surface = this.layerContact(h.model);
        if (rawAbs >= HALF_PI * .97 && rawAbs <= HALF_PI * 1.63) surface?.seatUpperRelayMiddle(turn.layers, turn.lastAngle);
        else surface?.clearSurface({ axis: turn.axis, layers: turn.layers, angle: turn.lastAngle }, 4, 'middle', true, false, true);
      }
      if (middlePrimeRelay) {
        seatMiddlePrimeFingers(h.model, sliceDegrees, primeSeat, order);
        const stroke = { axis: 'x' as const, layers: h.strokeLayers, angle: this.active?.axis === 'x' ? this.active.lastAngle : 0 };
        const contact = this.layerContact(h.model);
        if (order === 4 || primeSeat < 1) contact?.clearLoadedPad(stroke, order, 'index');
        contact?.clearLoadedPad(stroke, order, 'thumb');
        if (primeSeat < 1) {
          if (sliceDegrees < 90) contact?.clearLoadedPad(stroke, order, 'ring');
          contact?.clearLoadedPad(stroke, order, 'middle');
        }
      }
      if (homeMiddleRelay) {
        seatMiddleRelay(h.model, THREE.MathUtils.radToDeg(rawAbs), h.reachT, decayK);
      }
      if (order === 3 && side === 'L' && !mark && !isDouble && h.flickStyle === 'middleSliceNail'
        && h.flickFinger === 'ring' && (h.reachT > 0 || h.flickDecay > 0)) steadySingleMRing(h.model);
      if (order === 4 && !mark && seat && !seat.returning && seat.axis === 'y'
        && seat.layers.length === 2 && seat.layers.includes(0) && seat.gesture.kind === 'flick'
        && seat.gesture.hand === side && seat.gesture.finger2 === 'ring'
        && Math.abs(this.active?.lastAngle ?? 0) >= Math.PI / 2) {
        this.fourContacts.get(h.model)?.clearLowerWideRing(this.active!.lastAngle, seat.layers, side === 'R' ? 1 : -1);
      }
      if (order === 4 && seat && !seat.returning && seat.axis === 'y' && seat.layers.length === 1 && seat.layers[0] === 2
        && seat.dir < 0 && seat.gesture.kind === 'flick' && seat.gesture.hand === side && seat.gesture.finger === 'index'
        && !seat.gesture.finger2 && h.grip.angleTo(HandsRig._qIdent) < .01 && opposite.grip.angleTo(HandsRig._qIdent) < .01) {
        this.fourContacts.get(h.model)?.clearReverseUpperIndex(this.active?.lastAngle ?? 0);
      }
      // F3 and F5 belong to the turning face. Unload both pads before F
      // sweeps past them and close towards neutral over its last few degrees.
      const frontClearance = turn?.frontHandoff
        ? turn.axis === 'y' ? THREE.MathUtils.smootherstep(Math.abs(turn.lastAngle) / HALF_PI, 80 / 90, 1)
          : 1 - THREE.MathUtils.smootherstep(Math.abs(turn.lastAngle) / HALF_PI, 80 / 90, 1)
        : !turn && this.arriving?.frontHandoff ? this.arriving.overlay.weight : 0;
      if (frontClearance) h.model.fingers.thumb.root.rotateY(.002 * frontClearance);
      // While the ring is unloaded after D, the free middle pad can
      // take its share of the fixed slab on B (home) or U (down).
      const arrival = !turn && this.arriving && !this.arriving.release ? this.arriving : undefined;
      const receiver = arrival?.overlay.seat.gesture;
      const approachingFront = arrival && receiver?.kind === 'flick' && receiver.hand === side
        && receiver.style === 'topPush' && receiver.finger === 'index' && !receiver.finger2
        && plainQuarter(arrival.next, 'z', [2], arrival.next.dir) && !arrival.next.entry
        && h.grip.angleTo(GRIP_Q_HOME) < .01;
      const frontBrace = (approachingFront || h.flickAxis === 'z' && h.flickLayer === 'high'
        && h.flickFinger === 'index' && !h.flickFinger2 && h.strokeLayers.length === 1
        && (h.flickStyle === 'topPush' && h.grip.angleTo(GRIP_Q_HOME) < .01
          || h.flickStyle === 'downPush' && h.grip.angleTo(GRIP_Q_DOWN) < .01))
        && this.released.some(rest => rest.hand === side && rest.finger === 'ring' && rest.cleared);
      // U3/U5 is stationary through both cuts. Keep pressure while the
      // index unloads and the ring comes forward for the back flick.
      const sharedBrace = this.singleMarkSeat?.hand === side && this.singleMarkSeat.middleBrace;
      if (order === 3 && !mark && !wide && (frontBrace || sharedBrace)
        && !this.released.some(rest => rest.hand === side && rest.finger === 'middle')) {
        const load = turn || sharedBrace && !this.singleMarkSeat?.returning ? 1
          : approachingFront ? arrival.overlay.weight * (1 - h.flickDecay)
          : h.flickDecay || THREE.MathUtils.smootherstep(h.reachT, 0, .30);
        h.model.fingers.middle.root.rotateY(-.009 * load);
      }
      // Brace on U3/U5 as the up-grip index reaches for L3/R5.
      if (order === 3 && h.flickStyle === 'upPush' && h.flickAxis === 'z' && h.flickLayer === 'low') {
        h.model.fingers.thumb.root.rotateY(-.009 * sm(h.reachT));
      }
      // With the left hand down, the right upper-grip back flick braces on U5.
      const backBrace = order === 3 && !mark && hands.R.flickStyle === 'indexHook'
        && hands.R.flickAxis === 'z' && hands.R.flickLayer === 'low' && !hands.R.flickFinger2
        && hands.R.grip.angleTo(GRIP_Q_UP) < .01 && hands.L.grip.angleTo(GRIP_Q_DOWN) < .01;
      if (backBrace) {
        const weight = turn ? 1 : THREE.MathUtils.smoothstep(hands.R.flickDecay, 0, 1);
        if (side === 'R') h.model.fingers.thumb.root.rotateY(-.006 * weight);
        else {
          const sweep = THREE.MathUtils.smootherstep(Math.abs(hands.R.flickAmount), 0, Math.PI / 12);
          h.model.fingers.ring.root.rotateY(.036 * sweep * weight);
        }
      }
      const upperPressure = !turn || turn.upperEntry || this.lowerPushThumbsSeated ? sm(this.upperThumbBrace) : 0;
      // The stationary thumb keeps its F3/F5 pressure when the next wrist starts turning.
      const columnPressure = wide?.pinchColumns && wide.upperApproach === 'seated' ? wide.weight : 0;
      const relayBrace = order === 3 && turn?.gesture?.kind === 'flick' && turn.gesture.hand === side
        && this.restPlan?.next && columnAfterUpperRelay(this.restPlan.turn, this.restPlan.next, turn.gesture);
      const thumbPressure = Math.max(relayBrace ? 1 : 0, columnPressure, upperPressure * (1 - (columnPinch?.upperApproach ? columnPinch.weight : 0)));
      if (thumbPressure && (h.grip.angleTo(GRIP_Q_HOME) < .01 || h.grip.angleTo(GRIP_Q_DOWN) < .01))
        h.model.fingers.thumb.root.rotateY(-.0035 * thumbPressure * (1 - frontClearance));
      // Keep U5 still throughout the R-to-U transfer, turn and withdrawal.
      // Choose one clearance angle before the sweep, including a prepared R.
      if (h.grip.angleTo(GRIP_Q_UP) < .01 && (h.upperIndexRoll && (h.reachT > 0 || h.flickDecay > 0 || this.upperCornerPhase) || turn?.upperEntry
        || this.pendingHint?.homeStroke?.upperEntry || this.upperThumbBrace > 0))
        h.model.fingers.thumb.root.rotateY(.0035 * (1 - (columnPinch?.upperApproach ? columnPinch.weight : 0)));
      if (side === 'R' && this.upperThumbBrace && (!turn || turn.upperEntry)
        && h.grip.angleTo(GRIP_Q_UP) < .01 && opposite.grip.angleTo(GRIP_Q_DOWN) < .01) {
        // D5 remains stationary under the upper hand, opposite the D3 thumb.
        h.model.fingers.middle.root.rotateY(-.009 * sm(this.upperThumbBrace));
      }
      const upperBrace = this.wideSupport;
      if (order === 3 && upperBrace?.axis === 'y' && upperBrace.high && upperBrace.hand !== side
        && !upperBrace.homeUpper && !upperBrace.returning) {
        const hooking = turn?.axis === 'y' && turn.layers.length === 2 && turn.cls === 'high' && turn.gesture?.kind === 'flick'
          && turn.gesture.hand === side && turn.gesture.style === 'indexHook' && !turn.gesture.finger2;
        const seating = this.singleMarkSeat?.hand === side && this.singleMarkSeat.style === 'indexHook'
          && !this.singleMarkSeat.returning;
        if (hooking || !turn && seating) {
          const angle = hooking ? THREE.MathUtils.radToDeg(Math.abs(turn.lastAngle)) : 0;
          // Ease the thumb off the front row while this wrist seats. Keep it
          // clear of the first corner, then let it settle after the corner passes.
          const thumb = (seating ? THREE.MathUtils.smoothstep(h.recoverT, .55, 1) : THREE.MathUtils.smoothstep(angle, 0, 4))
            * (1 - THREE.MathUtils.smootherstep(angle, 18, 29));
          h.model.fingers.thumb.root.rotateY(.038 * thumb);
          h.model.fingers.thumb.mid.rotateY(.028 * thumb);
          // The unloaded middle finger curls before the rear corner reaches it.
          const lift = THREE.MathUtils.smootherstep(angle, 44, 64) * (1 - THREE.MathUtils.smootherstep(angle, 82, 90));
          h.model.fingers.middle.root.rotateY(.085 * lift);
          h.model.fingers.middle.mid.rotateY(.075 * lift);
        }
      }
      if (order === 3 && !turn && this.wideSupport?.homeUpper && this.wideSupport.returning && this.wideSupport.hand !== side) {
        // The seated palm slides back past the unloaded index after Uw.
        this.layerContact(h.model)?.clearSurface({ axis: 'y', layers: [1, 2], angle: 0 }, 3, 'index', true, true, true);
      }
      if (wide?.frontHome && wide.upperApproach === 'preparing' && turn?.upperEntry
        && turn.gesture?.kind === 'flick' && turn.gesture.hand !== side && h.flickStyle === 'topPush') {
        // The stationary ring keeps B8/B6 while the previously loaded index crosses the bevel.
        this.layerContact(h.model)?.clearSurface({ axis: turn.axis, layers: turn.layers, angle: turn.lastAngle },
          3, 'index', true, false, true);
      }
      if (columnPinch?.betweenColumnTurns && turn?.axis === 'y' && turn.gesture?.kind === 'flick') {
        this.layerContact(h.model)?.clearSurface({ axis: turn.axis, layers: turn.layers, angle: turn.lastAngle },
          3, 'thumb', true, true, true);
      }
      if ((columnPinch?.upperApproach === 'preparing' || columnPinch?.unloadIntoUpper) && turn?.upperEntry && turn.axis === 'y') {
        const surface = this.layerContact(h.model);
        const stroke = { axis: turn.axis, layers: turn.layers, angle: turn.lastAngle };
        // When the working palm starts its two-column grip, its middle
        // finger crosses the unloaded hook. Separate the MCPs only during
        // that slide, before fitting the distal surface to the moving bevel.
        if (columnPinch.upperApproach === 'preparing' && turn.gesture?.kind === 'flick'
          && turn.gesture.hand === side && turn.gesture.style === 'indexHook' && !turn.gesture.finger2) {
          const slide = columnPinch.weight;
          const clearance = THREE.MathUtils.smootherstep(slide, 0, .20) * (1 - THREE.MathUtils.smootherstep(slide, .26, .55));
          h.model.fingers.index.root.rotateZ((side === 'R' ? -.032 : .032) * clearance);
        }
        if (columnPinch.unloadIntoUpper && turn.gesture?.kind === 'flick' && turn.gesture.hand === side) surface?.seatColumnUpperIndex(turn.lastAngle, side);
        else surface?.clearSurface(stroke, 3, 'index', true, false, true);
        surface?.clearSurface(stroke, 3, 'thumb', true, false, true);
      }
      if (turn?.upperEntry && turn.gesture?.kind === 'flick') {
        const grip = settledGripName(h.grip, h.gripAngle);
        const working = turn.gesture.hand === side;
        const stroke = { axis: turn.axis, layers: turn.layers, angle: turn.lastAngle };
        if (!working && grip === 'half')
          this.layerContact(h.model)?.clearSurface(stroke, 3, 'thumb', true, true, true);
        if (!working && grip === 'half') this.layerContact(h.model)?.clearSurface(stroke, 3, 'ring', true, true, true);
        if (working && turn.gesture.style === 'upPush')
          this.layerContact(h.model)?.clearSurface(stroke, 3, 'index', true, true, true);
      }
      const depthWide = this.wideSupport;
      if (order === 3 && depthWide?.axis === 'z' && (!mark || mark.plan.profile.id === 'thumb-pad-wide')) {
        if (wide && !wide.frontUp && wide.high && h.grip.angleTo(GRIP_Q_UP) < .01) {
          h.model.fingers.ring.root.rotateZ(-sideSign * .14 * wide.weight);
        }
        const slab = { axis: depthWide.axis, layers: depthWide.high ? [1, 2] : [0, 1],
          angle: turn?.axis === 'z' ? turn.lastAngle : 0 };
        const surface = this.layerContact(h.model);
        surface?.clearSurface(slab, 3, depthWide.high ? 'thumb' : 'pinky', true, true, true);
      }
      if (order === 3 && !depthWide && !mark && turn?.axis === 'z' && sameLayers(turn.layers, [2])
        && turn.gesture?.kind === 'flick' && turn.gesture.hand === side && turn.gesture.style === 'topPush'
        && h.grip.angleTo(GRIP_Q_HOME) < .01 && opposite.grip.angleTo(GRIP_Q_HOME) < .01) {
        // The same index push on F and f needs the same thumb clearance at the front edge.
        this.layerContact(h.model)?.clearSurface({ axis: 'z', layers: [2], angle: turn.lastAngle }, 3, 'thumb', true, true, true);
      }
      const lowerWide = this.wideSupport;
      if (order === 3 && lowerWide?.axis === 'y' && !lowerWide.high && !lowerWide.backSeam
        && !mark && hands.L.grip.angleTo(GRIP_Q_HOME) < .01 && hands.R.grip.angleTo(GRIP_Q_HOME) < .01) {
        // The middle pad borders the moving lower band, alongside the ring
        // that either drives the turn or stays braced on the opposite hand.
        if (wide) h.model.fingers.ring.root.rotateZ(-sideSign * .045 * wide.weight);
        const slab = { axis: lowerWide.axis, layers: [0, 1], angle: turn?.axis === 'y' ? turn.lastAngle : 0 };
        const surface = this.layerContact(h.model);
        surface?.clearSurface(slab, 3, 'middle', true, true, true);
        surface?.clearSurface(slab, 3, 'thumb', true, true, true);
      }
      if (order === 3 && this.wholeRegrip && this.wholeReturnSeats(hands.R) > 2) {
        const surface = this.layerContact(h.model);
        const slab = { axis: 'y' as const, layers: [0, 1, 2], angle: 0 };
        for (const finger of ['thumb', 'index', 'middle', 'ring', 'pinky'] as const)
          surface?.clearSurface(slab, 3, finger, true, true, true);
      }
      if (order === 3 && wide?.axis === 'y' && wide.high && side === 'L'
        && settledGripName(h.grip, h.gripAngle) === 'halfDown' && mark?.plan.hand === 'R'
        && mark.plan.profile.finger === 'thumb' && mark.plan.request.quarters === 1
        && opposite.grip.angleTo(HandsRig._qIdent) < .01) {
        const weight = THREE.MathUtils.smoothstep(wide.progress, .72, 1);
        applyPocketFingerPose(h.model.fingers.thumb, [.04129, -.21983, -.11836, -.00145, -.09473], weight, 1);
        applyPocketFingerPose(h.model.fingers.middle, [.05960, .00782, .03852, .00117, .01848], weight, 1);
        applyPocketFingerPose(h.model.fingers.ring, [.03758, .02632, .02144, .00247, .00275], weight, 1);
      }
      if (order === 4 && !this.active && seat && !seat.returning && seat.axis === 'z'
        && seat.layers.length === 2 && seat.layers.includes(0) && seat.gesture.kind === 'flick'
        && seat.gesture.hand !== side && seat.gesture.finger2 === 'middle') {
        this.fourContacts.get(h.model)?.clearSurface({ axis: seat.axis, layers: seat.layers, angle: 0 },
          order, 'thumb', true, true, true);
      }
      if (order === 4 && seat && seat.axis === 'y' && seat.layers.length === 3 && seat.layers.includes(3)
        && seat.gesture.kind === 'flick' && seat.gesture.hand === side && seat.gesture.finger === 'index' && !seat.gesture.finger2) {
        const angle = this.active?.lastAngle ?? 0;
        this.fourContacts.get(h.model)?.clearSeatedQuarter({ axis: seat.axis, layers: seat.layers, angle },
          'index', seat.returning ? undefined : seat.dir);
      }
      const receivingSlice = turn && (turn.axis === 'x' || turn.axis === 'z') && sameLayers(turn.layers, [1]);
      // The unloaded F index can still graze the stationary bevel while
      // the opposite wrist turns. Fit just the root, in both players.
      if (order === 3 && turn?.axis === 'x' && sameLayers(turn.layers, [side === 'L' ? 2 : 0])
        && turn.gesture?.kind === 'weld' && !turn.gesture.hands.includes(side)
        && h.flickAxis === 'z' && h.flickLayer === 'high' && h.flickStyle === 'topPush'
        && h.flickFinger === 'index' && !h.flickFinger2 && (h.reachT || h.flickDecay)) {
        this.layerContact(h.model)?.clearLoadedPad({ axis: turn.axis, layers: turn.layers, angle: turn.lastAngle }, order, 'index');
      }
      if (order === 3 && turn && (receivingSlice || turn.axis === 'y' && sameLayers(turn.layers, [2])) && turn.gesture?.kind === 'flick'
        && turn.gesture.hand !== side && h.flickAxis === 'z' && h.flickLayer === 'high'
        && h.flickStyle === 'topPush' && h.flickFinger === 'index' && !h.flickFinger2 && (h.reachT || h.flickDecay)) {
        this.layerContact(h.model)?.clearSurface({ axis: turn.axis, layers: turn.layers, angle: turn.lastAngle }, order, 'index', true, true, true);
      }
    };
    if (finishSurfaces) finishSurfaces.push(finalize);
    else finalize();
  }

  /** 页面卸载时取消未完成加载，并释放本 rig 拥有的 GPU 资源。 */
  dispose(): void {
    this.detachHalfTurnDirection();
    if (this.disposed) return;
    this.emitDiagnostic('dispose');
    this.diagnosticListeners.clear();
    this.disposed = true;
    this.tableCorner?.geometry.dispose();
    this.tableCorner?.material.dispose();
    this.preview?.dispose();
    this.abort.abort();
    this.bodyRequest?.abort();
    this.loadListeners.clear();
    this.enabled = false;
    this.visible = false;
    if (this.hands) {
      for (const side of ["R", "L"] as const) disposeHandModel(this.hands[side].model);
      this.hands = null;
    }
    this.skinMat.bumpMap?.dispose();
    this.skinMat.dispose();
    for (const mat of this.handMats) {
      mat.map?.dispose();
      mat.bumpMap?.dispose();
      mat.roughnessMap?.dispose();
      mat.dispose();
    }
    for (const m of this.skelMats) m.dispose();
    this.body?.dispose();
    this.body = null;
    this.handMats.length = 0;
    this.clear();
    this.removeFromParent();
  }
}
