/// <reference lib="webworker" />
import { fitPose, recognizePose } from '@cuberoot/shared/cube-photo/pose';
import { photoRecognitionSets } from '@cuberoot/shared/cube-photo/lookup';
import type { PhotoPixels } from './detect';
import { ModelCacheMiss } from '../video-recon/engine/model-cache';
import { detectPhotoModel } from './model-detector';
import type { PhotoModelMessage, PhotoWorkerReply, PhotoWorkerRequest } from './workers';

self.onmessage = async (event: MessageEvent<PhotoWorkerRequest<PhotoPixels>>) => {
  if ('cancel' in event.data) return;
  const { id, input } = event.data;
  const send = (message: PhotoModelMessage) => self.postMessage({ id, message } satisfies PhotoWorkerReply<PhotoModelMessage>);
  try {
    const start = performance.now();
    let last = -1;
    const detection = await detectPhotoModel(input, !!event.data.cacheOnly, (bytes, total) => {
      const percent = Math.floor(100 * bytes / total);
      if (percent !== last) send({ type: 'progress', percent });
      last = percent;
    });
    const pose = fitPose(detection, input);
    if (pose) {
      const recognition = recognizePose(input, pose);
      if (recognition.status === 'ok' || photoRecognitionSets(recognition).length) {
        send({ type: 'fit', pose, elapsedMs: Math.round(performance.now() - start) });
        return;
      }
    }
    send({ type: 'miss' });
  } catch (error) { send(error instanceof ModelCacheMiss ? { type: 'uncached' } : { type: 'error' }); }
};
