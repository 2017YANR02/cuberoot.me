'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { ScanLine } from 'lucide-react';
import { tr } from '@/i18n/tr';
import type { PhotoPixels } from '@/lib/cube-photo/detect';
import type { PhotoFit, PhotoModelInput, PhotoWorkers } from '@/lib/cube-photo/workers';

interface Props {
  workers: PhotoWorkers;
  pixels: PhotoPixels;
  lockedSize?: PhotoModelInput['lockedSize'];
  pocketStage?: PhotoModelInput['pocketStage'];
  auto: boolean;
  onStart: () => void;
  onFit: (fit: PhotoFit) => void;
}

export default function PhotoModelAssist({ workers, pixels, lockedSize, pocketStage, auto, onStart, onFit }: Props) {
  const [cached, setCached] = useState<boolean>();
  const [status, setStatus] = useState<'ready' | 'busy' | 'miss' | 'error'>('ready');
  const [progress, setProgress] = useState<number>();
  const cancel = useRef<() => void>(undefined);

  function start(cacheOnly = false) {
    if (cancel.current) return;
    onStart();
    setStatus('busy');
    setProgress(undefined);
    let finished = false;
    const { width, height, data } = pixels;
    const stop = workers.enhance({ width, height, data, lockedSize, pocketStage }, message => {
      if (message.type === 'progress') { setProgress(message.percent); return; }
      finished = true; cancel.current = undefined;
      if (message.type === 'fit') { onFit(message); return; }
      setCached(message.type === 'miss');
      setStatus(message.type === 'uncached' ? 'ready' : message.type);
    }, cacheOnly);
    if (!finished) cancel.current = stop;
  }

  // A manual edit unmounts this control and immediately stops its worker.
  const startIfNeeded = useEffectEvent(() => { if (auto) start(true); });
  useEffect(() => {
    let active = true;
    void workers.modelReady().then(ready => {
      if (!active) return;
      setCached(ready);
      if (ready) startIfNeeded();
    });
    return () => { active = false; cancel.current?.(); cancel.current = undefined; };
  }, [workers, pixels]);

  if (cached === undefined) return null;
  return <div className="cube-photo-enhance cube-photo-note">
    {status === 'busy' ? <>
      <span role="status">{progress !== undefined && progress < 100
        ? tr({ zh: '正在加载模型', en: 'Loading models' }) + ' ' + progress + '%'
        : tr({ zh: '正在增强识别…', en: 'Running enhanced recognition…' })}</span>
      <button type="button" className="cube-photo-retry" onClick={() => {
        cancel.current?.(); cancel.current = undefined; setStatus('ready');
      }}>{tr({ zh: '取消', en: 'Cancel' })}</button>
    </> : status === 'miss' ?
      <span role="status">{tr({ zh: '增强识别也未能确定状态。请拍清三个面，或手动校正。', en: 'Still uncertain. Show three unobstructed faces or adjust manually.' })}</span>
    : <>
      {status === 'error' && <span role="alert">{tr({ zh: '增强识别未完成，可重试或手动校正。', en: 'Enhanced recognition failed. Retry or adjust manually.' })}</span>}
      <button type="button" className="cube-photo-action" onClick={() => start()}><ScanLine size={16} />
        {tr({ zh: '增强识别', en: 'Enhance recognition' })}</button>
      {!cached && <span>{tr({ zh: '请拍全三个面。首次下载约 108 MB，照片仅在本机处理。', en: 'Show all three faces in full. First download about 108 MB. Photos stay on your device.' })}</span>}
    </>}
  </div>;
}
