// @vitest-environment jsdom
import { act, createElement, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { TimerSettingsPanel } from '@cuberoot/timer-ui';
import TimerFontPicker from '@cuberoot/timer-ui/font-picker';

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  host = document.createElement('div'); document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount()); host.remove();
  vi.restoreAllMocks(); vi.unstubAllGlobals();
});

it.each(['trigger', 'option', 'dialog'])('Escape from the open font %s closes only the menu, then settings', async focus => {
  const close = vi.fn();
  const change = vi.fn();
  function Settings() {
    const [open, setOpen] = useState(true);
    return open ? createElement(TimerSettingsPanel, {
      language: 'en', activeCategory: 'appearance', onCategoryChange: vi.fn(),
      onClose: () => { close(); setOpen(false); },
      children: createElement(TimerFontPicker, { value: 'lcd', onChange: change }),
    }) : null;
  }
  await act(async () => root.render(createElement(Settings)));
  const trigger = document.querySelector<HTMLButtonElement>('.tfp-trigger')!;
  // Safari and accessibility clicks can open a button without moving focus.
  if (focus !== 'dialog') trigger.focus();
  await act(async () => trigger.click());
  const target = focus === 'trigger' ? trigger : document.querySelector<HTMLElement>(
    focus === 'option' ? '[role="option"]' : '[role="dialog"]',
  )!;
  target.focus();
  await act(async () => target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
  expect(document.querySelector('[role="listbox"]')).toBeNull();
  expect(document.querySelector('[role="dialog"]')).not.toBeNull();
  expect(close).not.toHaveBeenCalled();
  expect(change).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(trigger);
  await act(async () => trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
  expect(close).toHaveBeenCalledOnce();
  expect(document.querySelector('[role="dialog"]')).toBeNull();
});

it('keeps the font menu above a low trigger and scrollable in a short viewport', async () => {
  vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(320);
  vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(240);
  const originalScrollHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollHeight');
  const originalScrollWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollWidth');
  Object.defineProperty(HTMLElement.prototype, 'scrollWidth', {
    configurable: true,
    get() { return (this as HTMLElement).classList?.contains('compact-select-popup') ? 180 : 0; },
  });
  Object.defineProperty(HTMLElement.prototype, 'scrollHeight', {
    configurable: true,
    get() { return (this as HTMLElement).classList?.contains('compact-select-popup') ? 220 : 0; },
  });
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    if (this.classList.contains('tfp-trigger')) {
      return { x: 100, y: 170, left: 100, top: 170, right: 260, bottom: 190, width: 160, height: 20, toJSON: () => ({}) } as DOMRect;
    }
    return { x: 100, y: 8, left: 100, top: 8, right: 280, bottom: 164, width: 180, height: 156, toJSON: () => ({}) } as DOMRect;
  });
  try {
    await act(async () => root.render(createElement(TimerFontPicker, { value: 'lcd', onChange: vi.fn() })));
    await act(async () => host.querySelector<HTMLButtonElement>('.tfp-trigger')!.click());
    await act(async () => { await new Promise(resolve => requestAnimationFrame(resolve)); });
    const menu = document.querySelector<HTMLElement>('[role="listbox"]')!;
    expect(menu).not.toBeNull();
    expect(menu.style.visibility).toBe('visible');
    expect(Number.parseFloat(menu.style.top)).toBeGreaterThanOrEqual(8);
    expect(Number.parseFloat(menu.style.top) + Number.parseFloat(menu.style.maxHeight)).toBeLessThanOrEqual(166);
    expect(menu.querySelectorAll('[role="option"]')).toHaveLength(4);
  } finally {
    if (originalScrollWidth) Object.defineProperty(HTMLElement.prototype, 'scrollWidth', originalScrollWidth);
    if (originalScrollHeight) Object.defineProperty(HTMLElement.prototype, 'scrollHeight', originalScrollHeight);
  }
});

it('opens font choices in the unified mobile bottom sheet on narrow viewports', async () => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('max-width: 640px'),
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
  const change = vi.fn();
  await act(async () => root.render(createElement(TimerFontPicker, { value: 'lcd', language: 'zh', onChange: change })));
  await act(async () => host.querySelector<HTMLButtonElement>('.tfp-trigger')!.click());
  const sheet = document.querySelector<HTMLElement>('.compact-select-popup.compact-select-sheet.tfp-popup');
  expect(sheet).not.toBeNull();
  expect(sheet!.querySelector('.timer-sheet-handle')).not.toBeNull();
  const options = [...sheet!.querySelectorAll<HTMLButtonElement>('[role="option"]')];
  expect(options).toHaveLength(4);
  await act(async () => options[1]!.click());
  expect(change).toHaveBeenCalledWith('mono');
});
