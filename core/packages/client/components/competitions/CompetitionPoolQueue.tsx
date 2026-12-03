import { useEffect, useRef, useState } from 'react';
import { useT } from '@/hooks/useT';
import { actCompetitionSupervisionQueue, getCompetitionSupervisionQueue, type CompetitionPoolAssignment } from '@/lib/online-competition-api';
import { competitionErrorMessage } from './competition-error';

export function CompetitionPoolQueue({ competitionId, duel, onChange }: {
  competitionId: string; duel: boolean; onChange(assignment: CompetitionPoolAssignment | null): void;
}) {
  const t = useT();
  const [queue, setQueue] = useState<Awaited<ReturnType<typeof getCompetitionSupervisionQueue>>>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [unavailable, setUnavailable] = useState(false);
  const [revision, setRevision] = useState(0);
  const retry = useRef<{ operation: 'claim' | 'release'; key: string } | null>(null);
  useEffect(() => {
    let active = true;
    let pending = false;
    async function load() {
      if (pending || document.visibilityState !== 'visible') return;
      pending = true;
      try {
        const next = await getCompetitionSupervisionQueue(competitionId);
        if (active) { setQueue(next); setUnavailable(false); }
      } catch {
        if (active) setUnavailable(true);
      } finally { pending = false; }
    }
    void load();
    const timer = setInterval(() => void load(),4000);
    return () => { active = false; clearInterval(timer); };
  },[competitionId,revision]);

  async function act(operation: 'claim' | 'release') {
    if (busy) return;
    if (retry.current?.operation !== operation) retry.current = {operation,key:crypto.randomUUID()};
    setBusy(true); setError('');
    try {
      const {assignment} = await actCompetitionSupervisionQueue(competitionId,operation,retry.current.key);
      retry.current = null;
      setQueue(current => current && {...current,assignment});
      onChange(assignment);
    } catch (cause) {
      setError(competitionErrorMessage(cause,t('未能更新分配，请重试。','Could not update the assignment. Retry.')));
    } finally { setBusy(false); setRevision(value => value + 1); }
  }

  return <section className="competition-toolbar" aria-label={t('机构监督队列','Organization supervision queue')}>
    {queue ? <>
      <span role="status">{!queue.active ? t('监督队列尚未开放或已关闭。','The supervision queue is closed.')
        : queue.assignment ? t('已分配给你','Assigned to you')
          : duel ? t(`${queue.waiting} 桌等待裁判`,`${queue.waiting} tables awaiting a referee`)
            : t(`${queue.waiting} 位选手等待裁判`,`${queue.waiting} entrants awaiting a referee`)}</span>
      {queue.active && !queue.assignment && <button type="button" className="competition-primary"
        disabled={busy || unavailable || queue.waiting === 0} onClick={() => void act('claim')}>
        {duel ? t('领取下一桌','Claim next table') : t('领取下一席','Claim next seat')}
      </button>}
      {queue.active && queue.assignment?.releasable && <button type="button" className="competition-secondary"
        disabled={busy || unavailable} onClick={() => void act('release')}>{t('释放未开赛分配','Release unstarted assignment')}</button>}
    </> : !unavailable && <span role="status">{t('正在读取监督队列…','Loading the supervision queue…')}</span>}
    {unavailable && <p className="competition-error" role="alert">{t('暂时无法读取监督队列。','Could not load the supervision queue.')}</p>}
    {error && <p className="competition-error" role="alert">{error}</p>}
  </section>;
}
