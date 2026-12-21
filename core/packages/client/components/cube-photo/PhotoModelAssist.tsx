'use client';

import { useEffect, useEffectEvent } from 'react';
import PhotoLoading from './PhotoLoading';
import { tr } from '@/i18n/tr';
import type { PhotoPixels } from '@/lib/cube-photo/detect';
import type { PhotoFit, PhotoModelInput, PhotoModelMessage, PhotoWorkers } from '@/lib/cube-photo/workers';

interface Props {
  workers: PhotoWorkers;
  pixels: PhotoPixels;
  lockedSize?: PhotoModelInput['lockedSize'];
  pocketStage?: PhotoModelInput['pocketStage'];
  onDismiss: () => void;
  onFit: (fit: PhotoFit) => void;
}

/** Mounted only after local recognition has finished without a usable result. */
export default function PhotoModelAssist({ workers, pixels, lockedSize, pocketStage, onDismiss, onFit }: Props) {
  const receive = useEffectEvent((message: PhotoModelMessage) => {
    if (message.type === 'fit') onFit(message);
    else onDismiss();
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

  return <>
    <PhotoLoading />
    <div className="cube-photo-enhance">
      <button type="button" className="cube-photo-retry" onClick={onDismiss}>{tr({ zh: '取消', en: 'Cancel' })}</button>
    </div>
  </>;
}
