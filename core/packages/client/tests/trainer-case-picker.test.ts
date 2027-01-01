// @vitest-environment jsdom
import { act, createElement, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { AlgCase } from '@cuberoot/shared/alg';
import { caseGroupView } from '@/lib/alg-case-groups';
import { caseKey } from '@/lib/trainer-case-key';
import { CaseTreePicker } from '@/app/[lang]/alg/_trainer/trainer-components';

vi.mock('@/components/VisualCube', () => ({
  VisualCube: () => createElement('svg', { 'data-thumb': 'top' }),
}));
vi.mock('@/components/CaseThumb', () => ({
  CaseThumb: () => createElement('svg', { 'data-thumb': 'case' }),
}));
vi.mock('@cuberoot/timer-ui', () => ({ TimerRoomDialog: () => null }));

const cases: AlgCase[] = ['U/UR', 'U/UL', 'L/LR', 'T/TR', 'H/HR', 'Pi/PiR'].map((subgroup, i) => ({
  name: `Case ${i}`, subgroup, setup: 'R U', standard: "U' R'",
  algs: [[{ alg: "U' R'" }]],
  sticker: { kind: 'face', us: '', ub: '', uf: '', ul: '', ur: '' },
}));
let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

async function render(items = cases, onPaint?: (keys: string[]) => void) {
  function Picker() {
    const [selected, setSelected] = useState(new Set(items.map(caseKey)));
    const [top, setTop] = useState('');
    return createElement(CaseTreePicker, {
      puzzle: '3x3', set: 'zbll', groups: caseGroupView(items, top), onTopChange: setTop,
      selected, onChange: setSelected, brush: onPaint ? 'learning' : null, onPaint,
    });
  }
  await act(async () => root.render(createElement(Picker)));
}

const cell = () => host.querySelector<HTMLButtonElement>('.trainer-case-cell')!;
const bulk = () => host.querySelector<HTMLButtonElement>('.trainer-group-summary button')!;
const tabs = () => Array.from(host.querySelectorAll<HTMLButtonElement>('.trainer-group-tabs button'));
const tab = (label: string) => tabs().find(button => button.textContent === label)!;
async function click(button: HTMLButtonElement) {
  expect(button).toBeTruthy();
  await act(async () => button.click());
}

it('shows the first subgroup immediately and preserves picks across both navigation levels', async () => {
  await render();
  expect(tab('U').getAttribute('aria-pressed')).toBe('true');
  expect(tab('UR').getAttribute('aria-pressed')).toBe('true');
  expect(host.querySelectorAll('.trainer-case-cell')).toHaveLength(1);
  const topImage = tab('U').querySelector('[data-thumb]');
  expect(topImage).not.toBeNull();
  await click(cell());
  expect(cell().getAttribute('aria-pressed')).toBe('false');
  await click(tab('UL'));
  expect(tab('UR').getAttribute('aria-pressed')).toBe('false');
  expect(cell().getAttribute('aria-pressed')).toBe('true');
  await click(tab('L'));
  expect(tab('U').getAttribute('aria-pressed')).toBe('false');
  expect(host.querySelector('.trainer-group-summary strong')?.textContent).toBe('LR');
  await click(tab('U'));
  await click(tab('UR'));
  expect(cell().getAttribute('aria-pressed')).toBe('false');
  expect(tab('U').querySelector('[data-thumb]')).toBe(topImage);
});

it('limits bulk actions to the visible subgroup and fills a partial selection', async () => {
  await render([...cases, { ...cases[0], name: 'Extra' }]);
  await click(cell());
  expect(host.querySelector('.trainer-group-summary span')?.textContent).toBe('1 / 2');
  await click(bulk());
  expect(host.querySelectorAll('.trainer-case-cell.is-selected')).toHaveLength(2);
  await click(bulk());
  expect(host.querySelectorAll('.trainer-case-cell.is-selected')).toHaveLength(0);
  await click(tab('UL'));
  expect(cell().getAttribute('aria-pressed')).toBe('true');
});

it('shows one level for flat groups and falls back if filtering removed the active group', async () => {
  const items = cases.slice(0, 2).map((c, i) => ({ ...c, subgroup: i ? 'T' : 'U' }));
  expect(caseGroupView(items, 'H').active.label).toBe('U');
  await render(items);
  expect(tabs().map(button => button.textContent)).toEqual(['U', 'T']);
  await click(tab('T'));
  expect(tab('T').getAttribute('aria-pressed')).toBe('true');
});

it('leaves uncategorized cases visible without redundant navigation', async () => {
  await render([{ ...cases[0], subgroup: '' }]);
  expect(tabs()).toHaveLength(0);
  await click(bulk());
  expect(cell().getAttribute('aria-pressed')).toBe('false');
});

it('paints the current group without changing selection', async () => {
  const onPaint = vi.fn();
  await render(cases, onPaint);
  await click(tab('UL'));
  await click(bulk());
  expect(onPaint).toHaveBeenCalledWith([caseKey(cases[1])]);
  expect(cell().getAttribute('aria-pressed')).toBe('true');
});
