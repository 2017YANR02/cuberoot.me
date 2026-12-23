// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it, vi } from 'vitest';

const script = readFileSync('apple/home-toolbar.js', 'utf8');
const site = 'https://cuberoot.me';

it('reuses the native toolbar only when the same Tools frame returns to the same viewport', async () => {
  const host = new EventTarget();
  const child = { postMessage: vi.fn() };
  const native = { postMessage: vi.fn(async () => true) };
  let visible = true;
  let width = 430;
  let visualTop = 62;
  const shell = { offsetTop: 62, offsetParent: null };
  const frame = {
    contentWindow: child,
    offsetTop: 0,
    offsetParent: shell,
    getBoundingClientRect: () => ({ x: 0, y: visualTop, width, height: 870 }),
  };
  const observers: MutationCallback[] = [];
  const win = Object.assign(host, { top: host, webkit: { messageHandlers: { cubeRootHomeToolbar: native } } });
  runInNewContext(script, {
    window: win, crypto, innerHeight: 932,
    document: { querySelector: () => frame, elementFromPoint: () => visible ? frame : null, addEventListener() {} },
    MutationObserver: class { constructor(callback: MutationCallback) { observers.push(callback); } observe() {} },
  });
  const commitTab = () => observers[1]([{ target: { matches: () => true } } as unknown as MutationRecord], {} as MutationObserver);
  await Promise.resolve();
  expect(native.postMessage).toHaveBeenLastCalledWith(expect.objectContaining({ epoch: 1, visible: true, reuse: false }));
  expect(child.postMessage).toHaveBeenLastCalledWith(expect.objectContaining({ epoch: 1, viewport: { x: 0, y: 62, width: 430, height: 932 } }), site);

  for (const y of [94, 25, 62]) {
    visualTop = y;
    commitTab();
    expect(native.postMessage).toHaveBeenCalledTimes(1);
  }

  visible = false;
  commitTab();
  expect(native.postMessage).toHaveBeenLastCalledWith(expect.objectContaining({ epoch: 2, visible: false, reuse: false }));
  expect(child.postMessage).toHaveBeenLastCalledWith(expect.objectContaining({ epoch: 2, viewport: null }), site);
  visible = true;
  commitTab();
  await Promise.resolve();
  expect(native.postMessage).toHaveBeenLastCalledWith(expect.objectContaining({ epoch: 3, visible: true, reuse: true }));
  width = 550;
  shell.offsetTop = 40;
  commitTab();
  await Promise.resolve();
  expect(native.postMessage).toHaveBeenLastCalledWith(expect.objectContaining({ epoch: 4, visible: true, reuse: false }));
  expect(child.postMessage).toHaveBeenLastCalledWith(expect.objectContaining({ epoch: 4, viewport: { x: 0, y: 40, width: 550, height: 932 } }), site);
});

it('keeps the web controls hidden when Tools parks and discards the previous native reply', async () => {
  const frameDocument = document.implementation.createHTMLDocument();
  Object.defineProperty(frameDocument, 'hidden', { value: false });
  frameDocument.body.innerHTML = '<main class="landing-page"><header class="home-navigation"><button class="home-navigation-toggle">Menu</button></header></main>';
  const header = frameDocument.querySelector('header')!;
  header.getBoundingClientRect = () => new DOMRect(25, 0, 380, 48);
  vi.spyOn(header.querySelector('button')!, 'getClientRects').mockReturnValue([new DOMRect(350, 0, 44, 44)] as unknown as DOMRectList);
  const parent = { postMessage: vi.fn() };
  const replies: ((rendered: boolean) => void)[] = [];
  const native = { postMessage: vi.fn(() => new Promise(resolve => replies.push(resolve as (rendered: boolean) => void))) };
  const win = Object.assign(new EventTarget(), { parent, top: parent, name: 'cuberoot-mobile-tools', webkit: { messageHandlers: { cubeRootHomeToolbar: native } } });
  runInNewContext(script, {
    window: win, document: frameDocument, getComputedStyle, location: new URL(site),
    MutationObserver: class { observe() {} },
  });
  const present = (epoch: number, visible: boolean) => {
    const event = new Event('message');
    Object.assign(event, { source: parent, data: { type: 'cuberoot:home-toolbar:geometry', session: 'session', epoch,
      viewport: visible ? { x: 0, y: 62, width: 430, height: 932 } : null } });
    win.dispatchEvent(event);
  };
  present(1, true);
  expect(native.postMessage).toHaveBeenLastCalledWith(expect.objectContaining({ items: [expect.objectContaining({ label: 'Menu' })] }));
  replies[0](true);
  await Promise.resolve();
  expect(header.hasAttribute('data-apple-home-toolbar')).toBe(true);
  present(2, false);
  expect(header.hasAttribute('data-apple-home-toolbar')).toBe(true);
  expect(native.postMessage).toHaveBeenCalledTimes(1);
  present(3, true);
  present(4, false);
  replies[1](false);
  await Promise.resolve();
  expect(header.hasAttribute('data-apple-home-toolbar')).toBe(true);
});

