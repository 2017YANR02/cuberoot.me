// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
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
