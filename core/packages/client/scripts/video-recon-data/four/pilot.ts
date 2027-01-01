// Runs in a local, network-isolated Chromium worker, matching the website's
// display-space sampling (including the browser's color conversion).
import { reviewFrames } from '../../../lib/video-recon/multi/decode';
import { createSurvey } from './survey';

self.onmessage = async ({
  data: { file, start, end },
}: MessageEvent<{ file: File; start: number; end: number }>) => {
  try {
    const pilot = createSurvey(start, end);
    for await (const frame of reviewFrames({ file, event: '444', start, end, scramble: '' })) pilot.add(frame);
    postMessage(pilot.finish());
  } catch (err) {
    postMessage({ error: err instanceof Error ? err.message : 'Preview decoding failed' });
  }
};
