// @vitest-environment jsdom

import { Masking } from '@cuberoot/visualcube';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SimCubeView from '@cuberoot/timer-ui/SimCubeView';
import LiveCubeState, { liveCubeFacelets } from '@cuberoot/timer-ui/LiveCubeState';
import Cube from '@cuberoot/puzzle-render-core/engine/nxn/cube';
import { FM_IGNORED, type StickeringMaskFn } from '@cuberoot/puzzle-render-core/support/sticker-mask';
import { CUBE_ORIENTATIONS } from '@cuberoot/shared/timer';
import { LiveSmartCubeAnchor } from '@cuberoot/shared/smart-cube/anchor';
import { SOLVED_3X3 } from '@cuberoot/puzzle-solvers/timer-333-cube';

const state = vi.hoisted(() => ({
  mount: vi.fn(),
  dispose: vi.fn(),
  push: vi.fn(),
  setup: vi.fn(),
  setStickering: vi.fn(),
  setQuaternion: vi.fn(),
}));
vi.mock('@cuberoot/puzzle-render-core/sim/mountSimWorld', () => ({ mountSimWorld: state.mount }));
let root: Root;
let host: HTMLDivElement;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.clearAllMocks();
  state.mount.mockReset();
  state.mount.mockImplementation(({ host }: { host: HTMLElement }) => {
    const canvas = document.createElement('canvas');
    host.appendChild(canvas);
    return { dispose: () => { state.dispose(); canvas.remove(); }, invalidate() {}, world: {
    puzzleKind: 3,
    controller: { turnsLocked: false, dragEmpty: 'orbit', onOrbit: null, touch: vi.fn(() => true) },
    scene: { rotation: { x: 0.4, y: -0.6, z: 0, set(x: number, y: number, z: number) { Object.assign(this, { x, y, z }); } }, updateMatrix() {} },
    cube: { order: 3, callbacks: [], quaternion: { set: state.setQuaternion }, updateMatrix() {}, twister: { push: state.push, setup: state.setup, backlog: 0, remainingTicks: 0, accelerateRealtime() {} }, instancedRenderer: { setStickering: state.setStickering } },
    } };
  });
  host = document.createElement('div'); document.body.append(host); root = createRoot(host);
});
afterEach(async () => {
  vi.restoreAllMocks();
  await act(async () => root.unmount());
  host.remove(); vi.unstubAllGlobals();
});

it.each([
  [Masking.F2L, 21], [Masking.OLL, 45], [Masking.VH, 16], [Masking.LL, 33], [Masking.CMLL, 13],
] as const)('matches flat and 3D %s stickers in every grip and clears them on leaving training', async (preset, hidden) => {
  const cube = new Cube(3);
  const moves = ['R', 'U', "R'"];
  cube.twister.setup(moves.join(' '));
  const facelets = cube.serialize();
  const draw = (displayOrientation: string, trainingMask: Masking | undefined) => act(async () => root.render(
    createElement(LiveCubeState, { mode: '3d', moves, facelets, algAnchored: true, displayOrientation, trainingMask }),
  ));
  try {
    for (const { value } of CUBE_ORIENTATIONS) {
      state.setStickering.mockClear();
      await draw(value, preset);
      await vi.waitFor(() => expect(state.setStickering).toHaveBeenCalledWith(expect.any(Function)));
      const mask: StickeringMaskFn = state.setStickering.mock.calls.at(-1)![0];
      cube.twister.setup(state.setup.mock.calls.at(-1)![0]);
      const codes = cube.serializeStickering(mask);
      expect(codes.filter(code => code === FM_IGNORED)).toHaveLength(hidden);
      const displayed = [...cube.serialize()].map((color, i) => codes[i] === FM_IGNORED ? 'o' : color).join('');
      expect(displayed, value).toBe(liveCubeFacelets(facelets, value, preset));
      if (!value && preset === Masking.OLL) expect(displayed.replaceAll('o', '')).toBe('U'.repeat(9));
      if (!value && preset === Masking.F2L) expect(displayed.slice(0, 9)).toMatch(/[URFDLB]/);
    }
    await draw(CUBE_ORIENTATIONS.at(-1)!.value, undefined);
    expect(state.setStickering).toHaveBeenLastCalledWith(null);
    expect(liveCubeFacelets(facelets, '')).toBe(facelets);
  } finally { cube.dispose(); }
});

