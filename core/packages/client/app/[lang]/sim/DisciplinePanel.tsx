'use client';

import { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Plus } from '@app-foundation/icons/lucide';
import { checkTimerFmcSolvedness, parseTimerFmcSolution, type TimerFmcSolvedness } from '@cuberoot/shared/timer';
import { useT } from '@/hooks/useT';
import { eventDisplayName } from '@/lib/wca-events';
import { tnoodleRandomScramble } from '@/lib/cubing-scramble';
import type { Discipline } from '@/lib/wca-hardware/events';
import type { KeyMove } from './keymap';

export type Board = { setup: string; alg: string; step: number };

function FewestMoves({ setup, alg }: Board) {
  const t = useT();
  const parsed = parseTimerFmcSolution(alg);
  const [status, setStatus] = useState<TimerFmcSolvedness | 'pending'>();
  const revision = useRef(0);
  useEffect(() => {
    setStatus(undefined);
    return () => { revision.current++; };
  }, [setup, alg]);
  const check = async () => {
    if (parsed.kind !== 'parsed') return;
    const run = ++revision.current;
    setStatus('pending');
    const result = await checkTimerFmcSolvedness(setup, parsed).catch(() => 'unchecked' as const);
    if (run === revision.current) setStatus(result);
  };
  return <>
    <output>{parsed.kind === 'invalid' ? t('无法识别 ', 'Unknown move ') + parsed.token
      : (parsed.kind === 'parsed' ? parsed.count : 0) + ' OBTM'}</output>
    <button type="button" disabled={parsed.kind !== 'parsed' || status === 'pending'} onClick={check}>
      {t('检查还原', 'Check solution')}
    </button>
    {status && <span role="status">{status === 'solved' ? t('已还原', 'Solved')
      : status === 'unsolved' ? t('未还原', 'Unsolved')
        : status === 'pending' ? t('检查中…', 'Checking…') : t('暂时无法检查', 'Check unavailable')}</span>}
  </>;
}

function OneHand({ turn, disabled }: { turn: (k: KeyMove) => void; disabled: boolean }) {
  const t = useT();
  const [left, setLeft] = useState(true);
  const faces = left ? ['L', 'U', 'R', 'F', 'D', 'B'] : ['R', 'U', 'L', 'F', 'D', 'B'];
  return <>
    <select className="sim-puzzle-select" aria-label={t('用手', 'Solving hand')}
      value={left ? 'left' : 'right'} onChange={e => setLeft(e.target.value === 'left')}>
      <option value="left">{t('左手', 'Left hand')}</option>
      <option value="right">{t('右手', 'Right hand')}</option>
    </select>
    <div className="sim-thumb-pad" data-side={left ? 'left' : 'right'}>
      {[false, true].flatMap(reverse => faces.map(sign =>
        <button key={sign + reverse} type="button" disabled={disabled} onClick={() => turn({ sign, reverse })}>
          {sign}{reverse && "'"}</button>))}
    </div>
  </>;
}

const sessionKey = 'sim.multi-blind.v1';
function savedBoards(current: Board): { at: number; boards: Board[] } | null {
  try {
    // Never let another link pick up a previous set of attempts.
    const value = JSON.parse(sessionStorage.getItem(sessionKey) || 'null');
    if (!Number.isInteger(value?.at) || !Array.isArray(value.boards) || value.boards.length < 2) return null;
    if (!value.boards.every((b: Board | null) => b && typeof b.setup === 'string' &&
      typeof b.alg === 'string' && Number.isFinite(b.step) && b.step >= 0)) return null;
    const saved = value.boards[value.at];
    return saved?.setup === current.setup && saved.alg === current.alg ? value : null;
  } catch { return null; }
}

/** Preserve the actual playback cursor as well as the text. Move drafts
 * can be newer than the URL while the last dial or layer is still moving. */
function MultiBlind({ current, load, disabled, blind }: {
  current: Board; load: (position: Board) => Promise<void>; disabled: boolean; blind: boolean;
}) {
  const t = useT();
  const [boards, setBoards] = useState<Board[]>([current, { setup: '', alg: '', step: 0 }]);
  const [at, setAt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const latest = useRef(current);
  latest.current = current;
  const request = useRef(0);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (ready || disabled) return;
    const stored = savedBoards(current);
    if (stored) {
      setBoards(stored.boards);
      setAt(stored.at);
      const board = stored.boards[stored.at];
      if (board.step !== current.step) void load(board);
    }
    setReady(true);
  }, [current, disabled, load, ready]);
  const { setup, alg, step } = current;
  useEffect(() => {
    if (!ready || busy || disabled) return;
    const all = boards.slice();
    all[at] = { setup, alg, step };
    try { sessionStorage.setItem(sessionKey, JSON.stringify({ at, boards: all })); }
    catch { /* A storage restriction must not interrupt a solve. */ }
  }, [ready, busy, disabled, boards, at, setup, alg, step]);
  useEffect(() => () => { ++request.current; }, []);
  const change = async (index: number) => {
    if (index === at || disabled || busy) return;
    const run = ++request.current;
    setBusy(true);
    setFailed(false);
    try {
      const next = boards.slice();
      if (!next[index]) {
        const setup = await tnoodleRandomScramble('333mbf');
        if (!setup) throw new Error('No scramble');
        next[index] = { setup, alg: '', step: 0 };
      }
      if (run !== request.current) return;
      next[at] = latest.current;
      await load(next[index]);
      if (run !== request.current) return;
      setBoards(next);
      setAt(index);
    } catch {
      if (run === request.current) setFailed(true);
    } finally {
      if (run === request.current) setBusy(false);
    }
  };
  return <>
    <select className="sim-puzzle-select" aria-label={t('当前魔方', 'Current cube')} value={at} disabled={busy || disabled}
      onChange={e => void change(+e.target.value)}>
      {boards.map((_, i) => <option key={i} value={i}>{i + 1} / {boards.length}</option>)}
    </select>
    <button type="button" disabled={disabled || busy} onClick={() => void change((at + 1) % boards.length)}>
      {t('下一颗', 'Next cube')}
    </button>
    {!blind && <button type="button" disabled={disabled || busy} onClick={() => void change(boards.length)}>
      <Plus size={14}/>{t('加一颗', 'Add cube')}
    </button>}
    {failed && <span role="alert">{t('未能载入，请重试', 'Could not load cube. Retry.')}</span>}
    <small>{t('本标签页保留各颗进度，链接只分享当前魔方。', 'This session keeps every cube. Links share the current one.')}</small>
  </>;
}

export default function DisciplinePanel({ event, blind, onBlindChange, current, load, turn, disabled }: {
  event: Discipline; blind: boolean; onBlindChange: (hide: boolean) => void;
  current: Board; load: (position: Board) => Promise<void>; turn: (key: KeyMove) => void; disabled: boolean;
}) {
  const t = useT();
  const Icon = blind ? Eye : EyeOff;
  return <div className="sim-actions sim-discipline">
    <strong>{t(eventDisplayName(event, true), eventDisplayName(event, false))}</strong>
    {event === '333fm' ? <FewestMoves {...current}/> : event === '333oh'
      ? <OneHand turn={turn} disabled={disabled}/> : <>
        <button type="button" aria-pressed={blind} onClick={() => onBlindChange(!blind)}>
          <Icon size={15}/>{blind ? t('查看结果', 'Reveal') : t('遮住颜色', 'Hide colors')}
        </button>
        {event === '333mbf' && <MultiBlind current={current} load={load} disabled={disabled} blind={blind}/>}
      </>}
  </div>;
}
