// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { usePageNoticeDismissals } from '@/hooks/usePageNoticeDismissals';
import type { PageNotice } from '@/lib/page-notices-api';

const featured: PageNotice = {
  id: 32, placement: 'home_featured', path: '/', level: 'info', bodyZh: '', bodyEn: '',
  dismissible: false, enabled: true, updatedAt: 'v2',
};
const homeBanner = { ...featured, id: 34, placement: 'page_top', dismissible: true } satisfies PageNotice;
const subpage = { ...homeBanner, id: 35, path: '/timer' };
const notices = [featured, homeBanner, subpage];
function Notices() {
  const { dismissed, dismiss } = usePageNoticeDismissals(notices);
  return notices.filter(n => !dismissed.has(n.id)).map(n =>
    createElement('button', { key: n.id, onClick: () => dismiss(n) }, String(n.id)));
}

const host = document.createElement('div');
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  localStorage.clear();
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

it('honors older homepage dismissals on first render while showing updated subpage notices', async () => {
  localStorage.setItem('pn-dismissed', JSON.stringify({ 32: 'v1', 34: 'v1', 35: 'v1' }));
  await act(async () => root.render(createElement(Notices)));
  expect(host.textContent).toBe('35');
});

it('preserves independent dismissals across tabs, remounts and page restoration', async () => {
  await act(async () => root.render(createElement(Notices)));
  await act(async () => host.querySelector('button')!.click());
  expect(host.textContent).toBe('3435');
  await act(async () => {
    localStorage.setItem('pn-dismissed:34', 'older');
    window.dispatchEvent(new StorageEvent('storage', { key: 'pn-dismissed:34' }));
  });
  expect(host.textContent).toBe('35');
  await act(async () => root.unmount());
  root = createRoot(host);
  await act(async () => root.render(createElement(Notices)));
  expect(host.textContent).toBe('35');
  localStorage.setItem('pn-dismissed:35', subpage.updatedAt);
  await act(async () => { window.dispatchEvent(new Event('pageshow')); });
  expect(host.textContent).toBe('');
});
