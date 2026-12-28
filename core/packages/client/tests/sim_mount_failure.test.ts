// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Sprite } from 'three';
import FaceHints from '@cuberoot/puzzle-render-core/engine/face_hints';
import World from '@cuberoot/puzzle-render-core/engine/world';
import { mountSimWorld } from '@cuberoot/puzzle-render-core/sim/mountSimWorld';
import tweener from '@cuberoot/puzzle-render-core/engine/tweener';

const state = vi.hoisted(() => ({ failRenderer: false, failObserve: false,
  rendererDispose: vi.fn(), loseContext: vi.fn(), disconnectObserver: vi.fn() }));
vi.mock('three', async (original) => ({
  ...await original<typeof import('three')>(),
  WebGLRenderer: class {
    domElement = document.createElement('canvas');
    constructor() { if (state.failRenderer) throw new Error('WebGL unavailable'); }
    setClearColor() {} setPixelRatio() {} setSize() {}
    clear() {} render() {}
    dispose = state.rendererDispose;
    forceContextLoss = state.loseContext;
  },
}));

beforeEach(() => {
  state.failRenderer = false; state.failObserve = false;
  vi.clearAllMocks();
  vi.spyOn(HTMLCanvasElement.prototype as { getContext(type: "webgl2"): WebGL2RenderingContext | null }, "getContext").mockReturnValue({ isContextLost: () => false } as WebGL2RenderingContext);
  vi.stubGlobal('ResizeObserver', class {
    observe() { if (state.failObserve) throw new Error('observer setup failed'); }
    disconnect = state.disconnectObserver;
  });
  vi.stubGlobal('matchMedia', () => ({ addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal('requestAnimationFrame', vi.fn(() => 1));
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
});

it('releases each outgoing model, its animation and the last model on unmount', () => {
  const world = new World();
  const releaseDefault = vi.spyOn(world.cube, 'dispose');
  const kinds = ['skewb', 'sq1', 'ivy', 'dino', 'redi', 'rex', 'heli', 'gear', 'pyraminx', 'megaminx', 'fto', 'clock'] as const;
  world.setPuzzle(kinds[0]);
  for (const [index, kind] of kinds.entries()) {
    const active = world.cube;
    const release = vi.spyOn(active, 'dispose');
    world.setPuzzle(kind);
    expect(world.cube).toBe(active);
    if (kind === 'skewb') {
      active.twister.push('R U');
      expect(tweener.length).toBeGreaterThan(0);
    }
    const next = kinds[index + 1];
    if (next) world.setPuzzle(next);
    else world.disposePuzzles();
    expect(release).toHaveBeenCalledTimes(1);
    expect(active.parent).toBeNull();
    expect(active.callbacks).toHaveLength(0);
    if (kind === 'skewb') expect(tweener.length).toBe(0);
  }
  world.disposePuzzles();
  expect(releaseDefault).toHaveBeenCalledTimes(1);
});

it('allocates labels on demand and releases their textures on fade-out and unmount', () => {
  vi.spyOn(HTMLCanvasElement.prototype as { getContext(type: '2d'): CanvasRenderingContext2D | null }, 'getContext').mockReturnValue({
    measureText: () => ({ width: 120 }), strokeText() {}, fillText() {},
  } as unknown as CanvasRenderingContext2D);
  const labels = new FaceHints();
  expect(labels.children).toHaveLength(0);
  labels.setCameraOverlay(true);
  for (const fade of [true, false]) {
    labels.show();
    labels.tick(1000);
    const { material } = labels.children[0] as Sprite;
    expect(material.depthTest).toBe(false);
    const releaseMap = vi.spyOn(material.map!, 'dispose');
    const releaseMaterial = vi.spyOn(material, 'dispose');
    if (fade) { labels.hide(); labels.tick(1000); }
    labels.dispose();
    expect(releaseMap).toHaveBeenCalledTimes(1);
    expect(releaseMaterial).toHaveBeenCalledTimes(1);
    expect(labels.children).toHaveLength(0);
  }
});

it('reads theme styles only on invalidation or puzzle replacement', async () => {
  const readStyle = vi.fn(() => ({ getPropertyValue: () => 'rgb(255, 255, 255)' }));
  vi.stubGlobal('getComputedStyle', readStyle);
  const fixture = scene();
  const mount = mountSimWorld(fixture);
  try {
    mount.invalidate(); tweener.loop(10);
    expect(readStyle).toHaveBeenCalledTimes(1);
    mount.invalidate(); tweener.loop(20);
    expect(readStyle).toHaveBeenCalledTimes(1);
    fixture.host.className = 'another-theme';
    await Promise.resolve();
    tweener.loop(30);
    expect(readStyle).toHaveBeenCalledTimes(2);
    const renderer = { setHintBackdrop: vi.fn() };
    Object.assign(mount.world.cube, { instancedRenderer: renderer });
    mount.invalidate(); tweener.loop(40);
    expect(readStyle).toHaveBeenCalledTimes(3);
    expect(renderer.setHintBackdrop).toHaveBeenCalledWith('rgb(255, 255, 255)');
  } finally { mount.dispose(); }
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

function scene() {
  const dispose = vi.fn();
  const world = { disposePuzzles: dispose, cube: {}, faceHints: { hide() {} }, resize() {}, puzzleKind: 3 };
  const host = document.createElement('div');
  return { host, dispose, createWorld: () => world as unknown as World };
}

describe('shared renderer acquisition and release', () => {
  it('releases the existing puzzle when WebGL initialization throws', () => {
    state.failRenderer = true;
    const fixture = scene();
    expect(() => mountSimWorld(fixture)).toThrow('WebGL unavailable');
    expect(fixture.dispose).toHaveBeenCalledTimes(1);
    expect(fixture.host.querySelector('canvas')).toBeNull();
  });

  it('releases an acquired canvas, renderer and observer after partial mount failure', () => {
    state.failObserve = true;
    const fixture = scene();
    expect(() => mountSimWorld(fixture)).toThrow('observer setup failed');
    expect(fixture.dispose).toHaveBeenCalledTimes(1);
    expect(state.rendererDispose).toHaveBeenCalledTimes(1);
    expect(state.loseContext).toHaveBeenCalledTimes(1);
    expect(state.disconnectObserver).toHaveBeenCalledTimes(1);
    expect(fixture.host.querySelector('canvas')).toBeNull();
  });

  it('uses the same idempotent release path for a successful mount', () => {
    const fixture = scene();
    const mount = mountSimWorld(fixture);
    expect(fixture.host.querySelector('canvas')).not.toBeNull();
    mount.dispose(); mount.dispose();
    expect(fixture.dispose).toHaveBeenCalledTimes(1);
    expect(state.rendererDispose).toHaveBeenCalledTimes(1);
    expect(state.loseContext).toHaveBeenCalledTimes(1);
    expect(state.disconnectObserver).toHaveBeenCalledTimes(1);
    expect(cancelAnimationFrame).toHaveBeenCalledWith(1);
    expect(fixture.host.querySelector('canvas')).toBeNull();
  });

  it('still releases the puzzle and context when renderer disposal itself throws', () => {
    const fixture = scene();
    const mount = mountSimWorld(fixture);
    state.rendererDispose.mockImplementationOnce(() => { throw new Error('lost context'); });
    expect(() => mount.dispose()).not.toThrow();
    expect(fixture.dispose).toHaveBeenCalledTimes(1);
    expect(state.loseContext).toHaveBeenCalledTimes(1);
    expect(fixture.host.querySelector('canvas')).toBeNull();
  });
});
