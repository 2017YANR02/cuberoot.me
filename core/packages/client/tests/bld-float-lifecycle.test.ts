// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { globalState, posChichu } from '@/app/[lang]/alg/3bld/_lib/state-gen';
import { FloatTrainer, BLD_TIMER_SCRAMBLES_KEY } from '@/app/[lang]/alg/3bld/_components/FloatTrainer';

const mocks = vi.hoisted(() => ({ solve: vi.fn(), persist: vi.fn() }));
vi.mock('@/app/[lang]/alg/3bld/_lib/m2p-bridge', () => ({ m2pSolve: mocks.solve, prewarm: vi.fn() }));
vi.mock('@/lib/safe-storage', () => ({ persistItem: mocks.persist }));
vi.mock('@/app/[lang]/alg/3bld/_store/bld-config-store', () => ({
  useBldConfigHydrated: () => true,
  useBldConfigStore: () => 'chichu',
}));
vi.mock('@/hooks/useDocumentTitle', () => ({ useDocumentTitle() {} }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ i18n: { language: 'en' } }) }));
vi.mock('@/i18n/tr', () => ({ tr: ({ en }: { en: string }) => en }));
vi.mock('@/components/AppLink', () => ({
  default: ({ href, children }: React.PropsWithChildren<{ href: string }>) => React.createElement('a', { href }, children),
}));
vi.mock('@/components/BoolToggle', () => ({ default: () => null }));
vi.mock('@/components/ClearButton', () => ({ ClearButton: () => null }));
vi.mock('@/app/[lang]/alg/3bld/_components/BldConfigBar', () => ({ BldConfigBar: () => null }));
vi.mock('@/app/[lang]/alg/3bld/_components/ScrambleOutput', () => ({
  ScrambleOutput: ({ info }: { info?: string }) => React.createElement('div', { 'data-testid': 'bld-info' }, info ?? ''),
}));

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  vi.stubGlobal('React', React);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  mocks.solve.mockReset().mockResolvedValue('R U');
  mocks.persist.mockReset().mockReturnValue(true);
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  act(() => root.render(React.createElement(FloatTrainer, { piece: 'edge' })));
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function click(text: string) {
  const button = Array.from(host.querySelectorAll('button')).find(item => item.textContent?.trim() === text);
  expect(button, text).toBeDefined();
  await act(async () => button!.click());
}

async function generateToCompletion() {
  await click('Generate float training');
  const button = host.querySelector<HTMLButtonElement>('.bld-generate-row .bld-btn-primary')!;
  const limit = Date.now() + 4000;
  while (button.disabled && Date.now() < limit) {
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 10)); });
  }
  expect(button.disabled).toBe(false);
}

