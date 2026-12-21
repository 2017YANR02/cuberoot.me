// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import LazyVisible from '@/components/LazyVisible';
import DeskPetGallery from '@/components/DeskPetGallery';
import { PET_GALLERY } from '@/lib/deskpet-gallery';
import { getDeskPetScene } from '@/lib/deskpet-playtime';
import { ROOTBEAST_SCENES } from '@/lib/deskpet-rootbeast';
import { buildScene } from '@/lib/rootbeast3d/scene';
import { shell } from '@/lib/rootbeast3d/b2';
import { tiles } from '@/lib/rootbeast3d/tiles';
import { Mesh, Vector3 } from 'three';

vi.mock('@/lib/rootbeast3d/player', () => ({ ready: Promise.resolve(), attach: () => ({ dispose: vi.fn(), time: () => 0 }) }));
vi.mock('@/i18n/tr', () => ({ tr: (text: { en: string }) => text.en }));
vi.mock('@/components/AppLink', () => ({ default: () => null }));
vi.mock('@/components/CompactSelect', () => ({ CompactSelect: () => null }));

let host: HTMLDivElement;
let root: Root;
let reduced = false;
const observers: { element?: Element; notify: (visible: boolean) => void; disconnect: () => void }[] = [];

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', () => ({ get matches() { return reduced; } }));
  vi.stubGlobal('IntersectionObserver', class {
    entry: typeof observers[number];
    constructor(callback: IntersectionObserverCallback) {
      this.entry = { notify: visible => callback([{ isIntersecting: visible } as IntersectionObserverEntry], this as unknown as IntersectionObserver), disconnect: vi.fn() };
      observers.push(this.entry);
    }
    observe(element: Element) { this.entry.element = element; }
    disconnect() { this.entry.disconnect(); }
  });
  reduced = false;
  observers.length = 0;
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('keeps existing lazy content mounted by default and still supports unwrapping', async () => {
  await act(async () => root.render(createElement(LazyVisible, { unwrapWhenVisible: true, children: createElement('span', null, 'ready') })));
  expect(host.textContent).toBe('');
  await act(async () => observers[0].notify(true));
  expect(host.innerHTML).toBe('<span>ready</span>');
  expect(observers[0].disconnect).toHaveBeenCalledOnce();
});

it('releases offscreen media, restores it on return, and disconnects on unmount', async () => {
  await act(async () => root.render(createElement(LazyVisible, { unmountWhenHidden: true, minHeight: 0, children: createElement('img', { src: '/preview.svg' }) })));
  const observer = observers[0];
  expect(host.querySelector('img')).toBeNull();
  await act(async () => observer.notify(true));
  expect(host.querySelector('img')).not.toBeNull();
  await act(async () => observer.notify(false));
  expect(host.querySelector('img')).toBeNull();
  await act(async () => observer.notify(true));
  expect(host.querySelector('img')).not.toBeNull();
  expect(observers).toHaveLength(1);
  await act(async () => root.render(null));
  expect(observer.disconnect).toHaveBeenCalledOnce();
});

it('keeps content accessible when observation is unavailable', async () => {
  vi.stubGlobal('IntersectionObserver', undefined);
  await act(async () => root.render(createElement(LazyVisible, { unmountWhenHidden: true, children: createElement('span', null, 'ready') })));
  expect(host.textContent).toBe('ready');
});

it('defers every gallery group and scene until its media enters the viewport', async () => {
  const characters = PET_GALLERY.map(group => ({ id: group.id, label: { en: group.en, zh: group.zh }, thumb: '' }));
  for (const group of PET_GALLERY) {
    await act(async () => root.render(null));
    observers.length = 0;
    await act(async () => root.render(createElement(DeskPetGallery, {
      character: group.id, characters, selected: null, setSelected: vi.fn(), collectionId: 'all', setCollectionId: vi.fn(),
    })));
    const selector = '.deskpet-gallery-media :is(img, object, canvas)';
    expect(host.querySelectorAll(selector).length, group.id).toBe(0);
    await act(async () => observers.forEach(observer => observer.notify(true)));
    const media = host.querySelectorAll(`section[data-pet="${group.id}"] ${selector}:not(.deskpet-save-image)`);
    const saveImages = host.querySelectorAll(`section[data-pet="${group.id}"] .deskpet-save-image`);
    expect(saveImages.length, group.id).toBe(group.scripted ? group.anims.length : 0);
    saveImages.forEach((image) => {
      expect(image.getAttribute('src')).toBe(image.parentElement?.querySelector('object')?.getAttribute('data'));
      expect(image.getAttribute('aria-hidden')).toBe('true');
    });
    expect(media.length, group.id).toBe(group.anims.length);
    for (const anim of group.anims) {
      const id = anim.state ?? `art:${group.id}:${anim.file}`;
      const target = Array.from(media).find(el => el.closest<HTMLElement>('[data-story-id]')?.dataset.storyId === id);
      expect(target?.closest('button'), id).toBeTruthy();
      if (group.id === 'rootbeast') {
        expect(target?.tagName).toBe('IMG');
        expect(target?.getAttribute('src')).toBe(id === 'rootbeast:aurora' ? '/deskpet/rootbeast-3d/cover.webp?v=1' : anim.posterSrc);
      } else expect(target!.getAttribute(group.scripted ? 'data' : 'src'), `${group.id}/${anim.file}`)
        .toBe(anim.src ?? group.base + anim.file + (group.v ? `?v=${group.v}` : ''));
      if (anim.state) expect(getDeskPetScene(anim.state), anim.state).toBeDefined();
    }
    await act(async () => observers.forEach(observer => observer.notify(false)));
    expect(host.querySelectorAll(selector).length, group.id).toBe(0);
  }
});

