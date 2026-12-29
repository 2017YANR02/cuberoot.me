import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';
import { COMPETITION_STAGE_LIMIT_MS } from '@cuberoot/shared/timer';
import { formatWcaResult } from '@/lib/wca-format-result';
import { attemptValue } from './competition-results';
import { useT } from '@/hooks/useT';
import type { CompetitionAttemptResult } from '@/lib/online-competition-api';
import { CompetitionDnfButton } from './CompetitionPriority';
import { CompetitionTimerFace } from './CompetitionTimerFace';
import { useCompetitionTimerControls } from './useCompetitionTimerControls';

const DNF = { centiseconds: null, penalty: 'DNF' } as const;

export function CompetitionSelfTimer({ disabled, onResult, onAbandon = onResult, onPhase, allowPreStartDnf = true, project = '333', arena }: {
  disabled: boolean; project?: string; onResult: (result: CompetitionAttemptResult) => void;
  onAbandon?: (result: CompetitionAttemptResult) => void;
  onPhase?: (phase: 'solving') => void;
  allowPreStartDnf?: boolean;
  arena?: { preview: ReactNode; controls: ReactNode; stoppedHint?: string };
}) {
  const t = useT();
  const [solveAt, setSolveAt] = useState<number | null>(null);
  const [result, setResult] = useState<CompetitionAttemptResult | null>(null);
  const [now, setNow] = useState(0);
  const finished = useRef(false);
  const phase = solveAt === null ? 'waiting' : 'solve';
  const locked = disabled || result !== null;

  function finish(next: CompetitionAttemptResult, save = onResult) {
    if (finished.current) return;
    finished.current = true;
    setResult(next);
    save(next);
  }

  function start() {
    if (locked || solveAt !== null) return;
    const time = performance.now();
    setNow(time);
    setSolveAt(time);
    onPhase?.('solving');
  }

  function stop() {
    if (solveAt === null || locked) return;
    const elapsed = performance.now() - solveAt;
    finish(elapsed >= COMPETITION_STAGE_LIMIT_MS
      ? DNF : { centiseconds: Math.max(1, Math.floor(elapsed / 10)), penalty: 'none' });
  }

  const tick = useEffectEvent(() => {
    const time = performance.now();
    if (solveAt !== null && time - solveAt >= COMPETITION_STAGE_LIMIT_MS) finish(DNF);
    else setNow(time);
  });
  useEffect(() => {
    if (locked || phase !== 'solve') return;
    const interval = setInterval(() => tick(), 31);
    return () => clearInterval(interval);
  }, [locked, phase]);
  const controls = useCompetitionTimerControls({ phase, disabled: locked, onStart: start, onStop: stop });
  const centiseconds = solveAt === null ? 0 : Math.max(0, Math.floor((now - solveAt) / 10));
  const display = result ? formatWcaResult(attemptValue(result), project, 'single')
    : centiseconds ? formatWcaResult(centiseconds, project, 'single') : '0.00';
  const solving = phase === 'solve' && !result;
  const hint = !result && <p className="competition-muted">{solving ? t('按任意键或点计时数字停表。', 'Press any key or tap the time to stop.')
    : controls.ready ? t('松开起表。', 'Release to start.')
      : t('打乱后长按空格或计时区，松开起表。', 'After scrambling, hold Space or the timer, then release to start.')}</p>;
  const clock = <CompetitionTimerFace display={display} mode={result ? 'finished' : phase} disabled={locked}
    controls={controls} onStart={start} onStop={stop} />;
  const abandon = !result && <CompetitionDnfButton disabled={locked || (!solving && !allowPreStartDnf)} onConfirm={() => finish(DNF, solving ? onAbandon : onResult)} />;
  return <div className="competition-duel-timer competition-self-timer" data-arena={arena ? true : undefined} data-hide-scramble={solving || !!result || undefined}>
    <div className={arena ? 'competition-stage-center competition-timing-face' : 'competition-timing-face'} data-timer>
      <div className="competition-duel-clock">{clock}</div>
    </div>
    <div className={arena ? 'competition-stage-reading competition-ordinary-controls' : undefined}>
      {arena && !solving && !result && <div className="competition-timing-net">{arena.preview}</div>}
      {hint}
      {result && arena?.stoppedHint && <small>{arena.stoppedHint}</small>}
      {abandon}
      {arena?.controls}
    </div>
  </div>;
}
