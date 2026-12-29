// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import type { Solve } from '@cuberoot/shared/timer';
import { useWcaMarkOnCommit, markTimeCs, visibleMarkTime } from '@/app/[lang]/timer/_shell/useWcaMarkOnCommit';

const first: Solve = { id: 'a', event: '333', penalty: 'ok', timeMs: 12340, ts: 1, scramble: 'U' };
const last: Solve = { ...first, id: 'b', ts: 2 };

it('publishes a committed new result and edits but not session changes, delete, undo or owner changes', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const publish = vi.fn();
  let mark!: (id: string) => void;
  function Host({ solves, owner }: { solves: Solve[]; owner: string }) {
    mark = useWcaMarkOnCommit(solves, owner, publish);
    return null;
  }
  const root = createRoot(document.createElement('div'));
  const render = (solves: Solve[], owner = 'user') => act(() => root.render(createElement(Host, { solves, owner })));
  try {
    render([first]);
    mark(last.id);
    render([first, last]);
    expect(publish).toHaveBeenCalledExactlyOnceWith(last);
    const corrected = { ...last, penalty: '+2' as const };
    mark(last.id);
    render([first, corrected]);
    expect(publish).toHaveBeenLastCalledWith(corrected);
    render([first]);
    render([first, corrected]);
    render([{ ...first, id: 'session-b' }]);
    render([first]);
    mark(last.id);
    render([first, last], 'someone-else');
    expect(publish).toHaveBeenCalledTimes(2);
  } finally {
    act(() => root.unmount());
    vi.unstubAllGlobals();
  }
});

it('marks FMC completion without reporting move counts as time or displaying legacy seconds', () => {
  expect(markTimeCs({ ...first, event: '333fm', timeMs: 31000 })).toBeNull();
  expect(visibleMarkTime('333fm', 3100)).toBeUndefined();
  expect(markTimeCs({ ...first, penalty: '+2' })).toBe(1434);
  expect(visibleMarkTime('333', 1434)).toBe('14.34');
});