it('keeps the B2 crown open in UV space and the shell smooth across chart boundaries', () => {
  const { position, normal, uv } = shell.attributes;
  const ids = shell.getIndex()!.array;
  const seen = new Map<string, number>();
  const a = new Vector3(), b = new Vector3(), c = new Vector3();
  for (let i = 0; i < position.count; i++) {
    const key = a.fromBufferAttribute(position, i).toArray().join(',');
    const prior = seen.get(key);
    if (prior === undefined) seen.set(key, i);
    else expect(a.fromBufferAttribute(normal, i).distanceTo(b.fromBufferAttribute(normal, prior))).toBeLessThan(1e-6);
  }
  // A fan at a pole collapses an entire strip to zero area. Check the
  // signed area in both spaces to catch inversions as well as pinches.
  let smallestFace = Infinity, smallestUV = Infinity;
  for (let i = 0; i < ids.length; i += 3) {
    const l = ids[i], m = ids[i + 1], r = ids[i + 2];
    a.fromBufferAttribute(position, l);
    b.fromBufferAttribute(position, m).sub(a);
    c.fromBufferAttribute(position, r).sub(a);
    smallestFace = Math.min(smallestFace, b.cross(c).dot(a.fromBufferAttribute(normal, l)));
    smallestUV = Math.min(smallestUV, (uv.getX(m) - uv.getX(l)) * (uv.getY(r) - uv.getY(l))
      - (uv.getX(r) - uv.getX(l)) * (uv.getY(m) - uv.getY(l)));
  }
  expect(smallestFace).toBeGreaterThan(1e-6);
  expect(smallestUV).toBeGreaterThan(1e-6);
});

it('mirrors the B2 shell and raised tiles and keeps the side silhouette convex', () => {
  for (const g of [shell, tiles]) {
    const { position, normal } = g.attributes;
    const vertices = new Set<string>();
    const key = (i: number, sign: number) => [
      sign * position.getX(i), position.getY(i), position.getZ(i),
      sign * normal.getX(i), normal.getY(i), normal.getZ(i),
    ].join(',');
    for (let i = 0; i < position.count; i++) vertices.add(key(i, 1));
    let unmatched = 0;
    for (let i = 0; i < position.count; i++) if (!vertices.has(key(i, -1))) unmatched++;
    expect(unmatched).toBe(0);
  }
  // Each successive surface normal around the centre ring should turn
  // outwards. A dent along the back reverses that turn.
  const { position, normal } = shell.attributes;
  const mid = new Map<number, number>();
  for (let i = 0; i < position.count; i++) {
    if (position.getX(i) === 0 && normal.getZ(i) < 0) mid.set(position.getY(i), normal.getY(i));
  }
  const back = Array.from(mid).sort(([a], [b]) => a - b);
  expect(back.length).toBeGreaterThan(32);
  expect(back.every(([, ny], i) => !i || ny >= back[i - 1][1])).toBe(true);
});

it('poses the same solid shell for every Root Beast clip, including when viewed from behind', () => {
  for (const clip of ROOTBEAST_SCENES) {
    const view = buildScene(clip.id, false);
    try {
      const coats: Mesh[] = [];
      view.scene.traverse(node => {
        if (node instanceof Mesh && node.geometry === shell) coats.push(node);
      });
      expect(coats, clip.id).toHaveLength(1);
      for (const t of [0, clip.poster, .65, 1]) {
        view.pose(t, t * Math.PI);
        view.scene.updateMatrixWorld(true);
        // The shell's local X axis must stay level through the idle turn and nod.
        if (clip.id === 'idle') expect(coats[0].matrixWorld.elements[1]).toBeCloseTo(0, 7);
        let finite = true;
        view.scene.traverseVisible(node => { finite &&= node.matrixWorld.elements.every(Number.isFinite); });
        expect(finite, clip.id).toBe(true);
      }
    } finally {
      view.dispose();
    }
  }
});