describe('the single live/replay 3D failure surface', () => {
  it.each(['pointerup', 'pointercancel', 'lostpointercapture'])('restores preview orbit on %s without rewinding moves or gyro', async release => {
    const quatRef = { current: { w: 1, x: 0, y: 0, z: 0 } };
    const draw = (moves: string[]) => act(async () => root.render(createElement(SimCubeView, {
      allowViewDrag: true, resetViewOnRelease: true, moves, quatRef, sensorBasis: 'identity', mirror: false,
    })));
    await draw(['R']);
    await vi.waitFor(() => expect(state.mount).toHaveBeenCalledOnce());
    const world = state.mount.mock.results[0].value.world;
    const { x, y, z } = world.scene.rotation;
    const view = host.querySelector<HTMLElement>('.timer-live-cube-3d')!;
    const pointer = (type: string) => {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX: 20, clientY: 30 });
      Object.defineProperties(event, { pointerId: { value: 1 }, pointerType: { value: 'mouse' } });
      view.dispatchEvent(event);
    };
    pointer('pointerdown');
    world.controller.onOrbit(40, 20);
    expect(world.scene.rotation.y).not.toBe(y);
    expect(world.controller.turnsLocked).toBe(true);
    await draw(['R', 'U']);
    quatRef.current = { w: Math.SQRT1_2, x: 0, y: Math.SQRT1_2, z: 0 };
    state.mount.mock.calls[0][0].onFrame(world, 16);
    const poseWrites = state.setQuaternion.mock.calls.length;
    const movesWritten = state.push.mock.calls.length;
    pointer(release);
    expect(world.scene.rotation).toMatchObject({ x, y, z });
    expect(state.setQuaternion).toHaveBeenCalledTimes(poseWrites);
    expect(state.push).toHaveBeenCalledTimes(movesWritten);
    expect(state.mount).toHaveBeenCalledOnce();
  });

  it('uses the captured calibration sample even if the gyro advances before the next frame', async () => {
    const reference = { w: 1, x: 0, y: 0, z: 0 };
    const quatRef = { current: reference };
    const draw = (calibrateToken: number) => act(async () => root.render(createElement(LiveCubeState, {
      mode: '3d', algAnchored: true, moves: [], facelets: null, quatRef,
      sensorBasis: 'identity', mirror: false, calibrateToken, calibrationReference: reference,
    })));
    await draw(0);
    await vi.waitFor(() => expect(state.mount).toHaveBeenCalledOnce());
    await draw(1);
    quatRef.current = { w: Math.SQRT1_2, x: 0, y: Math.SQRT1_2, z: 0 };
    state.mount.mock.calls[0][0].onFrame(state.mount.mock.results[0].value.world, 16);
    const [, y, , w] = state.setQuaternion.mock.calls.at(-1)!;
    expect(Math.abs(y)).toBeCloseTo(Math.SQRT1_2);
    expect(Math.abs(w)).toBeCloseTo(Math.SQRT1_2);
  });

  it('uses the elevated three-face view without gyro and switches on the first valid sample', async () => {
    const quatRef: { current: { w: number; x: number; y: number; z: number } | null } = { current: null };
    await act(async () => root.render(createElement(LiveCubeState, {
      mode: '3d', algAnchored: true, moves: [], facelets: null, quatRef,
    })));
    await vi.waitFor(() => expect(state.mount).toHaveBeenCalledOnce());
    const options = state.mount.mock.calls[0][0];
    expect(options.interactive).toBe(true);
    expect(options.sceneRot).toEqual({ x: Math.atan2(4.1, Math.hypot(4.8, 7.2)), y: -Math.atan2(4.8, 7.2), z: 0 });
    const world = state.mount.mock.results[0].value.world;
    const rotate = vi.spyOn(world.scene.rotation, 'set');
    quatRef.current = { w: 0, x: 0, y: 0, z: 0 };
    expect(options.onFrame(world, 16)).toBe(false);
    expect(rotate).not.toHaveBeenCalled();
    quatRef.current = { w: 1, x: 0, y: 0, z: 0 };
    options.onFrame(world, 16);
    expect(rotate).toHaveBeenCalledWith(Math.atan2(4.1, 7.2), 0, 0);
    expect(state.mount).toHaveBeenCalledOnce();
    rotate.mockClear();
    quatRef.current = null;
    options.onFrame(world, 16);
    expect(rotate).not.toHaveBeenCalled();
  });

  it('starts with the elevated front view when a gyro sample is already available', async () => {
    await act(async () => root.render(createElement(SimCubeView, {
      view: 'smart', moves: [], quat: { w: 1, x: 0, y: 0, z: 0 },
    })));
    expect(state.mount.mock.calls[0][0].sceneRot).toEqual({ x: Math.atan2(4.1, 7.2), y: 0, z: 0 });
  });

  it('keeps following a slow continuous gyro rotation instead of settling to a whole orientation', async () => {
    const quatRef = { current: { w: 1, x: 0, y: 0, z: 0 } };
    await act(async () => root.render(createElement(SimCubeView, {
      view: 'smart', moves: [], quatRef, sensorBasis: 'identity',
    })));
    await vi.waitFor(() => expect(state.mount).toHaveBeenCalledOnce());

    const options = state.mount.mock.calls[0][0];
    const world = state.mount.mock.results[0].value.world;
    const displayedAngle = () => {
      const call = state.setQuaternion.mock.calls.at(-1);
      if (!call) throw new Error('Expected the gyro frame to update the cube quaternion');
      const [, y, , w] = call;
      return 2 * Math.atan2(Math.abs(y), Math.abs(w));
    };
    let angleAtFrame16 = 0;

    for (let frame = 1; frame <= 24; frame++) {
      const angle = frame * 0.005;
      quatRef.current = { w: Math.cos(angle / 2), x: 0, y: Math.sin(angle / 2), z: 0 };
      options.onFrame(world, 16);
      if (frame === 16) angleAtFrame16 = displayedAngle();
    }

    expect(displayedAngle()).toBeGreaterThan(angleAtFrame16);
  });

  it('animates both directions across the solved-state boundary after the initial sync', async () => {
    const draw = (moves: string[]) => act(async () => root.render(createElement(SimCubeView, {
      animate: true, realtime: true, moves,
    })));
    await draw([]);
    await vi.waitFor(() => expect(state.setup).toHaveBeenLastCalledWith(''));
    expect(state.push).not.toHaveBeenCalled();

    await draw(['R']);
    await draw([]);

    expect(state.push.mock.calls.map((call: unknown[]) => call[0])).toEqual(['R', "R'"]);
  });

  it('bridges desktop pointer dragging to the interactive controller', async () => {
    await act(async () => root.render(createElement(SimCubeView, {
      allowViewDrag: true, moves: [],
    })));
    await vi.waitFor(() => expect(state.mount).toHaveBeenCalledOnce());

    const view = host.querySelector<HTMLElement>('.timer-live-cube-3d')!;
    const touch = state.mount.mock.results[0].value.world.controller.touch;
    const dispatch = (type: string, x: number, y: number) => {
      const event = new Event(type, { bubbles: true, cancelable: true });
      Object.defineProperties(event, {
        button: { value: 0 },
        clientX: { value: x },
        clientY: { value: y },
        pointerId: { value: 1 },
        pointerType: { value: 'mouse' },
        shiftKey: { value: false },
        altKey: { value: false },
      });
      view.dispatchEvent(event);
    };

    dispatch('pointerdown', 20, 30);
    dispatch('pointermove', 60, 45);
    dispatch('pointerup', 60, 45);

    expect(touch.mock.calls.map((call: unknown[]) => (call[0] as { type: string }).type)).toEqual([
      'mousedown', 'mousemove', 'mouseup',
    ]);
  });

  it('keeps the replay orbit after pointer release and a change of playback track', async () => {
    const viewOrbitRef = { current: null as { x: number; y: number; z: number } | null };
    const draw = (key: string) => act(async () => root.render(createElement(SimCubeView, {
      key, allowViewDrag: true, viewOrbitRef, moves: ['R'],
    })));
    await draw('recorded');
    const view = host.querySelector<HTMLElement>('.timer-live-cube-3d')!;
    const world = state.mount.mock.results[0].value.world;
    const initialYaw = world.scene.rotation.y;
    const swipe = new WheelEvent('wheel', { deltaX: 24, deltaY: -12, bubbles: true, cancelable: true });
    view.querySelector('canvas')!.dispatchEvent(swipe);
    expect(swipe.defaultPrevented).toBe(true);
    expect(world.scene.rotation.y).toBeCloseTo(initialYaw - 0.24);

    const wheel = new WheelEvent('wheel', { deltaY: 120, bubbles: true, cancelable: true });
    Object.defineProperty(wheel, 'wheelDeltaY', { value: -120 });
    view.dispatchEvent(wheel);
    expect(wheel.defaultPrevented).toBe(false);
    expect(world.scene.rotation.y).toBeCloseTo(initialYaw - 0.24);

    const pointer = (type: string) => {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true });
      Object.defineProperties(event, { pointerId: { value: 1 }, pointerType: { value: 'mouse' } });
      view.dispatchEvent(event);
    };
    pointer('pointerdown');
    world.controller.onOrbit(40, 20);
    const selectedView = { ...viewOrbitRef.current! };
    pointer('pointerup');
    expect(world.scene.rotation).toMatchObject(selectedView);
    expect(world.scene.rotation.y).toBeCloseTo(initialYaw + 0.16);

    await draw('reconstructed');
    expect(state.mount.mock.calls[1][0].sceneRot).toEqual(selectedView);
    expect(state.mount.mock.results[1].value.world.scene.rotation).toMatchObject(selectedView);
    expect(state.setup.mock.calls).toEqual([['R'], ['R']]);
  });

  it('retains its 3D instance while an authoritative state is being re-anchored', async () => {
    const draw = (algAnchored: boolean, moves: string[]) => act(async () => root.render(createElement(LiveCubeState, {
      mode: '3d', algAnchored, moves, facelets: 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB',
    })));
    await draw(true, ['R']);
    await vi.waitFor(() => expect(host.querySelector('canvas')).not.toBeNull());
    const canvas = host.querySelector('canvas');
    await draw(false, []);
    expect(host.querySelector('canvas')).toBe(canvas);
    expect(host.querySelector('[role="status"]')).toBeNull();
    expect(state.dispose).not.toHaveBeenCalled();
    expect(state.setup).toHaveBeenLastCalledWith('R');
    await draw(true, ['F', 'U']);
    expect(host.querySelector('canvas')).toBe(canvas);
    expect(state.mount).toHaveBeenCalledOnce();
    expect(state.setup).toHaveBeenLastCalledWith('F U');
  });

  it('waits for the first verified 3D state without flashing a flat preview', async () => {
    await act(async () => root.render(createElement(LiveCubeState, {
      mode: '3d', algAnchored: false, moves: [],
      facelets: 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB',
    })));
    expect(host.querySelector('svg')).toBeNull();
    expect(host.textContent).toBe('');
    expect(host.querySelector('.timer-live-cube-3d')?.getAttribute('aria-busy')).toBe('true');
    expect(state.mount).not.toHaveBeenCalled();
  });
  it('shows a failure without claiming to draw a cube, then retries the current move log', async () => {
    state.mount.mockImplementationOnce(() => { throw new Error('WebGL unavailable'); });
    await act(async () => root.render(createElement(SimCubeView, { moves: ['R'], language: 'en' })));
    expect(host.querySelector('[role="status"]')?.textContent).toBe('Could not load the 3D view.');
    expect(host.querySelector('[role="img"]')).toBeNull();
    await act(async () => root.render(createElement(SimCubeView, { moves: ['R', 'U'], language: 'en' })));
    expect(host.querySelector('button')?.textContent).toBe('Retry');
    await act(async () => host.querySelector('button')!.click());
    expect(state.mount).toHaveBeenCalledTimes(2);
    expect(state.setup).toHaveBeenLastCalledWith('R U');
    expect(host.querySelector('[role="status"]')).toBeNull();
    expect(host.querySelector('[role="img"]')).not.toBeNull();
    expect(host.querySelector('canvas')).not.toBeNull();
    await act(async () => root.render(null));
    expect(state.dispose).toHaveBeenCalledTimes(1);
  });

  it('passes the live view language to the shared failure and retry controls', async () => {
    state.mount.mockImplementation(() => { throw new Error('WebGL unavailable'); });
    await act(async () => root.render(createElement(LiveCubeState, {
      moves: [], facelets: null, algAnchored: true, mode: '3d', language: 'zh',
    })));
    await vi.waitFor(async () => {
      await act(async () => undefined);
      expect(host.querySelector('[role="status"]')?.textContent).toBe('三维视图加载失败。');
    });
    expect(host.querySelector('button')?.textContent).toBe('重试');
  });

  it('does not initialize a view whose lazy mount was canceled on unmount', async () => {
    act(() => root.render(createElement(SimCubeView, { moves: ['R'] })));
    act(() => root.render(null));
    await act(async () => undefined);
    expect(state.mount).not.toHaveBeenCalled();
    expect(host.textContent).toBe('');
  });
});


