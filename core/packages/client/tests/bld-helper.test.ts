// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import HelperPage from '@/app/[lang]/alg/3bld/helper/page';
import { codeTrans, globalState } from '@/app/[lang]/alg/3bld/_lib/state-gen';

const solve = vi.hoisted(() => vi.fn());
vi.mock('@/app/[lang]/alg/3bld/_lib/m2p-bridge', () => ({ m2pSolve: solve, prewarm: vi.fn() }));
vi.mock('@/app/[lang]/alg/commutator/engine', () => ({ commutator: { search: () => [] } }));
vi.mock('@/components/AlgPlayer', () => ({ default: () => null }));
vi.mock('@/components/PageHeading', () => ({ default: () => null }));
vi.mock('@/components/ClearButton', () => ({ ClearButton: () => null }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ i18n: { language: 'en' } }) }));
vi.mock('@/i18n/tr', () => ({ tr: ({ en }: { en: string }) => en }));

let host: HTMLDivElement;
let root: Root;

function setScheme(scheme: 'chichu' | 'speffz') {
  const select = host.querySelector<HTMLSelectElement>('#bld-scheme')!;
  select.value = scheme;
  select.dispatchEvent(new Event('change', { bubbles: true }));
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('React', React);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  solve.mockReset().mockResolvedValue('R U');
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  act(() => root.render(React.createElement(HelperPage)));
  act(() => host.querySelector<HTMLButtonElement>('.bld-config-toggle')!.click());
  act(() => setScheme('chichu'));
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function fill(index: number, value: string) {
  const el = index < 0 ? host.querySelector('textarea')! : host.querySelectorAll('.bld-restore-input')[index];
  act(() => {
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')!.set!.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
}
const flush = () => act(async () => { await vi.advanceTimersByTimeAsync(300); });

it('traces the same scramble in both schemes and restores the same physical targets in all five rows', async () => {
  fill(-1, "R U R' U'");
  const trace = () => [...host.querySelectorAll('.bld-readout-cells')].map(el => el.textContent);
  expect(trace()).toEqual(['GQ EG', 'YG EH']);
  ['IO', 'WX', 'IX', 'IJ', 'WM'].forEach((v, i) => fill(i, v));
  await flush();
  const states = [
    codeTrans('aoi', globalState), codeTrans('JXW', globalState),
    codeTrans('JX', codeTrans('ai', globalState)),
    codeTrans('aji', globalState), codeTrans('JMW', globalState),
  ];
  expect(solve.mock.calls.map(([state]) => state)).toEqual(states);
  solve.mockClear();
  act(() => setScheme('speffz'));
  expect(trace()).toEqual(['BJ AB', 'KB EQ']);
  ['u v', 'UV', 'UV', 'UK', 'UG'].forEach((v, i) => fill(i, v));
  await flush();
  expect(solve.mock.calls.map(([state]) => state)).toEqual(states);
  expect(host.querySelector('.bld-spinner')).toBeNull();
});

it.each([
  ['chichu', 'U', 'Chichu'], ['chichu', 'UV', 'Chichu'], ['speffz', 'YZ', 'Speffz'],
  ['speffz', 'A!', 'Speffz'], ['chichu', 'IOA', 'pairs'], ['speffz', 'ß', 'Speffz'],
] as const)('rejects %s input %s without starting a solve', async (scheme, input, message) => {
  act(() => setScheme(scheme));
  fill(0, input);
  await flush();
  expect(solve).not.toHaveBeenCalled();
  expect(host.querySelector('[role=alert]')?.textContent).toContain(message);
  expect(host.querySelector('.bld-spinner')).toBeNull();
});

it('recovers from a failed solve and discards results after clearing the input', async () => {
  solve.mockRejectedValueOnce(new Error('WASM unavailable'));
  fill(0, 'IO');
  await flush();
  expect(host.querySelector('[role=alert]')?.textContent).toContain('Failed to solve');
  expect(host.querySelector('.bld-spinner')).toBeNull();
  let resolve!: (answer: string) => void;
  solve.mockImplementationOnce(() => new Promise<string>(done => { resolve = done; }));
  fill(0, 'IOIO');
  await flush();
  fill(0, '');
  await act(async () => resolve('R'));
  expect(solve).toHaveBeenCalledTimes(2);
  expect(host.querySelector('.bld-comm')).toBeNull();
  expect(host.querySelector('.bld-spinner')).toBeNull();
  fill(0, 'IO');
  await flush();
  expect(host.querySelector('.bld-comm')?.textContent).toBe('R U');
});
