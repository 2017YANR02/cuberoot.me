import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { startSearchWorker } from '@/app/[lang]/scramble/_search-worker';

describe('search worker lifecycle', () => {
  it.each(['error', 'messageerror'] as const)('handles %s once and ignores stale callbacks', (type) => {
    const worker = { postMessage: vi.fn(), terminate: vi.fn() } as unknown as Worker;
    const ref = { current: null as Worker | null };
    const fail = vi.fn(() => {
      ref.current?.terminate();
      ref.current = null;
    });
    const receive = vi.fn();
    expect(startSearchWorker(ref, () => worker, 'start', receive, fail)).toBe(true);
    expect(worker.postMessage).toHaveBeenCalledWith('start');
    worker.onmessage!(new MessageEvent('message', { data: 'first' }));
    if (type === 'error') worker.onerror!({} as ErrorEvent);
    else worker.onmessageerror!(new MessageEvent('messageerror'));
    expect(worker.terminate).toHaveBeenCalledOnce();
    ref.current = {} as Worker;
    worker.onerror!({} as ErrorEvent);
    worker.onmessage!(new MessageEvent('message', { data: 'late' }));
    expect(receive.mock.calls).toEqual([['first']]);
    expect(fail).toHaveBeenCalledOnce();
  });

  it('does not start a flush interval if construction or posting throws', () => {
    const fail = vi.fn();
    const throwing = () => { throw new Error('blocked'); };
    const ref = { current: null as Worker | null };
    for (const create of [throwing, () => ({ postMessage: throwing } as unknown as Worker)]) {
      expect(startSearchWorker(ref, create, {}, vi.fn(), fail)).toBe(false);
    }
    expect(fail).toHaveBeenCalledTimes(2);
  });

  it.each(['batch-solver', 'sub-solver', 'pattern/search', 'symmetry'])('%s routes failures through stop', (name) => {
    const page = readFileSync(new URL('../app/[lang]/scramble/' + name + '/page.tsx', import.meta.url), 'utf8');
    expect(page).toMatch(/const onFailure = \(\) => \{\s+stop(Search)?\(\);/);
    expect(page).toMatch(/startSearchWorker\(workerRef, .*onMessage, onFailure\)/);
    if (name.endsWith('-solver')) {
      expect(page).toMatch(/const stopSearch = [^}]+clearInterval\(flushTimerRef.current\)/);
      expect(page).toMatch(/if \(!startSearchWorker.*return;\s+flushTimerRef.current = setInterval/);
    }
  });
});