async function changeInput(selector: string, value: string) {
  const input = host.querySelector<HTMLInputElement>(selector)!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

it('does not overwrite the next trainer timer list when an old padded handoff resolves late', async () => {
  await generateToCompletion();
  const batchSize = mocks.solve.mock.calls.length;
  expect(batchSize).toBeGreaterThan(1);
  await click('Practice timer');
  await changeInput('#bld-percent', '50');
  let deliver!: (value: string) => void;
  mocks.solve.mockImplementationOnce(() => new Promise<string>(resolve => { deliver = resolve; }));
  await click('Prepare scrambles');
  expect(mocks.solve).toHaveBeenCalledTimes(batchSize + 1);
  expect(mocks.persist).not.toHaveBeenCalled();

  act(() => root.render(null));
  act(() => root.render(React.createElement(FloatTrainer, { piece: 'edge' })));
  mocks.solve.mockClear();
  await generateToCompletion();
  await click('Practice timer');
  await click('Prepare scrambles');
  expect(mocks.persist).toHaveBeenCalledExactlyOnceWith(BLD_TIMER_SCRAMBLES_KEY, JSON.stringify(mocks.solve.mock.calls.map(() => 'R U')));

  await act(async () => deliver('OLD'));
  expect(mocks.persist).toHaveBeenCalledExactlyOnceWith(BLD_TIMER_SCRAMBLES_KEY, JSON.stringify(mocks.solve.mock.calls.map(() => 'R U')));
});

it.each(['Cancel', 'Escape', 'Close', 'Backdrop'])('cancels a pending timer batch via %s and allows retry', async method => {
  await generateToCompletion();
  await click('Practice timer');
  await changeInput('#bld-percent', '50');
  let deliver!: (value: string) => void;
  mocks.solve.mockClear().mockImplementationOnce(() => new Promise<string>(resolve => { deliver = resolve; }));
  await click('Prepare scrambles');
  expect(mocks.solve).toHaveBeenCalledTimes(1);

  if (method === 'Cancel') await click('Cancel');
  else if (method === 'Escape') act(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); });
  else if (method === 'Close') act(() => host.querySelector<HTMLButtonElement>('.bld-modal-close')!.click());
  else act(() => {
    const backdrop = host.querySelector<HTMLElement>('.bld-modal-backdrop')!;
    backdrop.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    backdrop.click();
  });

  expect(host.querySelector('[role="dialog"]')).toBeNull();
  expect(document.body.style.overflow).not.toBe('hidden');
  await click('Practice timer');
  await act(async () => deliver('OLD'));
  expect(mocks.solve).toHaveBeenCalledTimes(1);
  expect(mocks.persist).not.toHaveBeenCalled();
  expect(host.querySelector('[role="alert"]')).toBeNull();
  await click('Prepare scrambles');
  expect(mocks.persist).toHaveBeenCalledTimes(1);
  expect(host.querySelector('a[href="/alg/3bld/timer"]')).not.toBeNull();
});

it('reports a failed storage write inside the dialog and only offers the saved list after retry', async () => {
  await generateToCompletion();
  await click('Practice timer');
  mocks.persist.mockReturnValueOnce(false);
  await click('Prepare scrambles');
  expect(host.querySelector('[role="dialog"] [role="alert"]')?.textContent).toContain('free up space');
  expect(host.querySelector('a[href="/alg/3bld/timer"]')).toBeNull();
  await click('Prepare scrambles');
  expect(host.querySelector('[role="dialog"]')).toBeNull();
  expect(host.querySelector('a[href="/alg/3bld/timer"]')).not.toBeNull();
});

it('stops scheduling the remaining eject-mode solves after departure', async () => {
  await changeInput('#bld-floatorder', '');
  let deliver!: (value: string) => void;
  mocks.solve.mockImplementationOnce(() => new Promise<string>(resolve => { deliver = resolve; }));
  await click('Generate float training');
  expect(mocks.solve).toHaveBeenCalledTimes(1);
  act(() => root.render(null));
  await act(async () => deliver('OLD'));
  expect(mocks.solve).toHaveBeenCalledTimes(1);
  expect(mocks.persist).not.toHaveBeenCalled();
});

it.each(['edge', 'corner'] as const)('yields to navigation during 500 warm %s solves', async piece => {
  act(() => root.render(React.createElement(FloatTrainer, { piece, key: piece })));
  await changeInput('#bld-floatorder', '');
  vi.useFakeTimers();
  try {
    await click('Generate float training');
    const completed = mocks.solve.mock.calls.length;
    expect(completed).toBeGreaterThan(0);
    expect(completed).toBeLessThan(500);
    await act(async () => { await vi.advanceTimersToNextTimerAsync(); });
    const afterYield = mocks.solve.mock.calls.length;
    expect(afterYield).toBeGreaterThan(completed);
    act(() => root.render(null));
    await act(async () => { await vi.runAllTimersAsync(); });
    expect(mocks.solve).toHaveBeenCalledTimes(afterYield);
  } finally {
    vi.useRealTimers();
  }
});

it('rejects a 1-character floatOrder cleanly without crashing', async () => {
  await changeInput('#bld-floatorder', 'A');
  await generateToCompletion();
  expect(mocks.solve).not.toHaveBeenCalled();
  expect(host.querySelector('[data-testid="bld-info"]')?.textContent)
    .toContain('enter 2 buffer letters');
});

