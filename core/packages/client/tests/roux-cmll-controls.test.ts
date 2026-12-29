// @vitest-environment jsdom
import { TrainingHostProvider } from '@/lib/training-host';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { getInitialState } from '@/lib/roux/reducers/InitialState';
import { createAlg } from '@/lib/roux/Algs';
import { CmllTrainerView } from '@/app/[lang]/alg/_roux/_components/CmllTrainerView';

const diagram = vi.hoisted(() => vi.fn(() => null));
vi.mock('@/app/[lang]/alg/_roux/_components/CaseVisualizer', () => ({ default: diagram }));
vi.mock('@/app/[lang]/alg/_roux/_components/CubeSim', () => ({ default: () => null }));
vi.mock("@/app/[lang]/alg/_roux/_components/CubeSim2D", () => ({ CubeSimFlat3D: () => null, CubeSim2D: () => null }));
vi.mock('@/app/[lang]/alg/_roux/_components/CaseSelectView', () => ({ default: () => null }));
vi.mock('@/app/[lang]/alg/_roux/i18n', () => ({ useRT: () => ({ t: (s: string) => s }) }));
vi.mock('@/lib/theme', () => ({ useEffectiveTheme: () => 'dark' }));

it('reveals without a slash move, keeps the answer through turns and never paints the next solution', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  const dispatch = vi.fn();
  const state = getInitialState('cmll');
  const desc = (alg: string) => ['', '', alg, 'R2'].map(s => createAlg(s, s, 'cmll'));
  state.case.desc = desc("R U R'");
  const render = (inputBlocked = false) => act(() => root.render(createElement(TrainingHostProvider, {
    value: { path: '/alg/roux', params: {}, mapHref: href => href, inputBlocked },
    children: createElement(CmllTrainerView, { state: { ...state }, dispatch }),
  })));
  const press = (key: string) => act(() => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true }));
  });
  try {
    render(true);
    for (const key of [' ', 'Enter', '/', 'i', 'R']) {
      act(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true })); });
    }
    expect(dispatch).not.toHaveBeenCalled();
    expect(host.querySelector('.roux-cmll-casevis')).toBeNull();
    render();
    press('/');
    expect(dispatch).not.toHaveBeenCalled();
    expect(host.querySelector('.roux-cmll-casevis')).toBeTruthy();
    press('i');
    expect(dispatch).toHaveBeenCalledWith({ type: 'key', content: 'R' });
    state.cube = { ...state.cube, state: state.cube.state.apply('R') };
    render();
    expect(host.querySelector('.roux-cmll-casevis')).toBeTruthy();
    diagram.mockClear();
    state.case = { ...state.case, desc: desc('F2') };
    render();
    expect(diagram).not.toHaveBeenCalled();
    expect(host.querySelector('.roux-cmll-fullbtn')).toBeTruthy();
  } finally {
    act(() => root.unmount());
    vi.unstubAllGlobals();
  }
});
