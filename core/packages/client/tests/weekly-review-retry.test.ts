// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { CompetitionWeeklyReviews } from '@/components/competitions/CompetitionResultReviews';
import { getWeeklyArenaReviews } from '@/lib/weekly-arena-api';

vi.mock('@/lib/weekly-arena-api', () => ({ getWeeklyArenaReviews: vi.fn() }));

it('retries the weekly review queue without treating a failed request as an empty queue', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.mocked(getWeeklyArenaReviews).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ reviews: [] });
  const host = document.createElement('div');
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(CompetitionWeeklyReviews)));
    expect(host.querySelector('[role="status"]')).toBeNull();
    const retry = host.querySelector<HTMLButtonElement>('[role="alert"] button');
    expect(retry).toBeTruthy();
    await act(async () => retry!.click());
    expect(getWeeklyArenaReviews).toHaveBeenCalledTimes(2);
    expect(host.querySelector('[role="alert"]')).toBeNull();
    expect(host.textContent).toMatch(/暂无待复核|No weekly results/);
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
