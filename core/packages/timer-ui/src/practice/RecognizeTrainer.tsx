/// <reference path="./styles.d.ts" />
'use client';
import { usePracticeActive, useTrainingHost } from './PracticeHost';

// Ported from packages/client-vite/src/pages/TrainingPage.tsx
//
// 集合之间的差异(题库 / 题图 / 答题输入 / 摊牌文案)全在 lib/recognize-sets,这里只跑流程。
import { ClientLoadStatus } from './PracticeHost';
import { useEffect, useCallback, useMemo, useState, useRef, type ReactNode } from 'react';

import OnScreenKeyboard from './OnScreenKeyboard';
import Link from './PracticeHost';
import { PageBackLink, Sq1ToolNav } from './PracticeHost';

import { sessionStoreFor, useSessionHydrated } from './session-store';
import { isHelpKey, shuffle } from './pll-helpers';
import { RecognitionReview } from './RecognitionReview';
import { recognizeSetFor } from './recognize-sets';
import type { PllCaseInstance } from './scramble-generator';
import { RecognitionScope } from './RecognitionScope';
import { RecognitionFigure } from './RecognitionFigure';
import { tr } from './messages';
import styles from './RecognizeTrainer.module.css';
import { ArrowLeft, Pause, Play } from 'lucide-react';
import { RECOGNITION_TRAINING_SETS } from '@cuberoot/shared/timer/training-set-metadata';
import { PracticeProgress } from './PracticeProgress';
import { RoomEntry } from './RoomCodeInput';
import { useRecognitionRoom } from './useRecognitionRoom';
import './trainer.css';

type BilingualText = { zh: string; en: string };

function OllFollowUp({ instance, returnFocus }: {
  instance: PllCaseInstance; returnFocus: () => void;
}) {
  const { name: answer, dTurn: turn } = instance;
  if (/^OLL [1-9]\d?$/.test(answer)) {
    const query = new URLSearchParams({ oll: answer.slice(4) });
    if (['U', 'U2', "U'"].includes(turn)) query.set('auf', turn);
    return <Link className="btn-secondary" href={`/cubing-lab/echo?${query}`}
      target="_blank" rel="noopener noreferrer" onClick={returnFocus}>
      {tr({ zh: '用公式消音练这条', en: 'Practice in Algorithm Echo' })}
    </Link>;
  }
  return null;
}

function TrainerShell({
  title,
  intro,
  showSq1Tools,
  backHref,
  children,
}: {
  title?: BilingualText;
  intro?: BilingualText;
  showSq1Tools?: boolean;
  backHref: string;
  children: ReactNode;
}) {
  const host = useTrainingHost();
  if (host) return <div className={`trainer-root trainer-root--fixed ${styles.host}`}>{children}</div>;
  if (!title) return <>{children}</>;
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className="page-back-row"><PageBackLink fallback={backHref} /></div>
        <h1 className={styles.title}>{tr(title)}</h1>
        {intro && <p className={styles.intro}>{tr(intro)}</p>}
      </header>
      {showSq1Tools && (
        <div className={styles.navRow}>
          <Sq1ToolNav contained />
        </div>
      )}
      <div className={styles.body}>{children}</div>
    </main>
  );
}

