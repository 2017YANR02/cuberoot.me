// @vitest-environment jsdom

import { expect, it, vi } from 'vitest';
import World from '@/app/[lang]/sim/engine/world';
import { bindWorldZoom } from '@/app/[lang]/sim/engine/viewZoom';
import { applySettings, DEFAULT_SETTINGS } from '@/app/[lang]/sim/SettingDrawer';
import { attachInteraction } from '@/app/[lang]/sim/worldInteraction';

it('keeps a close-up through wheel, Chromium pinch, WebKit pinch and unrelated settings', () => {
  const host = document.createElement('canvas');
  host.getBoundingClientRect = () => new DOMRect(0, 0, 800, 400);
  // Construct the headless world without generating canvas text textures.
  vi.stubGlobal('document', undefined);
  let world: World;
  try { world = attachInteraction(new World()); } finally { vi.unstubAllGlobals(); }
  world.width = 800;
  world.height = 400;
  applySettings(world, DEFAULT_SETTINGS);
  const orbit = vi.fn();
  let locked = DEFAULT_SETTINGS.lockView;
  let touching = false;
  const remove = bindWorldZoom(host, world, { locked: () => locked, touching: () => touching, orbit });
  const wheel = (deltaY: number, ctrlKey = false, deltaX = 0) => {
    const event = new WheelEvent('wheel', { deltaX, deltaY, ctrlKey, clientX: 600, clientY: 200, cancelable: true });
    host.dispatchEvent(event);
    return event.defaultPrevented;
  };
  const gesture = (type: string, scale: number) =>
    !host.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { scale }));
  try {
    expect(wheel(-100)).toBe(true);
    expect(world.scale).toBeGreaterThan(1);
    // The point halfway between the centre and the right edge stays put.
    const atCursor = () => world.panX + world.camera.position.z * 0.5 / world.camera.projectionMatrix.elements[0];
    const anchor = atCursor();
    for (let i = 0; i < 8; i++) wheel(-100);
    expect(world.scale).toBeGreaterThan(2);
    const beforeDrift = world.scale;
    wheel(-12, false, .1);
    expect(world.scale).toBeGreaterThan(beforeDrift);
    wheel(12, false, -.1);
    expect(world.scale).toBeCloseTo(beforeDrift);
    const magnified = world.scale;
    expect(wheel(-50, true)).toBe(true);
    expect(world.scale).toBeGreaterThan(magnified);
    wheel(50, true);
    expect(world.scale).toBeCloseTo(magnified);
    expect(atCursor()).toBeCloseTo(anchor);
    applySettings(world, { ...DEFAULT_SETTINGS, showNails: false }, DEFAULT_SETTINGS);
    expect(world.scale).toBeCloseTo(magnified);
    locked = true;
    expect(wheel(100)).toBe(false);
    const pan = world.panX;
    expect(gesture('gesturestart', 1)).toBe(true);
    expect(gesture('gesturechange', 1.6)).toBe(true);
    wheel(-50, true);
    wheel(-35, false, 5);
    expect(world.scale).toBeCloseTo(magnified * 1.6);
    gesture('gesturechange', 0.8);
    gesture('gestureend', 0.8);
    expect(world.scale).toBeCloseTo(magnified * 0.8);
    expect(world.panX).toBe(pan);
    touching = true;
    gesture('gesturestart', 1);
    gesture('gesturechange', 2);
    gesture('gestureend', 2);
    touching = false;
    expect(world.scale).toBeCloseTo(magnified * 0.8);
    expect(orbit).not.toHaveBeenCalled();
    wheel(8, false, 14);
    expect(orbit).toHaveBeenCalledWith(-14, -8);
  } finally {
    remove();
    world.controller.stop();
    world.cube.dispose();
  }
  expect(wheel(-20, true)).toBe(false);
});
