import { type ReactNode, lazy, Suspense, useContext, useCallback, useEffect, useRef, useState } from 'react';
import { Check, Pencil, X } from 'lucide-react';
import { normalizeSolverScrambleDraft, TIMER_SOLVER_SCRAMBLE_EDITOR_COPY } from '@cuberoot/shared/timer/manual-scramble-queue';
import { CopySuccessIcon } from './CopySuccessIcon';
import { browserClipboardTransport, useClipboardFeedback } from './browser-clipboard';
import { ManualScrambleQueueEditor } from './ManualScrambleQueueEditor';
import StageSolver from './StageSolver';
import CuberReconPlayer from './CuberReconPlayer';
import { invertAlg } from '@cuberoot/shared/alg-transform';
import { stageLabel, STAGE_SOLVER_METHODS, VARIANT_STAGES } from '@cuberoot/shared/timer/scramble-variants';
import { SolverTargetContext } from './solver-trigger-context';
import './TimerStepSolve.css';
import './manual-scramble-queue.css';
const TimerStepSolve = lazy(() => import('./TimerStepSolve'));

function ScrambleCopyText({ scramble, copiedIcon }: { scramble: string; copiedIcon: ReactNode }) {
  const splitAt = scramble.lastIndexOf(' ');
  if (splitAt < 0) return <span className="solver-scramble-tail">{scramble}{copiedIcon}</span>;
  return <>{scramble.slice(0, splitAt + 1)}<span className="solver-scramble-tail">{scramble.slice(splitAt + 1)}{copiedIcon}</span></>;
}

