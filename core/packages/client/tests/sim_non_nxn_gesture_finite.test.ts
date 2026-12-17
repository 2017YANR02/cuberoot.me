import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { applyPartial, scoreCornerTwist } from '@/app/[lang]/sim/engine/cuberDrag';
import {
  CornerTurnGesture,
  type CornerGestureCtx,
  type CornerTurnAdapter,
} from '@/app/[lang]/sim/engine/cornerTurnGesture';
import { applyAnimFrame, makeAnim } from '@/app/[lang]/sim/engine/pieceAnim';
import tweener from '@/app/[lang]/sim/engine/tweener';
import {
  sq1DragApply,
  sq1DragCommit,
  sq1DragDelta,
  sq1SliceLiveApply, sq1SliceLiveSnapBack, sq1SliceLiveStart, sq1SliceRelease,
  type Sq1TurnDrag,
} from '@/app/[lang]/sim/engine/sq1/sq1Drag';
import { squareTwistSlice } from '@/app/[lang]/sim/engine/squareDragRouter';
import { createCornerGestureResolver } from '@/app/[lang]/sim/engine/cornerGestureRegistry';
import { ClockGesture } from '@/app/[lang]/sim/engine/clock/clockGesture';
import ClockBoard from '@/app/[lang]/sim/engine/clock/clockBoard';
import FtoCube from '@/app/[lang]/sim/engine/fto/FtoCube';
import MegaminxCube from '@/app/[lang]/sim/engine/mega/MegaminxCube';
import PyraCube from '@/app/[lang]/sim/engine/pyra/PyraCube';
import SkewbCube from '@/app/[lang]/sim/engine/skewb/SkewbCube';
import Sq1Cube from '@/app/[lang]/sim/engine/sq1/Sq1Cube';
import type World from '@/app/[lang]/sim/engine/world';
import {
  CLOCK_FACE_Z, CLOCK_PITCH, factoryResponse, setSpeedCube, speedClockRotor, type SpeedCubeOptions,
} from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';

function testCamera(): THREE.PerspectiveCamera {
  const camera = new THREE.PerspectiveCamera(50, 1, 1, 1000);
  camera.position.set(0, 0, 10);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld(true);
  return camera;
}

function pointer(x: number, y: number): PointerEvent {
  return { clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse' } as PointerEvent;
}

function dragContext(cube: THREE.Group) {
  const camera = new THREE.PerspectiveCamera(38, 1, 1, 2000);
  camera.position.set(340, 265, 590);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const scene = new THREE.Scene();
  scene.add(cube);
  scene.updateMatrixWorld(true);
  const emitted: string[] = [];
  const frozen: Array<() => void> = [];
  const ctx: CornerGestureCtx = {
    world: { cube, scene, camera, width: 600, height: 600 } as unknown as World,
    dom: {
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 600, height: 600 }),
      setPointerCapture() {}, releasePointerCapture() {}, hasPointerCapture: () => true,
    } as unknown as HTMLElement,
    settings: () => ({ holdPartialTurn: false, dragEmpty: 'rotate' }),
    pinching: () => false, orbit: () => undefined,
    emitMove: token => emitted.push(token),
    clearPartialFreeze: () => frozen.pop()?.(),
    setPartialSnapBack: fn => frozen.push(fn),
  };
  return { ctx, emitted, frozen, camera };
}

function stroke(type: string, x: number, y: number, timeStamp: number, shiftKey = false): PointerEvent {
  return { ...pointer(x, y), type, timeStamp, shiftKey };
}

