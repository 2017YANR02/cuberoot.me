'use client';

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { COMPETITION_STAGE_LIMIT_MS, inspectionPenalty } from '@cuberoot/shared/timer';
import { useT } from '@/hooks/useT';
import { TimingSurface } from '@cuberoot/timer-ui';
import { competitionErrorMessage } from './competition-error';
import { formatWcaResult } from '@/lib/wca-format-result';
import { attemptValue } from './competition-results';
import { persistItem } from '@/lib/safe-storage';
import { recordCompetitionDuel, setCompetitionDuelPhase, type CompetitionAttemptResult, type CompetitionDuel } from '@/lib/online-competition-api';

import type { Readout } from './CompetitionArenaParts';
import { CompetitionDnfButton } from './CompetitionPriority';
import { CompetitionTimerFace } from './CompetitionTimerFace';
import { useCompetitionTimerControls } from './useCompetitionTimerControls';
const DNF = { centiseconds: null, penalty: 'DNF' } as const;
type PendingResult = { result: CompetitionAttemptResult; key: string };

export function DuelTimer({ duel, clockOffset, onSaved, onReadout, preview }: {
  duel: CompetitionDuel; clockOffset: number; onSaved: () => void; onReadout?: (readout: Readout | null) => void; preview?: ReactNode;
}) {
  const t = useT();
  const [localPhase, setLocalPhase] = useState<{ inspectAt: string | null; solveAt: string | null }>({ inspectAt: null, solveAt: null });
  const [clock, setClock] = useState(0);
  const [pending, setPending] = useState<PendingResult | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const requestActive = useRef(false);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const abandonKey = useRef<string>(undefined);
  const key = `competition-duel-result:${duel.id}:${duel.gameNumber}`;
  const authority = duel.activeGame?.authoritativeTiming === true;
  const inspectAt = duel.activeGame?.inspectAt ?? localPhase.inspectAt;
  const solveAt = duel.activeGame?.solveAt ?? localPhase.solveAt;
  const limit = duel.activeGame?.inspectionSeconds ?? 15;
  const deadline = authority && duel.activeGame?.scrambleDeadlineAt ? Date.parse(duel.activeGame.scrambleDeadlineAt) : null;
  const now = clock ? clock + clockOffset : Date.parse(duel.serverNow);
  const inspection = inspectAt ? Math.max(0, now - Date.parse(inspectAt)) : 0;
  const inspectionStatus = inspectionPenalty(inspection, limit);
  const expired = solveAt ? now - Date.parse(solveAt) >= COMPETITION_STAGE_LIMIT_MS
    : inspectAt ? inspectionStatus === 'DNF' : deadline !== null && now >= deadline;

  useEffect(() => {
    if (pending || saved) return;
    const tick = () => setClock(performance.now());
    tick();
    const timer = setInterval(tick, solveAt ? 31 : 100);
    return () => clearInterval(timer);
  }, [pending, saved, solveAt]);
  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(key) ?? 'null') as PendingResult | null;
      if (stored && typeof stored.key === 'string' && ['none', '+2', 'DNF'].includes(stored.result?.penalty)
        && (stored.result.centiseconds === null || Number.isSafeInteger(stored.result.centiseconds))) setPending(stored);
    } catch { /* The current tab can still record this game. */ }
  }, [key]);

  function queue(result: CompetitionAttemptResult) {
    const submission = { result, key: crypto.randomUUID() };
    setPending(submission);
    persistItem(key, JSON.stringify(submission));
    return submission;
  }

  async function submit(submission: PendingResult) {
    if (requestActive.current || saved) return;
    requestActive.current = true;
    setBusy(true); setError('');
    try {
      const response = await recordCompetitionDuel(duel.id, duel.gameNumber, submission.result, submission.key);
      setPending({ ...submission, result: response.result });
      setSaved(true);
      try { localStorage.removeItem(key); } catch { /* The result is already on the server. */ }
      onSaved();
    } catch (cause) { setError(competitionErrorMessage(cause, t('本局成绩提交失败，请重试。', 'Could not submit this game result. Try again.'))); }
    finally { requestActive.current = false; setBusy(false); }
  }

  async function changePhase(phase: 'inspecting' | 'solving' | 'timeout' | 'abandoned') {
    if (requestActive.current || pending || saved) return;
    requestActive.current = true;
    setBusy(true); setError('');
    const localNow = new Date(performance.now() + clockOffset).toISOString();
    try {
      const response = phase === 'abandoned'
        ? await setCompetitionDuelPhase(duel.id, duel.gameNumber, phase, abandonKey.current ??= crypto.randomUUID())
        : await setCompetitionDuelPhase(duel.id, duel.gameNumber, phase);
      if (response?.result) {
        setPending({ result: response.result, key: '' });
        setSaved(true);
        onSaved();
        return;
      }
      if (phase === 'timeout') return;
      setLocalPhase({
        inspectAt: response?.inspectAt ?? inspectAt ?? localNow,
        solveAt: response?.solveAt ?? (phase === 'solving' ? localNow : null),
      });
    } catch (cause) {
      setError(competitionErrorMessage(cause, phase === 'abandoned'
        ? t('放弃提交失败，请重试。', 'Could not submit the DNF. Try again.')
        : t('计时状态同步失败，请重试。', 'Could not sync timing. Try again.')));
    }
    finally { requestActive.current = false; setBusy(false); }
  }

  function stop() {
    if (pending || saved || requestActive.current || !solveAt) return;
    const elapsed = performance.now() + clockOffset - Date.parse(solveAt);
    if (elapsed >= COMPETITION_STAGE_LIMIT_MS) { void changePhase('timeout'); return; }
    const centiseconds = Math.max(1, Math.floor(elapsed / 10));
    // Migrated games already in progress keep their original client-side inspection penalty.
    const legacyPenalty = inspectAt && !authority ? inspectionPenalty(Date.parse(solveAt) - Date.parse(inspectAt), limit) : 'ok';
    queue(legacyPenalty === 'DNF' ? DNF : { centiseconds, penalty: legacyPenalty === '+2' ? '+2' : 'none' });
  }

  // A client clock estimate can lead the service clock. Ask the service to
  // adjudicate instead of submitting a voluntary DNF when the display expires.
  const enforceExpiry = useEffectEvent(() => { void changePhase('timeout'); });
  useEffect(() => {
    if (!authority || !expired || pending || saved) return;
    enforceExpiry();
    const retry = setInterval(() => enforceExpiry(), 1000);
    return () => clearInterval(retry);
  }, [authority, expired, pending, saved]);

  const locked = !!pending || saved || busy || expired;
  const start = () => { void changePhase('solving'); };
  const controls = useCompetitionTimerControls({ phase: solveAt ? 'solve' : 'waiting',
    disabled: locked, onStart: start, onStop: stop });

  const result = pending?.result;
  useLayoutEffect(() => {
    if (result) onReadout?.({ stage: 'finished', result });
    else if (solveAt) onReadout?.({ stage: 'running', at: Date.parse(solveAt) - clockOffset });
    else if (inspectAt) onReadout?.({ stage: 'inspecting', at: Date.parse(inspectAt) - clockOffset });
    else onReadout?.(null);
  }, [result, solveAt, inspectAt, clockOffset, onReadout]);
  const elapsedCentiseconds = solveAt ? Math.max(0, Math.floor((now - Date.parse(solveAt)) / 10)) : 0;
  const display = result ? formatWcaResult(attemptValue({ ...result, penalty: result.penalty === '+2' ? 'none' : result.penalty }), duel.project, 'single') + (result.penalty === '+2' ? ' +2' : '')
    : expired ? 'DNF' : solveAt ? (elapsedCentiseconds ? formatWcaResult(elapsedCentiseconds, duel.project, 'single') : '0.00')
      : inspectAt ? inspectionStatus === '+2' ? '+2' : `${Math.max(0, Math.ceil((limit * 1000 - inspection) / 1000))}s`
        : '0.00';

  const running = !!solveAt && !pending && !expired;
  return <div className="competition-duel-timer" data-hide-scramble={running || !!pending || undefined}>
    <div className="competition-stage-center competition-timing-face" data-timer>
      <div className="competition-duel-clock">
        <TimingSurface surfaceRef={surfaceRef} className="competition-duel-timing-surface"
          phase={pending || expired ? 'stopped' : running ? 'running' : controls.ready ? 'ready' : 'idle'}
          colorClass={display === 'DNF' ? 'dnf' : running ? 'running' : controls.ready ? 'ready' : ''}
          digits={<CompetitionTimerFace display={display} mode={pending || expired ? 'finished' : running ? 'solve' : 'waiting'}
            disabled={locked} controls={controls} onStart={start} onStop={stop} />} />
      </div>
    </div>
    <div className="competition-stage-reading competition-ordinary-controls">
      {preview && !inspectAt && !solveAt && !pending && <div className="competition-timing-net">{preview}</div>}
      {!pending && <p className="competition-muted">{running
        ? t('按任意键或点计时数字停表。', 'Press any key or tap the time to stop.')
        : controls.ready ? t('松开起表。', 'Release to start.')
          : t('打乱后长按空格或计时区，松开起表。', 'After scrambling, hold Space or the timer, then release to start.')}</p>}
      {error && <p className="competition-error" role="alert">{error}</p>}
      {pending && <button className="competition-primary competition-focus-action" type="button" disabled={busy || saved}
        onClick={() => void submit(pending)}>{t('提交本局成绩', 'Submit game result')}</button>}
      {!pending && <CompetitionDnfButton disabled={locked} onConfirm={() => {
        if (running) void changePhase('abandoned');
        else queue(DNF);
      }} />}
    </div>
  </div>;
}
