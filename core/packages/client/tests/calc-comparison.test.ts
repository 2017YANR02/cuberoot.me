// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { InputGrid } from '@/app/[lang]/calc/_components/components/InputGrid';
import { CalcTable } from '@/app/[lang]/calc/_components/components/CalcTable';
import { useCalcStore } from '@/app/[lang]/calc/_components/stores/calc_store';

const locale = vi.hoisted(() => ({ language: 'en' }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ i18n: locale }) }));
vi.mock('@/components/PersonLink', () => ({ default: 'a' }));
vi.mock('@/i18n/tr', () => ({ tr: ({ en }: { en: string }) => en }));

let host: HTMLElement;
let root: Root;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  host = document.createElement('div');
  root = createRoot(host);
  useCalcStore.setState(useCalcStore.getInitialState());
});
afterEach(() => {
  act(() => root.unmount());
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it.each([['zh', '耿暄一'], ['en', 'Xuanyi Geng']])('localizes the statistics header in %s', (lang, name) => {
  locale.language = lang;
  useCalcStore.getState().setNames(0, 'Xuanyi Geng (耿暄一)');
  act(() => root.render(createElement(CalcTable)));
  expect(host.querySelectorAll('th')[1].textContent).toBe(name);
});

it('detaches wheel listeners from replaced inputs and updates only the active input', () => {
  const state = useCalcStore.getState();
  vi.spyOn(state, 'saveToUrl').mockImplementation(() => {});
  state.updateTime(0, 0, 2010);
  act(() => root.render(createElement(InputGrid, {})));
  const input = () => host.querySelector('input.time-cell:not(.tavg-cell)')!;
  const old = input();
  const scroll = (element: Element) => act(() => {
    element.dispatchEvent(new WheelEvent('wheel', { deltaY: 4 }));
  });
  scroll(old);
  expect(input()).not.toBe(old);
  expect(useCalcStore.getState().times[0][0]).toBe(2011);
  scroll(input());
  scroll(old);
  expect(useCalcStore.getState().times[0][0]).toBe(2012);
  expect(state.saveToUrl).toHaveBeenCalledTimes(2);
});