it('keeps the same native toolbar position during both directions of rubber-banding', async () => {
  const frameDocument = document.implementation.createHTMLDocument();
  Object.defineProperty(frameDocument, 'hidden', { value: false });
  frameDocument.body.innerHTML = '<main class="landing-page" style="padding-top: 12px"><header class="home-navigation" style="top: 12px"><button class="home-navigation-toggle">Menu</button></header></main>';
  const header = frameDocument.querySelector('header')!;
  const button = header.querySelector('button')!;
  let headerY = 12;
  header.getBoundingClientRect = () => new DOMRect(25, headerY, 380, 48);
  vi.spyOn(button, 'getClientRects').mockReturnValue([new DOMRect(350, 12, 44, 44)] as unknown as DOMRectList);
  const parent = { postMessage: vi.fn() };
  const native = { postMessage: vi.fn(async () => true) };
  const win = Object.assign(new EventTarget(), { parent, top: parent, name: 'cuberoot-mobile-tools', webkit: { messageHandlers: { cubeRootHomeToolbar: native } } });
  let frame: (() => void) | undefined;
  runInNewContext(script, {
    window: win, document: frameDocument, getComputedStyle, location: new URL(site),
    MutationObserver: class { observe() {} },
    requestAnimationFrame: (callback: () => void) => { frame = callback; },
  });
  const event = new Event('message');
  Object.assign(event, { source: parent, data: { type: 'cuberoot:home-toolbar:geometry', session: 'session', epoch: 1,
    viewport: { x: 0, y: 62, width: 430, height: 932 } } });
  win.dispatchEvent(event);
  await Promise.resolve();
  expect(native.postMessage).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ y: 74 }));

  header.style.top = '22px';
  for (const y of [38, 81, -16, 12]) {
    headerY = y;
    win.dispatchEvent(new Event('scroll'));
    frame!();
    expect(native.postMessage).toHaveBeenCalledTimes(1);
    expect(header.hasAttribute('data-apple-home-toolbar')).toBe(true);
  }

  header.parentElement!.style.paddingTop = '20px';
  win.dispatchEvent(new Event('resize'));
  frame!();
  expect(native.postMessage).toHaveBeenLastCalledWith(expect.objectContaining({ y: 82 }));
});

it.each(['tools', 'competition', 'new-surface'])('routes native segments to the visible frame regardless of entry (%s)', async entry => {
  const doc = document.implementation.createHTMLDocument();
  Object.defineProperty(doc, 'hidden', { value: false });
  doc.body.innerHTML = `<main class="app-shell app-shell--${entry}">
    <section class="web-surface" hidden><iframe name="cuberoot-mobile-tools"></iframe></section>
    <section class="web-surface"><iframe hidden name="parked"></iframe><iframe name="${entry}"></iframe></section>
  </main>`;
  const [parked, , active] = Array.from(doc.querySelectorAll('iframe'));
  const child = { postMessage: vi.fn() };
  const other = { postMessage: vi.fn() };
  Object.defineProperty(active, 'contentWindow', { value: child });
  Object.defineProperty(parked, 'contentWindow', { value: other });
  active.getBoundingClientRect = parked.getBoundingClientRect = () => new DOMRect(0, 0, 402, 874);
  doc.elementFromPoint = () => active.parentElement!.hidden ? parked : active;
  const win = new EventTarget();
  const native = { postMessage: vi.fn(async () => true) };
  Object.assign(win, { top: win, webkit: { messageHandlers: { cubeRootHomeToolbar: native } } });
  const frames: FrameRequestCallback[] = [];
  runInNewContext(script, {
    window: win, document: doc, crypto, innerHeight: 874, cubeRootSegmentScope: 'competitions',
    requestAnimationFrame: (callback: FrameRequestCallback) => frames.push(callback),
    MutationObserver: class { observe() {} },
  });
  await Promise.resolve();
  expect(child.postMessage).toHaveBeenCalledWith(expect.objectContaining({
    viewport: { x: 0, y: 0, width: 402, height: 874 },
  }), site);
  expect(other.postMessage).not.toHaveBeenCalled();

  active.parentElement!.hidden = true;
  parked.parentElement!.hidden = false;
  win.dispatchEvent(new Event('resize'));
  frames.shift()!(0);
  await Promise.resolve();
  expect(child.postMessage).toHaveBeenLastCalledWith(expect.objectContaining({ viewport: null }), site);
  frames.shift()!(16);
  expect(other.postMessage).not.toHaveBeenCalled();
  frames.shift()!(32);
  expect(other.postMessage).toHaveBeenCalledWith(expect.objectContaining({ epoch: 2, viewport: expect.any(Object) }), site);
});
