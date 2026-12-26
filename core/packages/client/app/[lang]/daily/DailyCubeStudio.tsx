'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryState } from 'nuqs';
import {
  ArrowRight,
  CalendarDays,
  Check,
  Download,
  Flame,
  Lightbulb,
  Play,
  RotateCcw,
  Share2,
  Shuffle,
  Sparkles,
  Square,
  Star,
  Trophy,
  Undo2,
  Volume2,
  VolumeX,
} from '@app-foundation/icons/lucide';
import { isValidIsoDate, toLocalIsoDate } from '@cuberoot/shared/iso-date';
import PageBackLink from '@/components/PageBackLink';
import HeaderToggles from '@/components/HeaderToggles';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { Tooltip } from '@/components/Tooltip';
import { CopySuccessIcon } from '@/components/CopySuccessIcon';
import Link from '@/components/AppLink';
import DailyCube3D, { type DailyCube3DHandle } from '@/components/DailyCube3D';
import { useCopy } from '@/hooks/useCopy';
import { trFor, useLang } from '@/i18n/tr';
import { useEffectiveTheme } from '@/lib/theme';
import {
  analyzeAlignment,
  applyMove,
  applyMoves,
  computeSmartHint,
  editionForDate,
  FACE_COLORS,
  FACES,
  formatElapsed,
  generateExactParScramble,
  getDailyChallenge,
  gradeMoves,
  invertMove,
  isSolved,
  moveFace,
  movePower,
  shiftIsoDate,
  simplifyMoves,
  SOLVED_STATE,
  STAGE_DEFS,
  type FaceChar,
  type MoveId,
  type SmartHintResult,
  type StageId,
} from '@/lib/daily-cube-engine';
import { dailyCubeSound } from '@/lib/daily-cube-sound';
import {
  buildShareText,
  computeDailyStats,
  countDayCleared,
  recordDailyStageSolve,
  recordPracticeSolve,
  renderDailySharePoster,
  useDailyCubeStore,
  type StageCompletion,
} from '@/lib/daily-cube-store';
import './daily.css';

const MODES = ['daily', 'archive', 'practice'] as const;
type StudioMode = (typeof MODES)[number];
const PRACTICE_PARS = [3, 4, 5, 6, 7] as const;

const DEFAULT_SSR_DATE = '2026-12-17';

const MOVE_PAD_FACES: readonly FaceChar[] = ['U', 'D', 'F', 'B', 'R', 'L'];

