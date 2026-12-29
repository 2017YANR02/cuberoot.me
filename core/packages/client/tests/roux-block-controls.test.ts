// @vitest-environment jsdom
import { TrainingHostProvider } from '@/lib/training-host';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { getInitialState } from '@/lib/roux/reducers/InitialState';
import { createAlg } from '@/lib/roux/Algs';
import BlockTrainerView from '@/app/[lang]/alg/_roux/_components/BlockTrainerView';

vi.mock('@/app/[lang]/alg/_roux/_components/CubeSim', () => ({ default: () => null }));
vi.mock('@/app/[lang]/alg/_roux/i18n', () => ({ useRT: () => ({ t: (s: string) => s }) }));
vi.mock('@/lib/theme', () => ({ useEffectiveTheme: () => 'dark' }));

it('keeps keyboard focus on the action and level slider without dispatching trainer shortcuts', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  const dispatch = vi.fn();
  const state = getInitialState('fbdr');
  state.case.desc = [createAlg('fbdr', "R U' R'", 'fbdr', "R U R'")];
  const press = (key: string) => document.activeElement!.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
  );
  try {
    act(() => root.render(createElement(BlockTrainerView, { state, dispatch })));
    const action = host.querySelector<HTMLButtonElement>('.roux-block-space-btn')!;
    const level = host.querySelector<HTMLInputElement>('input[type=range]')!;
    action.focus();
    expect(document.activeElement).toBe(action);
    expect(press(' ')).toBe(true);
    expect(press('Enter')).toBe(true);
    level.focus();
    expect(document.activeElement).toBe(level);
    expect(level.getAttribute('aria-label')).toBe('Level');
    expect(press('ArrowRight')).toBe(true);
    expect(dispatch).not.toHaveBeenCalled();
    level.blur();
    expect(press(' ')).toBe(false);
    expect(dispatch).toHaveBeenCalledExactlyOnceWith({ type: 'key', content: '#space' });
  } finally {
    act(() => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});

it('offers custom scrambles and toggles the current favorite at 390px', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: 390 <= Number(query.match(/max-width: (\d+)px/)?.[1]), addEventListener() {}, removeEventListener() {},
  }));
  const host = document.createElement('div');
  const root = createRoot(host);
  const dispatch = vi.fn();
  const state = getInitialState('fbdr');
  state.case.desc = [createAlg('fbdr', "R U' R'", 'fbdr', "R U R'")];
  const render = (inputBlocked = false) => act(() => root.render(createElement(TrainingHostProvider, {
    value: { path: '/alg/roux', params: {}, mapHref: href => href, inputBlocked },
    children: createElement(BlockTrainerView, { state: { ...state }, dispatch }),
  })));
  try {
    render(true);
    for (const key of [' ', 'Enter', '/', 'i', 'R']) {
      act(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true })); });
    }
    expect(dispatch).not.toHaveBeenCalled();
    render();
    act(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'i' })); });
    expect(dispatch).toHaveBeenCalledWith({ type: 'key', content: 'R' });
    dispatch.mockClear();
    const favorite = host.querySelector<HTMLButtonElement>('button[name=fav]')!;
    act(() => favorite.click());
    const item = { mode: state.mode, solver: ['fbdr'], setup: "R U R'" };
    expect(dispatch).toHaveBeenCalledWith({ type: 'favList', action: 'add', content: [item] });
    state.favList = [item];
    render();
    expect(favorite.getAttribute('aria-pressed')).toBe('true');
    act(() => favorite.click());
    expect(dispatch).toHaveBeenCalledWith({ type: 'favList', action: 'remove', content: [item] });
    act(() => host.querySelector<HTMLButtonElement>('.roux-scrin-btn')!.click());
    expect(host.querySelector('textarea')).toBeTruthy();
  } finally {
    act(() => root.unmount());
    vi.unstubAllGlobals();
  }
});