it('consumes each physical command without a parent render, and does not replay it on the later commit', async () => {
  const anchor = new LiveSmartCubeAnchor({ solve: async () => 'F', onChange() {} });
  anchor.setConnection('test'); anchor.observeFacelets(SOLVED_3X3);
  const draw = () => act(async () => root.render(createElement(LiveCubeState, {
    mode: '3d', facelets: null, moves: anchor.getSnapshot().moves,
    algAnchored: true, liveSource: anchor, displayOrientation: 'z2',
  })));
  await draw();
  await vi.waitFor(() => expect(state.mount).toHaveBeenCalledOnce());
  expect(state.mount.mock.calls[0][0].preserveDrawingBuffer).toBe(false);
  let now = performance.now();
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  state.push.mockClear(); state.setup.mockClear();
  anchor.move('R', now); now += 50; anchor.move("R'", now); now += 50; anchor.move('U', now);
  expect(state.push.mock.calls.map(call => call[0])).toEqual(['L', "L'", 'D']);
  expect(state.push.mock.calls.map(call => call[4])).toEqual(['linear', 'linear', 'linear']);
  expect(state.setup).not.toHaveBeenCalled();
  await draw();
  expect(state.push).toHaveBeenCalledTimes(3);
  anchor.setConnection(null);
  anchor.setConnection('reconnected'); anchor.observeFacelets(SOLVED_3X3);
  expect(state.setup).toHaveBeenCalledTimes(1);
});

