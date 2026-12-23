'use client';
import { useEffect, useState } from 'react';
import type { GrantedPhoto, SharedAttachment } from '@cuberoot/shared/timing-review';
import { useT } from '@/hooks/useT';
import { readFile, readShared } from './review';

export default function SharedFrame({ source, alt }: { source: string | SharedAttachment | GrantedPhoto; alt: string }) {
  const t = useT();
  const [load, setLoad] = useState(typeof source === 'string' || 'shareId' in source);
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