it.each([
  ['clawd', 'playtime:claw-machine', 'playtime:whale', 'playtime:moon-egg'],
  ['fox', 'original:fox:idle'],
])('shows looping %s scenes as soon as they enter the viewport, without hover or focus', async (character, ...states) => {
  const setSelected = vi.fn();
  await act(async () => root.render(createElement(DeskPetGallery, {
    character, characters: [{ id: character, label: { en: character, zh: character }, thumb: '' }],
    selected: null, setSelected, collectionId: 'all', setCollectionId: vi.fn(),
  })));
  for (const state of states) {
    const scene = getDeskPetScene(state)!;
    const tile = host.querySelector(`[data-story-id="${state}"]`)!;
    const observer = observers.find(entry => tile.contains(entry.element!))!;
    await act(async () => observer.notify(true));
    const selector = 'img:not(.deskpet-save-image)';
    const image = tile.querySelector(selector)!;
    expect(image.getAttribute('src')).toBe(scene.src);
    const svg = readFileSync('public' + scene.src.split('?')[0], 'utf8');
    expect(svg).toMatch(/animation:[^;}]*infinite/);
    expect(svg).toContain('@media(prefers-reduced-motion:reduce)');
    const button = tile.querySelector('button')!;
    await act(async () => {
      button.focus();
      button.blur();
      button.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body }));
    });
    expect(tile.querySelector(selector)).toBe(image);
    await act(async () => button.click());
    expect(setSelected).toHaveBeenCalledWith(state);
    await act(async () => observer.notify(false));
    expect(tile.querySelector(selector)).toBeNull();
  }
});

it('plays the visible B2 films on demand and keeps the interactive scene in the detail view', async () => {
  vi.stubGlobal('scrollTo', vi.fn());
  const props = { character:'rootbeast', characters:[{ id:'rootbeast', label:{en:'Root Beast',zh:'根号兽'}, thumb:'' }],
    setSelected:vi.fn(), collectionId:'all', setCollectionId:vi.fn() };
  await act(async () => root.render(createElement(DeskPetGallery, { ...props, selected:null })));
  const tile = host.querySelector('[data-story-id="rootbeast:hello"]')!;
  const observer = observers.find(entry => tile.contains(entry.element!))!;
  await act(async () => observer.notify(true));
  expect(tile.querySelector('canvas,source')).toBeNull();
  const toggle = host.querySelector<HTMLButtonElement>('.deskpet-grid-play')!;
  await act(async () => toggle.click());
  const source = tile.querySelector('source')!;
  expect(source.getAttribute('srcset')).toBe(getDeskPetScene('rootbeast:hello')?.src);
  expect(source.getAttribute('media')).toBe('(prefers-reduced-motion: no-preference)');
  await act(async () => toggle.click());
  expect(tile.querySelector('source')).toBeNull();
  await act(async () => root.render(createElement(DeskPetGallery, { ...props, selected:'rootbeast:aurora' })));
  expect(host.querySelector('canvas[data-rootbeast-3d="aurora"]')).toBeTruthy();
});

it('replays visible one-shot previews and stops on reduced motion or removal', async () => {
  vi.useFakeTimers();
  await act(async () => root.render(createElement(DeskPetGallery, {
    character: 'calico', characters: [{ id: 'calico', label: { en: 'Calico', zh: '三花猫' }, thumb: '' }],
    selected: null, setSelected: vi.fn(), collectionId: 'all', setCollectionId: vi.fn(),
  })));
  const tile = host.querySelector('[data-story-id="art:calico:calico-happy.png"]')!;
  const observer = observers.find(entry => tile.contains(entry.element!))!;
  await act(async () => observer.notify(true));
  const image = tile.querySelector('img')!;
  Object.defineProperties(image, { complete: { value: true }, naturalWidth: { value: 100 } });
  const restart = vi.spyOn(image, 'src', 'set');
  vi.advanceTimersByTime(9000);
  expect(restart).toHaveBeenCalledOnce();
  reduced = true;
  vi.advanceTimersByTime(9000);
  expect(restart).toHaveBeenCalledOnce();
  reduced = false;
  await act(async () => observer.notify(false));
  vi.advanceTimersByTime(9000);
  expect(restart).toHaveBeenCalledOnce();
});
