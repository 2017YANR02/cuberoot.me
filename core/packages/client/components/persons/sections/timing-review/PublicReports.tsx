'use client';
import { useEffect, useState } from 'react';
import type { CaptureGroup, CountedAttempt, PublicReport, ScreenshotSlot } from '@cuberoot/shared/timing-review';
import { Film } from '@app-foundation/icons/lucide';
import MoreToggle from '@/components/MoreToggle';
import AppLink from '@/components/AppLink';
import { apiUrl } from '@/lib/api-base';
import { getRolePreview, useAuthUser } from '@/lib/auth-store';
import ReviewAccess, { useReviewAccount } from './ReviewAccess';
import { readShared } from './review';
import { useT } from '@/hooks/useT';
import CaptureSelect from './CaptureSelect';
import { Judgment, Measurement } from './ReviewResult';
import './review.css';

function ReportScreenshots({ id, slots }: { id: string; slots: ScreenshotSlot[] }) {
  const t = useT();
  const [kind, setKind] = useState<CaptureGroup>('frames');
  const frames = slots.filter(slot => !slot.startsWith('page-'));
  const pages = slots.filter(slot => slot.startsWith('page-'));
  const active: CaptureGroup = kind === 'pages' && pages.length ? 'pages' : frames.length ? 'frames' : 'pages';
  const shown = active === 'frames' ? frames : pages;
  return (
    <div className="trv">
      <CaptureSelect value={active} hasFrames={frames.length > 0} hasPages={pages.length > 0} onChange={setKind} />
      <div className="trv-grid">
        {shown.map(slot => {
          const src = apiUrl('/v1/timing-reports/image/' + id + '/' + slot);
          const alt = slot.endsWith('start') ? t('起表帧', 'Start frame') : t('拍表帧', 'Stop frame');
          return <div className="trv-file" key={slot}>
            <a href={src} target="_blank" rel="noreferrer"><img src={src} alt={alt} loading="lazy" referrerPolicy="no-referrer" /></a>
          </div>;
        })}
      </div>
    </div>
  );
}

export default function PublicReports({ path }: { path: string }) {
  const t = useT();
  const user = useReviewAccount();
  return <>
    <SharedReports key={path} path={path} />
    {!user && (
      <details name="attempt-actions">
        <MoreToggle as="summary" className="att-action">
          <Film size={19} aria-hidden />
          <span>{t('数帧', 'Frame count')}</span>
        </MoreToggle>
        <ReviewAccess compact />
      </details>
    )}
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
      {row.screenshots && <ReportScreenshots id={row.screenshots.id} slots={row.screenshots.slots} />}
      {!!row.issues?.length && <Judgment row={row} />}
    </div>)}
  </section>;
}
