// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { useAutomaticTimerSession } from '@/app/[lang]/timer/_shell/useAutomaticTimerSession';
import { getActiveSessionId, loadSessionData, saveAll, setActiveSession } from '@/app/[lang]/timer/_lib/storage/db';

vi.mock('@/lib/douyin-content', () => ({ isDouyinToolSurface: () => false }));

it('matches direct links, history navigation and solo remounts before the next write', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  localStorage.setItem('cuberoot-timer.v3', JSON.stringify({
    version: 3, activeSessionId: 'a',
    sessions: [{ id: 'a', name: 'A', event: '333', createdTs: 1 }, { id: 'b', name: 'B', event: '222', createdTs: 2 }],
    dataBySession: { a: {}, b: {} },
  }));
  const reload = vi.fn();
  function Solo({ event, enabled }: { event: '222' | '333'; enabled: boolean }) {
    useAutomaticTimerSession(event, enabled, reload);
    return null;
  }
  const root = createRoot(document.createElement('div'));
  const navigate = (event: '222' | '333', enabled = true) => act(() => root.render(createElement(Solo, { event, enabled })));
  try {
    navigate('222');
    expect(getActiveSessionId()).toBe('b');
    saveAll({ '222': [{ id: 'solve', event: '222', ts: 1, penalty: 'ok', timeMs: 1000, scramble: 'U' }] });
    navigate('333');
    expect(getActiveSessionId()).toBe('a');
    expect(loadSessionData('a')).toEqual({});
    expect(loadSessionData('b')['222'][0].id).toBe('solve');
    navigate('222');
    expect(getActiveSessionId()).toBe('b');
    setActiveSession('a');
    navigate('222');
    expect(getActiveSessionId()).toBe('a');
    act(() => root.render(null));
    navigate('222', false);
    expect(getActiveSessionId()).toBe('a');
    navigate('222');
    expect(getActiveSessionId()).toBe('b');
    expect(reload).toHaveBeenCalledTimes(4);
  } finally {
    act(() => root.unmount());
    vi.unstubAllGlobals();
    localStorage.clear();
  }
});
