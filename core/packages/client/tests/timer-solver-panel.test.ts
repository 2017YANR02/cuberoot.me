// @vitest-environment jsdom
import { act, createElement, useEffect, useRef, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import TimerSolverPanel from '@cuberoot/timer-ui/TimerSolverPanel';
import { TimerSoloPage } from '@cuberoot/timer-ui/TimerSoloPage';
import { TimerWorkspace, setHostViewportLayout, useTimerWideLayout } from '@cuberoot/timer-ui';

const fixture = vi.hoisted(() => ({ nested: false, mounts: 0 }));
let reportBlocking: ((blocked: boolean) => void) | undefined;
vi.mock('@cuberoot/timer-ui/TimerSolverBody', () => ({ default: (props: {
  compact: boolean; scramble: string; view: string; onDismissChange?(fn: (() => boolean) | null): void;
  onBlockingChange?(blocked: boolean): void;
}) => {
  reportBlocking = props.onBlockingChange;
  useEffect(() => { fixture.mounts++; return () => { fixture.mounts--; }; }, []);
  useEffect(() => {
    props.onDismissChange?.(() => { const open = fixture.nested; fixture.nested = false; return open; });
    return () => props.onDismissChange?.(null);
  }, [props.onDismissChange]);
  return createElement('div', { 'data-solver-body': props.compact ? 'compact' : 'wide', 'data-view': props.view }, props.scramble,
    createElement('input', { 'aria-label': 'solver input' }), createElement('button', null, 'last'));
} }));

let root: Root; let host: HTMLDivElement; let width: number; let height: number;
const viewportListeners = new Set<() => void>();
let back: (() => boolean) | null; let externalClose: () => void;
let previous: ReturnType<typeof vi.fn<() => void>>; let next: ReturnType<typeof vi.fn<() => void>>;
const registerBack = (fn: (() => boolean) | null) => { back = fn; };
function Harness({ request = 0, ready = false }: { request?: number; ready?: boolean }) {
  const [open, setOpen] = useState(false);
  externalClose = () => setOpen(false);
  return createElement(TimerSolverPanel, { language: 'en', scramble: 'R U', sheetOpen: open, onSheetOpenChange: setOpen,
    autoOpenOnSolve: request, autoCollapseOnReady: ready, onDismissChange: registerBack,
    onPrevScramble: previous, onNextScramble: next });
}
async function click(selector: string) { await act(async () => document.querySelector<HTMLButtonElement>(selector)!.click()); }
beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  width = 1280; height = 720; viewportListeners.clear(); fixture.nested = false; fixture.mounts = 0; back = null;
  previous = vi.fn(); next = vi.fn(); localStorage.clear();
  vi.stubGlobal('matchMedia', (query: string) => ({ get matches() {
    return query.split(',').some(part => {
      const minWidth = Number(part.match(/min-width: (\d+)px/)?.[1] ?? 0);
      const maxWidth = Number(part.match(/max-width: (\d+)px/)?.[1] ?? Infinity);
      const minHeight = Number(part.match(/min-height: (\d+)px/)?.[1] ?? 0);
      return width >= minWidth && width <= maxWidth && height >= minHeight
        && (!part.includes('orientation: landscape') || width > height);
    });
  }, addEventListener(_event: string, callback: () => void) { viewportListeners.add(callback); },
  removeEventListener(_event: string, callback: () => void) { viewportListeners.delete(callback); } }));
  host = document.createElement('div'); document.body.append(host); root = createRoot(host);
});

it('swipes once, ignores inputs and vertical scrolling, and cancels a drag when nested content opens', async () => {
  width = 390; await act(async () => root.render(createElement(Harness))); await click('.solver-panel-head');
  const sheet = document.querySelector<HTMLElement>('.solver-sheet')!;
  const pointer = async (target: Element, type: string, x: number, y: number) => {
    const event = new MouseEvent(type, { bubbles: true, clientX: x, clientY: y, button: 0 });
    Object.defineProperty(event, 'pointerType', { value: 'touch' });
    await act(async () => target.dispatchEvent(event));
  };
  await pointer(sheet, 'pointerdown', 0, 0); await pointer(sheet, 'pointermove', 80, 1);
  await pointer(sheet, 'pointermove', 160, 1); expect(next).toHaveBeenCalledTimes(1);
  await pointer(sheet.querySelector('input')!, 'pointerdown', 0, 0); await pointer(sheet, 'pointermove', 80, 1);
  await pointer(sheet, 'pointerdown', 0, 0); await pointer(sheet, 'pointermove', 80, 120);
  expect(next).toHaveBeenCalledTimes(1);
  await pointer(sheet, 'pointerdown', 0, 0); await act(async () => reportBlocking?.(true));
  await pointer(sheet, 'pointermove', 80, 1); await act(async () => reportBlocking?.(false));
  await pointer(sheet, 'pointermove', 160, 1); expect(next).toHaveBeenCalledTimes(1);
  await pointer(sheet, 'pointerdown', 100, 0); await pointer(sheet, 'pointermove', 0, 1);
  expect(previous).toHaveBeenCalledTimes(1);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); setHostViewportLayout(null); vi.unstubAllGlobals(); });

