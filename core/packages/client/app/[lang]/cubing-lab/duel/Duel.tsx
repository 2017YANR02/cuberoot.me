'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Flag, RotateCcw, Shuffle, Timer, Trophy } from '@app-foundation/icons/lucide';
import BoolToggle from '@/components/BoolToggle';
import MoreToggle from '@/components/MoreToggle';
import { trFor } from '@/i18n/tr';
import { RescueLink } from '../Lab';
import ClearPractice from '../ClearPractice';
import { inputTime } from '../inputTime';
import { practiceScramble } from '../practiceScramble';
import {
  COUNTDOWN_MS, INSPECTION_MS, START_GUARD_MS, calibration, canCalibrate, firstTurn, headStarts, laneClock, lanes, outcome, parseTime, planRace,
  recordFinish, teamMargin, teamStreak,
  type Lane, type Pair, type Race, type Round,
} from './race';
import { queueCues } from './cues';
import styles from './Duel.module.css';

const players = ['A', 'B'];
const keys = ['F', 'J'];
const seconds = (value: number) => (value / 100).toFixed(2);

function Timeline({ delay, times }: Pick<Round, 'delay' | 'times'>) {
  const finish = lanes.map(lane => delay[lane] + times[lane]);
  const span = Math.max(...finish, 1);
  return (
    <div className={styles.bars} aria-hidden="true">
      {lanes.map(lane => (
        <div key={lane} data-lane={lane}>
          <span>{players[lane]}</span>
          <i style={{
            marginLeft: `${100 * delay[lane] / span}%`,
            marginRight: `${100 * (span - finish[lane]) / span}%`,
          }} />
        </div>
      ))}
      <span className={styles.line} style={{ left: `${100 * Math.min(...finish) / span}%` }} />
    </div>
  );
}

function TrialResult({ zh, times, turns, choose }: {
  zh: boolean;
  times: Pair<number>;
  turns: boolean;
  choose: (action: 'accept' | 'retry' | 'cancel') => void;
}) {
  const t = trFor(zh ? 'zh' : 'en');
  const [a, b] = times;
  const gap = seconds(Math.abs(a - b));
  const eligible = canCalibrate(times);
  const proposal = a === b ? t({ zh: '无需让秒', en: 'No handicap needed' })
    : turns ? t({ zh: `${a < b ? 'A' : 'B'} 结算加 ${gap} 秒`, en: `${a < b ? 'A' : 'B'} gets +${gap} s at the finish` })
    : t({ zh: `${a > b ? 'A' : 'B'} 先出发 ${gap} 秒`, en: `${a > b ? 'A' : 'B'} gets a ${gap} s head start` });
  return <>
    <strong role="status" className={styles.verdict}>{t({ zh: '试拧完成，不计分', en: 'Warm-up complete. No points scored.' })}</strong>
    <div className={styles.lanes}>
      {lanes.map(lane => <div key={lane} className={styles.result} data-lane={lane}>
        <span className={styles.id}>{players[lane]}</span>
        <strong>{seconds(times[lane])} s</strong>
      </div>)}
    </div>
    <div className={styles.prompt}>
      {eligible ? <>
        <strong>{proposal}</strong>
        <p>{t({ zh: '只试了一把。可先用这个差距，有三局有效成绩后再按中位数校准。',
          en: 'This is one sample each. After three valid rounds, you can adjust using your medians.' })}</p>
        <button type="button" className={`${styles.buttonControl} btn-primary`} onClick={() => choose('accept')}>
          {t({ zh: '用这次的时间，换打乱开赛', en: 'Use these times and get a fresh scramble' })}
        </button>
      </> : <p className={styles.error}>{t({ zh: '两人的用时都在 1 至 600 秒内才能用来让秒。', en: 'Both times must be between 1 and 600 seconds to set a handicap.' })}</p>}
      <div className={styles.actions}>
        <button type="button" className={`${styles.buttonControl} btn-secondary`} onClick={() => choose('retry')}>{t({ zh: '换打乱再试', en: 'Try a new scramble' })}</button>
        <button type="button" className={`${styles.buttonControl} ${styles.text}`} onClick={() => choose('cancel')}>{t({ zh: '改为手填', en: 'Enter times instead' })}</button>
      </div>
    </div>
  </>;
}