function formatCountdownToMidnight(now: Date): string {
  const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const diffSec = Math.max(0, Math.floor((nextMidnight.getTime() - now.getTime()) / 1000));
  const h = Math.floor(diffSec / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function DailyCubeStudio() {
  const lang = useLang();
  const tr = trFor(lang);
  const effectiveTheme = useEffectiveTheme();
  const store = useDailyCubeStore();

  const [mode, setMode] = useQueryState('mode', parseAsStringLiteral(MODES).withDefault('daily'));
  const [stageParam, setStageParam] = useQueryState('stage', parseAsInteger.withDefault(1));
  const [dateParam, setDateParam] = useQueryState('date', parseAsString);

  // Hydrate device local calendar date safely after mount (never in useState initializer).
  const [todayIso, setTodayIso] = useState<string>(DEFAULT_SSR_DATE);
  const [countdown, setCountdown] = useState<string>('');
  const [soundOn, setSoundOn] = useState<boolean>(true);

  useEffect(() => {
    const syncClock = () => {
      const now = new Date();
      setTodayIso(toLocalIsoDate(now));
      setCountdown(formatCountdownToMidnight(now));
    };
    syncClock();
    setSoundOn(dailyCubeSound.isEnabled());
    const id = window.setInterval(syncClock, 1000);
    return () => window.clearInterval(id);
  }, []);

  const activeDateIso = useMemo(() => {
    if (dateParam && isValidIsoDate(dateParam) && dateParam <= todayIso) return dateParam;
    return todayIso;
  }, [dateParam, todayIso]);

  const activeStageId: StageId = stageParam === 2 ? 2 : stageParam === 3 ? 3 : 1;

  // Practice puzzle state
  const [practicePar, setPracticePar] = useState<number>(4);
  const [practiceSeedIndex, setPracticeSeedIndex] = useState<number>(1);
  const practicePuzzle = useMemo(() => {
    return generateExactParScramble(`cuberoot-practice:${todayIso}:p${practicePar}:n${practiceSeedIndex}`, practicePar);
  }, [todayIso, practicePar, practiceSeedIndex]);

  const challenge = useMemo(() => getDailyChallenge(activeDateIso), [activeDateIso]);
  const currentDailyStage = challenge.stages[activeStageId - 1];
  const dayRecord = store.days[activeDateIso];
  const savedDailyStage = dayRecord?.stages[activeStageId];

  // Active puzzle specification (shared between daily mode and practice mode)
  const activePuzzle = useMemo(() => {
    if (mode === 'practice') {
      return {
        key: `practice:${todayIso}:${practicePar}:${practiceSeedIndex}`,
        par: practicePar,
        scramble: practicePuzzle.scramble,
        parSolution: practicePuzzle.parSolution,
        initialState: practicePuzzle.initialState,
      };
    }
    return {
      key: `daily:${activeDateIso}:${activeStageId}`,
      par: currentDailyStage.par,
      scramble: currentDailyStage.scramble,
      parSolution: currentDailyStage.parSolution,
      initialState: currentDailyStage.initialState,
    };
  }, [mode, todayIso, practicePar, practiceSeedIndex, practicePuzzle, activeDateIso, activeStageId, currentDailyStage]);

  // Live play state
  const cubeRef = useRef<DailyCube3DHandle>(null);
  const [cubeState, setCubeState] = useState<string>(activePuzzle.initialState);
  const [moveHistory, setMoveHistory] = useState<MoveId[]>([]);
  const [hintsUsed, setHintsUsed] = useState<number>(0);
  const [activeHint, setActiveHint] = useState<SmartHintResult | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [sessionResult, setSessionResult] = useState<StageCompletion | null>(null);
  const [reviewingSaved, setReviewingSaved] = useState<boolean>(false);
  const manualRetryKeyRef = useRef<string | null>(null);

  // Replay theater state
  const [replay, setReplay] = useState<{
    kind: 'par' | 'mine';
    moves: MoveId[];
    stepIndex: number;
  } | null>(null);
  const replayTokenRef = useRef(0);

  const { copied, copy } = useCopy({ scope: `${activeDateIso}:${activeStageId}` });
  const [posterNotice, setPosterNotice] = useState<boolean>(false);

  // Reset board whenever active puzzle changes (stage switch, date jump, practice reroll).
  useEffect(() => {
    replayTokenRef.current++;
    setReplay(null);
    setActiveHint(null);
    setHintsUsed(0);
    setStartedAt(null);
    manualRetryKeyRef.current = null;

    if (mode === 'daily' && savedDailyStage) {
      setCubeState(SOLVED_STATE);
      setMoveHistory(savedDailyStage.moves);
      setElapsedMs(savedDailyStage.elapsedMs);
      setSessionResult(savedDailyStage);
      setReviewingSaved(true);
    } else {
      setCubeState(activePuzzle.initialState);
      setMoveHistory([]);
      setElapsedMs(0);
      setSessionResult(null);
      setReviewingSaved(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only on puzzle key transition
  }, [activePuzzle.key]);

  // Hydrate saved daily completion if client storage loads after initial mount.
  useEffect(() => {
    if (
      mode === 'daily' &&
      savedDailyStage &&
      sessionResult === null &&
      moveHistory.length === 0 &&
      manualRetryKeyRef.current !== activePuzzle.key
    ) {
      setCubeState(SOLVED_STATE);
      setMoveHistory(savedDailyStage.moves);
      setElapsedMs(savedDailyStage.elapsedMs);
      setSessionResult(savedDailyStage);
      setReviewingSaved(true);
    }
  }, [mode, savedDailyStage, sessionResult, moveHistory.length, activePuzzle.key]);

  // Live solve timer while playing
  useEffect(() => {
    if (startedAt === null || sessionResult !== null) return;
    const id = window.setInterval(() => {
      setElapsedMs(Date.now() - startedAt);
    }, 250);
    return () => window.clearInterval(id);
  }, [startedAt, sessionResult]);

  const effectiveMoves = useMemo(() => simplifyMoves(moveHistory), [moveHistory]);
  const alignment = useMemo(() => analyzeAlignment(cubeState), [cubeState]);
  const solved = sessionResult !== null || isSolved(cubeState);

  const stopReplay = useCallback(() => {
    replayTokenRef.current++;
    setReplay(null);
  }, []);

  const executeMove = useCallback((move: MoveId) => {
    if (replay) return;
    if (sessionResult) return;

    const prevState = cubeState;
    const prevFaces = analyzeAlignment(prevState).solvedFaces;
    const nextState = applyMove(prevState, move);
    const nextFaces = analyzeAlignment(nextState).solvedFaces;
    const now = Date.now();
    const startTs = startedAt ?? now;
    if (startedAt === null) setStartedAt(now);

    const nextHistory = [...moveHistory, move];
    const simplified = simplifyMoves(nextHistory);

    setActiveHint(null);
    setMoveHistory(nextHistory);
    setCubeState(nextState);

    dailyCubeSound.playTurn(moveFace(move), movePower(move) === 2);
    void cubeRef.current?.animateMove(move, nextState);

    if (isSolved(nextState)) {
      const finalMs = Math.max(500, now - startTs);
      setElapsedMs(finalMs);
      const countMoves = simplified.length > 0 ? simplified : nextHistory;
      const medal = gradeMoves(countMoves.length, activePuzzle.par);
      const result: StageCompletion = {
        moves: countMoves,
        moveCount: countMoves.length,
        par: activePuzzle.par,
        medal,
        elapsedMs: finalMs,
        hintsUsed,
        completedAt: now,
      };
      setSessionResult(result);
      setReviewingSaved(false);

      if (mode === 'daily') {
        recordDailyStageSolve(activeDateIso, activeStageId, activePuzzle.par, countMoves, finalMs, hintsUsed);
      } else if (mode === 'practice') {
        recordPracticeSolve(medal === 'optimal');
      }

      window.setTimeout(() => {
        dailyCubeSound.playVictory(medal === 'optimal');
        cubeRef.current?.triggerVictory();
      }, 170);
    } else if (nextFaces > prevFaces) {
      dailyCubeSound.playFaceChime(nextFaces);
    }
  }, [
    replay,
    sessionResult,
    cubeState,
    startedAt,
    moveHistory,
    activePuzzle.par,
    hintsUsed,
    mode,
    activeDateIso,
    activeStageId,
  ]);

  const handleUndo = useCallback(() => {
    if (replay || sessionResult || moveHistory.length === 0) return;
    const last = moveHistory[moveHistory.length - 1];
    const inv = invertMove(last);
    const nextHistory = moveHistory.slice(0, -1);
    const nextState = applyMoves(activePuzzle.initialState, nextHistory);
    setActiveHint(null);
    setMoveHistory(nextHistory);
    setCubeState(nextState);
    dailyCubeSound.playUndo();
    void cubeRef.current?.animateMove(inv, nextState, 130);
  }, [replay, sessionResult, moveHistory, activePuzzle.initialState]);

  const handleReset = useCallback(() => {
    stopReplay();
    manualRetryKeyRef.current = activePuzzle.key;
    setActiveHint(null);
    setMoveHistory([]);
    setCubeState(activePuzzle.initialState);
    setStartedAt(null);
    setElapsedMs(0);
    setSessionResult(null);
    setReviewingSaved(false);
    dailyCubeSound.playUndo();
  }, [stopReplay, activePuzzle.key, activePuzzle.initialState]);

  const handleRequestHint = useCallback(() => {
    if (replay || sessionResult) return;
    const hint = computeSmartHint(cubeState, effectiveMoves, activePuzzle.parSolution);
    if (!hint) return;
    setActiveHint(hint);
    setHintsUsed(n => n + 1);
  }, [replay, sessionResult, cubeState, effectiveMoves, activePuzzle.parSolution]);

  const handleApplyHint = useCallback(() => {
    if (!activeHint) return;
    executeMove(activeHint.move);
  }, [activeHint, executeMove]);

  const startReplay = useCallback((kind: 'par' | 'mine') => {
    const seq = kind === 'par'
      ? activePuzzle.parSolution
      : (sessionResult?.moves ?? effectiveMoves);
    if (seq.length === 0) return;

    const token = ++replayTokenRef.current;
    setActiveHint(null);
    setCubeState(activePuzzle.initialState);
    setReplay({ kind, moves: seq, stepIndex: -1 });

    const run = async () => {
      await new Promise(r => window.setTimeout(r, 340));
      let cur = activePuzzle.initialState;
      for (let i = 0; i < seq.length; i++) {
        if (replayTokenRef.current !== token) return;
        const m = seq[i];
        cur = applyMove(cur, m);
        setReplay({ kind, moves: seq, stepIndex: i });
        setCubeState(cur);
        dailyCubeSound.playTurn(moveFace(m), movePower(m) === 2);
        await cubeRef.current?.animateMove(m, cur, 340);
        if (replayTokenRef.current !== token) return;
        await new Promise(r => window.setTimeout(r, 220));
      }
      if (replayTokenRef.current === token) {
        setReplay(null);
      }
    };
    void run();
  }, [activePuzzle.initialState, activePuzzle.parSolution, sessionResult, effectiveMoves]);

  // Keyboard shortcuts (U D F B R L + Shift for prime, Z undo, H hint, Escape stop replay)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (mode === 'archive') return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      const key = event.key.toUpperCase();
      if (key === 'ESCAPE' && replay) {
        event.preventDefault();
        stopReplay();
        return;
      }
      if (key === 'Z' || key === 'BACKSPACE') {
        event.preventDefault();
        handleUndo();
        return;
      }
      if (key === 'H') {
        event.preventDefault();
        handleRequestHint();
        return;
      }
      if (['U', 'D', 'F', 'B', 'R', 'L'].includes(key)) {
        event.preventDefault();
        const move = (event.shiftKey ? `${key}'` : key) as MoveId;
        executeMove(move);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, replay, stopReplay, handleUndo, handleRequestHint, executeMove]);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    dailyCubeSound.setEnabled(next);
  };

  const stats = useMemo(() => computeDailyStats(store, todayIso), [store, todayIso]);
  const dayUnit = (count: number) => tr({ zh: '天', en: count === 1 ? 'day' : 'days' });

  const handleCopyShare = () => {
    const text = buildShareText(challenge, dayRecord, stats.currentStreak, lang === 'zh');
    void copy(text);
  };

  const handleDownloadPoster = () => {
    const dataUrl = renderDailySharePoster(
      challenge,
      dayRecord,
      stats.currentStreak,
      lang === 'zh',
      effectiveTheme === 'dark',
    );
    if (!dataUrl) return;
    const anchor = document.createElement('a');
    anchor.href = dataUrl;
    anchor.download = `cuberoot-daily-${challenge.dateIso}.png`;
    anchor.click();
    setPosterNotice(true);
    window.setTimeout(() => setPosterNotice(false), 1800);
  };

  // Next uncompleted stage CTA helper
  const nextUnfinishedStage = useMemo(() => {
    if (mode !== 'daily') return null;
    for (const def of STAGE_DEFS) {
      if (def.id !== activeStageId && !dayRecord?.stages[def.id]) return def;
    }
    return null;
  }, [mode, activeStageId, dayRecord]);

  // 28-day visual archive list (oldest -> today)
  const archiveDates = useMemo(() => {
    const list: string[] = [];
    for (let offset = 27; offset >= 0; offset--) {
      list.push(shiftIsoDate(todayIso, -offset));
    }
    return list;
  }, [todayIso]);

  const displayedMoves = replay ? replay.moves : (sessionResult ? sessionResult.moves : effectiveMoves);
  const moveCounterValue = sessionResult ? sessionResult.moveCount : effectiveMoves.length;
  const parProgressRatio = Math.min(1, moveCounterValue / Math.max(1, activePuzzle.par));

  return (
    <main className="daily-page">
      <header className="daily-header">
        <div className="daily-header-left">
          <PageBackLink />
          <div className="daily-brand">
            <h1>{tr({ zh: '每日一魔', en: 'Daily Cube' })}</h1>
            <span className="daily-edition-badge">#{challenge.edition}</span>
            <span className="daily-date-label">{activeDateIso}</span>
          </div>
        </div>

        <LiquidGlassChips<StudioMode>
          className="daily-mode-tabs"
          ariaLabel={tr({ zh: '挑战模式', en: 'Challenge mode' })}
          value={mode}
          onChange={next => {
            stopReplay();
            void setMode(next);
          }}
          items={[
            { value: 'daily', label: tr({ zh: '每日挑战', en: 'Daily' }) },
            { value: 'archive', label: tr({ zh: '往期日历', en: 'Archive' }) },
            { value: 'practice', label: tr({ zh: '自由练习', en: 'Practice' }) },
          ]}
        />

        <div className="daily-header-right">
          <div
            className={`daily-streak-pill${stats.currentStreak > 0 ? ' is-active' : ''}`}
            aria-label={tr({ zh: `当前连胜 ${stats.currentStreak} 天`, en: `Current streak ${stats.currentStreak} ${dayUnit(stats.currentStreak)}` })}
          >
            <Flame size={15} aria-hidden="true" />
            <span>{stats.currentStreak}</span>
          </div>

          <Tooltip content={soundOn ? tr({ zh: '关闭音效', en: 'Mute sound' }) : tr({ zh: '开启音效', en: 'Enable sound' })}>
            {tip => (
              <button
                {...tip}
                type="button"
                className="daily-icon-btn"
                onClick={toggleSound}
                aria-label={soundOn ? tr({ zh: '关闭音效', en: 'Mute sound' }) : tr({ zh: '开启音效', en: 'Enable sound' })}
              >
                {soundOn ? <Volume2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}
              </button>
            )}
          </Tooltip>

          <HeaderToggles />
        </div>
      </header>

      {mode === 'archive' ? (
        <section className="daily-archive" aria-label={tr({ zh: '往期日历与连胜统计', en: 'Archive calendar and streak stats' })}>
          <div className="daily-stats-row">
            <div className="daily-stat-card" data-site-surface="panel">
              <span className="daily-stat-label">{tr({ zh: '当前连胜', en: 'Current streak' })}</span>
              <strong className="daily-stat-value">
                <Flame size={20} className="daily-stat-flame" aria-hidden="true" />
                {stats.currentStreak}
              </strong>
              <span className="daily-stat-sub">{dayUnit(stats.currentStreak)}</span>
            </div>
            <div className="daily-stat-card" data-site-surface="panel">
              <span className="daily-stat-label">{tr({ zh: '最长连胜', en: 'Best streak' })}</span>
              <strong className="daily-stat-value">{stats.bestStreak}</strong>
              <span className="daily-stat-sub">{dayUnit(stats.bestStreak)}</span>
            </div>
            <div className="daily-stat-card" data-site-surface="panel">
              <span className="daily-stat-label">{tr({ zh: '完美达杆', en: 'Optimal clears' })}</span>
              <strong className="daily-stat-value">
                <Star size={19} className="daily-stat-star" aria-hidden="true" />
                {stats.totalOptimalClears}
              </strong>
              <span className="daily-stat-sub">{tr({ zh: '关', en: stats.totalOptimalClears === 1 ? 'stage' : 'stages' })}</span>
            </div>
            <div className="daily-stat-card" data-site-surface="panel">
              <span className="daily-stat-label">{tr({ zh: '累计通关', en: 'Total cleared' })}</span>
              <strong className="daily-stat-value">{stats.totalStagesCleared}</strong>
              <span className="daily-stat-sub">{tr({ zh: `自由练习 ${store.practiceSolved}`, en: `Practice ${store.practiceSolved}` })}</span>
            </div>
          </div>

          <div className="daily-archive-panel" data-site-surface="panel">
            <div className="daily-archive-head">
              <div>
                <h2>{tr({ zh: '近 28 天挑战记录', en: 'Last 28 days' })}</h2>
                <p>{tr({ zh: '点按任意日期即可补打或重温当天的三关魔方。', en: 'Select any day to catch up or replay its three stages.' })}</p>
              </div>
              <div className="daily-archive-legend">
                <span className="daily-legend-item"><i className="daily-pip is-optimal" />{tr({ zh: '完美达杆', en: 'Optimal' })}</span>
                <span className="daily-legend-item"><i className="daily-pip is-cleared" />{tr({ zh: '已通关', en: 'Cleared' })}</span>
                <span className="daily-legend-item"><i className="daily-pip" />{tr({ zh: '未完成', en: 'Pending' })}</span>
              </div>
            </div>

            <div className="daily-calendar-grid">
              {archiveDates.map(iso => {
                const rec = store.days[iso];
                const cleared = countDayCleared(rec);
                const isToday = iso === todayIso;
                const isSelected = iso === activeDateIso;
                return (
                  <button
                    key={iso}
                    type="button"
                    className={`daily-cal-day${isToday ? ' is-today' : ''}${isSelected ? ' is-selected' : ''}${cleared === 3 ? ' is-complete' : ''}`}
                    onClick={() => {
                      void setDateParam(iso === todayIso ? null : iso);
                      void setStageParam(1);
                      void setMode('daily');
                    }}
                  >
                    <span className="daily-cal-edition">#{editionForDate(iso)}</span>
                    <span className="daily-cal-date">{iso.slice(5)}</span>
                    <span className="daily-cal-pips" aria-hidden="true">
                      {([1, 2, 3] as const).map(id => {
                        const done = rec?.stages[id];
                        const cls = done
                          ? done.medal === 'optimal' ? 'daily-pip is-optimal' : 'daily-pip is-cleared'
                          : 'daily-pip';
                        return <i key={id} className={cls} />;
                      })}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      ) : (
        <>
          {/* Stage bar (Daily mode) or Par selector (Practice mode) */}
          {mode === 'daily' ? (
            <section className="daily-stage-bar" aria-label={tr({ zh: '今日三关', en: 'Daily stages' })}>
              {activeDateIso !== todayIso && (
                <div className="daily-archive-banner">
                  <CalendarDays size={15} aria-hidden="true" />
                  <span>{tr({ zh: `正在回顾 ${activeDateIso} (#${challenge.edition})`, en: `Playing archive ${activeDateIso} (#${challenge.edition})` })}</span>
                  <button
                    type="button"
                    className="daily-text-btn"
                    onClick={() => {
                      void setDateParam(null);
                      void setStageParam(1);
                    }}
                  >
                    {tr({ zh: '回到今日', en: 'Back to today' })}
                  </button>
                </div>
              )}

              <div className="daily-stage-cards">
                {challenge.stages.map(stage => {
                  const done = dayRecord?.stages[stage.id];
                  const selected = stage.id === activeStageId;
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      className={`daily-stage-card${selected ? ' is-active' : ''}${done ? ' is-done' : ''}`}
                      data-site-surface="panel"
                      aria-pressed={selected}
                      onClick={() => void setStageParam(stage.id)}
                    >
                      <div className="daily-stage-card-top">
                        <span className="daily-stage-index">0{stage.id}</span>
                        <span className="daily-stage-name">{tr(stage.label)}</span>
                        <span className="daily-stage-par">
                          {tr({ zh: `${stage.par} 步杆`, en: `Par ${stage.par}` })}
                        </span>
                      </div>
                      <div className="daily-stage-card-bottom">
                        {done ? (
                          <>
                            <span className={`daily-stage-score${done.medal === 'optimal' ? ' is-optimal' : ''}`}>
                              {done.medal === 'optimal' ? <Star size={13} aria-hidden="true" /> : <Check size={13} aria-hidden="true" />}
                              <span>{done.moveCount}/{stage.par}</span>
                            </span>
                            <span className="daily-mini-mosaic" aria-hidden="true">
                              {done.moves.slice(0, 8).map((m, idx) => (
                                <i key={idx} style={{ background: FACE_COLORS[moveFace(m)] }} />
                              ))}
                            </span>
                          </>
                        ) : (
                          <span className="daily-stage-pending">
                            {selected ? tr({ zh: '挑战中', en: 'Active' }) : tr({ zh: '待挑战', en: 'Pending' })}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          ) : (
            <section className="daily-practice-bar" aria-label={tr({ zh: '自由练习设置', en: 'Practice controls' })}>
              <div className="daily-practice-group">
                <span className="daily-practice-label">{tr({ zh: '标准杆步数', en: 'Par depth' })}</span>
                <LiquidGlassChips<number>
                  ariaLabel={tr({ zh: '选择标准杆步数', en: 'Select par depth' })}
                  value={practicePar}
                  onChange={next => {
                    setPracticePar(next);
                    setPracticeSeedIndex(n => n + 1);
                  }}
                  items={PRACTICE_PARS.map(p => ({
                    value: p,
                    label: tr({ zh: `${p} 步`, en: `${p}` }),
                  }))}
                />
              </div>
              <button
                type="button"
                className="btn-secondary daily-new-scramble-btn"
                onClick={() => setPracticeSeedIndex(n => n + 1)}
              >
                <Shuffle size={15} aria-hidden="true" />
                <span>{tr({ zh: '换一个打乱', en: 'New scramble' })}</span>
              </button>
            </section>
          )}

          {/* Main Interactive 3D Stage + Control Studio */}
          <section className="daily-workspace">
            {/* Left: 3D Cube Theater with Resonance Halo */}
            <div className="daily-theater" data-site-surface="panel">
              <div className="daily-theater-hud daily-theater-hud--top">
                <div className="daily-alignment-chip">
                  <span className="daily-alignment-count">
                    {tr({
                      zh: `${alignment.solvedPieces}/${alignment.totalPieces} 块归位`,
                      en: `${alignment.solvedPieces}/${alignment.totalPieces} pieces`,
                    })}
                  </span>
                  <span className="daily-face-dots" aria-hidden="true">
                    {FACES.map(f => (
                      <i
                        key={f}
                        className={`daily-face-dot${alignment.faceSolved[f] ? ' is-solved' : ''}`}
                        style={{ background: FACE_COLORS[f] }}
                      />
                    ))}
                  </span>
                </div>

                <Tooltip content={tr({ zh: '归位视角', en: 'Recenter view' })}>
                  {tip => (
                    <button
                      {...tip}
                      type="button"
                      className="daily-icon-btn"
                      onClick={() => cubeRef.current?.resetView()}
                      aria-label={tr({ zh: '归位视角', en: 'Recenter view' })}
                    >
                      <RotateCcw size={16} aria-hidden="true" />
                    </button>
                  )}
                </Tooltip>
              </div>

              <DailyCube3D
                ref={cubeRef}
                cubeState={cubeState}
                mode="interactive"
                hintFace={activeHint ? moveFace(activeHint.move) : null}
                showHalo
                locked={Boolean(replay || sessionResult)}
                onUserMove={executeMove}
                ariaLabel={tr({ zh: '可交互 3D 三阶魔方', en: 'Interactive 3D 3x3 cube' })}
              />

              {replay ? (
                <div className="daily-replay-banner" role="status">
                  <Sparkles size={15} aria-hidden="true" />
                  <span>
                    {replay.kind === 'par'
                      ? tr({ zh: '演示最优解', en: 'Playing an optimal solution' })
                      : tr({ zh: '回放我的还原步骤', en: 'Replaying your solution' })}
                    {replay.stepIndex >= 0 ? ` ${replay.stepIndex + 1}/${replay.moves.length}  ${replay.moves[replay.stepIndex]}` : ''}
                  </span>
                  <button type="button" className="daily-text-btn" onClick={stopReplay}>
                    <Square size={12} aria-hidden="true" />
                    <span>{tr({ zh: '停止', en: 'Stop' })}</span>
                  </button>
                </div>
              ) : !solved && moveHistory.length === 0 ? (
                <p className="daily-theater-tip">
                  {tr({
                    zh: '直接拖拽魔方面转动层，或拖拽空白处旋转观察',
                    en: 'Drag any face to turn a layer, or drag around to orbit',
                  })}
                </p>
              ) : null}
            </div>

            {/* Right: Telemetry, Move Timeline, Tactile Move Pad / Victory Card */}
            <div className="daily-panel" data-site-surface="panel">
              <div className="daily-kpi-strip">
                <div className="daily-kpi">
                  <span className="daily-kpi-label">{tr({ zh: '步数', en: 'Moves' })}</span>
                  <strong
                    className={`daily-kpi-value${
                      moveCounterValue === 0
                        ? ''
                        : moveCounterValue <= activePuzzle.par
                          ? ' is-par'
                          : ' is-over'
                    }`}
                  >
                    {moveCounterValue}
                    <small>/{activePuzzle.par}</small>
                  </strong>
                </div>
                <div className="daily-kpi">
                  <span className="daily-kpi-label">{tr({ zh: '用时', en: 'Time' })}</span>
                  <strong className="daily-kpi-value">{formatElapsed(elapsedMs)}</strong>
                </div>
                <div className="daily-kpi">
                  <span className="daily-kpi-label">{tr({ zh: '还原度', en: 'Aligned' })}</span>
                  <strong className="daily-kpi-value">{Math.round(alignment.progress * 100)}%</strong>
                </div>
              </div>

              {/* Par progress meter */}
              <div className="daily-par-bar" aria-hidden="true">
                <div
                  className={`daily-par-bar-fill${moveCounterValue > activePuzzle.par ? ' is-over' : ''}`}
                  style={{ width: `${Math.round(parProgressRatio * 100)}%` }}
                />
              </div>

              {/* Live move sequence timeline */}
              <div className="daily-timeline-wrap">
                <div className="daily-timeline-head">
                  <span>
                    {replay?.kind === 'par'
                      ? tr({ zh: '最优解步骤', en: 'Optimal sequence' })
                      : tr({ zh: '还原步骤', en: 'Move sequence' })}
                  </span>
                  {activeDateIso === todayIso && mode === 'daily' && countdown && (
                    <span className="daily-countdown">
                      {tr({ zh: `距明日刷新 ${countdown}`, en: `Next in ${countdown}` })}
                    </span>
                  )}
                </div>

                <div className="daily-timeline">
                  {displayedMoves.length === 0 ? (
                    <span className="daily-timeline-empty">
                      {tr({ zh: '等待第一步转动…', en: 'Make your first turn…' })}
                    </span>
                  ) : (
                    displayedMoves.map((m, idx) => {
                      const face = moveFace(m);
                      const isCurrentReplay = replay && replay.stepIndex === idx;
                      return (
                        <span
                          key={`${idx}-${m}`}
                          className={`daily-move-pill${isCurrentReplay ? ' is-highlight' : ''}`}
                        >
                          <i className="daily-move-swatch" style={{ background: FACE_COLORS[face] }} />
                          <span>{m}</span>
                        </span>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Active hint banner */}
              {activeHint && !sessionResult && (
                <div className="daily-hint-box" role="status">
                  <div className="daily-hint-text">
                    <Lightbulb size={16} aria-hidden="true" />
                    <span>
                      {tr({
                        zh: `建议下一步 ${activeHint.move}（距还原 ${activeHint.remainingMoves} 步）`,
                        en: `Suggested move ${activeHint.move} (${activeHint.remainingMoves} moves left)`,
                      })}
                    </span>
                  </div>
                  <button type="button" className="btn-primary daily-hint-apply" onClick={handleApplyHint}>
                    {tr({ zh: '执行', en: 'Apply' })}
                  </button>
                </div>
              )}

              {/* Active Move Pad OR Solved Victory Theater */}
              {sessionResult ? (
                <div className="daily-victory">
                  <div className="daily-victory-head">
                    <div className={`daily-medal daily-medal--${sessionResult.medal}`}>
                      {sessionResult.medal === 'optimal' ? (
                        <Star size={20} aria-hidden="true" />
                      ) : (
                        <Trophy size={20} aria-hidden="true" />
                      )}
                      <div>
                        <strong>
                          {sessionResult.medal === 'optimal'
                            ? tr({ zh: '完美达杆', en: 'Optimal clear' })
                            : sessionResult.medal === 'great'
                              ? tr({ zh: '表现出色', en: 'Great solve' })
                              : tr({ zh: '还原完成', en: 'Stage cleared' })}
                        </strong>
                        <span>
                          {reviewingSaved
                            ? tr({
                                zh: `最佳成绩 ${sessionResult.moveCount} 步（标准杆 ${sessionResult.par} 步）`,
                                en: `Best ${sessionResult.moveCount} moves (Par ${sessionResult.par})`,
                              })
                            : tr({
                                zh: `共 ${sessionResult.moveCount} 步，标准杆 ${sessionResult.par} 步`,
                                en: `Solved in ${sessionResult.moveCount} moves (Par ${sessionResult.par})`,
                              })}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Optimal solution preview */}
                  <div className="daily-par-reveal">
                    <span className="daily-par-reveal-label">{tr({ zh: '参考最优解', en: 'Optimal solution' })}</span>
                    <code className="daily-par-reveal-alg">{activePuzzle.parSolution.join(' ')}</code>
                  </div>

                  {/* Replay comparison controls */}
                  <div className="daily-replay-actions">
                    <button
                      type="button"
                      className="btn-secondary daily-action-pill"
                      onClick={() => startReplay('par')}
                      disabled={Boolean(replay)}
                    >
                      <Play size={14} aria-hidden="true" />
                      <span>{tr({ zh: '演示最优解', en: 'Watch solution' })}</span>
                    </button>
                    <button
                      type="button"
                      className="btn-secondary daily-action-pill"
                      onClick={() => startReplay('mine')}
                      disabled={Boolean(replay) || sessionResult.moves.length === 0}
                    >
                      <Play size={14} aria-hidden="true" />
                      <span>{tr({ zh: '回放我的解法', en: 'Replay mine' })}</span>
                    </button>
                    <button
                      type="button"
                      className="daily-text-btn"
                      onClick={handleReset}
                    >
                      <RotateCcw size={14} aria-hidden="true" />
                      <span>{tr({ zh: '再拧一次', en: 'Retry' })}</span>
                    </button>
                  </div>

                  {/* Primary progression & sharing actions */}
                  <div className="daily-victory-cta">
                    {mode === 'practice' ? (
                      <button
                        type="button"
                        className="btn-primary daily-primary-btn"
                        onClick={() => setPracticeSeedIndex(n => n + 1)}
                      >
                        <Shuffle size={16} aria-hidden="true" />
                        <span>{tr({ zh: '下一题', en: 'Next scramble' })}</span>
                      </button>
                    ) : nextUnfinishedStage ? (
                      <button
                        type="button"
                        className="btn-primary daily-primary-btn"
                        onClick={() => void setStageParam(nextUnfinishedStage.id)}
                      >
                        <span>
                          {tr({
                            zh: `挑战下一关：${nextUnfinishedStage.label.zh}（${nextUnfinishedStage.par} 步）`,
                            en: `Next stage: ${nextUnfinishedStage.label.en} (Par ${nextUnfinishedStage.par})`,
                          })}
                        </span>
                        <ArrowRight size={16} aria-hidden="true" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn-primary daily-primary-btn"
                        onClick={handleCopyShare}
                      >
                        {copied ? <CopySuccessIcon size={16} /> : <Share2 size={16} aria-hidden="true" />}
                        <span>
                          {copied
                            ? tr({ zh: '已复制战绩，去粘贴分享', en: 'Result copied to clipboard' })
                            : tr({ zh: '复制无剧透战绩', en: 'Copy spoiler-free result' })}
                        </span>
                      </button>
                    )}

                    {mode === 'daily' && (
                      <div className="daily-share-secondary">
                        {nextUnfinishedStage && (
                          <button type="button" className="btn-secondary daily-action-pill" onClick={handleCopyShare}>
                            {copied ? <CopySuccessIcon size={14} /> : <Share2 size={14} aria-hidden="true" />}
                            <span>{copied ? tr({ zh: '已复制', en: 'Copied' }) : tr({ zh: '复制战绩', en: 'Copy result' })}</span>
                          </button>
                        )}
                        <button type="button" className="btn-secondary daily-action-pill" onClick={handleDownloadPoster}>
                          <Download size={14} aria-hidden="true" />
                          <span>
                            {posterNotice
                              ? tr({ zh: '战绩图已保存', en: 'Poster saved' })
                              : tr({ zh: '保存战绩图', en: 'Save poster' })}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Subtle bridge into deeper CubeRoot tools */}
                  <div className="daily-bridge-links">
                    <Link href="/sim" prefetch={false} className="daily-bridge-link">
                      <span>{tr({ zh: '前往 3D 模拟器', en: 'Open 3D Simulator' })}</span>
                      <ArrowRight size={13} aria-hidden="true" />
                    </Link>
                    <Link href="/scramble/solver" prefetch={false} className="daily-bridge-link">
                      <span>{tr({ zh: '前往求解器', en: 'Open Solver' })}</span>
                      <ArrowRight size={13} aria-hidden="true" />
                    </Link>
                    <Link href="/timer" prefetch={false} className="daily-bridge-link">
                      <span>{tr({ zh: '开始计时训练', en: 'Practice in Timer' })}</span>
                      <ArrowRight size={13} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              ) : (
                <>
                  {/* Tactile 6-face Move Pad */}
                  <div className="daily-move-pad" role="group" aria-label={tr({ zh: '魔方转动面板', en: 'Cube move controls' })}>
                    {MOVE_PAD_FACES.map(face => (
                      <div key={face} className="daily-face-row">
                        <span className="daily-face-badge">
                          <i style={{ background: FACE_COLORS[face] }} />
                          <span>{face}</span>
                        </span>
                        <div className="daily-face-btns">
                          {([face, `${face}'`, `${face}2`] as MoveId[]).map(move => (
                            <button
                              key={move}
                              type="button"
                              className={`daily-move-btn${activeHint?.move === move ? ' is-hinted' : ''}`}
                              onClick={() => executeMove(move)}
                              disabled={Boolean(replay)}
                            >
                              {move}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Secondary utility actions */}
                  <div className="daily-controls-footer">
                    <button
                      type="button"
                      className="btn-secondary daily-action-pill"
                      onClick={handleUndo}
                      disabled={moveHistory.length === 0 || Boolean(replay)}
                    >
                      <Undo2 size={14} aria-hidden="true" />
                      <span>{tr({ zh: '撤销', en: 'Undo' })}</span>
                    </button>
                    <button
                      type="button"
                      className="btn-secondary daily-action-pill"
                      onClick={handleReset}
                      disabled={moveHistory.length === 0 && !activeHint}
                    >
                      <RotateCcw size={14} aria-hidden="true" />
                      <span>{tr({ zh: '重置', en: 'Reset' })}</span>
                    </button>
                    <button
                      type="button"
                      className="btn-secondary daily-action-pill"
                      onClick={handleRequestHint}
                      disabled={Boolean(replay)}
                    >
                      <Lightbulb size={14} aria-hidden="true" />
                      <span>{tr({ zh: '灵感提示', en: 'Hint' })}</span>
                    </button>
                  </div>

                  <p className="daily-kbd-note">
                    {tr({
                      zh: '快捷键：U D F B R L（按住 Shift 逆时针） Z 撤销  H 提示',
                      en: 'Keys: U D F B R L (Shift for inverse)  Z undo  H hint',
                    })}
                  </p>
                </>
              )}
            </div>
          </section>
        </>
      )}
    </main>
  );
}