it('navigates the desktop solution rail once per swipe and leaves the puzzle and blocked tools alone', async () => {
  await act(async () => root.render(createElement(Harness)));
  await click('.solver-panel-head');
  const rail = document.querySelector<HTMLElement>('.solver-panel-body')!;
  const cube = document.createElement('canvas');
  rail.append(cube);
  const time = vi.spyOn(performance, 'now').mockReturnValue(0);
  try {
    const swipe = (target: Element, deltaX: number) =>
      target.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaX }));
    expect(swipe(cube, -90)).toBe(true);
    time.mockReturnValue(350);
    await act(async () => reportBlocking?.(true));
    expect(swipe(rail, -90)).toBe(true);
    await act(async () => reportBlocking?.(false));
    time.mockReturnValue(700);
    expect(swipe(rail, -90)).toBe(false);
    swipe(rail, -110);
    expect(next).toHaveBeenCalledTimes(1);
    expect(previous).not.toHaveBeenCalled();
  } finally {
    time.mockRestore();
  }
});

it('starts collapsed on first desktop visit, keeps one solver while docking/fullscreen, persists collapse, and does not reopen after browser Back', async () => {
  await act(async () => root.render(createElement(Harness)));
  expect(document.querySelector('.solver-panel-body')).toBeNull(); expect(fixture.mounts).toBe(0);
  await click('.solver-panel-head');
  expect(document.querySelector('.solver-panel-body')).not.toBeNull(); expect(fixture.mounts).toBe(1);
  expect(localStorage.getItem('timer.solverHints.panelOpen')).toBe('1');
  await click('[aria-label="View solutions fullscreen"]');
  expect(document.querySelector('.solver-panel-body')).toBeNull(); expect(fixture.mounts).toBe(1);
  expect(document.querySelector('[data-solver-body]')?.getAttribute('data-solver-body')).toBe('wide');
  expect(localStorage.getItem('timer.solverHints.full')).toBe('1');
  await act(async () => externalClose());
  expect(document.querySelector('.solver-sheet')).toBeNull(); expect(fixture.mounts).toBe(1);
  expect(localStorage.getItem('timer.solverHints.full')).toBe('0');
  await click('[aria-label="Collapse solutions panel"]');
  expect(fixture.mounts).toBe(0); expect(localStorage.getItem('timer.solverHints.panelOpen')).toBe('0');
});

it('switches solution views from the title and preserves the choice across fullscreen and close', async () => {
  localStorage.setItem('timer.solverHints.panelOpen', '1');
  await act(async () => root.render(createElement(Harness)));
  const chooseView = async (view: string) => {
    if (document.querySelector('.solver-view-select')?.getAttribute('aria-expanded') !== 'true') await click('.solver-view-select');
    const label = view === 'steps' ? 'Step-by-step' : 'Solve';
    const option = [...document.querySelectorAll<HTMLButtonElement>('[role="option"]')].find(item => item.textContent === label)!;
    await act(async () => option.click());
  };
  await click('.solver-view-select');
  expect(document.querySelector('[data-view]')?.getAttribute('data-view')).toBe('solutions');
  await chooseView('steps');
  expect(document.querySelector('[data-view]')?.getAttribute('data-view')).toBe('steps');
  await click('[aria-label="View solutions fullscreen"]');
  expect(document.querySelector('[data-view]')?.getAttribute('data-view')).toBe('steps');
  expect(document.querySelector('[aria-label="Restore to side panel"]')).toBeNull();
  await chooseView('solutions');
  expect(document.querySelector('[data-view]')?.getAttribute('data-view')).toBe('solutions');
  await click('.solver-sheet-close');
  expect(document.querySelector('.solver-sheet')).toBeNull();
  expect(document.querySelector('[data-view]')).toBeNull();
  expect(localStorage.getItem('timer.solverHints.panelOpen')).toBe('0');
  await click('.solver-panel-head');
  expect(document.querySelector('[data-view]')?.getAttribute('data-view')).toBe('solutions');
  expect(fixture.mounts).toBe(1);
});

