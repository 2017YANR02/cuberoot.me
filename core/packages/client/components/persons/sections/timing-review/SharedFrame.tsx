'use client';
import { useEffect, useState } from 'react';
import type { GrantedMedia, GrantedPhoto } from '@cuberoot/shared/timing-review';
import { useT } from '@/hooks/useT';
import { readFile } from './review';

export default function SharedFrame({ source, alt }: { source: GrantedPhoto | GrantedMedia; alt: string }) {
  const t = useT();
  const [load, setLoad] = useState(source.mime.startsWith('image/'));
  const [url, setUrl] = useState('');
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!load) return;
    const controller = new AbortController();
    let href = '';
    const media = readFile(source, controller.signal);
    media.then(blob => {
      if (controller.signal.aborted) return;
      href = URL.createObjectURL(blob);
      setUrl(href);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => { controller.abort(); if (href) URL.revokeObjectURL(href); };
  }, [source, load]);
  if (!load) return <button type="button" className="btn-secondary" onClick={() => setLoad(true)}>
    {alt} ({(source.size / 1048576).toFixed(1)} MiB)</button>;
  if (!url) return <small>{failed ? t('读取失败', 'Load failed') : t('正在读取…', 'Loading…')}</small>;
  if (source.mime.startsWith('video/')) {
    return <video controls playsInline preload="metadata" src={url} aria-label={alt} />;
  }
  return <a href={url} target="_blank" rel="noreferrer"><img alt={alt} src={url} /></a>;
}