function Track({ zh, race, across, silent, previous, onEnd, onCancel }: {
  zh: boolean;
  race: Race;
  across: boolean;
  silent: boolean;
  previous: Pair<number | null> | null;
  onEnd: (times: Pair<number | null>) => void;
  onCancel: (interrupted: boolean) => void;
}) {
  const t = trFor(zh ? 'zh' : 'en');
  const stage = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(race.at - COUNTDOWN_MS - (race.inspect ? INSPECTION_MS : 0));
  const finishes = useRef<Pair<number | null>>(previous ?? [null, null]);
  const [results, setResults] = useState<Pair<number | null>>([null, null]);

  const stop = useCallback((lane: Lane, timeStamp: number) => {
    if (document.hidden) return;
    const next = recordFinish(race, lane, inputTime(timeStamp), finishes.current);
    if (!next) return;
    // A pair of simultaneous touches can both arrive before React repaints.
    finishes.current = next;
    if (race.turn !== undefined || !next.includes(null)) onEnd(next);
    else setResults(next);
  }, [race, onEnd]);

  useLayoutEffect(() => {
    stage.current?.focus({ preventScroll: true });
    stage.current?.scrollIntoView({ block: 'center', behavior: 'instant' });
  }, []);

  useEffect(() => {
    let frame: number;
    function tick() {
      const now = performance.now();
      setNow(now);
      // The single-cube view hides both players' times until the reveal.
      if (race.turn === undefined || now < race.at + START_GUARD_MS) frame = requestAnimationFrame(tick);
    }
    function onKey(event: KeyboardEvent) {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.repeat || event.isComposing) return;
      if (event.target instanceof HTMLElement && event.target.closest('input, textarea, [contenteditable]')) return;
      if (event.code === 'KeyF' || event.code === 'KeyJ') {
        event.preventDefault();
        stop(event.code === 'KeyF' ? 0 : 1, event.timeStamp);
      }
    }
    frame = requestAnimationFrame(tick);
    window.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKey);
    };
  }, [stop, race]);

  return (
    <div ref={stage} className={styles.stage} tabIndex={-1}>
      <div className={styles.track} data-across={across}>
        {lanes.map(lane => {
          if (race.turn !== undefined && race.turn !== lane) return null;
          const { phase, ms } = laneClock(race, lane, now);
          const time = results[lane];
          const state = time !== null ? 'done' : phase;
          const status = time !== null ? t({ zh: '已冲线', en: 'Finished' })
            : phase === 'covered' ? t({ zh: '保持遮盖', en: 'Keep covered' })
            : phase === 'inspect' ? t({ zh: '揭盖观察', en: 'Uncover and inspect' })
            : phase === 'wait' ? t({ zh: '等待发令', en: 'Wait' })
            : ms < START_GUARD_MS ? t({ zh: '开始！', en: 'Go!' }) : t({ zh: '点按停表', en: 'Tap to finish' });
          return (
            <button key={lane} type="button" className={`${styles.buttonControl} ${styles.pad}`} data-lane={lane} data-state={state}
              aria-label={`${players[lane]} ${status}`}
              disabled={state !== 'go' || ms < START_GUARD_MS} aria-keyshortcuts={keys[lane]}
              onPointerDown={event => {
                if (event.button !== 0) return;
                event.preventDefault();
                stop(lane, event.timeStamp);
              }}
              onClick={event => { if (event.detail === 0) stop(lane, event.timeStamp); }}>
              <span className={styles.id}>{players[lane]}</span>
              <span role="status">{status}</span>
              <strong className={styles.clock}>{race.turn !== undefined && phase === 'go' ? <Flag size={44} aria-hidden />
                : time !== null || phase === 'go'
                ? seconds(time ?? Math.floor(ms / 10)) : Math.ceil(ms / 1000)}</strong>
              <span className={styles.key}>{state === 'covered' ? t({ zh: '秒后揭盖', en: 'seconds until reveal' })
                : state === 'inspect' ? t({ zh: '秒后出发', en: 'seconds until start' })
                : state === 'done' ? t({ zh: '等待对手', en: 'Waiting for opponent' })
                : t({ zh: `按 ${keys[lane]} 键`, en: `Press ${keys[lane]}` })}</span>
            </button>
          );
        })}
      </div>
      <div className={styles.actions}>
        {silent && <span role="status">{t({ zh: '声音不可用，请看屏幕发令', en: 'No sound available. Watch the screen.' })}</span>}
        <button type="button" className={`${styles.buttonControl} btn-secondary`} onClick={() => onCancel(false)}>
          {t({ zh: '取消本局', en: 'Cancel round' })}
        </button>
      </div>
    </div>
  );
}

