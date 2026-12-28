import { useEffect, useRef, useState } from 'react';
import { generationError } from '../_lib/training-codes';
import { m2pSolve, prewarm } from '../_lib/m2p-bridge';

// The WASM instance is shared and synchronous once loaded. Yield between slices
// so navigation can cancel the remaining states, even with a warm solver.
export function createBatchSolver(active: () => boolean): typeof m2pSolve {
  let start = performance.now();
  let count = 0;
  return async state => {
    if (count >= 24 || performance.now() - start >= 12) {
      await new Promise<void>(resolve => setTimeout(resolve, 0));
      start = performance.now();
      count = 0;
    }
    if (!active()) throw new DOMException('Cancelled', 'AbortError');
    count++;
    const result = await m2pSolve(state);
    if (!active()) throw new DOMException('Cancelled', 'AbortError');
    return result;
  };
}

export function useScrambleBatch() {
  const active = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [scrambles, setScrambles] = useState<string[]>([]);
  const [info, setInfo] = useState('');

  useEffect(() => {
    prewarm();
    return () => {
      active.current?.abort();
      active.current = null;
    };
  }, []);

  async function run(generate: (solve: typeof m2pSolve) => Promise<void>) {
    if (active.current) return;
    const task = new AbortController();
    active.current = task;
    setBusy(true);
    setError('');
    setScrambles([]);
    setInfo('');
    try {
      await new Promise(resolve => setTimeout(resolve, 0));
      task.signal.throwIfAborted();
      const solve = createBatchSolver(() => !task.signal.aborted);
      await generate(async state => {
        const result = await solve(state);
        if (!result.trim() || /^Error\b/i.test(result)) throw new Error('Invalid solve');
        return result;
      });
    } catch {
      if (!task.signal.aborted) {
        setScrambles([]);
        setError(generationError());
      }
    } finally {
      if (active.current === task) {
        active.current = null;
        setBusy(false);
      }
    }
  }

  return { busy, error, setError, scrambles, setScrambles, info, setInfo, run };
}
