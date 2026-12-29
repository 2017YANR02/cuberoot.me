// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import SorCensus from '@/components/wca-stats/SorCensus';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ i18n: { language: 'en' } }) }));
vi.mock('@/i18n/tr', () => ({ useLang: () => 'en', tr: (text: { en: string }) => text.en }));
vi.mock('@/components/PersonLink', () => ({ default: ({ name }: { name: string }) => name }));
vi.mock('@/components/BoolToggle', () => ({
  default: ({ label, onChange }: { label: string; onChange: (value: boolean) => void }) =>
    createElement('button', { onClick: () => onChange(true) }, label),
}));
vi.mock('echarts-for-react', () => ({
  default: ({ option }: { option: unknown }) => createElement('output', null, JSON.stringify(option)),
}));

const host = document.createElement('div');
const urls: string[] = [];
let root: Root;
let failTimeline: boolean;
let media: EventTarget;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  root = createRoot(host);
  urls.length = 0;
  failTimeline = true;
  media = new EventTarget();
  vi.stubGlobal('matchMedia', () => media);
  vi.stubGlobal('fetch', async (url: string) => {
    urls.push(url);
    if (url.includes('timeline=1')) {
      return Response.json({ points: [{ year: 2026, distinct: 1 }] }, { status: failTimeline ? 503 : 200 });
    }
    return Response.json({ year: 2026, years: [2026], totalSubsets: 10, distinct: 1,
      rows: [{ wcaId: '2020TEST01', rank: 1, name: 'Alex', subsetsWon: 10 }] });
  });
});
afterEach(async () => {
  await act(async () => root.unmount());
  document.documentElement.removeAttribute('data-theme');
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
const render = () => act(async () => root.render(createElement(NuqsTestingAdapter, {
  hasMemory: true, children: createElement(SorCensus, { type: 'average' }),
})));

it('retries only the failed trend, retaining the same loaded leaderboard', async () => {
  await render();
  const list = host.querySelector('ol');
  expect(list?.textContent).toContain('Alex');
  failTimeline = false;
  await act(async () => host.querySelector<HTMLButtonElement>('.sor-census-chart [role=alert] button')!.click());
  expect(urls.filter(u => u.includes('timeline=1'))).toHaveLength(2);
  expect(urls).toHaveLength(3);
  expect(host.querySelector('ol')).toBe(list);
  expect(host.querySelector('[role=alert]')).toBeNull();
  expect(host.querySelector('output')).not.toBeNull();
});

it('removes the trend failure when switching to a snapshot without a timeline', async () => {
  await render();
  expect(host.querySelector('[role=alert]')).not.toBeNull();
  await act(async () => host.querySelector<HTMLButtonElement>('.sor-census-controls button:last-child')!.click());
  expect(urls.at(-1)).toContain('no_podium=1');
  expect(host.querySelector('[role=alert]')).toBeNull();
  expect(host.querySelector('ol')?.textContent).toContain('Alex');
});

it('updates canvas text, axes and grid on app and system theme changes without refetching', async () => {
  failTimeline = false;
  let scheme = 'light';
  vi.spyOn(window, 'getComputedStyle').mockImplementation(() => ({
    getPropertyValue: (name: string) => scheme + name,
  }) as CSSStyleDeclaration);
  await render();
  const check = () => {
    const { xAxis, yAxis } = JSON.parse(host.querySelector('output')!.textContent!);
    expect(xAxis.axisLabel.color).toBe(scheme + '--muted-foreground');
    expect(xAxis.axisLine.lineStyle.color).toBe(scheme + '--border-default');
    expect(yAxis.splitLine.lineStyle.color).toBe(scheme + '--border-default');
  };
  check();
  scheme = 'dark';
  await act(async () => { document.documentElement.dataset.theme = scheme; });
  check();
  scheme = 'system';
  await act(async () => { media.dispatchEvent(new Event('change')); });
  check();
  expect(urls).toHaveLength(2);
});