export default function Duel({ zh }: { zh: boolean }) {
  const t = trFor(zh ? 'zh' : 'en');
  const [values, setValues] = useState<Pair<string>>(['20', '15']);
  const [scramble, setScramble] = useState('');
  const [sound, setSound] = useState(true);
  const [across, setAcross] = useState(false);
  const [inspect, setInspect] = useState(false);
  const [turns, setTurns] = useState(false);
  const [trial, setTrial] = useState<'ready' | Pair<number> | null>(null);
  const [previous, setPrevious] = useState<Pair<number | null> | null>(null);
  const [silent, setSilent] = useState(false);
  const [race, setRace] = useState<Race | null>(null);
  const [interrupted, setInterrupted] = useState(false);
  const [rounds, setRounds] = useState<Round[]>([]);
  const [reviewing, setReviewing] = useState(false);
  const stopCues = useRef<(() => void) | null>(null);
  const anchor = useRef<HTMLDivElement>(null);
  const wasRunning = useRef(false);
  // The unscored start has no head start or shared deadline. Keep the
  // previous inputs intact until both players accept their trial times.
  const [a, b] = trial ? [0, 0] : values.map(parseTime);
  const first = firstTurn(rounds);
  const turn: Lane = !previous ? first : first === 0 ? 1 : 0;
  const delay = a !== null && b !== null ? headStarts(a, b) : null;
  const scores = [0, 0];
  for (const round of rounds) {
    const { winner } = outcome(round);
    if (winner !== null) scores[winner]++;
  }
  const suggestion = calibration(rounds, turns);
  const last = reviewing ? rounds.at(-1) : null;
  const team = last ? teamMargin(last) : null;
  const streak = teamStreak(rounds);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setScramble(practiceScramble()));
    return () => { cancelAnimationFrame(frame); stopCues.current?.(); };
  }, []);

  useLayoutEffect(() => {
    if (wasRunning.current && !race) {
      anchor.current?.focus({ preventScroll: true });
      anchor.current?.scrollIntoView({ block: 'nearest' });
    }
    wasRunning.current = !!race;
  }, [race]);

  const cancel = useCallback((hidden: boolean) => {
    stopCues.current?.();
    stopCues.current = null;
    setInterrupted(hidden);
    setPrevious(null);
    setRace(null);
  }, []);

  // No clock is running between players. Switching tabs for Scramble
  // Rescue is safe there, but leaving during a countdown or solve is not.
  const active = !!race || !!previous;
  const running = !!race;
  useEffect(() => {
    if (!active) return;
    function interrupt() { cancel(true); }
    function visibility() { if (running && document.hidden) interrupt(); }
    function escape(e: KeyboardEvent) { if (e.key === 'Escape') cancel(false); }
    window.addEventListener('pagehide', interrupt);
    window.addEventListener('keydown', escape);
    document.addEventListener('visibilitychange', visibility);
    visibility();
    return () => {
      window.removeEventListener('pagehide', interrupt);
      window.removeEventListener('keydown', escape);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [active, running, cancel]);

  const finish = useCallback((times: Pair<number | null>) => {
    if (!race) return;
    cancel(false);
    const [left, right] = times;
    if (left === null || right === null) { setPrevious(times); return; }
    if (trial === 'ready') { setTrial([left, right]); return; }
    const round: Round = { delay: race.delay, target: race.target, times: [left, right], dnf: [false, false] };
    if (race.turn !== undefined) round.first = first;
    setRounds(history => [...history, round]);
    setReviewing(true);
  }, [cancel, race, first, trial]);

  function start() {
    if (!delay || !scramble || race || a === null || b === null || document.hidden) return;
    const nextRace = planRace(performance.now(), a, b, inspect, turns ? turn : undefined);
    setInterrupted(false);
    setSilent(false);
    if (sound) stopCues.current = queueCues(nextRace, () => setSilent(true));
    setRace(nextRace);
  }

  function next(replay: boolean) {
    if (replay) setRounds(rounds.slice(0, -1));
    else setScramble(practiceScramble());
    setReviewing(false);
    anchor.current?.scrollIntoView({ block: 'nearest' });
  }

  function resetMatch(newPlayers: boolean) {
    setRounds([]);
    setReviewing(false);
    setInterrupted(false);
    setScramble(practiceScramble());
    if (newPlayers) {
      setValues(['', '']);
      setTrial('ready');
    }
    anchor.current?.focus({ preventScroll: true });
  }

  function verdict(round: Round) {
    const { winner, margin } = outcome(round);
    if (winner === null) return margin === null
      ? t({ zh: '双方未完成', en: 'Both DNF' }) : t({ zh: '平局', en: 'Tie' });
    if (margin === null) return t({ zh: `${players[winner]} 获胜`, en: `${players[winner]} wins` });
    return t({ zh: `${players[winner]} 领先 ${seconds(margin)} 秒`, en: `${players[winner]} wins by ${seconds(margin)} s` });
  }

  if (race) return <Track zh={zh} race={race} across={!turns && across} silent={silent}
    previous={previous} onEnd={finish} onCancel={cancel} />;

  if (trial && trial !== 'ready') return <div className={styles.duel} ref={anchor} tabIndex={-1}>
    <TrialResult zh={zh} times={trial} turns={turns} choose={action => {
      if (action === 'accept') setValues([seconds(trial[0]), seconds(trial[1])]);
      setTrial(action === 'retry' ? 'ready' : null);
      setScramble(practiceScramble());
      anchor.current?.focus({ preventScroll: true });
    }} />
  </div>;

  const startControls = <>
    {inspect && <p>{turns ? t({ zh: '先盖住魔方，提示揭盖时再观察 15 秒。', en: 'Cover the cube until prompted to inspect for 15 seconds.' }) : t({
      zh: '先盖住两颗魔方。自己一侧显示「揭盖观察」时再揭开，各观察 15 秒。',
      en: 'Cover both cubes. Uncover only when your side says “Uncover and inspect”. Each player gets 15 seconds.',
    })}</p>}
    <p>{sound && inspect && t({ zh: '长音揭盖，短音出发。', en: 'Long tone to uncover, short tone to start. ' })}
      {sound && !turns && (a === b ? t({ zh: '两人听同一声。', en: 'Both share a cue. ' })
        : t({ zh: 'A 听低音，B 听高音。', en: 'Low tone for A, high tone for B. ' }))}
      {turns ? t({ zh: '还原后点计时区停表。', en: 'Tap the pad when solved.' })
        : t({ zh: '还原后点自己一侧停表。', en: 'Tap your side when solved.' })}
      {t({ zh: '出发后首秒防误触。', en: ' The first second ignores accidental taps.' })}
      <span className={styles.keyboard}>{turns
        ? t({ zh: `也可以按 ${keys[turn]}。`, en: ` Or press ${keys[turn]}.` })
        : t({ zh: '用键盘时 A 按 F，B 按 J。', en: ' On a keyboard, press F for A or J for B.' })}</span></p>
    <button type="button" className={`${styles.buttonControl} btn-primary`} disabled={!delay || !scramble} onClick={start}>
      <Timer size={18} />{turns && <strong>{players[turn]}</strong>}{inspect ? t({ zh: '已盖好，开始 3 秒倒数', en: 'Covered. Start countdown' })
        : t({ zh: '开始 3 秒倒数', en: 'Start 3-second countdown' })}
    </button>
  </>;

  if (previous) return <div className={styles.duel} ref={anchor} tabIndex={-1}>
    <strong role="status" className={styles.verdict}>
      {t({ zh: `换 ${players[turn]} 拧`, en: `${players[turn]}'s turn` })}
    </strong>
    <div className={styles.prompt}>
      <p>{t({ zh: '第一把成绩已隐藏。请从复原状态重新按原打乱准备。', en: 'First time hidden. Start solved and repeat the same scramble.' })}</p>
      <div className={styles.scramble} dir="ltr">{scramble}</div>
      <RescueLink scramble={scramble} />
      <p>{t({ zh: '现在切到急救页会保留第一把。开始倒数后切到后台会取消本局。',
        en: 'You can open Rescue now without losing the first time. Leaving after the countdown starts cancels the round.' })}</p>
      {startControls}
      <button type="button" className={`${styles.buttonControl} btn-secondary`} onClick={() => cancel(false)}>{t({ zh: '取消本局', en: 'Cancel round' })}</button>
    </div>
  </div>;

  return (
    <div className={styles.duel} ref={anchor} tabIndex={-1}>
      <div className={styles.row}>
        <strong>{trial ? t({ zh: '试拧，不计分', en: 'Unscored warm-up' })
          : t({ zh: `第 ${rounds.length + (last ? 0 : 1)} 局`, en: `Round ${rounds.length + (last ? 0 : 1)}` })}</strong>
        {rounds.length > 0 ? <ClearPractice key={last ? 'result' : 'setup'} records={rounds}
          label={t({ zh: '换人或清空', en: 'Reset match' })}
          message={t({
            zh: '清空本场比分和记录？可保留两人的平时用时，也可换人重新试拧。',
            en: 'Clear scores and history? Keep both usual times or warm up with new players.',
          })}
          confirmLabel={t({ zh: '保留用时', en: 'Keep both times' })} clear={() => resetMatch(false)}
          alternate={{ label: t({ zh: '换人试拧', en: 'New players' }), clear: () => resetMatch(true) }}
        /> : <button type="button" className={`${styles.buttonControl} ${styles.trial}`} onClick={() => {
          setInterrupted(false);
          setTrial(trial ? null : 'ready');
        }}>{trial ? t({ zh: '改为手填', en: 'Enter times instead' })
          : <><Timer aria-hidden size={16} />{t({ zh: '试拧估时', en: 'Warm up' })}</>}</button>}
        {!trial && <div className={styles.score}>
          <Trophy size={16} aria-label={t({ zh: '比分', en: 'Score' })} />
          <span data-lane="0">A {scores[0]}</span>
          <span data-lane="1">B {scores[1]}</span>
        </div>}
      </div>

      {last ? (
        <>
          <div role="status" className={styles.verdict}>{verdict(last)}</div>
          {team !== null && <p className={styles.team} data-won={team > 0}>
            {team > 0 ? t({ zh: `两人都比平时快了至少 ${seconds(team)} 秒，连续达成 ${streak} 局。`,
              en: `Both beat the clock by at least ${seconds(team)} s! Team streak of ${streak}.` })
              : team === 0 ? t({ zh: '刚好压线。两人都要比平时快才算过关。', en: 'Right on the line. Both need to beat their usual times.' })
              : t({ zh: `离双人目标还差 ${seconds(-team)} 秒。`, en: `Missed the team target by ${seconds(-team)} s.` })}
          </p>}
          {!last.dnf.some(Boolean) && <Timeline delay={last.delay} times={last.times} />}
          <div className={styles.lanes}>
            {lanes.map(lane => (
              <div className={styles.result} data-lane={lane} key={lane}>
                <span className={styles.id}>{players[lane]}</span>
                <strong>{last.dnf[lane] ? 'DNF' : `${seconds(last.times[lane])} s`}</strong>
                <span>{last.first !== undefined
                  ? t({ zh: `结算加 ${seconds(last.delay[lane])} 秒`, en: `Handicap +${seconds(last.delay[lane])} s` })
                  : last.delay[lane] > 0
                  ? t({ zh: `晚出发 ${seconds(last.delay[lane])} 秒`, en: `Start +${seconds(last.delay[lane])} s` })
                  : last.delay[0] === last.delay[1] ? t({ zh: '同时出发', en: 'Started together' })
                  : t({ zh: '先出发', en: 'Started first' })}</span>
                {!last.dnf.some(Boolean) && <span>{t({
                  zh: `第 ${seconds(last.delay[lane] + last.times[lane])} 秒冲线`,
                  en: `Finish at ${seconds(last.delay[lane] + last.times[lane])} s`,
                })}</span>}
                <button className={`${styles.buttonControl} ${last.dnf[lane] ? styles.text : styles.danger}`} type="button" onClick={() => {
                  const dnf: Pair<boolean> = [...last.dnf];
                  dnf[lane] = !dnf[lane];
                  setRounds([...rounds.slice(0, -1), { ...last, dnf }]);
                }}>
                  {last.dnf[lane] ? t({ zh: `恢复 ${players[lane]} 成绩`, en: `Restore ${players[lane]}` })
                    : t({ zh: `将 ${players[lane]} 记为未完成`, en: `Mark ${players[lane]} DNF` })}
                </button>
              </div>
            ))}
          </div>
          <div className={styles.actions}>
            <button type="button" className={`${styles.buttonControl} btn-primary`} onClick={() => next(false)}>
              {t({ zh: '下一局', en: 'Next round' })}
            </button>
            <button type="button" className={`${styles.buttonControl} ${styles.danger}`} onClick={() => next(true)}>
              <RotateCcw size={15} />{t({ zh: '撤销本局重赛', en: 'Undo and replay' })}
            </button>
          </div>
        </>
      ) : (
        <>
          {trial ? <p className={styles.team} role="status">{turns ? t({
            zh: '用一颗魔方，A 先拧，B 用相同打乱接着拧。两人都完成后再决定让几秒。',
            en: 'Share one cube. A goes first, then B repeats the scramble. Set the handicap after both finishes.',
          }) : t({
            zh: '两人同时出发，各拧一把。都完成后再决定让几秒。只有一颗魔方时，选「轮流拧」。',
            en: 'Start together and solve once each to find the gap. Sharing one cube? Turn on Take turns.',
          })}</p> : <>
            <div className={styles.lanes}>
              {lanes.map(lane => (
                <label key={lane} className={styles.lane} data-lane={lane}>
                  <span className={styles.id}>{players[lane]}</span>
                  <span>{t({ zh: '平时用时', en: 'Typical time' })}</span>
                  <span className={styles.input}>
                    <input className={styles.inputControl} type="text" inputMode="decimal" autoComplete="off" disabled={!scramble} value={values[lane]}
                      aria-invalid={!!values[lane].trim() && parseTime(values[lane]) === null}
                      onFocus={event => event.target.select()}
                      onChange={event => {
                        const nextValues: Pair<string> = [...values];
                        nextValues[lane] = event.target.value;
                        setValues(nextValues);
                      }} />
                    {t({ zh: '秒', en: 's' })}
                  </span>
                </label>
              ))}
            </div>
            {delay && a !== null && b !== null ? (
              <div className={styles.preview}>
                <Timeline delay={delay} times={[a, b]} />
                <p role="status"><Flag size={16} />
                  {turns ? t({ zh: `${players[first]} 先拧，下一局换人先拧`, en: `${players[first]} goes first. Swap order each round.` })
                    : a === b ? t({ zh: '同时出发', en: 'Start together' })
                    : t({ zh: `${a > b ? 'A' : 'B'} 先出发 ${seconds(Math.abs(a - b))} 秒`,
                      en: `${a > b ? 'A' : 'B'} gets a ${seconds(Math.abs(a - b))} s head start` })}
                  {turns && a !== b && <span>{t({
                    zh: `${a < b ? 'A' : 'B'} 结算加 ${seconds(Math.abs(a - b))} 秒`,
                    en: `${a < b ? 'A' : 'B'} gets +${seconds(Math.abs(a - b))} s at the finish`,
                  })}</span>}
                </p>
                <p className={styles.team}>{t({
                  zh: `共同目标是在第 ${seconds(Math.max(a, b))} 秒前双双冲线。`,
                  en: `Try to both finish before ${seconds(Math.max(a, b))} s on the shared clock.`,
                })}</p>
              </div>
            ) : values.every(value => !value.trim() || parseTime(value) !== null) ? <p role="status" className={styles.team}>
              {rounds.length ? t({ zh: '填好两人的平时用时，继续本场对战。', en: 'Enter both usual times to continue this match.' })
                : t({ zh: '填好两人的平时用时，或点「试拧估时」。', en: 'Enter both usual times or choose Warm up.' })}
            </p> : <p role="alert" className={styles.error}>
              {t({ zh: '请输入 1 到 600 秒，最多两位小数。', en: 'Enter 1 to 600 seconds with up to two decimal places.' })}
            </p>}
            {suggestion && (a !== suggestion.a || b !== suggestion.b) && (
              <button type="button" className={`${styles.buttonControl} ${styles.text}`} onClick={() => setValues([seconds(suggestion.a), seconds(suggestion.b)])}>
                {turns ? t({
                  zh: `用最近 ${suggestion.count} 局轮流成绩校准，先后手各占一半`,
                  en: `Use the last ${suggestion.count} valid shared-cube rounds, weighting each order equally`,
                }) : t({ zh: `按最近 ${suggestion.count} 局同屏有效成绩的中位数校准`, en: `Use medians of the last ${suggestion.count} valid simultaneous rounds` })}
                <strong>A {seconds(suggestion.a)} s</strong><strong>B {seconds(suggestion.b)} s</strong>
              </button>
            )}
          </>}
          <div>
            <div className={styles.row}>
              <strong>{t({ zh: '三阶共用打乱', en: 'Shared 3×3 scramble' })}</strong>
              <div className={styles.actions}>
                {scramble && <RescueLink scramble={scramble} />}
                <button className={`${styles.buttonControl} ${styles.text}`} type="button" onClick={() => setScramble(practiceScramble())}>
                  <Shuffle size={15} />{t({ zh: '换打乱', en: 'Shuffle' })}
                </button>
              </div>
            </div>
            <p className={styles.scramble} dir="ltr">{scramble}</p>
          </div>
          <div className={styles.settings}>
            <BoolToggle label={t({ zh: '轮流拧', en: 'Take turns' })} value={turns} onChange={setTurns} />
            <BoolToggle label={t({ zh: '发令音', en: 'Start tones' })} value={sound} onChange={setSound} />
            {!turns && <BoolToggle label={t({ zh: '面对面', en: 'Face to face' })} value={across} onChange={setAcross} />}
            <BoolToggle label={t({ zh: '等时观察', en: '15 s inspection' })} value={inspect} onChange={setInspect} />
          </div>
          <div className={styles.prompt}>
            {interrupted && <p role="status" className={styles.error}>
              {t({ zh: '页面进入后台，本局未计分。可按原打乱重开。', en: 'Page hidden. No score recorded. Restart with the same scramble.' })}
            </p>}
            {turns && !trial && <p>{t({
              zh: '一颗魔方轮流用同一打乱。各自倒数，两把结束后再加上让秒差。',
              en: 'Share one cube and repeat the scramble. Each player gets a countdown. The handicap applies only at the end.',
            })}</p>}
            {startControls}
          </div>
        </>
      )}
      {rounds.length > 0 && (
        <details className={styles.history}>
          <MoreToggle as="summary">{t({ zh: '本场记录', en: 'Match history' })}</MoreToggle>
          <table>
            <thead><tr><th>#</th><th>A</th><th>B</th><th>{t({ zh: '冲线结果', en: 'Finish' })}</th></tr></thead>
            <tbody>{rounds.map((r, index) => (
              <tr key={index}>
                <td>{index + 1}</td>
                {lanes.map(lane => <td key={lane}>{r.dnf[lane] ? 'DNF' : seconds(r.times[lane])}
                  <small>+{seconds(r.delay[lane])}</small></td>)}
                <td>{verdict(r)}</td>
              </tr>
            ))}</tbody>
          </table>
          <p>{t({ zh: '每人列出还原秒数与让秒差。平局不加分，离开页面后记录清空。', en: 'Solve times and handicaps in seconds. Ties score no points. History clears when you leave.' })}</p>
        </details>
      )}
    </div>
  );
}
