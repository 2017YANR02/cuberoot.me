// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { competitionPopup, globeHref } from '@/app/[lang]/wca/_globe/_lib/competition-popup';
import { localizeCompName } from '@/lib/comp-localize';

const comp = { id: 'Shanghai2026', name: 'Shanghai Open 2026', city: 'Shanghai', country: 'CN',
  start_date: '2026-06-30', end_date: '2026-07-02' };
const name = (id: string, text: string, zh: boolean, date: string) => localizeCompName(id, text, zh, { date });
afterEach(() => history.replaceState({}, '', '/'));

it.each([{}, { index: 1, country_iso2: 'CN' }])('shows the entire date range and keeps taps in the Chinese route (%j)', properties => {
  const push = vi.fn();
  const popup = competitionPopup({ ...comp, ...properties }, true, name, undefined, push);
  expect(popup.querySelector('.mlp-name')?.textContent).not.toContain('2026');
  expect(popup.querySelector('.mlp-meta')?.textContent).toContain('上海');
  expect(popup.querySelector('.mlp-date')?.textContent).toBe('2026-06-30~07-02');
  const link = popup.querySelector('a')!;
  expect(link.target).toBe('');
  link.click();
  expect(push).toHaveBeenCalledWith('/zh/wca/comp/Shanghai2026');
});

it('treats decoded city and name strings as text and ignores external feature URLs', () => {
  const popup = competitionPopup({ ...comp, url: 'https://example.com', country: 'xx" onclick="bad',
    name: '<em>Open</em> 2026', city: '&lt;b&gt;Paris&lt;/b&gt; &amp; Co' }, false, name, undefined, vi.fn());
  expect(popup.querySelector('em,b,[onclick]')).toBeNull();
  expect(popup.textContent).toContain('<em>Open</em>');
  expect(popup.textContent).toContain('<b>Paris</b> & Co');
  expect(popup.querySelector('a')?.getAttribute('href')).toBe('/wca/comp/Shanghai2026');
  history.replaceState({}, '', '/en/wca/comp');
  expect(globeHref(comp.id, false)).toBe('/en/wca/comp/Shanghai2026');
});

it('honors explicit city translations and leaves historical hover cards unlinked', () => {
  const popup = competitionPopup(comp, true, name, '上海市浦东新区');
  expect(popup.textContent).toContain('上海市浦东新区');
  expect(popup.querySelector('a')).toBeNull();
});
