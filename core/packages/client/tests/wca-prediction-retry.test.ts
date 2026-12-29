// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import PredictionPage from '@/app/[lang]/wca/prediction/page';

vi.mock('@/components/PageHeading', () => ({ default: () => null }));
vi.mock('@/components/AppLink', () => ({ default: () => null }));
vi.mock('@/components/LangToggle', () => ({ default: () => null }));
vi.mock('@/components/StartupStatus', () => ({ ClientLoadStatus: () => 'Loading' }));

afterEach(() => { vi.unstubAllGlobals(); });
it('retries the forecast request after an outage and renders the report', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} });
  const fetcher = vi.fn().mockResolvedValueOnce(new Response('', { status: 503 }))
    .mockResolvedValueOnce(Response.json({ generated_at: '2026-01-02', events: {} }));
  vi.stubGlobal('fetch', fetcher);
  const host = document.createElement('div');
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(PredictionPage)));
    expect(host.querySelector('.pred-page')).toBeNull();
    await act(async () => host.querySelector<HTMLButtonElement>('[role=alert] button')!.click());
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(host.querySelector('.pred-page')).not.toBeNull();
    expect(host.querySelector('[role=alert]')).toBeNull();
  } finally {
    await act(async () => root.unmount());
  }
});
