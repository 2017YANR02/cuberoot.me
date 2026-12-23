'use client';

import { useEffect, useState } from 'react';
import { reviewKey, type CountedAttempt } from '@cuberoot/shared/timing-review';
import { useT } from '@/hooks/useT';
import { getRolePreview, useAuthUser } from '@/lib/auth-store';
import { tr } from '@/i18n/tr';
import type { WcaCompetition } from '@/lib/wca-person-api';
import { AttemptHeading } from './ReviewResult';
import { readShared, states } from './review';
import { SharedReports } from './PublicReports';
import SettingsDialog from '@/components/SettingsDialog';
import { AttemptMedia } from './PhotoSharing';

export function useCountedAttempts(person: string, revision: number) {
  const user = useAuthUser();
  const viewerKey = user?.uid && !getRolePreview() ? `${user.uid}:${user.wcaId ?? ''}` : '';
  const [attempts, setAttempts] = useState<CountedAttempt[] | null>(null);
  const [retry, setRetry] = useState(0);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let request: AbortController | undefined;
    function refresh() {
      request?.abort();
      const { signal } = request = new AbortController();
      setFailed(false);
      readShared(encodeURIComponent(person) + '/attempts', signal).then(res => res.json()).then(rows => {
        if (!Array.isArray(rows)) throw new Error('Invalid attempts');
        if (!signal.aborted) setAttempts(rows);
      }).catch(() => { if (!signal.aborted) setFailed(true); });
    }
    refresh();
    window.addEventListener('focus', refresh);
    return () => { request?.abort(); window.removeEventListener('focus', refresh); };
  }, [person, revision, retry, viewerKey]);

  return { attempts, failed, reload: () => setRetry(n => n + 1) };
}

export default function CountedAttempts({ attempts, failed, reload, competitions, view }: ReturnType<typeof useCountedAttempts> & {
  competitions: ReadonlyMap<string, WcaCompetition>; view: (row: CountedAttempt) => void;
}) {
  const t = useT();
  return <section className="trv trv-report">
    <div className="trv-bar">
      <strong>{t('已数帧的还原', 'Counted attempts')}{attempts && ' (' + attempts.length + ')'}</strong>
      {failed && <button type="button" className="btn-secondary" onClick={reload}>
        {t('重新读取', 'Retry')}</button>}
    </div>
    {!attempts && !failed && <small role="status">{t('正在读取…', 'Loading…')}</small>}
    {attempts?.length === 0 && <small>{t('该选手暂无数帧记录', 'No attempts have been reviewed yet.')}</small>}
    {!!attempts?.length && <div className="trv-list trv-report-scroll">
      {attempts.map(row => (
        <div key={reviewKey(row)} className="trv-item trv-counted">
          <AttemptHeading row={row} competition={competitions.get(row.compId)} />
          {row.start != null && row.end != null && <span>
            {t('起表', 'Start')} #{row.start}　{t('拍表', 'Stop')} #{row.end}
          </span>}
          <button type="button" className="btn-secondary" onClick={() => view(row)}>
            <span className={row.state === 'clear' ? 'trv-clear-label' : undefined}>
              {row.state === 'published' ? t('查看举报', 'View reports')
                : row.state === 'pending' ? t('已数帧', 'Counted') : tr(states[row.state])}
            </span>
          </button>
        </div>
      ))}
    </div>}
  </section>;
}

export function AttemptDetails({ person, row, competition, close, start }: {
  person: string; row: CountedAttempt; competition?: Pick<WcaCompetition, 'name' | 'country_iso2' | 'start_date'>; close: () => void; start?: () => void;
}) {
  const t = useT();
  return <SettingsDialog heading label={t('数帧结果', 'Frame count results')} panelClassName="trv-editor" onClose={close}>
    <div className="trv">
      <AttemptHeading row={row} competition={competition} />
      <SharedReports initial={row} path={[person, row.compId, row.eventId, row.round, row.attempt].map(encodeURIComponent).join('/')} />
      <AttemptMedia person={person} row={row} />
      {start && <div className="trv-bar"><button type="button" className="btn-secondary" onClick={start}>
        {t('新增我的数帧记录', 'Add my own frame count')}</button></div>}
    </div>
  </SettingsDialog>;
}
