// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import FlipTrainerPage from '@/app/[lang]/alg/3bld/flip/page';
import TwistTrainerPage from '@/app/[lang]/alg/3bld/twist/page';
import { TwoTwoTrainer } from '@/app/[lang]/alg/3bld/_components/TwoTwoTrainer';
import { algSetGenerator } from '@/app/[lang]/alg/3bld/_lib/state-gen';

const mocks = vi.hoisted(() => ({
  solve: vi.fn(),
  config: { scheme: 'speffz', cBuf: 'A', eBuf: 'A' },
}));
vi.mock('@/app/[lang]/alg/3bld/_lib/m2p-bridge', () => ({ m2pSolve: mocks.solve, prewarm: vi.fn() }));
vi.mock('@/app/[lang]/alg/3bld/_lib/state-gen', async (original) => {
  const engine = await original<typeof import('@/app/[lang]/alg/3bld/_lib/state-gen')>();
  return { ...engine, algSetGenerator: vi.fn(engine.algSetGenerator) };
});
vi.mock('@/app/[lang]/alg/3bld/_store/bld-config-store', () => ({
  useBldConfigHydrated: () => true,
  useBldConfigStore: () => mocks.config,
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ i18n: { language: 'en' } }) }));
vi.mock('@/i18n/tr', () => ({ tr: ({ en }: { en: string }) => en }));
vi.mock('@/components/PageHeading', () => ({ default: () => null }));
vi.mock('@/components/BoolToggle', () => ({ default: () => null }));
vi.mock('@/app/[lang]/alg/3bld/_components/BldConfigBar', () => ({ BldConfigBar: () => null }));
vi.mock('@/app/[lang]/alg/3bld/_components/ScrambleOutput', () => ({
  ScrambleOutput: ({ info }: { info?: string }) => React.createElement('output', null, info),
}));

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  vi.stubGlobal('React', React);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  mocks.config.scheme = 'speffz';
  mocks.solve.mockReset().mockResolvedValue('R U');
  vi.mocked(algSetGenerator).mockClear();
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

function click(text: string) {
  const control = Array.from(host.querySelectorAll<HTMLElement>('button, label')).find(el => el.textContent?.trim() === text);
  expect(control, text).toBeDefined();
  act(() => control!.click());
}

function pickU() {
  click('Select letters');
  const labels = Array.from(host.querySelectorAll('label'), label => label.textContent).sort().join('');
  expect(labels).toBe('ABCDEFGHIJKLMNOPQRSTUVWX');
  click('U');
  click('Confirm');
  expect(host.textContent).toContain('Selected U (1)');
}

it.each([['corner', 'A', 'W'], ['edge', 'a', 'i']] as const)(
  'selects the physical %s sticker for Speffz U and keeps it across a scheme change',
  async (piece, buffer, target) => {
    const render = () => act(() => root.render(React.createElement(TwoTwoTrainer, { piece })));
    render();
    pickU();
    click('Generate scrambles');
    await act(async () => { await vi.waitFor(() => expect(mocks.solve).toHaveBeenCalled()); });
    expect(algSetGenerator).toHaveBeenCalledWith([buffer, target]);
    mocks.config.scheme = 'chichu';
    render();
    expect(host.textContent).toContain('Selected ' + target.toUpperCase());
    click('Select letters');
    expect(host.querySelector('label.is-on')?.textContent).toBe(target.toUpperCase());
  },
);

const trainers = [
  ['2C2C', () => React.createElement(TwoTwoTrainer, { piece: 'corner' })],
  ['2E2E', () => React.createElement(TwoTwoTrainer, { piece: 'edge' })],
  ['twist', () => React.createElement(TwistTrainerPage)],
  ['flip', () => React.createElement(FlipTrainerPage)],
] as const;

function mount(render: () => React.ReactElement) {
  act(() => root.render(render()));
  if (host.querySelector('.bld-input-summary')) pickU();
  return host.querySelector<HTMLButtonElement>('.bld-btn-primary')!;
}

it.each(trainers)('%s reports a failure, releases the control and allows a clean retry', async (_, render) => {
  const button = mount(render);
  mocks.solve.mockRejectedValueOnce(new Error('WASM unavailable'));
  act(() => button.click());
  expect(button.disabled).toBe(true);
  await act(async () => { await vi.waitFor(() => expect(mocks.solve).toHaveBeenCalledOnce()); });
  expect(button.disabled).toBe(false);
  expect(host.querySelector('[role=alert]')?.textContent).toContain('Failed to generate');
  act(() => button.click());
  await act(async () => { await vi.waitFor(() => expect(mocks.solve.mock.calls.length).toBeGreaterThan(1)); });
  await vi.waitFor(() => expect(button.disabled).toBe(false));
  expect(host.querySelector('[role=alert]')).toBeNull();
  expect(host.querySelector('output')?.textContent).toContain('Generated');
});

it.each(trainers)('%s stops dispatching the remaining solves after unmount', async (_, render) => {
  const button = mount(render);
  let deliver!: (value: string) => void;
  mocks.solve.mockImplementationOnce(() => new Promise<string>(resolve => { deliver = resolve; }));
  act(() => button.click());
  await vi.waitFor(() => expect(mocks.solve).toHaveBeenCalledOnce());
  act(() => root.render(null));
  await act(async () => deliver('OLD'));
  expect(mocks.solve).toHaveBeenCalledOnce();
});
