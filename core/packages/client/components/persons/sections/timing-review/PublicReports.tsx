'use client';
import { useEffect, useState } from 'react';
import type { PublicReport, SharedAttachment } from '@cuberoot/shared/timing-review';
import ReviewAccess, { useReviewAccount } from './ReviewAccess';
import { readFile, readShared } from './review';
import { formatWcaResult } from '@/lib/wca-format-result';
import { useT } from '@/hooks/useT';
import { tr } from '@/i18n/tr';
import { issueLabel, summarizeIssues } from './judging';
import './review.css';

export default function PublicReports({ path }: { path: string }) {
  const user = useReviewAccount();
  return <>
    <SharedReports key={path} path={path} />
    {!user && <ReviewAccess compact />}
  </>;
}

function SharedFrame({ source, alt }: { source: string | SharedAttachment; alt: string }) {
  const t = useT();
  const [load, setLoad] = useState(typeof source === 'string');
  const [url, setUrl] = useState('');
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!load) return;
    const controller = new AbortController();
    let href = '';
    const media = typeof source === 'string' ? readShared(source, controller.signal).then(res => res.blob())
      : readFile(source, controller.signal);
    media.then(blob => {
      if (controller.signal.aborted) return;
      href = URL.createObjectURL(blob);
      setUrl(href);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => { controller.abort(); if (href) URL.revokeObjectURL(href); };
  }, [source, load]);
  if (!load && typeof source !== 'string') return <button type="button" className="btn-secondary" onClick={() => setLoad(true)}>
    {alt} ({(source.size / 1048576).toFixed(1)} MiB)</button>;
  if (!url) return <small>{failed ? t('读取失败', 'Load failed') : t('正在读取…', 'Loading…')}</small>;
  if (typeof source !== 'string' && source.mime.startsWith('video/')) {
    return <video controls playsInline preload="metadata" src={url} aria-label={alt} />;
  }
  return <a href={url} target="_blank" rel="noreferrer"><img alt={alt} src={url} /></a>;
}

function SharedReports({ path }: { path: string }) {
  const t = useT();
  const [reports, setReports] = useState<PublicReport[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setReports([]);
    readShared(path, signal).then(res => res.json()).then(data => {
      if (!signal.aborted && Array.isArray(data)) setReports(data);
    }).catch(() => {});
    return () => controller.abort();
  }, [path]);
  if (!reports.length) return null;
  return <section className="trv-public">
    <strong>{t('数帧举报', 'Frame count reports')}</strong>
    <small>{t('用户提交，判罚以官方处理为准。', 'User reports. Official decisions take precedence.')}</small>
    {reports.map((row, i) => {
      const { rules, recommendation } = summarizeIssues(row);
      return <div key={i}>
        <span>{row.reporter || t('匿名', 'Anonymous')}  {formatWcaResult(row.value, row.eventId, 'single')}</span>
        <span>{rules} {row.issues.map(issue => tr(issueLabel(row, issue))).join(', ')}</span>
        <span>{t('建议判罚', 'Suggested penalty')} {recommendation || t('待定', 'TBD')}</span>
        <span>{t('起表', 'Start')} #{row.start}  {t('拍表', 'Stop')} #{row.end}</span>
        {row.notes && <span className="trv-public-notes">{row.notes}</span>}
        {row.images && <div className="trv-shared-frames">{['start','stop'].map(end => {
          const image = 'image/' + row.images + '/' + end;
          const alt = end === 'start' ? t('起表帧', 'Start frame') : t('拍表帧', 'Stop frame');
          return <SharedFrame key={image} source={image} alt={alt} />;
        })}</div>}
        {!!row.attachments?.length && <div className="trv-shared-frames">
          {row.attachments.map(file => <SharedFrame key={file.reportId + '/' + file.index} source={file}
            alt={(file.mime.startsWith('video/') ? t('查看视频', 'View video') : t('查看图片', 'View image')) + ' ' + (file.index + 1)} />)}
        </div>}
      </div>;
    })}
  </section>;
}