describe('non-NxN hand release', () => {
  it.each([
    ['skewb', SkewbCube], ['megaminx', MegaminxCube], ['pyraminx', PyraCube], ['fto', FtoCube],
  ] as const)('reverses %s on the final sample without switching layers', (_name, Cube) => {
    const cube = new Cube();
    setSpeedCube(cube, { finish: 'stock', spread: 0 });
    try {
      const { ctx, emitted } = dragContext(cube);
      const gesture = createCornerGestureResolver(ctx)(cube.puzzleType)!;
      const drag = (end: number) => {
        gesture.begin(stroke('pointerdown', 340, 225, 0));
        gesture.onMove(stroke('pointermove', 356, 225, 40));
        gesture.onUp(stroke('pointerup', end, 225, 120));
        cube.twister.finish();
      };
      drag(90);
      cube.twister.setup('');
      drag(590);
      expect(emitted).toHaveLength(2);
      expect(emitted[0]).toBe(emitted[1].endsWith("'") ? emitted[1].slice(0, -1) : emitted[1] + "'");
      expect(cube.history.moves).toEqual([emitted[1]]);
    } finally {
      setSpeedCube(cube, null);
      cube.dispose();
    }
  });

  it('uses the Shift state at release even without intervening motion', () => {
    const cube = new FtoCube();
    setSpeedCube(cube, { finish: 'stock', spread: 0 });
    try {
      const { ctx, frozen } = dragContext(cube);
      ctx.settings = () => ({ holdPartialTurn: true, dragEmpty: 'rotate' });
      const gesture = createCornerGestureResolver(ctx)('fto')!;
      for (const shift of [true, false]) {
        gesture.begin(stroke('pointerdown', 340, 270, 0));
        gesture.onMove(stroke('pointermove', 347, 270, 40, !shift));
        gesture.onUp(stroke('pointerup', 347, 270, 60, shift));
        cube.twister.finish();
        expect(frozen.length).toBe(Number(shift));
        ctx.clearPartialFreeze();
      }
    } finally {
      setSpeedCube(cube, null);
      cube.dispose();
    }
  });

  it('samples a final reversal in the plain FTO partial-turn preview', () => {
    const cube = new FtoCube();
    try {
      const { ctx } = dragContext(cube);
      ctx.settings = () => ({ holdPartialTurn: true, dragEmpty: 'rotate' });
      const gesture = createCornerGestureResolver(ctx)('fto')!;
      const preview = (initialX: number) => {
        gesture.begin(stroke('pointerdown', 340, 225, 0));
        gesture.onMove(stroke('pointermove', initialX, 225, 16));
        gesture.onUp(stroke('pointerup', 270, 225, 32));
        const pose = cube.pieces.map(p => p.pivot.quaternion.clone());
        ctx.clearPartialFreeze();
        return pose;
      };
      const direct = preview(270);
      const reversed = preview(356);
      direct.forEach((q, i) => expect(q.angleTo(reversed[i])).toBeLessThan(1e-6));
    } finally {
      cube.dispose();
    }
  });

  it('keeps the SQ1 polar angle continuous across the antipode before sensitivity scaling', () => {
    const camera = testCamera();
    camera.position.set(0, 750, 0);
    camera.up.set(0, 0, -1);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const scene = new THREE.Scene();
    const grab: Sq1TurnDrag = { kind: 'turn', layer: 'top', startAngle: 0, starts: [], startEastHalf: false };
    const angle = (y: number) => sq1DragDelta(grab, scene, camera, 120, y, 600, 600)!;
    const before = angle(301);
    expect(Math.abs(before)).toBeCloseTo(Math.PI, 1);
    expect(Math.abs(angle(299) - before)).toBeLessThan(.02);
    expect(angle(301)).toBeCloseTo(before);
  });

  it('reverses an SQ1 slash at zero and records one half-turn on release', () => {
    const cube = new Sq1Cube();
    setSpeedCube(cube, { finish: 'stock', spread: 0 });
    try {
      const live = sq1SliceLiveStart(cube, 1, 250);
      sq1SliceLiveApply(live, 275);
      sq1SliceLiveApply(live, 130, true);
      const a = live.anims[0];
      const half = new THREE.Quaternion().setFromAxisAngle(a.axis, -Math.PI / 2).multiply(a.startQuat);
      expect(a.pivot.quaternion.angleTo(half)).toBeLessThan(1e-6);
      sq1SliceLiveApply(live, 14);
      expect(sq1SliceRelease(cube, live)).toBe(true);
      cube.twister.finish();
      expect(cube.history.moves).toEqual(['/']);
    } finally {
      setSpeedCube(cube, null);
      cube.dispose();
    }
  });

  it('starts an equator tap from a clean SQ1 pose after a frozen partial slash', () => {
    const cube = new Sq1Cube();
    const expected = cube.beginMove({ kind: 'slice' }, 1);
    const frozen = sq1SliceLiveStart(cube, 1, 0);
    sq1SliceLiveApply(frozen, 80, true);
    expect(squareTwistSlice(cube, 1, () => sq1SliceLiveSnapBack(frozen))).toBe(true);
    cube.twister.finish();
    for (const a of expected) {
      expect(a.pivot.quaternion.angleTo(a.endQuat)).toBeLessThan(1e-6);
      expect(a.pivot.position.distanceTo(a.endPos!)).toBeLessThan(1e-6);
    }
    cube.dispose();
  });

  it('settles the plain SQ1 top ring modulo a full turn before a quick equator tap', () => {
    const cube = new Sq1Cube();
    const start: Sq1TurnDrag = {
      kind: 'turn', layer: 'top', startAngle: 0, startEastHalf: false,
      starts: cube.pieces.filter(p => p.pivot.position.y > 0).map(({ pivot }) => ({
        pivot, pos: pivot.position.clone(), quat: pivot.quaternion.clone(),
      })),
    };
    const ref = new Sq1Cube();
    try {
      const delta = 2.45 * Math.PI;
      sq1DragApply(start, delta);
      const top = { kind: 'turn' as const, top: -3, bot: 0 };
      expect(sq1DragCommit(cube, start, delta)).toEqual(top);
      expect(squareTwistSlice(cube, 1)).toBe(true);
      cube.twister.finish();
      tweener.finish();
      ref.applyMoveInstant(top);
      ref.applyMoveInstant({ kind: 'slice' });
      cube.pieces.forEach(({ pivot }, i) => {
        expect(pivot.position.distanceTo(ref.pieces[i].pivot.position)).toBeLessThan(1e-6);
        expect(pivot.quaternion.angleTo(ref.pieces[i].pivot.quaternion)).toBeLessThan(1e-6);
      });
    } finally {
      tweener.finish();
      cube.dispose();
      ref.dispose();
    }
  });

  it('keeps both buttons attached to the two LongLin half-gears and restores a flipped board', () => {
    const board = new ClockBoard();
    const config: SpeedCubeOptions = { finish: 'stock', spread: 0, factory: {
      id: 'clock-shengshou-v2', edition: 'red', brand: 'ShengShou', mechanism: 'magnetic',
      travel: 1, tension: 1, magnet: 1, edge: 1, cap: 1, controls: {},
    } };
    try {
      board.twister.push('y2');
      board.twister.finish();
      setSpeedCube(board, config);
      board.updateMatrixWorld(true);
      const rotor = speedClockRotor(board)!;
      const node = (key: string) => rotor.getObjectByName('Clock/' + key + '/0')!;
      const start = node('pin').matrixWorld.clone();
      const view = (part: SpeedCubeOptions['part'], spread: number) => {
        setSpeedCube(board, { ...config, part, spread });
        board.updateMatrixWorld(true);
      };
      view('pin', 0);
      const closed = node('shaft').position.z - node('counter').position.z;
      view('pin', 1);
      expect(node('pin').parent).toBe(node('selector'));
      expect(node('pinBack').parent).toBe(node('selectorBack'));
      expect(node('shaft').position.z - node('counter').position.z).toBeGreaterThan(closed);
      expect(node('wheel').layers.mask).toBe(0);
      view('gears', 0);
      expect(node('pin').visible).toBe(false);
      expect(node('wheel').visible).toBe(true);
      view(undefined, 0);
      expect(node('pin').visible).toBe(true);
      expect(node('pin').matrixWorld.equals(start)).toBe(true);
      expect(board.history.moves).toEqual(['y2']);
    } finally {
      setSpeedCube(board, null);
      board.dispose();
    }
  });

  it('distinguishes a one-frame swipe from a tap on a clock pin', () => {
    const board = new ClockBoard();
    setSpeedCube(board, { finish: 'stock', spread: 0 });
    try {
      const { ctx, camera } = dragContext(board);
      const gesture = new ClockGesture(ctx);
      const p = speedClockRotor(board)!.localToWorld(new THREE.Vector3(-CLOCK_PITCH / 2, CLOCK_PITCH / 2, CLOCK_FACE_Z)).project(camera);
      const x = 300 * (1 + p.x), y = 300 * (1 - p.y);
      gesture.begin(stroke('pointerdown', x, y, 0));
      gesture.onUp(stroke('pointerup', x + 50, y, 10));
      expect(board.pinMask).toBe(15);
      gesture.begin(stroke('pointerdown', x, y, 12));
      gesture.onUp(stroke('pointerup', x, y, 20));
      expect(board.pinMask).toBe(14);
    } finally {
      setSpeedCube(board, null);
    }
  });
});