it('follows the moving layer, discards an interrupted seek and lands once on settlement', async () => {
  const sounds: number[] = [];
  vi.stubGlobal('AudioContext', class {
    state = 'running';
    currentTime = 1;
    createGain() { return { gain: { value: 1 }, connect() {}, disconnect() {} }; }
    createBuffer(_: number, size: number, rate: number) {
      return { duration: size / rate, getChannelData: () => new Float32Array(size) };
    }
    createBufferSource() {
      return { buffer: { duration: 0 }, playbackRate: { value: 1 }, connect() {}, start() { sounds.push(this.buffer.duration); } };
    }
    async close() {}
  });
  const render = (moves: string[]) => act(async () => root.render(createElement(SimCubeView, {
    moves, turnSound: true, animate: true, scrub: true,
  })));
  await render(['F']);
  await vi.waitFor(() => expect(state.mount).toHaveBeenCalledOnce());
  window.dispatchEvent(new Event('pointerdown'));
  const { world } = state.mount.mock.results[0].value;
  const layer = { axis: 'x', layer: 0, angle: 0, targetAngle: Math.PI / 2 };
  Object.assign(world.cube, { busy: true, locks: new Map([['x', new Set([0])]]), table: { groups: { x: [layer] } } });
  const settle = () => world.cube.callbacks.forEach((callback: () => void) => callback());
  state.setup.mockImplementation(() => { settle(); layer.angle = 0; });
  await render(['F', 'R']);
  expect(sounds).toEqual([]);
  layer.angle = Math.PI / 4;
  state.mount.mock.calls[0][0].onFrame(world, 16);
  expect(sounds).toEqual([.094]);
  await render(['F', 'R', 'U', 'R']);
  expect(sounds).toEqual([.094]);
  settle();
  settle();
  expect(sounds.filter(duration => duration === .146)).toHaveLength(1);
});