it('consumes auto-open once and ready-collapse without persisting the automatic collapse', async () => {
  localStorage.setItem('timer.solverHints.panelOpen', '0');
  await act(async () => root.render(createElement(Harness, {request: 1})));
  expect(document.querySelector('.solver-panel-body')).not.toBeNull();
  await click('[aria-label="Collapse solutions panel"]');
  await act(async () => root.render(createElement(Harness, {request: 1})));
  expect(document.querySelector('.solver-panel-body')).toBeNull();
  await act(async () => root.render(createElement(Harness, {request: 2})));
  expect(document.querySelector('.solver-panel-body')).not.toBeNull();
  await act(async () => root.render(createElement(Harness, {request: 2, ready: true})));
  expect(document.querySelector('.solver-panel-body')).toBeNull();
  expect(localStorage.getItem('timer.solverHints.panelOpen')).toBe('0');
});

it('phone uses fullscreen, Back closes nested content first, focus and body scroll restore on close', async () => {
  width = 390;
  await act(async () => root.render(createElement(Harness, {request: 1})));
  expect(document.querySelector('.solver-sheet')).toBeNull();
  const trigger = host.querySelector<HTMLButtonElement>('.solver-panel-head')!; trigger.focus();
  await click('.solver-panel-head');
  // Opening the sheet must not focus the native select and open iOS's picker.
  expect(document.activeElement).toBe(document.querySelector('.solver-sheet'));
  expect(document.querySelector('[data-solver-body]')?.getAttribute('data-solver-body')).toBe('compact');
  expect(document.body.style.overflow).toBe('hidden');
  fixture.nested = true;
  await act(async () => { expect(back?.()).toBe(true); });
  expect(fixture.nested).toBe(false); expect(document.querySelector('.solver-sheet')).not.toBeNull();
  await act(async () => { expect(back?.()).toBe(true); });
  expect(document.querySelector('.solver-sheet')).toBeNull(); expect(document.body.style.overflow).toBe('');
  // Trigger remains connected after the portal unmounts.
  expect(document.activeElement).toBe(trigger);
});

it('Escape consumes inner dismiss before outer close, and Tab stays in the full sheet', async () => {
  width = 768; height = 1024; await act(async () => root.render(createElement(Harness))); await click('.solver-panel-head');
  const sheet = document.querySelector<HTMLElement>('.solver-sheet')!;
  expect(document.querySelector('[data-solver-body]')?.getAttribute('data-solver-body')).toBe('wide');
  const buttons = sheet.querySelectorAll<HTMLButtonElement>('button'); buttons[buttons.length - 1].focus();
  await act(async () => buttons[buttons.length - 1].dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })));
  expect(document.activeElement).toBe(sheet.querySelector('.solver-view-select'));
  fixture.nested = true;
  await act(async () => sheet.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
  expect(document.querySelector('.solver-sheet')).not.toBeNull();
  await act(async () => sheet.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
  expect(document.querySelector('.solver-sheet')).toBeNull();
});

function TopbarHarness() {
  const surfaceRef = useRef<HTMLDivElement>(null);
  return createElement(TimerSoloPage, { topbar: { controls: null }, stage: {},
    timing: { phase: 'idle', digits: '0.00', colorClass: '', surfaceRef },
    solver: createElement(Harness),
  });
}
it.each([390, 951, 1280])('keeps the topbar light and one solver at width %i', async (viewport) => {
  width = viewport;
  height = 600;
  localStorage.setItem('timer.solverHints.panelOpen', '0');
  await act(async () => root.render(createElement(TopbarHarness)));
  const trigger = document.querySelector('.solver-trigger-slot .solver-light-trigger')!;
  expect(trigger.getAttribute('data-lit')).toBe('false');
  expect(document.querySelector('.solver-panel')).toBeNull();
  await click('.solver-light-trigger');
  expect(trigger.getAttribute('data-lit')).toBe('true');
  expect(fixture.mounts).toBe(1);
  await click('.solver-light-trigger');
  expect(trigger.isConnected).toBe(true);
  expect(trigger.getAttribute('data-lit')).toBe('false');
  expect(fixture.mounts).toBe(0);
  expect(document.querySelector('.solver-panel')).toBeNull();
});

