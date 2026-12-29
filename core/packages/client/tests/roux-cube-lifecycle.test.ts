// @vitest-environment jsdom
import { TrainingHostProvider } from '@/lib/training-host';
import React, { act, StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import CubeSim from '@/app/[lang]/alg/_roux/_components/CubeSim';
import { Face } from '@/lib/roux/Defs';

const resources = vi.hoisted(() => ({
  renderers: [] as { dispose: ReturnType<typeof vi.fn>, forceContextLoss: ReturnType<typeof vi.fn>, render: ReturnType<typeof vi.fn> }[],
  controls: [] as { dispose: ReturnType<typeof vi.fn> }[],
  geometries: new Set<object>(),
  materials: new Set<object>(),
}));

vi.mock('three', async (importOriginal) => {
  const actual = await importOriginal<typeof import('three')>();
  return {
    ...actual,
    WebGLRenderer: class {
      domElement = document.createElement('canvas');
      dispose = vi.fn();
      constructor() { resources.renderers.push(this); }
      setSize() {}
      setClearColor() {}
      setPixelRatio() {}
      render = vi.fn();
      forceContextLoss = vi.fn();
    },
    BufferGeometry: class extends actual.BufferGeometry {
      constructor() {
        super();
        resources.geometries.add(this);
        this.addEventListener('dispose', () => resources.geometries.delete(this));
      }
    },
    PlaneGeometry: class extends actual.PlaneGeometry {
      constructor(...args: ConstructorParameters<typeof actual.PlaneGeometry>) {
        super(...args);
        resources.geometries.add(this);
        this.addEventListener('dispose', () => resources.geometries.delete(this));
      }
    },
    MeshBasicMaterial: class extends actual.MeshBasicMaterial {
      constructor(...args: ConstructorParameters<typeof actual.MeshBasicMaterial>) {
        super(...args);
        resources.materials.add(this);
        this.addEventListener('dispose', () => resources.materials.delete(this));
      }
    },
  };
});

vi.mock('three/examples/jsm/controls/OrbitControls.js', () => ({
  OrbitControls: class {
    enabled = true;
    dispose = vi.fn();
    constructor() { resources.controls.push(this); }
    target = { set() {} };
    addEventListener() {}
    removeEventListener() {}
    update() { return false; }
  },
}));

const frames = new Map<number, FrameRequestCallback>();
let nextFrame = 0;
let root: Root | null = null;
let host: HTMLDivElement;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frames.set(++nextFrame, callback);
    return nextFrame;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id));
  resources.renderers.length = 0;
  resources.controls.length = 0;
  resources.geometries.clear();
  resources.materials.clear();
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root?.unmount());
  root = null;
  host.remove();
  frames.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const cube = [Face.U, Face.D, Face.F, Face.B, Face.L, Face.R].map(face => Array<Face>(9).fill(face));
const colors = ['white', 'yellow', 'green', 'blue', 'orange', 'red', 'gray'];
const view = (width = 200) => React.createElement(CubeSim, {
  cube: cube.map(face => [...face]), width, height: 200, colorScheme: [...colors], facesToReveal: [], theme: 'dark',
});

function expectReleased() {
  expect(frames.size).toBe(0);
  expect(resources.geometries.size).toBe(0);
  expect(resources.materials.size).toBe(0);
  for (const renderer of resources.renderers) {
    expect(renderer.dispose).toHaveBeenCalledOnce();
    expect(renderer.forceContextLoss).toHaveBeenCalledOnce();
  }
  for (const controls of resources.controls) expect(controls.dispose).toHaveBeenCalledOnce();
}

it('releases loops, canvas and all GPU resources across StrictMode remounts and configuration changes', () => {
  act(() => root!.render(React.createElement(StrictMode, null, view())));
  expect(frames.size).toBe(0);
  expect(host.querySelectorAll('canvas')).toHaveLength(1);
  expect(resources.renderers).toHaveLength(2);
  expect(resources.renderers[0].dispose).toHaveBeenCalledOnce();

  // Equal facelet and color values must retain the existing meshes.
  const geometrySnapshot = [...resources.geometries];
  const materialCount = resources.materials.size;
  act(() => root!.render(React.createElement(StrictMode, null, view())));
  expect(resources.renderers).toHaveLength(2);
  expect([...resources.geometries].every((geo, i) => geo === geometrySnapshot[i])).toBe(true);
  expect(resources.renderers[1].render).toHaveBeenCalledOnce();
  expect(resources.materials.size).toBe(materialCount);

  act(() => root!.render(React.createElement(StrictMode, null, view(250))));
  expect(resources.renderers).toHaveLength(2);
  expect(frames.size).toBe(0);
  expect(host.querySelectorAll('canvas')).toHaveLength(1);
  act(() => root!.unmount());
  root = null;
  expect(host.querySelectorAll('canvas')).toHaveLength(0);
  expectReleased();
});

it('removes both keyboard listeners when returning from Roux to another trainer', () => {
  const added = vi.spyOn(window, 'addEventListener');
  const removed = vi.spyOn(window, 'removeEventListener');
  act(() => root!.render(view()));
  act(() => root!.render(view()));
  for (const event of ['keydown', 'keyup']) {
    expect(added.mock.calls.filter(([name]) => name === event)).toHaveLength(1);
  }
  act(() => root!.render(null));
  const keyboardRegistrations = added.mock.calls.filter(([name]) => ['keydown', 'keyup'].includes(name));
  for (const [name, listener] of keyboardRegistrations) {
    expect(removed).toHaveBeenCalledWith(name, listener);
  }
  expectReleased();

  act(() => root!.render(view()));
  expect(frames.size).toBe(0);
  act(() => root!.render(null));
  expectReleased();
});

it('only switches camera for a deliberate digit press outside controls', () => {
  const renderHost = (inputBlocked: boolean) => act(() => root!.render(React.createElement(TrainingHostProvider, {
    value: { path: '/alg/roux', params: {}, mapHref: href => href, inputBlocked },
    children: view(),
  })));
  renderHost(true);
  const field = document.createElement('input');
  host.appendChild(field);
  field.focus();
  const press = (target: Element, key: string, init: KeyboardEventInit = {}, type = 'keydown') => {
    act(() => { target.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true, ...init })); });
  };
  press(host, '2');
  renderHost(false);
  press(field, '2');
  field.blur();
  press(host, '2', { ctrlKey: true });
  press(host, '2', { metaKey: true });
  expect(resources.renderers).toHaveLength(1);
  const { render } = resources.renderers[0];
  expect(render).toHaveBeenCalledOnce();
  const geometry = [...resources.geometries][0];
  const canvas = host.querySelector('canvas');
  for (const key of '12390'.repeat(5)) {
    press(host, key);
    press(host, '4', {}, 'keyup');
    press(host, key, {}, 'keyup');
  }
  expect(render).toHaveBeenCalledTimes(51);
  expect(host.querySelector('canvas')).toBe(canvas);
  expect(resources.geometries.has(geometry)).toBe(true);
  expect(resources.renderers).toHaveLength(1);
  expect(frames.size).toBe(0);
});
