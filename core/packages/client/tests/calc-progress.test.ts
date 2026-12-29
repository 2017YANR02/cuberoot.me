// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ProgressSliders } from '@/app/[lang]/calc/_components/components/ProgressSliders';
import { useCalcStore } from '@/app/[lang]/calc/_components/stores/calc_store';
import { clearPlayerOverride, setPlayerOverride } from '@/app/[lang]/calc/_components/engine/wr_data';
import { getScaleFactor, sampleOneSolve, setProgress } from '@/app/[lang]/calc/_components/engine/sim_engine';

let host: HTMLElement;
let root: Root;
const preset = (ao100: number) => setPlayerOverride(0, {
  times: Array(12).fill(ao100), ao100, name: 'A', country: 'CN',
});
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  host = document.createElement('div');
  root = createRoot(host);
  useCalcStore.setState(useCalcStore.getInitialState());
});
afterEach(() => {
  act(() => root.unmount());
  clearPlayerOverride(0);
  vi.unstubAllGlobals();
});

it('keeps the displayed scale and estimate in sync with presets, targets, remounts and event changes', () => {
  const state = useCalcStore.getState();
  const progress = () => host.querySelector('.progress-a')!;
  const slider = () => progress().querySelector('input')!;
  act(() => root.render(createElement(ProgressSliders)));
  act(() => preset(9000));
  expect(progress().textContent).toContain('1:30.00');
  act(() => {
    state.setTargetAvg(0, 6000);
    setProgress(0, 50);
  });
  expect(progress().textContent).toContain('1:15.00');
  act(() => state.setTargetAvg(0, 5000));
  expect(progress().textContent).toContain('1:10.00');
  act(() => preset(8000));
  expect(progress().textContent).toContain('1:05.00');
  act(() => root.render(null));
  act(() => root.render(createElement(ProgressSliders)));
  expect(slider().value).toBe('50');
  expect(getScaleFactor(0)).toBe(6500 / 8000);
  act(() => {
    state.setEvent('333fm');
    preset(2700);
  });
  expect(slider().value).toBe('0');
  expect(progress().textContent).toContain('0% (27.00)');
  expect(getScaleFactor(0)).toBe(1);
});

it.each([[2700, 50, 2400], [2700, -20, 3200], [9900, -20, 9900]])(
  'samples whole FMC moves after scaling a %i preset at %i percent', (baseline, pct, expected) => {
    const state = useCalcStore.getState();
    state.setEvent('333fm');
    preset(baseline);
    state.setTargetAvg(0, 2100);
    setProgress(0, pct);
    expect(sampleOneSolve(0)).toBe(expected);
  },
);
