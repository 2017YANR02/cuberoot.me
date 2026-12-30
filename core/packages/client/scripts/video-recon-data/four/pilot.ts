// Runs in a local, network-isolated Chromium worker, matching the website's
// display-space sampling (including the browser's color conversion).
import { reviewFrames } from '../../../lib/video-recon/multi/decode';
import { createFocusPilot, focusBox } from '../../../lib/video-recon/multi/four-focus';

self.onmessage = async ({
  data: { file, start, end },
}: MessageEvent<{ file: File; start: number; end: number }>) => {
  try {
    const pilot = createFocusPilot();
    const samples = Math.min(157, Math.ceil((end - start) * 8)),
      skip = (end - start) / samples;
    let next = start,
      frames = 0;
    for await (const frame of reviewFrames({ file, event: '444', start, end, scramble: '' })) {
      frames++;
      if (frame.time < next - 1e-6) continue;
      next += skip;
      pilot.add(frame);
    }
    postMessage({
      frames,
      crop: focusBox(pilot) ?? { x: 0, y: 0, width: 1, height: 1 },
      summary: pilot.summarize(),
    });
  } catch (err) {
    postMessage({ error: err instanceof Error ? err.message : 'Preview decoding failed' });
  }
};
