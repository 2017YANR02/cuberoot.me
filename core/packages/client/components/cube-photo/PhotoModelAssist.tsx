'use client';

import { useEffect, useEffectEvent, useId, useRef, useState } from 'react';
import { CloudUpload, ScanLine } from 'lucide-react';
import { tr } from '@/i18n/tr';
import type { PhotoPixels } from '@/lib/cube-photo/detect';
import type { PhotoFit, PhotoModelInput, PhotoModelMessage, PhotoWorkers } from '@/lib/cube-photo/workers';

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
  const [source, setSource] = useState<'cloud' | 'local'>('local');
  const [status, setStatus] = useState<'ready' | 'busy' | 'miss' | 'error' | 'timeout' | 'overloaded'>('ready');
  const [progress, setProgress] = useState<number>();
  const cancel = useRef<() => void>(undefined);
  const cloudNotice = useId(), localNotice = useId();

  function start(mode: 'cloud' | 'local', cacheOnly = false) {
    if (cancel.current) return;
    onStart();
    setSource(mode);
    setStatus('busy');
    setProgress(undefined);
    let finished = false;
    const { width, height, data } = pixels;
    const input = { width, height, data, lockedSize, pocketStage };
    const receive = (message: PhotoModelMessage) => {
      if (message.type === 'progress') { setProgress(message.percent); return; }
      finished = true; cancel.current = undefined;
      if (message.type === 'fit') { onFit(message); return; }
      if (mode === 'local') setCached(message.type === 'miss');
      setStatus(message.type === 'uncached' ? 'ready' : message.type);
    };
    const stop = mode === 'cloud' ? workers.enhanceCloud(input, receive) : workers.enhance(input, receive, cacheOnly);
    if (!finished) cancel.current = stop;
  }

  // A manual edit unmounts this control and immediately stops its worker.
  const startIfNeeded = useEffectEvent(() => { if (auto) start('local', true); });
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
  // Cloud consent lasts for this click only. No automatic upload or retry.
  const cloud = <button type="button" className={cached ? 'cube-photo-action' : 'cube-photo-action cube-photo-primary'}
    aria-describedby={cloudNotice} onClick={() => start('cloud')}><CloudUpload size={16} />
    {tr({ zh: '云端增强', en: 'Cloud enhancement' })}</button>;
  const local = <button type="button" className="cube-photo-action" aria-describedby={localNotice}
    onClick={() => start('local')}><ScanLine size={16} />{tr({ zh: '本地增强', en: 'Enhance on device' })}</button>;
  return <div className="cube-photo-enhance cube-photo-note">
    {status === 'busy' ? <>
      <span role="status">{source === 'cloud' ? tr({ zh: '正在云端识别…', en: 'Running cloud recognition…' }) : progress !== undefined && progress < 100
        ? tr({ zh: '正在加载模型', en: 'Loading models' }) + ' ' + progress + '%'
        : tr({ zh: '正在本地识别…', en: 'Running on-device recognition…' })}</span>
      <button type="button" className="cube-photo-retry" onClick={() => {
        cancel.current?.(); cancel.current = undefined; setStatus('ready');
      }}>{tr({ zh: '取消', en: 'Cancel' })}</button>
    </> : <>
      {status === 'miss' && <span role="status">{tr({ zh: '未能确定魔方状态。请拍清三个面，或手动校正。', en: 'Still uncertain. Show three unobstructed faces or adjust manually.' })}</span>}
      {status === 'overloaded' && <span role="alert">{tr({ zh: '云端繁忙，请稍后重试或选择本地增强。', en: 'The server is busy. Retry later or enhance on your device.' })}</span>}
      {status === 'timeout' && <span role="alert">{tr({ zh: '云端识别超时，请重试或选择本地增强。', en: 'Cloud recognition timed out. Retry or enhance on your device.' })}</span>}
      {status === 'error' && <span role="alert">{tr(source === 'cloud'
        ? { zh: '云端识别未完成，请重试或选择本地增强。', en: 'Cloud recognition failed. Retry or enhance on your device.' }
        : { zh: '本地识别未完成，可重试或手动校正。', en: 'On-device recognition failed. Retry or adjust manually.' })}</span>}
      {cached ? local : cloud}
      {cached ? cloud : local}
      <span id={cloudNotice}>{tr({ zh: '点击「云端增强」会上传当前照片的缩略图（最长边不超过 640 像素），仅用于本次识别，不保存。', en: 'Cloud enhancement uploads a thumbnail up to 640 px on its longest side. It is used only for this request and is not saved.' })}</span>
      <span id={localNotice}>{tr(cached ? { zh: '本地增强无需上传照片。', en: 'On-device enhancement keeps the photo on this device.' }
        : { zh: '本地增强不上传照片，首次使用需下载约 108 MB。', en: 'On-device enhancement keeps the photo on this device and downloads about 108 MB on first use.' })}</span>
    </>}
  </div>;
}