it('restores an open phone sheet to the left dock when unfolded, without changing the selected view', async () => {
  width = 466; height = 600;
  await act(async () => root.render(createElement(TopbarHarness)));
  await click('.solver-light-trigger');
  await click('.solver-view-select');
  const steps = [...document.querySelectorAll<HTMLButtonElement>('[role="option"]')].find(item => item.textContent === 'Step-by-step')!;
  await act(async () => steps.click());
  await act(async () => { width = 951; viewportListeners.forEach(notify => notify()); });
  expect(document.querySelector('.solver-sheet')).toBeNull();
  expect(document.querySelector('.timer-solver-rail .solver-panel-body [data-view="steps"]')).not.toBeNull();
  expect(fixture.mounts).toBe(1);
  await act(async () => { width = 669; height = 850; viewportListeners.forEach(notify => notify()); });
  expect(document.querySelector('.solver-panel-body')).toBeNull();
  await click('.solver-light-trigger');
  expect(document.querySelector('.solver-sheet [data-view="steps"]')).not.toBeNull();
  // A short landscape phone docks the same solver without remounting it.
  await act(async () => { width = 852; height = 393; viewportListeners.forEach(notify => notify()); });
  expect(document.querySelector('.solver-sheet')).toBeNull();
  expect(document.querySelector('.solver-panel-body [data-view="steps"]')).not.toBeNull();
  expect(fixture.mounts).toBe(1);
});

it('docks reconstruction on the right alongside solutions on Duo landscape, then releases it in portrait', async () => {
  localStorage.setItem('timer.solverHints.panelOpen', '1');
  width = 951; height = 600;
  await act(async () => root.render(createElement(TimerWorkspace, {
    recap: createElement('section', { 'aria-label': 'Solve reconstruction' }, 'Recorded moves'),
  }, createElement(TopbarHarness))));
  expect(document.querySelector('.timer-workspace[data-wide-layout][data-recap-open]')).not.toBeNull();
  expect(document.querySelector('.timer-solver-rail .solver-panel-body')).not.toBeNull();
  expect(document.querySelector('.timer-workspace-panel.shell-recap-rail [aria-label="Solve reconstruction"]')).not.toBeNull();
  await act(async () => { width = 669; height = 850; viewportListeners.forEach(notify => notify()); });
  expect(document.querySelector('.shell-recap-rail')).toBeNull();
  expect(document.querySelector('.solver-panel-body')).toBeNull();
});

it('keeps exactly one live recap and one solver while native content folds below the wide browser viewport', async () => {
  function NativeHarness() {
    const surfaceRef = useRef<HTMLDivElement>(null);
    const wide = useTimerWideLayout({ useHostContent: true });
    const recap = createElement('section', { 'data-live-recap': true }, 'Recorded moves');
    return createElement(TimerWorkspace, { recap }, createElement(TimerSoloPage, {
      topbar: { controls: null }, stage: {},
      timing: { phase: 'running', digits: '12.34', colorClass: '', surfaceRef },
      narrowRecap: !wide ? recap : undefined, solver: createElement(Harness),
    }));
  }
  const content = async (contentWidth: number, contentHeight: number) => act(async () => {
    setHostViewportLayout({ bounds: { x: 0, y: 0, width: 1280, height: 720 },
      content: { x: 0, y: 0, width: contentWidth, height: contentHeight } });
  });
  await content(1200, 600);
  localStorage.setItem('timer.solverHints.panelOpen', '1');
  await act(async () => root.render(createElement(NativeHarness)));
  for (const [contentWidth, contentHeight, wide] of [[1200, 600, true], [1200, 500, true], [740, 600, true], [380, 600, false]] as const) {
    await content(contentWidth, contentHeight);
    expect(document.querySelectorAll('[data-live-recap]')).toHaveLength(1);
    expect(Boolean(document.querySelector('.shell-recap-rail [data-live-recap]'))).toBe(wide);
    expect(Boolean(document.querySelector('.timer-workspace-divider--left'))).toBe(wide);
    expect(Boolean(document.querySelector('.timer-solver-rail .solver-panel-body'))).toBe(wide);
    expect(document.querySelector('.timing-surface')?.textContent).toContain('12.34');
    if (!wide) {
      await click('.solver-light-trigger');
      expect(document.querySelector('.solver-sheet')).not.toBeNull();
      expect(fixture.mounts).toBe(1);
      await click('.solver-sheet-close');
    } else expect(fixture.mounts).toBe(1);
  }
  await content(951, 600);
  expect(document.querySelectorAll('[data-live-recap]')).toHaveLength(1);
  expect(document.querySelector('.shell-recap-rail [data-live-recap]')).not.toBeNull();
  expect(document.querySelector('.timer-solver-rail .solver-panel-body')).toBeNull();
  await click('.solver-light-trigger');
  expect(document.querySelector('.timer-solver-rail .solver-panel-body')).not.toBeNull();
  expect(fixture.mounts).toBe(1);
});
