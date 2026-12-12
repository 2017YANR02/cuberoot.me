'use client';

import { useEffect, useEffectEvent, useState } from 'react';
import { tr } from '@/i18n/tr';
import type { PhotoPixels } from '@/lib/cube-photo/detect';
import type { PhotoFit, PhotoModelInput, PhotoModelMessage, PhotoWorkers } from '@/lib/cube-photo/workers';

interface Props {
  workers: PhotoWorkers;
  pixels: PhotoPixels;
  lockedSize?: PhotoModelInput['lockedSize'];
  pocketStage?: PhotoModelInput['pocketStage'];
  onCancel: () => void;
  onFit: (fit: PhotoFit) => void;
}

const failures = {
  miss: { zh: '仍未能确定魔方状态。请拍清三个面或手动校正。', en: 'Still uncertain. Show three unobstructed faces or adjust manually.' },
  overloaded: { zh: '云端繁忙，请手动校正或稍后重新选图。', en: 'The server is busy. Adjust manually or choose a photo later.' },
  timeout: { zh: '云端识别超时，请手动校正或重新选图。', en: 'Cloud recognition timed out. Adjust manually or choose a photo again.' },
  error: { zh: '云端识别未完成，请手动校正或重新选图。', en: 'Cloud recognition failed. Adjust manually or choose a photo again.' },
};

/** Mounted only after local recognition has finished without a usable result. */
export default function PhotoModelAssist({ workers, pixels, lockedSize, pocketStage, onCancel, onFit }: Props) {
  const [failure, setFailure] = useState<keyof typeof failures>();
  const receive = useEffectEvent((message: PhotoModelMessage) => {
    if (message.type === 'fit') onFit(message);
    else setFailure(message.type);
  });

  useEffect(() => {
    let active = true, stop: (() => void) | undefined;
    // Do not start an upload in a discarded mount, including Strict Mode's first pass.
    queueMicrotask(() => {
      if (!active) return;
      const { width, height, data } = pixels;
      stop = workers.enhanceCloud({ width, height, data, lockedSize, pocketStage }, message => {
        if (active) receive(message);
      });
    });
    return () => { active = false; stop?.(); };
  }, [workers, pixels, lockedSize, pocketStage]);

  return <div className="cube-photo-enhance cube-photo-note">
    {failure ? <span role={failure === 'miss' ? 'status' : 'alert'}>{tr(failures[failure])}</span> : <>
      <span role="status">{tr({ zh: '正在云端识别…', en: 'Running cloud recognition…' })}</span>
      <button type="button" className="cube-photo-retry" onClick={onCancel}>{tr({ zh: '取消', en: 'Cancel' })}</button>
    </>}
  </div>;
}
