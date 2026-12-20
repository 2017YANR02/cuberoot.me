'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  createRustCrossPool, type MovesResult, type RustCrossPool,
} from '@cuberoot/timer-ui/stage-solver/rust-cross-client';
import { complete, fixedSlots, normalizeInput, position, type Bottom, type Stage } from './geometry';
import { annotate, readDrill, turnDrill, type Drill } from './drills';
import type { Beat } from './decisions';
import { makeLesson, type Lesson, type Plan } from './planner';

export type Contents = { lesson: Lesson; beats: Beat[]; notes?: Drill };
type Result = { key: string; contents?: Contents; error?: boolean; options?: Plan[][] };
type Progress = 'cross' | 'table' | 'xcross' | 'xxcross';

/** Only a custom scramble starts a worker. Canned lessons, including both
 * solutions, are available without fetching any solver tables. */
export function useLesson(drill: Drill | undefined, input: string, bottom: Bottom, stage: Stage, retry: number, turn: number, slot: string, comparePairs = false) {
  const fixed: Contents | undefined = useMemo(() => drill && (turn
    ? turnDrill(drill, turn) : readDrill(drill)), [drill, turn]);
  const normalized = useMemo(() => normalizeInput(input), [input]);
  const pos = useMemo(() => normalized ? position(normalized, bottom) : null, [normalized, bottom]);
  const required = useMemo(() => fixedSlots(slot, stage), [slot, stage]);
  const combo = required ? slot : '';
  const setupKey = JSON.stringify([pos?.setup, combo]);
  const key = JSON.stringify([setupKey, bottom, stage, retry]);
  const [result, setResult] = useState<Result>();
  const [progress, setProgress] = useState<Progress>('cross');
  const pool = useRef<RustCrossPool | null>(null);
  const cache = useRef<{ setup: string; data: MovesResult[] }>({ setup: '', data: [] });

  useEffect(() => () => { pool.current?.terminate(); pool.current = null; }, []);
  useEffect(() => {
    if (fixed || !pos) return;
    if (complete(pos.start, stage, required)) {
      setResult({ key, contents: annotate(makeLesson(pos, stage, [], required)) });
      return;
    }
    let cancelled = false;
    let running = true;
    async function plan() {
      if (!pos) return;
      try {
        const engine = pool.current ?? (pool.current = createRustCrossPool(1));
        if (cache.current.setup !== setupKey) cache.current = { setup: setupKey, data: [] };
        const data = cache.current.data;
        setProgress('cross');
        await engine.ready;
        if (cancelled) return;
        for (let i = 0; i <= stage; i++) {
          if (data[i]) continue;
          if (i === 1) {
            setProgress('table');
            await engine.ensureXCross();
            if (cancelled) return;
          }
          setProgress(i === 2 ? 'xxcross' : i === 1 ? 'xcross' : 'cross');
          const solved = await engine.solveMoves(pos.setup, i, 0, {
            extra: 2, cap: 64, practical: i > 0, combo: i === stage ? combo : '',
          });
          if (cancelled) return;
          data[i] = { len: solved.len, sols: solved.sols };
        }
        const options: Plan[][] = [];
        const lesson = makeLesson(pos, stage, data, required, comparePairs ? (i, plans) => {
          // Retain different openings for F2L lookahead without starting a second worker.
          options[i] = plans.slice(0, 24);
        } : undefined);
        setResult({ key, contents: annotate(lesson), options });
      } catch {
        if (cancelled) return;
        pool.current?.terminate();
        pool.current = null;
        cache.current.data = [];
        setResult({ key, error: true });
      } finally { running = false; }
    }
    void plan();
    return () => {
      cancelled = true;
      if (running) {
        pool.current?.terminate();
        pool.current = null;
        cache.current.data = [];
      }
    };
  }, [fixed, pos, stage, required, combo, setupKey, key, comparePairs]);

  const current = key === result?.key ? result : undefined;
  return { contents: fixed ?? current?.contents, invalid: !fixed && !pos, error: current?.error, progress, pos, options: current?.options };
}
