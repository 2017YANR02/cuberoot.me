'use client';
import { useEffect, useState } from 'react';
import type { GrantedMedia, GrantedPhoto } from '@cuberoot/shared/timing-review';
import { useT } from '@/hooks/useT';
import { readFile } from './review';

export function MediaProgress({ percent, failed, retry, label }: {
  percent: number; failed: boolean; retry: () => void; label: string;
}) {
  const t = useT();
  if (failed) return <div className="trv-bar" role="alert">
    {t('读取失败', 'Load failed')}
    <button type="button" className="btn-secondary" onClick={retry}>{t('重试', 'Retry')}</button>
  </div>;
  return <div className="trv-loading">
    <progress max={100} value={percent} aria-label={label} />
    <span>{percent}%</span>
  </div>;
}

export default function SharedFrame({ source, alt }: { source: GrantedPhoto | GrantedMedia; alt: string }) {
  const [load, setLoad] = useState(source.mime.startsWith('image/'));
  const [url, setUrl] = useState('');
  const [percent, progress] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!load) return;
    const controller = new AbortController();
    let href = '';
    const media = readFile(source, controller.signal, progress);
    media.then(blob => {
      if (controller.signal.aborted) return;
      href = URL.createObjectURL(blob);
      setUrl(href);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => { controller.abort(); if (href) URL.revokeObjectURL(href); };
  }, [source, load, attempt]);
  if (!load) return <button type="button" className="btn-secondary" onClick={() => setLoad(true)}>
    {alt} ({(source.size / 1048576).toFixed(1)} MiB)</button>;
  if (!url) return <MediaProgress percent={percent} label={alt} failed={failed}
    retry={() => { setFailed(false); progress(0); setAttempt(n => n + 1); }} />;
  if (source.mime.startsWith('video/')) {
    return <video controls playsInline preload="metadata" src={url} aria-label={alt} />;
  }
  return <a href={url} target="_blank" rel="noreferrer"><img alt={alt} src={url} /></a>;
}