async function setParity(mode: '1' | '2') {
  const paritySelect = host.querySelector<HTMLSelectElement>('#bld-parity')!;
  await act(async () => {
    paritySelect.value = mode;
    paritySelect.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

it('reserves a separate target for parity in addition to the pair', async () => {
  await changeInput('#bld-ejectpos', 'CGIKMOQSW');
  await setParity('1');
  await generateToCompletion();
  expect(mocks.solve).not.toHaveBeenCalled();
  expect(host.textContent).toContain('Leave at least two pieces');
  await changeInput('#bld-ejectpos', 'CGIKMOQS');
  await generateToCompletion();
  expect(mocks.solve).not.toHaveBeenCalled();
  expect(host.textContent).toContain('at least three pieces');
  await changeInput('#bld-ejectpos', 'CGIKMOQ');
  await generateToCompletion();
  expect(mocks.solve).toHaveBeenCalledTimes(24);
});

function parity(state: string, width: 2 | 3) {
  const offset = width === 2 ? 24 : 0;
  const permutation = Array.from({ length: 24 / width }, (_, i) => posChichu(state[offset + i * width]));
  expect(new Set(permutation).size).toBe(permutation.length);
  let inversions = 0;
  permutation.forEach((piece, i) => {
    inversions += permutation.slice(i + 1).filter(other => other < piece).length;
  });
  return inversions % 2;
}

for (const piece of ['corner', 'edge'] as const) {
  for (const mode of ['1', '2'] as const) {
    it(`matches corner and edge parity for every ${piece} float state in mode ${mode}`, async () => {
      // Load the same solver from disk because jsdom cannot fetch file URLs.
      const bridge = await vi.importActual<typeof import('@/app/[lang]/alg/3bld/_lib/m2p-bridge')>(
        '@/app/[lang]/alg/3bld/_lib/m2p-bridge',
      );
      const wasm = await import('../wasm/m2p/m2p_wasm.js');
      const bytes = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../wasm/m2p/m2p_wasm_bg.wasm'));
      await wasm.default({ module_or_path: bytes });
      mocks.solve.mockImplementation(bridge.m2pSolve);
      let seed = 123;
      vi.spyOn(Math, 'random').mockImplementation(() => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 2 ** 32;
      });
      act(() => root.render(React.createElement(FloatTrainer, { piece, key: piece })));
      if (piece === 'edge') await changeInput('#bld-floatorder', 'CE');
      await setParity(mode);
      await generateToCompletion();
      expect(host.textContent).toContain('covering every alg');
      const states = mocks.solve.mock.calls.map(([state]) => state as string);
      expect(states.length).toBeGreaterThan(50);
      const seen = new Set<number>();
      for (const state of states) {
        const edge = parity(state, 2);
        expect(parity(state, 3)).toBe(edge);
        seen.add(edge);
        // Position 0 is free in both cases. Every odd draw uses all five
        // available corners or all nine edges while keeping J / G solved.
        const [first, excluded] = piece === 'corner' ? [0, 9] : [24, 30];
        expect(state[excluded]).toBe(globalState[excluded]);
        if (edge) expect(state[first]).not.toBe(globalState[first]);
      }
      expect(seen).toEqual(new Set(mode === '1' ? [1] : [0, 1]));
    });
  }
}

it('blocks invalid buffers and exclusions, then recovers from solver failure', async () => {
  await changeInput('#bld-floatorder', 'AU');
  await generateToCompletion();
  expect(host.textContent).toContain('U and V');
  await changeInput('#bld-floatorder', '');
  await changeInput('#bld-ejectpos', 'V');
  await generateToCompletion();
  expect(mocks.solve).not.toHaveBeenCalled();
  await changeInput('#bld-ejectpos', 'G');
  mocks.solve.mockRejectedValueOnce(new Error('offline'));
  await generateToCompletion();
  expect(host.textContent).toContain('try again');
  await changeInput('#bld-floatorder', 'AE');
  await generateToCompletion();
  expect(mocks.solve.mock.calls.length).toBeGreaterThan(2);
  expect(host.textContent).toContain('covering every alg');
});