describe('sim non-NxN finite gesture boundary', () => {
  it.each([
    ['minx-xman-galaxy-v2', 'l', 72, 6],
    ['fto-qiyi', 'standard', 120, 8],
    ['sq1-volt-v2', 'slice', 30, 2.5],
  ] as const)('keeps %s nonmagnetic tracks still until release at a legal seat', (id, edition, step, assist) => {
    const sq1 = id === 'sq1-volt-v2';
    const hw = {
      id, edition, brand: 'QiYi', mechanism: sq1 ? 'magnetic' as const : 'plain' as const,
      controls: {}, travel: 1, tension: 1, magnet: 1, edge: 1, cap: 1,
    };
    const r = factoryResponse(hw, step);
    expect(r.rangeDegrees).toBe(0);
    expect(r.assistDegrees).toBeCloseTo(assist);
    if (sq1) expect(factoryResponse(hw, 180).rangeDegrees).toBeGreaterThan(0);
    for (const turn of [-1, 0, 1]) {
      const target = turn * r.step;
      for (const side of [-1, 1]) {
        const offset = side * assist * Math.PI / 180;
        const raw = target + offset;
        expect(r.drag(raw, 0, true, 1)).toBe(raw);
        expect(r.capture(raw)).toBeCloseTo(target);
        expect(r.capture(target + offset * 1.1)).toBeUndefined();
      }
    }
  });

  it('rejects non-finite shared animation progress and clamps finite progress', () => {
    const pivot = new THREE.Object3D();
    pivot.position.set(1, 0, 0);
    const axis = new THREE.Vector3(0, 1, 0);
    const angle = Math.PI / 2;
    const delta = new THREE.Quaternion().setFromAxisAngle(axis, angle);
    const anim = makeAnim(pivot, delta, axis, angle, true);

    applyAnimFrame([anim], 0.5);
    const midQuat = pivot.quaternion.clone();
    const midPos = pivot.position.clone();

    applyAnimFrame([anim], Number.NaN);
    applyPartial([anim], Number.POSITIVE_INFINITY);
    expect(pivot.quaternion.equals(midQuat)).toBe(true);
    expect(pivot.position.equals(midPos)).toBe(true);

    applyPartial([anim], 2);
    expect(pivot.quaternion.angleTo(anim.endQuat)).toBeLessThan(1e-10);
    expect(pivot.position.distanceTo(anim.endPos!)).toBeLessThan(1e-10);
  });

  it('rejects invalid screen geometry before scoring a corner twist', () => {
    const camera = testCamera();
    const point = new THREE.Vector3(1, 1, 0);
    const origin = new THREE.Vector3();
    const axis = () => new THREE.Vector3(1, 1, 1).normalize();

    expect(scoreCornerTwist([0], axis, point, origin, Number.NaN, 10, camera, 100, 100)).toBeNull();
    expect(scoreCornerTwist([0], axis, point, origin, 10, 10, camera, 0, 100)).toBeNull();
    expect(scoreCornerTwist(
      [0], axis, new THREE.Vector3(Number.NaN, 1, 0), origin, 10, 10, camera, 100, 100,
    )).toBeNull();
  });

  it('snaps a live shared corner turn back when a pinch starts', () => {
    type Move = { name: string };
    type Hit = { piece: number };
    const pivot = new THREE.Object3D();
    pivot.position.set(1, 0, 0);
    const startPos = pivot.position.clone();
    const startQuat = pivot.quaternion.clone();
    const axis = new THREE.Vector3(0, 0, 1);
    const angle = Math.PI / 2;
    const move: Move = { name: 'X' };
    const cube = {
      twister: {
        finish: () => undefined,
        twist: () => true,
      },
    };
    const scene = new THREE.Scene();
    const world = {
      cube,
      scene,
      camera: testCamera(),
      width: 100,
      height: 100,
      dirty: false,
    } as unknown as World;
    const dom = {
      getBoundingClientRect: () => ({ left: 0, top: 0 }),
      setPointerCapture: () => undefined,
      releasePointerCapture: () => undefined,
    } as unknown as HTMLElement;
    const adapter: CornerTurnAdapter<typeof cube, Move, Hit> = {
      match: (candidate): candidate is typeof cube => candidate === cube,
      pickHit: () => ({ piece: 0 }),
      resolveLive: () => ({ move, tangentX: 1, tangentY: 0 }),
      resolveMove: () => move,
      beginMove: () => [
        makeAnim(pivot, new THREE.Quaternion().setFromAxisAngle(axis, angle), axis, angle, true),
      ],
      moveToString: (resolved) => resolved.name,
      fullPx: 100,
      threshold: 6,
    };
    const ctx: CornerGestureCtx = {
      world,
      dom,
      settings: () => ({ holdPartialTurn: true, dragEmpty: 'rotate' }),
      pinching: () => false,
      emitMove: () => undefined,
      orbit: () => undefined,
      clearPartialFreeze: () => undefined,
      setPartialSnapBack: () => undefined,
    };
    const gesture = new CornerTurnGesture(adapter, ctx);

    gesture.begin(pointer(10, 10));
    expect(gesture.onMove(pointer(30, 10))).toBe(true);
    expect(pivot.position.distanceTo(startPos)).toBeGreaterThan(0.01);

    gesture.onPinchStart();
    expect(pivot.position.equals(startPos)).toBe(true);
    expect(pivot.quaternion.equals(startQuat)).toBe(true);
    expect(world.dirty).toBe(true);
  });

  it('rejects a parallel or invalid SQ1 drag ray', () => {
    const scene = new THREE.Scene();
    scene.updateMatrix();
    const start: Sq1TurnDrag = {
      kind: 'turn',
      layer: 'top',
      startAngle: 0,
      starts: [],
      startEastHalf: false,
    };

    expect(sq1DragDelta(start, scene, testCamera(), 50, 50, 100, 100)).toBeNull();
    expect(sq1DragDelta(start, scene, testCamera(), 50, 50, 0, 100)).toBeNull();
  });

  it('ignores a non-finite SQ1 live delta and snaps it back on commit', () => {
    const pivot = new THREE.Object3D();
    const startPos = new THREE.Vector3(1, 2, 3);
    const startQuat = new THREE.Quaternion();
    pivot.position.set(8, 9, 10);
    pivot.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.5);
    const currentPos = pivot.position.clone();
    const currentQuat = pivot.quaternion.clone();
    const start: Sq1TurnDrag = {
      kind: 'turn',
      layer: 'bot',
      startAngle: 0,
      starts: [{ pivot, pos: startPos, quat: startQuat }],
      startEastHalf: false,
    };

    sq1DragApply(start, Number.NaN);
    expect(pivot.position.equals(currentPos)).toBe(true);
    expect(pivot.quaternion.equals(currentQuat)).toBe(true);

    const cube = { dirty: false } as unknown as Sq1Cube;
    expect(sq1DragCommit(cube, start, Number.NaN)).toBeNull();
    expect(pivot.position.equals(startPos)).toBe(true);
    expect(pivot.quaternion.equals(startQuat)).toBe(true);
    expect(cube.dirty).toBe(true);
  });
});
