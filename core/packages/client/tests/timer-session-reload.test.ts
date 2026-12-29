// @vitest-environment jsdom
import { act, createElement, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { TimerConfirmContext } from '@cuberoot/timer-ui';
import SessionSwitcher from '@/app/[lang]/timer/_shell/SessionSwitcher';
import {
  getSessionSnapshot, loadAll, loadSessionData, saveAll, setActiveSession,
} from '@/app/[lang]/timer/_lib/storage/db';

vi.mock('@/lib/douyin-content', () => ({ isDouyinToolSurface: () => false }));

it.each(['Clear session solves', 'Delete session'])('%s after an external switch cannot restore cleared rows', async action => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const solve = { id: 'old', event: '333', ts: 1, penalty: 'ok', timeMs: 1000, scramble: 'R' } as const;
  localStorage.setItem('cuberoot-timer.v3', JSON.stringify({
    version: 3, activeSessionId: 'a',
    sessions: [{ id: 'a', name: 'A', createdTs: 1 }, { id: 'b', name: 'B', createdTs: 2 }],
    dataBySession: { a: {}, b: { 333: [solve] } },
  }));
  const container = document.body.appendChild(document.createElement('div'));
  const root = createRoot(container);
  let rows = loadAll();
  function Sidebar() {
    const [open, setOpen] = useState(false);
    const [snapshot, refresh] = useState(getSessionSnapshot);
    function reload() {
      rows = loadAll();
      refresh(getSessionSnapshot());
    }
    return createElement(TimerConfirmContext.Provider, { value: async () => true },
      createElement('button', { id: 'external', onClick: () => { setActiveSession('b'); reload(); } }, 'Switch'),
      createElement(SessionSwitcher, {
        snapshot, event: '333', isZh: false, precision: 2, open,
        onOpenChange: setOpen, onSessionsChanged: reload,
      }),
    );
  }
  const click = (selector: string) => act(async () => document.querySelector<HTMLButtonElement>(selector)!.click());
  const name = () => container.querySelector('.tsession-trigger-name')?.textContent;
  try {
    await act(async () => root.render(createElement(Sidebar)));
    expect(name()).toBe('A');
    await click('#external');
    expect(rows[333][0].id).toBe('old');
    expect(name()).toBe('B');
    await click('[aria-label="Manage sessions"]');
    await click(`[aria-label="${action}: B"]`);
    expect(rows[333] ?? []).toEqual([]);
    const active = action === 'Delete session' ? 'a' : 'b';
    expect(name()).toBe(active.toUpperCase());
    saveAll({ ...rows, 333: [...(rows[333] ?? []), { ...solve, id: 'new' }] });
    expect(loadSessionData(active)[333].map(s => s.id)).toEqual(['new']);
    expect(loadSessionData(active === 'a' ? 'b' : 'a')).toEqual({});
  } finally {
    await act(async () => root.unmount());
    container.remove();
    localStorage.clear();
    vi.unstubAllGlobals();
  }
});
