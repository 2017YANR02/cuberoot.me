// @vitest-environment jsdom
import { act, createElement, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import SettingsPanel from '@/app/[lang]/timer/_components/SettingsPanel';
import { reanalyzeAll } from '@/app/[lang]/timer/_lib/storage/reanalyze';
import { flushTimerWrites } from '@/app/[lang]/timer/_lib/storage/db';

vi.mock('@/app/[lang]/timer/_lib/storage/reanalyze', () => ({ reanalyzeAll: vi.fn() }));
vi.mock('@/app/[lang]/timer/_lib/storage/db', async original => ({
  ...await original<typeof import('@/app/[lang]/timer/_lib/storage/db')>(),
  flushTimerWrites: vi.fn(),
}));

it('rebuilds stage data from Web settings and refreshes only after persistence', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const root = createRoot(document.createElement('div'));
  const onStagesUpdated = vi.fn();
  const onDataReplaced = vi.fn();
  const write = Promise.withResolvers<void>();
  vi.mocked(reanalyzeAll).mockResolvedValue({ scanned: 7, updated: 3, eventsTouched: ['333'] });
  vi.mocked(flushTimerWrites).mockReturnValueOnce(write.promise);
  function Harness() {
    const [reanalyzeBusy, setReanalyzeBusy] = useState(false);
    return createElement(SettingsPanel, {
      reanalyzeBusy, setReanalyzeBusy,
      onStagesUpdated, onDataReplaced, onViewGroup: vi.fn(), onClose: vi.fn(), actions: [],
      layoutAction: { disabled: false, onSelect: vi.fn() }, event: '333', mergeSlotRef: vi.fn(),
    });
  }
  try {
    await act(async () => root.render(createElement(Harness)));
    const selector = '[data-setting-id="settings.data.reanalyze"]';
    expect(document.querySelector(selector)).toBeNull();
    await act(async () => document.querySelector<HTMLButtonElement>('.settings-category-button[data-category="data"]')!.click());
    const row = () => document.querySelector(selector)!;
    const button = () => row().querySelector('button')!;
    await act(async () => button().click());
    expect(button().getAttribute('aria-busy')).toBe('true');
    expect(button().disabled).toBe(true);
    expect(onStagesUpdated).not.toHaveBeenCalled();
    for (const category of ['timer', 'data']) {
      await act(async () => document.querySelector<HTMLButtonElement>(`.settings-category-button[data-category="${category}"]`)!.click());
    }
    expect(button().getAttribute('aria-busy')).toBe('true');
    expect(button().disabled).toBe(true);
    await act(async () => { button().click(); write.resolve(); });
    expect(reanalyzeAll).toHaveBeenCalledOnce();
    expect(onStagesUpdated).toHaveBeenCalledOnce();
    expect(onDataReplaced).not.toHaveBeenCalled();
    expect(row().querySelector('[role="status"]')?.textContent).toMatch(/7.*3/);
    expect(button().disabled).toBe(false);
    vi.mocked(flushTimerWrites).mockRejectedValueOnce(new Error('Storage unavailable'));
    await act(async () => button().click());
    expect(row().querySelector('[role="status"]')?.textContent).toMatch(/failed|失败/);
    expect(onStagesUpdated).toHaveBeenCalledOnce();
    expect(button().disabled).toBe(false);
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
