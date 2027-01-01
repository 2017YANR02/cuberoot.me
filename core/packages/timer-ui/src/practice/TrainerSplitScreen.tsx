'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { AlgCase, AlgPuzzle } from '@cuberoot/shared/alg';
import { RotateCcw } from 'lucide-react';
import { useReportPracticeProgress, type ReportPracticeProgress } from './PracticeProgress';
import { CaseThumb } from './PracticeHost';
import { Spinner } from './PracticeHost';
import { caseKey, findCaseByKey } from '@cuberoot/shared/practice/trainer-case-key';
import {
  cstimerStyleScramble,
  generateScramble,
  purifyScramble,
  type ScrambleKind,
  type TrainerScrambleOpts,
} from './trainer-scramble';
import {
  advanceRandomLane,
  advanceSplitLane,
  dealRandomSplit,
  resizeSplitRound,
  splitRoundDone,
  startSplitRound,
  type RandomSplitState,
  type SplitRoundState,
  type SplitBatchSize,
  type SplitLaneId,
  type SplitOrder,
} from './trainer-split';
import { createTrainerDraw, type TrainerProbMode } from './trainer-store';
import { doubleZbllTrainingPair } from './double-zbll';
import { CaseMarkBar, DoubleZbllThumb, ScrambleHeader } from './trainer-components';
import { tr } from './messages';
import { ScrambleFrame } from './TrainerStage';

interface SplitLaneProps {
  lane: SplitLaneId;
  cases: AlgCase[];
  doubleZbll?: boolean;
  puzzle: AlgPuzzle;
  set: string;
  scrambleKind: ScrambleKind;
  scrambleOpts: TrainerScrambleOpts;
  showThumb: boolean;
  pureScramble: boolean;
  scrambleFont: string;
  grouped: boolean;
  completed: number;
  roundDone: boolean;
  resolveCase: (c: AlgCase) => Promise<void>;
  onComplete: () => void;
}

