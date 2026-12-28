// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import DistributionChart from '@/components/wca-stats/DistributionChart';

vi.mock('@/i18n/tr', () => ({ tr: (text: { en: string }) => text.en }));
let root: Root;
afterEach(() => {
  act(() => root.unmount());
  vi.unstubAllGlobals();
});

function render(eventId: string, times: number[]) {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  root = createRoot(host);
  act(() => root.render(createElement(DistributionChart, { eventId, datasets: [{ name: 'A', times }] })));
  return host;
}

it.each([false, true])('bounds slow event axis labels in every view (narrow: %s)', narrow => {
  const media = window.matchMedia;
  vi.stubGlobal('matchMedia', (query: string) => Object.assign(media(query), { matches: narrow }));
  const host = render('555bf', [130, 194.33, 267, 355.11, 7400]);
  for (const button of host.querySelectorAll('button')) {
    act(() => button.click());
    const ticks = host.querySelectorAll('.dist-x-tick');
    expect(ticks.length).toBeGreaterThan(1);
    expect(ticks.length).toBeLessThanOrEqual(narrow ? 4 : 9);
    expect(host.textContent).toContain('Time (s)');
  }
});

it('keeps constant FMC attempts finite and labeled in moves in all three views', () => {
  const host = render('333fm', Array(1000).fill(23));
  expect(host.querySelector('rect[data-info]')?.getAttribute('data-info')).toMatch(/moves.*1000/);
  expect(host.querySelectorAll('text[text-anchor="end"]').length).toBeLessThanOrEqual(7);
  for (const button of host.querySelectorAll('button')) {
    act(() => button.click());
    expect(host.innerHTML).not.toMatch(/NaN|Infinity/);
    expect(host.textContent).toContain('Moves');
    expect(host.textContent).toContain('μ = 23.00 moves');
    expect(host.textContent).toContain('σ = 0.00 moves');
    if (button.textContent === 'KDE') expect(host.querySelector('path')?.getAttribute('d')).toContain(' 20.0 ');
  }
});
