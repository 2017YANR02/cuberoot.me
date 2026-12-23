'use client';
import { useEffect, useState } from 'react';
import type { CountedAttempt, PublicReport } from '@cuberoot/shared/timing-review';
import AppLink from '@/components/AppLink';
import { apiUrl } from '@/lib/api-base';
import { getRolePreview, useAuthUser } from '@/lib/auth-store';
import ReviewAccess, { useReviewAccount } from './ReviewAccess';
import { readShared } from './review';
import { useT } from '@/hooks/useT';
import { Judgment, Measurement } from './ReviewResult';
import './review.css';

export default function PublicReports({ path }: { path: string }) {
  const user = useReviewAccount();
  return <>
    <SharedReports key={path} path={path} />
    {!user && <ReviewAccess compact />}
  </>;
}

export function SharedReports({ path, initial }: { path: string; initial?: CountedAttempt }) {
  const t = useT();
  const user = useAuthUser();
  const viewerKey = user?.uid && !getRolePreview() ? `${user.uid}:${user.wcaId ?? ''}` : '';
  const [reports, setReports] = useState<PublicReport[]>(initial ? [initial] : []);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    readShared(path, signal).then(res => res.json()).then(data => {
      if (!signal.aborted && Array.isArray(data)) setReports(data);
    }).catch(() => {});
    return () => controller.abort();
  }, [path, viewerKey]);
  if (!reports.length) return null;
  return <section className={initial ? 'trv' : 'trv trv-public'}>
    {!initial && <strong>{t('数帧结果', 'Frame count results')}</strong>}
    {reports.map((row, i) => <div key={i} className="trv">
      <Measurement row={row} />
      {row.reporter && <div>{t('举报人', 'Reporter')} <AppLink href={'/wca/persons/' + row.reporter}>{row.reporter}</AppLink></div>}
      {row.screenshots && <div className="trv-grid">
        {row.screenshots.slots.map(slot => {
          const src = apiUrl('/v1/timing-reports/image/' + row.screenshots!.id + '/' + slot);
          const alt = slot.endsWith('start') ? t('起表帧', 'Start frame') : t('拍表帧', 'Stop frame');
          return <div className="trv-file" key={slot}>
            <a href={src} target="_blank" rel="noreferrer"><img src={src} alt={alt} loading="lazy" referrerPolicy="no-referrer" /></a>
          </div>;
        })}
      </div>}
      {!!row.issues?.length && <Judgment row={row} />}
    </div>)}
  </section>;
}
