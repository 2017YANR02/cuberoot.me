'use client';

import { useCompetitionPath } from './useCompetitionPath';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { Play } from 'lucide-react';
import type { Solve } from '@cuberoot/shared/timer';
import type { ReconSnapshot } from '@cuberoot/shared/recon-ground-truth';
import { TimerSolveDetailModal } from '@cuberoot/timer-ui';
import ReconstructActions from '@cuberoot/timer-ui/reconstruct-actions';
import { SolveRecapBodyPlaceholder } from '@cuberoot/timer-ui/solve-recap-placeholder';
import { useLang } from '@/i18n/tr';
import { useT } from '@/hooks/useT';
import { onIdle } from '@/lib/on-idle';
import { parseTimerPracticeScramble, TIMER_PRACTICE_SCRAMBLE_PARAM } from '@/lib/timer-practice-navigation';
import { useWebReconstructHost } from '@/lib/use-web-reconstruct-host';
import { getCompetitionAttemptReplay, type CompetitionReplay } from '@/lib/online-competition-api';

const loadReport = () => import('@cuberoot/timer-ui/reconstruct-report');
const ReconstructReport = dynamic(loadReport, { ssr: false, loading: SolveRecapBodyPlaceholder });

export function preloadCompetitionReconstruction() {
  return onIdle(() => {
    void loadReport().catch(() => {});
  });
}

export function replaySolve(id: string, replay: CompetitionReplay | null, localPartial = false): Solve | null {
  if (!replay?.moves.length || replay.disconnected || (replay.penalty === 'DNF' && !localPartial) || replay.penalty === 'DNS') return null;
  return {
    id, event: '333', scramble: replay.scramble, timeMs: replay.durationMs, penalty: replay.penalty === 'DNF' ? 'DNF' : replay.penalty === '+2' ? '+2' : 'ok',
    ts: replay.timestamp ? Date.parse(replay.timestamp) : 0,
    moves: replay.moves.map(({ move, elapsedMs }) => ({ m: move, ts: elapsedMs })),
    ...(replay.gyro ? { gyro: replay.gyro } : {}),
  };
}

type Intermission = { closeRequested: boolean; nextAt: number | null; waiting: string };

function ReplayWindowCountdown({ at, waiting, duel }: { at: number | null; waiting: string; duel?: boolean }) {
  const t = useT();
  const [now, setNow] = useState(() => performance.now());
  useEffect(() => {
    if (at === null) return;
    const tick = () => setNow(performance.now());
    tick();
    const interval = window.setInterval(tick, 100);
    return () => window.clearInterval(interval);
  }, [at]);
  const seconds = at === null ? 0 : Math.max(0, Math.ceil((at - now) / 1000));
  const clock = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  return <div className="competition-replay-window-countdown" data-replay-countdown>
    {at === null ? <span role="status">{waiting}</span> : <>
      <span>{duel ? t('下一局还有', 'Next game in') : t('下一把还有', 'Next attempt in')}</span>
      <time dateTime={`PT${seconds}S`}>{clock}</time>
    </>}
  </div>;
}

export function CompetitionReplayDialog({ own, opponent, number, duel, onClose, intermission, settlement = false }: {
  own: Solve | null; opponent?: Solve | null; number: number; duel?: boolean; onClose(): void; intermission?: Intermission; settlement?: boolean;
}) {
  const t = useT();
  const lang = useLang();
  const timerPath = useCompetitionPath(lang === 'zh') + '/timer';
  const host = useWebReconstructHost(settlement ? timerPath : undefined);
  const [perspective, setPerspective] = useState(own ? 'own' : 'opponent');
  const solve = perspective === 'own' ? own : opponent;
  const solveId = solve?.id;
  const [review, setReview] = useState<{ id: string; snapshot: ReconSnapshot | null }>();
  const receiveReview = useCallback((snapshot: ReconSnapshot | null) => {
    if (solveId !== undefined) setReview({ id: solveId, snapshot });
  }, [solveId]);
  if (!solve) return null;
  const title = duel ? t(`第 ${number} 局复盘`, `Game ${number} replay`) : t(`第 ${number} 把复盘`, `Attempt ${number} replay`);
  const practiceScramble = settlement && parseTimerPracticeScramble(solve.scramble);
  const practiceHref = practiceScramble && `${timerPath}?${new URLSearchParams({ [TIMER_PRACTICE_SCRAMBLE_PARAM]: practiceScramble })}`;
  const controls = own && opponent && <div className="competition-replay-perspectives" role="group" aria-label={t('复盘视角', 'Replay perspective')}>
    <button className="competition-secondary" type="button" aria-pressed={perspective === 'own'} onClick={() => setPerspective('own')}>{t('我方', 'My solve')}</button>
    <button className="competition-secondary" type="button" aria-pressed={perspective === 'opponent'} onClick={() => setPerspective('opponent')}>{t('对手', 'Opponent')}</button>
  </div>;
  const replayControls = intermission
    ? <ReplayWindowCountdown at={intermission.nextAt} waiting={intermission.waiting} duel={duel} />
    : controls;
  return <TimerSolveDetailModal
    solve={solve} index={number - 1} title={title} localize={host.localize} onClose={onClose}
    readOnlyReport closeRequested={intermission?.closeRequested}
    fullHeaderActions={settlement ? <>
      <ReconstructActions key={solve.id} host={host} solve={solve} placement="detail"
        onUseScramble={practiceHref ? () => window.open(practiceHref, '_blank', 'noopener,noreferrer') : undefined}
        snapshot={review?.id === solve.id ? review.snapshot : null} />
      {replayControls}
    </> : replayControls}
    report={<ReconstructReport key={solve.id} solve={solve} host={host} isZh={lang === 'zh'}
      hideActions={settlement} hideDate onReviewSnapshot={settlement ? receiveReview : undefined}
      pendingFallback={<SolveRecapBodyPlaceholder />} />} />;
}

export function CompetitionReplayButton({ registrationId, number, publicReplay, localReplay, children, offstage = false, settlement = false }: {
  registrationId: string; number: number; publicReplay?: boolean; localReplay?: Solve; children: ReactNode; offstage?: boolean; settlement?: boolean;
}) {
  const t = useT();
  const [solve, setSolve] = useState<Solve | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  async function open() {
    if (localReplay) { setSolve(localReplay); return; }
    setBusy(true);
    setError(false);
    try {
      const { report } = await getCompetitionAttemptReplay(registrationId, number, publicReplay);
      const next = replaySolve(`${registrationId}:${number}`, report);
      if (next) setSolve(next);
      else setError(true);
    } catch { setError(true); }
    finally { setBusy(false); }
  }
  return <>
    <button className="competition-secondary competition-replay-button" data-offstage-replay={offstage || undefined} type="button" disabled={busy} onClick={() => void open()}>
      {children} <Play size={11} aria-hidden />
      <span className="sr-only">{t(`查看第 ${number} 把复盘`, `Replay attempt ${number}`)}</span>
    </button>
    {error && <small role="alert">{t('复盘加载失败', 'Replay unavailable')}</small>}
    {solve && <CompetitionReplayDialog own={solve} number={number} settlement={settlement} onClose={() => setSolve(null)} />}
  </>;
}
