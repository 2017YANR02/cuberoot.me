'use client';

import { useTimerConfirmController } from '@cuberoot/timer-ui/confirm-dialog';
import PageHeading from '@/components/PageHeading';
import TrainingStatsPanel from '@/components/TrainingStatsPanel';
import { useTrainingStats } from '@/hooks/useTrainingStats';

// 3BLD 练习计时器 (simple BLD timer) — destination of the edge-float "练习计时"
// handoff. Reads the scramble list written to localStorage by FloatTrainer
// (BLD_TIMER_SCRAMBLES_KEY), shows the current scramble + a big spacebar-hold /
// touch timer, records each time, and advances to the next scramble on stop.
//
// Faithful to the upstream timer.html/clock.js intent (hold-to-ready, release to
// start, press to stop) but implemented with the project's useSpaceHoldTimer +
// formatMs, and a self-contained state machine (NO AlgCase / trainer-store
// coupling). State values follow the useSpaceHoldTimer numeric contract:
//   0 NOT_RUNNING / 1 AWAITING_READY / 2 READY / 3 RUNNING / 4 STOPPING.

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type JSX,
} from 'react';
import Link from '@/components/AppLink';
import { RotateCcw, Trash2, ChevronLeft, ChevronRight } from '@app-foundation/icons/lucide';
import { useTrainingHost } from '@/lib/training-host';
import { useSpaceHoldTimer } from '@/hooks/useSpaceHoldTimer';
import RunningPracticeTime from '../../_trainer/RunningPracticeTime';
import { formatMs } from '@/app/[lang]/alg/_trainer/trainer-components';
import { BLD_TIMER_SCRAMBLES_KEY } from '../_components/FloatTrainer';
import '../3bld.css';
import { tr } from '@/i18n/tr';

const NOT_RUNNING = 0;
const AWAITING_READY = 1;
const READY = 2;
const RUNNING = 3;
const STOPPING = 4;

// Hold duration before the timer arms (matches upstream timer.js 400ms hold).
const HOLD_MS = 400;

interface Solve {
  ms: number;
  scramble: string;
}

