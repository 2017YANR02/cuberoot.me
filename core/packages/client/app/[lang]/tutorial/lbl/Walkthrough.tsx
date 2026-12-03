'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from '@app-foundation/icons/lucide';
import { tokenizeMoves } from '@cuberoot/shared/alg-notation';
import { TIMER_SOLVER_SCRAMBLE_EDITOR_COPY } from '@cuberoot/shared/timer/manual-scramble-queue';
import AlgInput, { type AlgInputHandle } from '@/components/AlgInput';
import SettingsDialog from '@/components/SettingsDialog';
import { tr } from '@/i18n/tr';
import { Demonstration } from './CompleteDemo';
import { buildWhiteUpWalkthrough } from './complete-demo-state';
import { LBL_LESSON_RUNS } from './lesson-runs';
import type { RandomWalkthrough, WalkthroughWorkerReply, WalkthroughWorkerRequest } from './random-walkthrough.worker';

const IGNORE_CASE_CUE = () => {};
export default function Walkthrough({ onPrevious }: { onPrevious: () => void }) {
  const [{ demo, scramble, revision }, setWalkthrough] = useState(() => ({
    ...buildWhiteUpWalkthrough(LBL_LESSON_RUNS[0].scramble), revision: 0,
  }));
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState(false);
  const [manualError, setManualError] = useState<'invalid' | 'generation' | null>(null);
  const scrambleInput = useRef<AlgInputHandle>(null);
  const inputId = useId();
  const worker = useRef<Worker | null>(null);
  const pending = useRef<number | null>(null);
  const seen = useRef(new Set<string>());
  useEffect(() => () => {
    if (pending.current !== null) window.clearTimeout(pending.current);
    pending.current = null;
    worker.current?.terminate();
    worker.current = null;
  }, []);

  const requestWalkthrough = (request: WalkthroughWorkerRequest, onReady?: () => void) => {
    if (pending.current !== null) return;
    setLoading(true);
    setFailed(false);
    const finish = (walkthrough?: RandomWalkthrough) => {
      if (pending.current !== null) window.clearTimeout(pending.current);
      pending.current = null;
      setLoading(false);
      if (walkthrough) {
        seen.current.add(walkthrough.scramble);
        onReady?.();
        setWalkthrough(previous => ({ ...walkthrough, revision: previous.revision + 1 }));
      } else if ('scramble' in request) {
        setManualError('generation');
      } else {
        setFailed(true);
      }
    };
    const workerFailed = () => {
      worker.current?.terminate();
      worker.current = null;
      finish();
    };
    try {
      const instance = worker.current ??= new Worker(new URL('./random-walkthrough.worker.ts', import.meta.url), { type: 'module' });
      instance.onmessage = ({ data }: MessageEvent<WalkthroughWorkerReply>) => {
        if (worker.current !== instance || pending.current === null) return;
        if ('walkthrough' in data) finish(data.walkthrough);
        else workerFailed();
      };
      instance.onerror = instance.onmessageerror = () => { if (worker.current === instance) workerFailed(); };
      pending.current = window.setTimeout(workerFailed, 30000);
      instance.postMessage(request);
    } catch {
      workerFailed();
    }
  };

  const nextRandomCase = () => {
    seen.current.add(scramble);
    requestWalkthrough({ exclude: [...seen.current] });
  };

  const applyManualScramble = (close: () => void) => {
    const raw = scrambleInput.current?.getText() ?? '';
    const { moves, junk } = tokenizeMoves(raw.replace(/[‘’′]/g, "'"));
    if (junk.length || !moves.length || moves.some(move => !/^[URFDLB](?:2'?|')?$/.test(move.raw))) {
      setManualError('invalid');
      scrambleInput.current?.focus();
      return;
    }
    setManualError(null);
    requestWalkthrough({ scramble: moves.map(move => move.raw.replace(/2'$/, '2')).join(' ') }, close);
  };

  const cancelManualRequest = () => {
    if (pending.current === null) return;
    window.clearTimeout(pending.current);
    pending.current = null;
    worker.current?.terminate();
    worker.current = null;
    setLoading(false);
  };

  return <>
    <Demonstration key={revision} stage="walkthrough" demo={demo} onCaseCueChange={IGNORE_CASE_CUE}
      walkthroughCase={{ scramble, onRandomCase: nextRandomCase, onEditScramble: () => { setManualError(null); setEditing(true); }, loading, failed }} />
    {editing && <SettingsDialog label={tr(TIMER_SOLVER_SCRAMBLE_EDITOR_COPY.input)}
      onCloseStart={cancelManualRequest} onClose={() => setEditing(false)}>
      {close => <form className="walkthrough-scramble-form" aria-busy={loading} onSubmit={event => {
        event.preventDefault();
        applyManualScramble(close);
      }}>
        <fieldset disabled={loading}>
          <label htmlFor={inputId}>{tr({ zh: '打乱公式', en: 'Scramble' })}</label>
          <AlgInput className="walkthrough-scramble-input" ref={scrambleInput} id={inputId} rows={3} inputMode="text" initialText={scramble}
            ariaInvalid={manualError === 'invalid'} ariaDescribedBy={`${inputId}-hint${manualError ? ` ${inputId}-error` : ''}`}
            onChange={() => setManualError(null)} />
          <small id={`${inputId}-hint`}>{tr({
            zh: '白顶绿前。支持 U、R、F、D、L、B，可加 2 或撇号。',
            en: 'White up, green front. Use U, R, F, D, L or B, optionally followed by 2 or a prime.',
          })}</small>
          {manualError && <p id={`${inputId}-error`} role="alert">{tr(manualError === 'invalid'
            ? { zh: '请输入有效的三阶打乱公式。', en: 'Enter a valid 3×3 scramble.' }
            : { zh: '未能生成示范，请重试。', en: 'Couldn’t generate the walkthrough. Try again.' })}</p>}
          <button className="btn-primary walkthrough-scramble-submit" type="submit">{loading
            ? tr({ zh: '生成中…', en: 'Generating…' }) : tr({ zh: '生成示范', en: 'Generate walkthrough' })}</button>
        </fieldset>
      </form>}
    </SettingsDialog>}
    <footer className="course-footer">
      <button className="course-control" type="button" onClick={onPrevious}
        aria-label={tr({ zh: '上一节', en: 'Previous section' })}><ArrowLeft size={17} aria-hidden="true" /></button>
      <button className="course-control" type="button" disabled
        aria-label={tr({ zh: '下一节', en: 'Next section' })}><ArrowRight size={17} aria-hidden="true" /></button>
    </footer>
  </>;
}