function TrainerSplitLane({
  lane, cases, doubleZbll, puzzle, set, scrambleKind, scrambleOpts, showThumb, pureScramble,
  scrambleFont, grouped, completed, roundDone, resolveCase, onComplete,
}: SplitLaneProps) {
  const [scrambles, setScrambles] = useState<string[]>([]);
  const [preparedFor, setPreparedFor] = useState<AlgCase[] | null>(null);
  const loading = cases.length > 0 && preparedFor !== cases;
  const [failed, setFailed] = useState(false);
  const pairs = useMemo(() => doubleZbll ? cases.filter((_, i) => i % 2 === 0).map((top, i) => {
    const bottom = cases[i * 2 + 1] ?? top;
    return doubleZbllTrainingPair(caseKey(top), caseKey(bottom));
  }) : [], [cases, doubleZbll]);
  const shownCases = useMemo(() => doubleZbll
    ? pairs.map(pair => findCaseByKey(cases, pair.key)!) : cases, [cases, doubleZbll, pairs]);
  const [attempt, setAttempt] = useState(0);
  const laneName = lane === 'a'
    ? { zh: '左侧分屏', en: 'Left split pane' }
    : { zh: '右侧分屏', en: 'Right split pane' };

  useEffect(() => {
    let cancelled = false;
    setScrambles([]);
    setFailed(false);
    if (cases.length === 0) {
      setPreparedFor(null);
      return () => { cancelled = true; };
    }

    setPreparedFor(null);
    void (async () => {
      if (doubleZbll) {
        if (!cancelled) setScrambles(pairs.map(pair => pair.scramble));
        return;
      }
      const prepared = await Promise.all(cases.map(async c => {
        let base = generateScramble(c, puzzle, scrambleKind, scrambleOpts);
        if (!base) {
          await resolveCase(c);
          base = generateScramble(c, puzzle, scrambleKind, scrambleOpts);
        }
        if (!base) throw new Error('scramble unavailable');
        return scrambleKind === 'cstimer' && puzzle === '3x3'
          ? (await cstimerStyleScramble(base)) ?? base
          : base;
      }));
      if (!cancelled) setScrambles(prepared);
    })()
      .catch(() => { if (!cancelled) setFailed(true); })
      .finally(() => { if (!cancelled) setPreparedFor(cases); });

    return () => { cancelled = true; };
  }, [cases, puzzle, scrambleKind, scrambleOpts, resolveCase, attempt, doubleZbll, pairs]);

  const ready = cases.length > 0
    && scrambles.length === shownCases.length
    && scrambles.every(Boolean)
    && !loading
    && !failed;
  return (
    <section className={`trainer-split-lane is-${lane}`} aria-label={tr(laneName)}>
      <button
        type="button"
        className="trainer-split-hit"
        onClick={onComplete}
        disabled={!ready}
        aria-label={grouped
          ? tr({ zh: `${laneName.zh}：下一组`, en: `${laneName.en}: next group` })
          : tr({ zh: `${laneName.zh}：下一题`, en: `${laneName.en}: next case` })}
      />
      <div className="trainer-split-lane-head">
        <span
          className="trainer-split-person-progress"
          aria-label={tr({ zh: `已完成 ${completed}`, en: `${completed} done` })}
        >
          {completed}
        </span>
      </div>

      {cases.length === 0 ? (
        <div className="trainer-split-wait" role="status">
          <strong>{roundDone
            ? tr({ zh: '本轮完成', en: 'Round complete' })
            : tr({ zh: '这边已完成', en: 'This side is done' })}</strong>
          {!roundDone && <span>{tr({ zh: '等另一边完成剩余题目', en: 'Waiting for the other side to finish' })}</span>}
        </div>
      ) : (
          <ScrambleFrame className={`trainer-split-case-list${grouped ? ' is-multi' : ''}`} pending={loading} failed={failed}>
            {loading ? (
              <div className="trainer-split-loading" role="status">
                <Spinner size={24} />
                <span>{tr({ zh: '正在准备打乱…', en: 'Preparing scramble…' })}</span>
              </div>
            ) : failed ? (
              <div className="trainer-split-loading is-error" role="status">
                <span>{tr({ zh: '打乱生成失败', en: 'Could not prepare the scramble' })}</span>
                <button type="button" className="trainer-split-retry" onClick={() => setAttempt(n => n + 1)}>
                  {tr({ zh: '重试', en: 'Try again' })}
                </button>
              </div>
            ) : (
              shownCases.map((c, index) => {
                const scramble = scrambles[index] ?? '';
                const shownScramble = pureScramble ? purifyScramble(puzzle, scramble) : scramble;
                return (
                  <div className="trainer-split-case" key={index + '/' + caseKey(c)}
                    onClick={event => {
                      if (ready && !(event.target as Element).closest('button')) onComplete();
                    }}>
                    {showThumb && (
                      <div className="trainer-figure">
                        <CaseMarkBar k={caseKey(c)} />
                        {scramble && doubleZbll ? (
                          <DoubleZbllThumb top={c} bottom={findCaseByKey(cases, pairs[index].bottomKey)!} scramble={scramble} size={grouped ? 104 : 160} />
                        ) : scramble && (
                          <CaseThumb
                            puzzle={puzzle}
                            set={c.srcSet ?? set}
                            sticker={c.sticker}
                            alg={c.algs.flat()[0]?.alg ?? c.standard ?? ''}
                            setup={scramble}
                            size={grouped ? 104 : 160}
                            local
                          />
                        )}
                      </div>
                    )}
                    <div className="trainer-scramble-line">
                      {!showThumb && <CaseMarkBar k={caseKey(c)} />}
                      <ScrambleHeader scramble={shownScramble} font={scrambleFont} />
                    </div>
                  </div>
                );
              })
            )}
          </ScrambleFrame>
      )}
    </section>
  );
}