export default function TimerSolverBody({ solutionsFooter, view = 'solutions', scramble, onScrambleChange, language, compact, playerBesideList, settingsSlot, navigationSlot, onPrevScramble, onNextScramble, onDismissChange, onBlockingChange }: {
  solutionsFooter?: ReactNode;
  view?: 'solutions' | 'steps';
  playerBesideList?: boolean;
  scramble: string; language: 'en' | 'zh'; compact: boolean; settingsSlot?: HTMLElement | null; navigationSlot?: HTMLElement | null;
  onScrambleChange?(scramble: string): void;
  onPrevScramble?(): void; onNextScramble?(): void;
  onBlockingChange?(blocked: boolean): void;
  onDismissChange?(dismiss: (() => boolean) | null): void;
}) {
  const target = useContext(SolverTargetContext);
  const method = target && STAGE_SOLVER_METHODS.find(key => VARIANT_STAGES[key].includes(target.stage));
  const wholeSolution = target?.stage === '333' && target.optimal ? invertAlg(target.optimal) : '';
  const tr = (copy: { zh: string; en: string }) => copy[language];
  const trimmedScramble = scramble.trim();
  const { copy: copyScramble, feedback: copyFeedback } = useClipboardFeedback(trimmedScramble, browserClipboardTransport);
  const scrambleCopied = Boolean(copyFeedback?.copied);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const editorRef = useRef<HTMLFormElement>(null);
  useEffect(() => { if (editing) editorRef.current?.querySelector('textarea')?.focus(); }, [editing]);
  const dismissEditor = useCallback(() => {
    if (!editing) return false;
    setEditing(false);
    return true;
  }, [editing]);
  const submittedScramble = normalizeSolverScrambleDraft(draft);
  const applyScramble = () => {
    if (!submittedScramble || !onScrambleChange) return;
    onScrambleChange(submittedScramble);
    setEditing(false);
  };
  const [stageBlocking, setStageBlocking] = useState(false);
  const [compareBlocking, setCompareBlocking] = useState(false);
  useEffect(() => {
    onBlockingChange?.(editing || stageBlocking || compareBlocking);
    return () => onBlockingChange?.(false);
  }, [editing, stageBlocking, compareBlocking, onBlockingChange]);
  const compareDismiss = useRef<(() => boolean) | null>(null);
  const stageDismiss = useRef<(() => boolean) | null>(null);
  const registerCompare = useCallback((dismiss: (() => boolean) | null) => { compareDismiss.current = dismiss; }, []);
  const registerStage = useCallback((dismiss: (() => boolean) | null) => { stageDismiss.current = dismiss; }, []);
  useEffect(() => {
    onDismissChange?.(() => dismissEditor() || compareDismiss.current?.() || stageDismiss.current?.() || false);
    return () => onDismissChange?.(null);
  }, [onDismissChange, dismissEditor]);
  return <div data-no-timer onKeyDown={event => {
    if (event.key === 'Escape' && (dismissEditor() || stageDismiss.current?.())) { event.preventDefault(); event.stopPropagation(); }
  }}>
    {view === 'solutions' ? <>
      {editing ? <form ref={editorRef} className="solver-panel-scramble solver-scramble-editor" data-no-swipe
        onSubmit={event => { event.preventDefault(); applyScramble(); }}
        onKeyDown={event => {
          if (event.target instanceof HTMLTextAreaElement && event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault(); event.stopPropagation(); applyScramble();
          }
        }}>
        <ManualScrambleQueueEditor ariaLabel={tr(TIMER_SOLVER_SCRAMBLE_EDITOR_COPY.input)}
          value={draft} onChange={setDraft} />
        <button type="submit" className="solver-layout-action" disabled={!submittedScramble || !onScrambleChange}
          aria-label={tr(TIMER_SOLVER_SCRAMBLE_EDITOR_COPY.apply)}><Check size={16} /></button>
        <button type="button" className="solver-layout-action" onClick={dismissEditor}
          aria-label={tr(TIMER_SOLVER_SCRAMBLE_EDITOR_COPY.cancel)}><X size={16} /></button>
      </form> : (trimmedScramble || onScrambleChange) && <div className="solver-panel-scramble solver-scramble-row">
        {trimmedScramble ? <>
          <button type="button" className="solver-scramble-copy"
            title={tr({ zh: '点击复制打乱', en: 'Click to copy scramble' })}
            aria-label={scrambleCopied ? tr({ zh: '已复制', en: 'Copied' }) : `${tr({ zh: '复制打乱', en: 'Copy scramble' })}: ${trimmedScramble}`}
            onClick={() => { void copyScramble(trimmedScramble); }}>
            <ScrambleCopyText scramble={scramble} copiedIcon={scrambleCopied
              ? <CopySuccessIcon className="solver-scramble-copied-check" />
              : null} />
          </button>
          <span className="sr-only" role="status">{scrambleCopied ? tr({ zh: '已复制', en: 'Copied' }) : ''}</span>
        </> : <span>{scramble}</span>}
      </div>}
      {wholeSolution ? <section>
        <strong>{stageLabel('333', language === 'zh')}</strong>
        <p>{wholeSolution}</p>
        <CuberReconPlayer order={3} scramble={scramble} alg={wholeSolution} backView={false} />
      </section> : <StageSolver initialMethod={method || undefined} initialStage={method && target ? VARIANT_STAGES[method].indexOf(target.stage) : 0}
        initialSubsetKey={target?.subset} initialBottom={target?.bottom} allowProgressiveReveal inlineSolutions playerBesideList={playerBesideList} scramble={scramble} lang={language} compact={compact} settingsSlot={settingsSlot} navigationSlot={navigationSlot}
        scrambleEditAction={onScrambleChange && <button type="button" className="stsv-settings-toggle" data-no-swipe
          disabled={editing} aria-expanded={editing} aria-label={tr(TIMER_SOLVER_SCRAMBLE_EDITOR_COPY.edit)}
          onClick={() => { setDraft(scramble); setEditing(true); }}><Pencil size={18} /></button>}
        onPrevScramble={onPrevScramble} onNextScramble={onNextScramble} onDismissChange={registerStage} onBlockingChange={setStageBlocking} />}
      {solutionsFooter}
    </> : <Suspense fallback={null}>
      <TimerStepSolve scramble={scramble} isZh={language === 'zh'} onDismissChange={registerCompare} onBlockingChange={setCompareBlocking} />
    </Suspense>}
  </div>;
}