function RecognitionSession({
  algSetId,
  guideHref,
  pageTitle,
  pageIntro,
  showSq1Tools = false,
  backHref = '/alg/3x3',
  completionHref = '/',
}: {
  algSetId: string;
  guideHref?: string;
  backHref?: string;
  completionHref?: string;
  pageTitle?: BilingualText;
  pageIntro?: BilingualText;
  showSq1Tools?: boolean;
}) {
  const host = useTrainingHost();
  const recog = recognizeSetFor(algSetId);
  const solo = sessionStoreFor(recog.id);
  const hydrated = useSessionHydrated(solo);
  // PLL 和 OLL 随包提供，其余题库按需加载。
  const [dataReady, setDataReady] = useState(!recog.load);
  const [dataError, setDataError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const active = usePracticeActive();
  useEffect(() => {
    if (!recog.load) { setDataReady(true); return; }
    let cancelled = false;
    setDataReady(false);
    setDataError(false);
    recog.load()
      .then(() => { if (!cancelled) setDataReady(true); })
      .catch(() => { if (!cancelled) setDataError(true); });
    return () => { cancelled = true; };
  }, [recog, reloadKey]);

  const { room, waiting, busy, error, leave, load, pausePlay, resumePlay } = useRecognitionRoom(recog, solo, active);
  const useStore = room?.store ?? solo;
  const gameState = useStore((s) => s.gameState);
  const trainMode = useStore((s) => s.trainMode);
  const queue = useStore((s) => s.queue);
  const results = useStore((s) => s.results);
  const mistake = useStore((s) => s.mistake);
  const setInitial = solo((s) => s.setInitial);
  const submitAnswer = useStore((s) => s.submitAnswer);
  const giveUpOnCase = useStore((s) => s.giveUpOnCase);
  const restartEvaluation = useStore((s) => s.restartEvaluation);
  const startPersonalized = useStore((s) => s.startPersonalized);
  const currentCaseFn = useStore((s) => s.currentCase);
  const selectedKeys = useStore((s) => s.selectedKeys);
  const setSelectedKeys = useStore((s) => s.setSelectedKeys);
  const [scopeOpen, setScopeOpen] = useState(false);
  const openScope = () => {
    pausePlay();
    setScopeOpen(true);
  };

  // 半截的前缀(`G_` / `1_`)。判定读 ref 不读 state:两次击键落在同一帧时,state 还没更新,
  // 后一次会拿到旧的 null 而把前一次白敲。state 只用来显示。
  const pendingRef = useRef<string | null>(null);
  const [pendingKey, setPendingKeyState] = useState<string | null>(null);
  const setPendingKey = useCallback((v: string | null) => {
    pendingRef.current = v;
    setPendingKeyState(v);
  }, []);

  const currentCase = currentCaseFn();
  // Shuffle once per question. The same queue entry stays active through correction.
  const buttons = useMemo(() => {
    if (!currentCase) return [];
    const choices = recog.buttons(currentCase);
    return recog.compactChoices ? shuffle([...choices]) : choices;
  }, [currentCase, recog]);
  const totalCases = queue.length + results.length - (mistake === '' ? 0 : 1);
  const completed = results.length;
  const review = recog.compareCases && mistake ? currentCase : null;
  const image = currentCase && !review ? recog.image(currentCase, mistake !== '') : null;
  const imageAlt = currentCase && mistake
    ? recog.label(currentCase.name)
    : recog.id === 'sq1-shape'
      ? tr({ zh: '待命名的 SQ1 单层形状', en: 'Square-1 layer shape to identify' })
      : tr({ zh: '待识别的魔方题图', en: 'Puzzle case to identify' });
  const recognitionGuideHref = guideHref
    ?? (algSetId === 'sq1-shape' ? '/sq1/cs/name'
      : algSetId === 'pll' || algSetId === 'oll' ? `/recognize/${algSetId}/guide` : null);

  useEffect(() => {
    if (!hydrated || !dataReady) return;
    setInitial();
  }, [setInitial, hydrated, dataReady]);

  // 换题、或换集合(换 store)时,半截的前缀不能跟着走过去。
  useEffect(() => {
    setPendingKey(null);
  }, [setPendingKey, currentCase?.name, currentCase?.rotation, recog.id]);

  const hint = useRef<HTMLDivElement>(null);
  const handleKeyPress = useCallback(
    (e: KeyboardEvent) => {
      if (waiting || scopeOpen || host?.inputBlocked || e.defaultPrevented || e.isComposing) return;
      if (e.altKey || e.ctrlKey || e.metaKey || (e.shiftKey && !/^\S$/.test(e.key))) return;
      if (typeof document !== 'undefined' && (document.querySelector('.modal.show') || document.querySelector('.noteInput:focus'))) {
        return;
      }
      const pending = pendingRef.current;
      if (e.target instanceof Element && e.target.closest('button, a, input, textarea, select, [contenteditable="true"], [role="button"]')) {
        // 有未提交的实体键盘输入时，回车确认编号，避免再次点击上一个屏幕按键。
        if (!e.target.closest('.on-screen-keyboard') || (!pending && (e.key === ' ' || e.key === 'Enter'))) return;
      }

      const phase = useStore.getState().gameState;
      if (phase !== 'playing') {
        if (phase === 'paused' && e.key === ' ') {
          setPendingKey(null);
          resumePlay();
          e.preventDefault();
        }
        return;
      }

      if (e.key === 'Escape') {
        setPendingKey(null);
        pausePlay();
        e.preventDefault();
        return;
      }
      if (pending && e.key === 'Backspace') {
        setPendingKey(null);
        e.preventDefault();
        return;
      }
      if (isHelpKey(e.key)) {
        setPendingKey(null);
        giveUpOnCase();
        e.preventDefault();
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        return;
      }

      const step = recog.step(pending, e.key);
      // 两位编号会直接交卷。后续按回车也不能再激活旧的屏幕按键。
      if (step.kind !== 'ignore' && e.target instanceof Element && e.target.closest('.on-screen-keyboard')) {
        hint.current?.focus({ preventScroll: true });
      }
      if (step.kind === 'answer') {
        submitAnswer(step.answer);
        setPendingKey(null);
        e.preventDefault();
        return;
      }
      if (step.kind === 'pending') {
        setPendingKey(step.pending);
        e.preventDefault();
        return;
      }
      if (pending && (e.key.length === 1 || e.key === 'Enter')) e.preventDefault();
    },
    [setPendingKey, pausePlay, resumePlay, submitAnswer, giveUpOnCase, recog, scopeOpen, host?.inputBlocked, useStore, waiting]
  );

  useEffect(() => {
    if (!active) return;
    document.addEventListener('keydown', handleKeyPress);
    return () => document.removeEventListener('keydown', handleKeyPress);
  }, [active, handleKeyPress]);

  const answerLabel = currentCase && mistake ? (recog.answerLabel ?? recog.label)(currentCase.name) : '';
  const getHint = (): string => {
    if (gameState === 'playing' && pendingKey) {
      return `${pendingKey}_ ...`;
    }
    if (gameState === 'playing' && mistake && currentCase) {
      return tr({
        zh: `选 ${answerLabel} 继续`,
        en: `Select ${answerLabel} to continue`,
      });
    }
    if (gameState === 'playing' && !mistake) {
      return tr(recog.prompt);
    }
    return '';
  };

  if (!hydrated || (!dataReady && !dataError)) {
    return (
      <TrainerShell backHref={backHref} title={pageTitle} intro={pageIntro} showSq1Tools={showSq1Tools}>
        <ClientLoadStatus label={{ zh: '正在加载训练题库…', en: 'Loading training cases…' }} />
      </TrainerShell>
    );
  }

  if (dataError) {
    return (
      <TrainerShell backHref={backHref} title={pageTitle} intro={pageIntro} showSq1Tools={showSq1Tools}>
        <div className={`${styles.trainer} ${styles.status}`} role="alert">
          <p>{tr({ zh: '训练题库加载失败，请重试。', en: 'Training cases could not be loaded. Try again.' })}</p>
          <button className="btn-secondary" type="button" onClick={() => setReloadKey((key) => key + 1)}>
            {tr({ zh: '重新加载', en: 'Reload' })}
          </button>
        </div>
      </TrainerShell>
    );
  }

  if (scopeOpen) {
    return (
      <TrainerShell backHref={backHref} title={pageTitle} intro={pageIntro} showSq1Tools={showSq1Tools}>
        <RecognitionScope recog={recog} selectedKeys={selectedKeys} onCancel={() => setScopeOpen(false)}
          onApply={keys => {
            if (setSelectedKeys(keys)) {
              setPendingKey(null);
              setScopeOpen(false);
            }
          }} />
      </TrainerShell>
    );
  }

  const roomControls = (
    <>
      <div className="trainer-opts-row trainer-room-row">
        {room ? (
          <>
            <span className="trainer-room-badge-code">{tr({ zh: '房间', en: 'Room' })} {room.code}</span>
            <button type="button" className="trainer-opts-btn is-ghost" onClick={leave}>
              {tr({ zh: '离开', en: 'Leave' })}
            </button>
            {error && !room.done && <button type="button" className="trainer-opts-btn" disabled={busy} onClick={() => void load('more')}>
              {tr({ zh: '重试', en: 'Retry' })}
            </button>}
          </>
        ) : <RoomEntry busy={busy} onCreate={() => void load('enter')} onJoin={code => void load('enter', code)} />}
      </div>
      {error && <div className="trainer-room-err" role="alert">{error}</div>}
    </>
  );

  if (gameState === 'evaluationDone' && (!room || room.done)) {
    const mistakeCount = results.filter((r) => r.mistake !== '').length;
    const correctCount = results.filter((r) => r.mistake === '').length;
    return (
      <TrainerShell backHref={backHref} title={pageTitle} intro={pageIntro} showSq1Tools={showSq1Tools}>
      <div className={`${styles.done} training-page`}>
        <h2>{tr({ zh: '训练完成', en: 'Training complete' })}</h2>
        <p className={styles.score}>
          {tr({ zh: '正确', en: 'Correct' })}{' '}
          <strong className={styles.correct}>{correctCount}</strong> /{' '}
          {tr({ zh: '总计', en: 'Total' })} <strong>{results.length}</strong>
        </p>
        {mistakeCount > 0 && (
          <p className={styles.mistakes}>
            {tr({
              zh: `错误 ${mistakeCount} 次`,
              en: `${mistakeCount} mistake${mistakeCount > 1 ? 's' : ''}`,
            })}
          </p>
        )}
        {roomControls}
        <div className={styles.doneActions}>
          {room ? (
            <button className="btn-primary" type="button" disabled={busy} onClick={() => void load('next')}>
              {tr({ zh: '继续下一轮', en: 'Next round' })}
            </button>
          ) : (
            <>
              <button className="btn-secondary" type="button" disabled={busy} onClick={openScope}>
                {tr({ zh: '训练范围', en: 'Training scope' })}
              </button>
              <button className="btn-primary" type="button" disabled={busy} onClick={startPersonalized}>
                {tr({ zh: '个性化训练（弱项加强）', en: 'Focus on weak cases' })}
              </button>
              <button className="btn-secondary" type="button" disabled={busy} onClick={restartEvaluation}>
                {tr({ zh: '重新评估', en: 'Restart evaluation' })}
              </button>
            </>
          )}
          <Link className="btn-secondary" href={completionHref}>
            <ArrowLeft size={18} aria-hidden /> <span className="sr-only">{host ? tr({ zh: '返回计时器', en: 'Back to timer' }) : tr({ zh: '返回首页', en: 'Home' })}</span>
          </Link>
        </div>
      </div>
      </TrainerShell>
    );
  }

  const playing = gameState === 'playing';
  const caseName = currentCase && mistake ? recog.label(currentCase.name) : '';
  const solution = currentCase && mistake ? recog.solution(currentCase.name, currentCase) : '';
  const correction = currentCase && mistake ? (recog.answerFor?.(currentCase.name) ?? currentCase.name) : undefined;

  return (
    <TrainerShell backHref={backHref} title={pageTitle} intro={pageIntro} showSq1Tools={showSq1Tools}>
      <div className={`${styles.trainer} training-page`} data-set={recog.id}>
        <PracticeProgress completed={room ? room.claimed - queue.length + (mistake ? 1 : 0) : completed} total={room?.total ?? totalCases}>
          <div className={styles.guideRow}>
            {!room && <button type="button" disabled={busy} onClick={openScope}>
              {tr({ zh: '训练范围', en: 'Training scope' })}
            </button>}
            {recognitionGuideHref && (
              <Link href={recognitionGuideHref} prefetch={false}>
                {tr({ zh: '识别指南', en: 'Recognition guide' })}
              </Link>
            )}
          </div>
        </PracticeProgress>

        {!playing ? (
          <div className={styles.start}>
            {!pageTitle && <h2>{tr(RECOGNITION_TRAINING_SETS[recog.id])}</h2>}
            {roomControls}
            <button className={`btn-primary ${styles.primaryAction}`} type="button" disabled={waiting || !queue.length} onClick={resumePlay}
              aria-keyshortcuts="Space">
              <Play size={17} fill="currentColor" aria-hidden />
              {results.length === 0 ? tr({ zh: '开始', en: 'Start' }) : tr({ zh: '继续', en: 'Resume' })}
              <kbd className={styles.shortcut}>{tr({ zh: '空格', en: 'Space' })}</kbd>
            </button>
          </div>
        ) : (
          <div className={styles.play} data-many={buttons.length > 28 || undefined} data-compare={recog.compareCases || undefined}>
            <div className={styles.question} data-correction={!!mistake || undefined}>
              {review ? (
                <RecognitionReview recog={recog} instance={review} guess={mistake} />
              ) : image && (
                <div className={styles.image}>
                  <RecognitionFigure image={image} alt={imageAlt} />
                </div>
              )}
              <div className={styles.hint} ref={hint} tabIndex={-1} role="status" aria-live="polite">
                {getHint()}
              </div>
              {mistake && currentCase && (
                <div className={styles.answer}>
                  {caseName !== answerLabel && <strong>{caseName}</strong>}
                  {solution && <code>{solution}</code>}
                </div>
              )}
            </div>
            <div className={styles.response}>
              {trainMode === 'recognition' && (
                <OnScreenKeyboard
                  buttons={buttons}
                  correction={correction}
                  wrongChoice={review ? mistake : undefined}
                  onAnswer={value => {
                    setPendingKey(null);
                    return submitAnswer(value);
                  }}
                  className={recog.compactChoices || recog.id === 'sq1-shape' ? 'on-screen-keyboard--wide-labels' : undefined}
                />
              )}
              <div className={styles.actions}>
                <button className="btn-secondary" type="button" onClick={pausePlay} aria-keyshortcuts="Escape">
                  <Pause size={15} aria-hidden /> {tr({ zh: '暂停', en: 'Pause' })}<kbd className={styles.shortcut}>Esc</kbd>
                </button>
                {!mistake ? (
                  <button className="btn-secondary" type="button"
                    onClick={() => { setPendingKey(null); giveUpOnCase(); }} aria-keyshortcuts="S ?">
                    {tr({ zh: '放弃', en: 'Give up' })}<kbd className={styles.shortcut}>S / ?</kbd>
                  </button>
                ) : recog.id === 'oll' && currentCase && (
                  <OllFollowUp instance={currentCase}
                    returnFocus={() => hint.current?.focus({ preventScroll: true })} />
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </TrainerShell>
  );
}

// A set switch must not reuse the previous bank's load state, input or scope draft.
export default function RecognizeTrainer(props: Parameters<typeof RecognitionSession>[0]) {
  return <RecognitionSession key={props.algSetId} {...props} />;
}