export default function BldTimerPage(): JSX.Element {

  const confirmation = useTimerConfirmController(tr({ zh: 'zh', en: 'en' }));
  const { record } = useTrainingStats('bld-timer');
  const recorded = useRef(false);
  const [scrambles, setScrambles] = useState<string[]>([]);
  const [idx, setIdx] = useState(0);
  const [solves, setSolves] = useState<Solve[]>([]);

  // A quick press and release can both fire before React renders the new phase.
  const phase = useRef(NOT_RUNNING);
  const [timerState, renderPhase] = useState(NOT_RUNNING);
  const setTimerState = useCallback((next: number) => {
    phase.current = next;
    renderPhase(next);
  }, []);
  const startedAt = useRef(0);
  const [lastMs, setLastMs] = useState(0);

  const holdTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load the handed-off scramble list on mount.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(BLD_TIMER_SCRAMBLES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setScrambles(parsed.filter((s): s is string => typeof s === 'string'));
        }
      }
    } catch {
      /* corrupt / unavailable storage — start empty */
    }
  }, []);

  const clearHold = useCallback(() => {
    if (holdTimeout.current) {
      clearTimeout(holdTimeout.current);
      holdTimeout.current = null;
    }
  }, []);

  // ── state machine driving useSpaceHoldTimer ──
  const getTimerReady = useCallback((delayMs: number) => {
    setTimerState(AWAITING_READY);
    clearHold();
    holdTimeout.current = setTimeout(() => {
      if (phase.current === AWAITING_READY) setTimerState(READY);
    }, delayMs);
  }, [clearHold, setTimerState]);

  const startTimer = useCallback(() => {
    clearHold();
    recorded.current = false;
    startedAt.current = Date.now();
    setTimerState(RUNNING);
  }, [clearHold, setTimerState]);

  const advance = useCallback(() => {
    setIdx((i) => (scrambles.length > 0 ? (i + 1) % scrambles.length : 0));
  }, [scrambles.length]);

  const stopTimer = useCallback(() => {
    if (recorded.current) return;
    recorded.current = true;
    const elapsed = Date.now() - startedAt.current;
    record(null, elapsed);
    setLastMs(elapsed);
    setSolves((prev) => [
      ...prev,
      { ms: elapsed, scramble: scrambles[idx] ?? '' },
    ]);
    setTimerState(STOPPING);
    advance();
  }, [setTimerState, scrambles, idx, advance, record]);

  const setNotRunning = useCallback(() => {
    clearHold();
    setTimerState(NOT_RUNNING);
  }, [clearHold, setTimerState]);

  const inputBlocked = useTrainingHost()?.inputBlocked || confirmation.open;
  useEffect(() => {
    // A menu can take the keyup from an already armed hold. Keep live solves running.
    if (inputBlocked && timerState !== RUNNING && timerState !== NOT_RUNNING) setNotRunning();
  }, [inputBlocked, timerState, setNotRunning]);

  const { onTouchStart, onTouchEnd, onTouchCancel } = useSpaceHoldTimer({
    state: () => phase.current,
    delayMs: HOLD_MS,
    enabled: scrambles.length > 0 && !inputBlocked,
    getTimerReady,
    startTimer,
    stopTimer,
    setNotRunning,
  });

  useEffect(() => () => clearHold(), [clearHold]);

  const displayMs =
    timerState === READY || timerState === AWAITING_READY ? 0 :
    lastMs;

  const stateCls =
    timerState === AWAITING_READY ? 'is-awaiting' :
    timerState === READY ? 'is-ready' :
    timerState === RUNNING ? 'is-running' :
    timerState === STOPPING ? 'is-stopping' :
    'is-idle';

  const idle = timerState === NOT_RUNNING || timerState === STOPPING;

  const currentScramble = scrambles[idx] ?? '';

  const goPrev = () => {
    if (!idle || scrambles.length === 0) return;
    setIdx((i) => (i - 1 + scrambles.length) % scrambles.length);
  };
  const goNext = () => {
    if (!idle || scrambles.length === 0) return;
    advance();
  };

  const clearSolves = async () => {
    if (!await confirmation.confirm({
      message: tr({ zh: '清空所有成绩？', en: 'Clear all solves?' }),
      confirmLabel: tr({ zh: '清空', en: 'Clear' }),
      destructive: true,
    })) return;
    setSolves([]);
    setLastMs(0);
  };

  return (
    <div className="bld-trainer-root">
      <div className="bld-topbar">
        <PageHeading backHref="/alg/3bld">{tr({ zh: '盲拧练习计时', en: 'BLD Practice Timer'
        })}</PageHeading>
        <span className="bld-spacer" />
        <Link href="/alg/3bld/edge-float" className="bld-btn">
          <span aria-hidden="true">←</span> <span className="sr-only">{tr({ zh: '返回浮动训练', en: 'Back to float trainer'
        })}</span>
        </Link>
      </div>

      {scrambles.length === 0 ? (
        <div className="bld-section">
          <div className="bld-scramble-empty">
            {tr({ zh: '暂无打乱。请先在「棱块浮动训练」生成打乱并点击「练习计时」。', en: 'No scrambles loaded. Generate scrambles in the Edge Float trainer and click "Practice timer".'
            })}
          </div>
        </div>
      ) : (
        <>
          <div
            className="bld-timer-stage"
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
            onTouchCancel={onTouchCancel}
          >
            <div className="bld-timer-scr-head">
              <button
                type="button"
                className="bld-timer-nav touch-target"
                onClick={goPrev}
                disabled={!idle}
                aria-label={tr({ zh: '上一条', en: 'Previous'
                })}
              >
                <ChevronLeft size={18} />
              </button>
              <span className="bld-timer-counter">
                {idx + 1} / {scrambles.length}
              </span>
              <button
                type="button"
                className="bld-timer-nav touch-target"
                onClick={goNext}
                disabled={!idle}
                aria-label={tr({ zh: '下一条', en: 'Next'
                })}
              >
                <ChevronRight size={18} />
              </button>
            </div>

            <div className="bld-timer-scramble">{currentScramble}</div>

            <div className={`bld-timer-display ${stateCls}`}>
              {timerState === RUNNING
                ? <RunningPracticeTime read={() => formatMs(Math.max(0, Date.now() - startedAt.current))} />
                : formatMs(displayMs)}
            </div>

            <div className="bld-timer-help">
              {tr({ zh: '按住空格 / 长按屏幕预备，松开开始，再按停止。', en: 'Hold Space / touch to ready, release to start, press to stop.'
            })}
            </div>
          </div>

          <div className="bld-section bld-timer-results">
            <div className="bld-helper-row-head">
              <span className="bld-section-title">
                {tr({ zh: '成绩', en: 'Results'
                })} ({solves.length})
              </span>
              {solves.length > 0 && (
                <button type="button" className="bld-btn bld-btn-ghost bld-helper-random" disabled={!idle} onClick={clearSolves}>
                  <Trash2 size={14} />
                  {tr({ zh: '清空', en: 'Clear' })}
                </button>
              )}
            </div>

            {solves.length === 0 ? (
              <div className="bld-scramble-empty">{tr({ zh: '暂无成绩', en: 'No solves yet'
            })}</div>
            ) : (
              <ol className="bld-scramble-list">
                {solves.map((s, i) => (
                  <li key={i} className="bld-scramble-item">
                    <span className="bld-scramble-idx">{i + 1}.</span>
                    <span className="bld-scramble-text" style={{ fontWeight: 700 }}>
                      {formatMs(s.ms)}
                    </span>
                    <span className="bld-spacer" />
                    <span className="bld-scramble-text" style={{ opacity: 0.7, flex: '1 1 100%' }}>
                      {s.scramble}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div className="bld-section">
            <button
              type="button"
              className="bld-btn"
              onClick={() => {
                setIdx(0);
                setLastMs(0);
              }}
              disabled={!idle}
            >
              <RotateCcw size={15} />
              {tr({ zh: '回到第一条', en: 'Back to first'
            })}
            </button>
          </div>
        </>
      )}
      {confirmation.dialog}
      <TrainingStatsPanel group="bld-timer" />
    </div>
  );
}