export default function TrainerSplitScreen({
  puzzle, set, cases, pool, order, probability, settingsOpen, scrambleKind, scrambleOpts, showThumb,
  pureScramble, scrambleFont, screenSize, doubleZbll = false, resolveCase, markPassedAsMastered, onProgress,
}: {
  puzzle: AlgPuzzle;
  set: string;
  cases: AlgCase[];
  doubleZbll?: boolean;
  pool: string[];
  order: SplitOrder;
  probability: TrainerProbMode | null;
  settingsOpen: boolean;
  scrambleKind: ScrambleKind;
  scrambleOpts: TrainerScrambleOpts;
  showThumb: boolean;
  pureScramble: boolean;
  scrambleFont: string;
  screenSize: 1 | 3;
  resolveCase: (c: AlgCase) => Promise<void>;
  markPassedAsMastered: (keys: Array<string | null | undefined>) => void;
  onProgress?: ReportPracticeProgress;
}) {
  const batchSize: SplitBatchSize = doubleZbll ? (screenSize === 3 ? 6 : 2) : screenSize;
  const draw = useMemo(() => probability && createTrainerDraw(pool, cases, probability), [pool, cases, probability]);
  const signature = `${doubleZbll}:${draw ? 'random' : order}:${pool.join('\u0000')}`;
  const signatureRef = useRef(signature);
  const start = useCallback(() => draw
    ? dealRandomSplit(draw, batchSize)
    : startSplitRound(pool, order, Math.random, 1, batchSize), [draw, pool, order, batchSize]);
  const [round, setRound] = useState<SplitRoundState | RandomSplitState>(start);
  useReportPracticeProgress(onProgress, round.completed, round.total);
  const done = round.total !== null && splitRoundDone(round);

  useLayoutEffect(() => {
    // 关闭设置时才按最终选择重新发题，避免在弹窗背后反复移动分屏和清空进度。
    if (settingsOpen) return;
    if (signatureRef.current !== signature) {
      signatureRef.current = signature;
      setRound(start());
    } else if (round.batchSize !== batchSize) {
      if (round.total !== null) setRound(resizeSplitRound(round, batchSize));
      else if (draw) setRound(dealRandomSplit(draw, batchSize, round));
    }
  }, [settingsOpen, signature, start, draw, batchSize, round]);

  const completeLane = useCallback((lane: SplitLaneId) => {
    const keys = round.lanes[lane].keys;
    if (!keys.length) return;
    markPassedAsMastered(keys);
    // 两边可以同时完成。只替换本侧，避免覆盖另一侧刚推进的状态。
    const next = draw && Array.from({ length: round.batchSize }, draw);
    setRound(current => {
      if (current.lanes[lane].keys !== keys) return current;
      if (current.total !== null) return advanceSplitLane(current, lane);
      return next ? advanceRandomLane(current, lane, next) : current;
    });
  }, [round.lanes, round.batchSize, draw, markPassedAsMastered]);

  const nextRound = useCallback(() => {
    if (round.total !== null) setRound(startSplitRound(pool, order, Math.random, round.round + 1, batchSize));
  }, [pool, order, batchSize, round]);

  const laneCasesA = useMemo(() => round.lanes.a.keys
      .map(key => findCaseByKey(cases, key))
      .filter((c): c is AlgCase => !!c),
  [cases, round.lanes.a.keys]);
  const laneCasesB = useMemo(() => round.lanes.b.keys
      .map(key => findCaseByKey(cases, key))
      .filter((c): c is AlgCase => !!c),
  [cases, round.lanes.b.keys]);

  return (
    <div className="trainer-split" data-no-timer>
      {round.total !== null && (
        <div className="trainer-split-shared">
          <div>
            <strong>{tr({ zh: `第 ${round.round} 轮`, en: `Round ${round.round}` })}</strong>
          </div>
          <div className="trainer-split-meter" aria-label={tr({ zh: '分屏训练进度', en: 'Split drill progress' })}>
            <span className="trainer-split-meter-track" aria-hidden>
              <span style={{ width: `${round.total > 0 ? (round.completed / round.total) * 100 : 0}%` }} />
            </span>
            <span className="trainer-split-meter-count">
              {round.lanes.a.completed}+{round.lanes.b.completed}={round.completed}/{round.total}
            </span>
          </div>
        </div>
      )}

      <div className="trainer-split-lanes">
        <TrainerSplitLane
          lane="a"
          cases={laneCasesA}
          doubleZbll={doubleZbll}
          puzzle={puzzle}
          set={set}
          scrambleKind={scrambleKind}
          scrambleOpts={scrambleOpts}
          showThumb={showThumb}
          pureScramble={pureScramble}
          scrambleFont={scrambleFont}
          grouped={screenSize === 3}
          completed={round.lanes.a.completed}
          roundDone={done}
          resolveCase={resolveCase}
          onComplete={() => completeLane('a')}
        />
        <TrainerSplitLane
          lane="b"
          cases={laneCasesB}
          doubleZbll={doubleZbll}
          puzzle={puzzle}
          set={set}
          scrambleKind={scrambleKind}
          scrambleOpts={scrambleOpts}
          showThumb={showThumb}
          pureScramble={pureScramble}
          scrambleFont={scrambleFont}
          grouped={screenSize === 3}
          completed={round.lanes.b.completed}
          roundDone={done}
          resolveCase={resolveCase}
          onComplete={() => completeLane('b')}
        />
      </div>

      {done && (
        <div className="trainer-split-finish" role="status">
          <span>{tr({ zh: `两人已完成全部 ${round.total} 个 case`, en: `Both players finished all ${round.total} cases` })}</span>
          <button type="button" className="trainer-split-next-round" onClick={nextRound}>
            <RotateCcw size={15} /> {tr({ zh: '开始下一轮', en: 'Start next round' })}
          </button>
        </div>
      )}
    </div>
  );
}
