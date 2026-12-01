// @vitest-environment jsdom
import { act, createElement, useEffect } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ReconLineDiagramProvider } from '@/components/ReconLineDiagrams';
import type { ReconF2lAnnotations } from '@/lib/recon-f2l-links';
import { applyScramble } from '@cuberoot/shared/timer/reconstruct/state';
import { FACE_COLOR_KEY } from '@cuberoot/shared/timer/reconstruct/orient';

const mocks = vi.hoisted(() => ({ annotations: vi.fn(), load: vi.fn(), unmount: vi.fn() }));
vi.mock('@cuberoot/timer-ui/recon/f2l-links', () => ({ reconF2lAnnotations: mocks.annotations }));
vi.mock('@cuberoot/shared/alg', async original => ({
  ...await original<typeof import('@cuberoot/shared/alg')>(), loadAlg: mocks.load,
}));
vi.mock('@cuberoot/shared/timer/reconstruct/library-correction', () => ({
  identifyLibraryCase: async () => ({ sticker: { kind: 'raw', tag: 'recognized', attrs: {} } }),
}));
vi.mock('@cuberoot/puzzle-render-core/alg-thumb-plan', () => ({ cubeThumbParams: (_puzzle: string, _set: string, sticker: { tag: string }) => ({ mask: sticker.tag || 'fallback', view: 'oll' }) }));
vi.mock('@/components/VisualCube', () => ({ VisualCube: (props: { faceletColors?: string; mask?: string; setup?: string; local?: boolean }) => {
  useEffect(() => () => mocks.unmount(), []);
  return createElement('span', { 'data-diagram': props.faceletColors ?? props.mask ?? 'cube', 'data-setup': props.setup, 'data-local': props.local });
} }));
let root: Root, host: HTMLDivElement;
let requests: Array<{ publish: (diagrams: ReconF2lAnnotations['diagrams']) => void; finish: (value: ReconF2lAnnotations) => void }>;
const diagrams = () => new Map([[0, [{ colors: 'RG', facelets: 'stable-state' }]]]);
async function render(text: string, scramble = 'R U', index = 0) {
  await act(async () => root.render(createElement(ReconLineDiagramProvider, { text, scramble, enabled: true,
    children: diagramAt => createElement('div', null, diagramAt(index)),
  })));
}
beforeEach(() => {
  vi.clearAllMocks();
  (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  requests = [];
  mocks.annotations.mockImplementation((_scramble, _text, publish) => new Promise(finish => requests.push({ publish, finish })));
  mocks.load.mockResolvedValue({ cases: [] });
  host = document.createElement('div'); document.body.append(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });

it.each(['W cross', 'Y Cross', 'R pscross', 'B xcross', 'G xxcross', 'O xxxcross', '十字'])('renders %s from the exact pre-line state without a library request', async label => {
  await render(`x2 y' // inspection\nR U // ${label}`, 'F R', 1);
  const image = host.querySelector('[data-diagram]');
  expect(image).not.toBeNull();
  const facelets = image!.getAttribute('data-diagram')!;
  const actual = applyScramble(3, "F R x2 y'");
  const actualColors = (['U', 'R', 'F', 'D', 'L', 'B'] as const)
    .flatMap(face => actual[face].map(color => FACE_COLOR_KEY[color][0]));
  expect(facelets).toHaveLength(54);
  expect([...facelets].filter(color => color === 'd')).toHaveLength(41);
  expect([...facelets].filter(color => color === (label === '十字' ? 'w' : label[0].toLowerCase()))).toHaveLength(5);
  [...facelets].forEach((color, index) => {
    if (color !== 'd') expect(color).toBe(actualColors[index]);
  });
  expect(image?.getAttribute('data-local')).toBe('true');
  expect(mocks.load).not.toHaveBeenCalled();
});

it('keeps the same F2L image mounted while later turns and asynchronous annotations update', async () => {
  await render('R // RG');
  await act(async () => requests[0].publish(diagrams()));
  const image = host.querySelector('[data-diagram]');
  expect(image).not.toBeNull();
  await render('R // RG\nU');
  expect(host.querySelector('[data-diagram]')).toBe(image);
  await act(async () => requests[1].finish({ diagrams: diagrams(), links: new Map() }));
  expect(host.querySelector('[data-diagram]')).toBe(image);
  expect(mocks.unmount).toHaveBeenCalledTimes(0);
});

it.each(['scramble', 'line'] as const)('invalidates a changed %s and ignores a stale request', async change => {
  await render('R // RG');
  await act(async () => requests[0].publish(diagrams()));
  await render(change === 'line' ? 'F // RG' : 'R // RG', change === 'scramble' ? 'F U' : 'R U');
  expect(host.querySelector('[data-diagram]')).toBeNull();
  await act(async () => requests[0].finish({ diagrams: diagrams(), links: new Map() }));
  expect(host.querySelector('[data-diagram]')).toBeNull();
});

it('keeps the recognized library mask while a later row triggers another library request', async () => {
  await render('R // OLL');
  await vi.waitFor(() => expect(host.querySelector('[data-diagram]')?.getAttribute('data-diagram')).toBe('recognized'));
  const image = host.querySelector('[data-diagram]');
  mocks.load.mockImplementation(() => new Promise(() => {}));
  await render('R // OLL\nU');
  expect(host.querySelector('[data-diagram]')).toBe(image);
  expect(image?.getAttribute('data-diagram')).toBe('recognized');
  expect(mocks.unmount).toHaveBeenCalledTimes(0);
});


it('invalidates an unchanged label when an earlier move changes its pre-line state', async () => {
  await render('R\nU // RG', 'R U', 1);
  await act(async () => requests[0].publish(new Map([[1, diagrams().get(0)!]])));
  expect(host.querySelector('[data-diagram]')).not.toBeNull();
  await render('F\nU // RG', 'R U', 1);
  expect(host.querySelector('[data-diagram]')).toBeNull();
});

it('CFZB thumbnails use each stage pre-state including the inspection grip and preceding stage', async () => {
  const scramble = "R U F";
  const text = "z2 // insp\nR U R' // ZBLS\nR U R' U R U2 R' // ZBLL";
  await render(text, scramble, 1);
  const first = host.querySelector('[data-diagram]');
  expect(first).not.toBeNull();
  const firstSetup = first!.getAttribute('data-setup')!;
  await render(text, scramble, 2);
  const second = host.querySelector('[data-diagram]');
  expect(second).not.toBeNull();
  const secondSetup = second!.getAttribute('data-setup')!;
  // Library diagrams rebase the center frame; both retain the physical pre-state.
  expect(applyScramble(3, firstSetup)).toEqual(applyScramble(3, 'z2 R U F z2'));
  expect(applyScramble(3, secondSetup)).toEqual(applyScramble(3, "z2 R U F z2 R U R'"));
});
