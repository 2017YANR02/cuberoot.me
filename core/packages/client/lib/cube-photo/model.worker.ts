/// <reference lib="webworker" />
import { fitPose, recognizePose } from '@cuberoot/shared/cube-photo/pose';
import { photoRecognitionSets } from '@cuberoot/shared/cube-photo/lookup';
import { ModelCacheMiss } from '../video-recon/engine/model-cache';
import type { PhotoModelInput, PhotoModelMessage, PhotoWorkerReply, PhotoWorkerRequest } from './workers';

self.onmessage = async (event: MessageEvent<PhotoWorkerRequest<PhotoModelInput>>) => {
  if ('cancel' in event.data) return;
  const { id, input } = event.data;
  const send = (message: PhotoModelMessage) => self.postMessage({ id, message } satisfies PhotoWorkerReply<PhotoModelMessage>);
  try {
    const start = performance.now();
    // Cloud mode provides the detections, so it never imports the local inference runtime.
    let detection = event.data.cloud;
    if (!('cloud' in event.data)) {
      const { detectPhotoModel } = await import('./model-detector');
      let last = -1;
      detection = await detectPhotoModel(input, !!event.data.cacheOnly, (bytes, total) => {
        const percent = Math.floor(100 * bytes / total);
        if (percent !== last) send({ type: 'progress', percent });
        last = percent;
      });
    }
    if (!detection) throw new Error('missing-photo-detection');
    const pose = fitPose(detection, input, input.lockedSize);
    if (pose && (input.lockedSize === undefined || pose.puzzleSize === input.lockedSize)) {
      const recognition = recognizePose(input, pose, { pocketStage: input.pocketStage });
      const usable = recognition.status === 'ok' || photoRecognitionSets(recognition).length > 0;
      // The other bottom constraint may confirm a 2×2 grid. Never switch
      // stages or return its algorithms without the user's selection.
      const otherStage = input.pocketStage === 'last-slot' ? 'eg' : 'last-slot';
      const showPocketGrid = !usable && pose.puzzleSize === 2
        && recognizePose(input, pose, { pocketStage: otherStage }).candidates.length > 0;
      if (usable || showPocketGrid) {
        send({ type: 'fit', source: event.data.cloud ? 'cloud' : 'local', pose, elapsedMs: Math.round(performance.now() - start) });
        return;
      }
    }
    send({ type: 'miss' });
  } catch (error) { send(error instanceof ModelCacheMiss ? { type: 'uncached' } : { type: 'error' }); }
};
