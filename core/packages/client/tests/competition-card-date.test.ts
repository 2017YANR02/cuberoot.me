// @vitest-environment jsdom
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { CompCard } from '@/components/CompCard';
import { CompPickerSummary } from '@/components/CompPicker';

vi.mock('@/components/AppLink', () => ({ default: 'a' }));

const comp = {
  id: 'ShanghaiOpen2026', name: 'Shanghai Open 2026', name_zh: '上海公开赛2026',
  country: 'CN', start_date: '2026-12-31', end_date: '2027-01-02',
};

it.each([true, false])('keeps both years on standalone competition cards and labels dated search results once (zh=%s)', isZh => {
  const host = document.createElement('div');
  const name = isZh ? '上海公开赛' : 'Shanghai Open';
  host.innerHTML = renderToStaticMarkup(createElement(CompCard, { comp, isZh, lang: isZh ? 'zh' : 'en' }));
  expect(host.querySelector('.rc-name')?.textContent).toBe(name);
  expect(host.querySelector('.rc-date')?.textContent).toBe('2026-12-31~2027-01-02');

  host.innerHTML = renderToStaticMarkup(createElement(CompPickerSummary, { comp, isZh }));
  expect(host.querySelector('.comp-picker-name')?.textContent).toBe(name);
  expect(host.querySelector('.comp-picker-meta')?.textContent).toContain('2026-12-31~2027-01-02');
});
