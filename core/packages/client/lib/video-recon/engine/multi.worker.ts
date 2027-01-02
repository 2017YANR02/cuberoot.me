import { loadKernel } from '../multi/native/kernel';
import { previewSamples, trackingPreview } from '../multi/cube-preview';
import { createAnalyzer } from '../multi/analysis';
import type { MultiPacket } from '../multi/client';
import { reviewFrames } from '../multi/decode';
import { skewbRetry } from '../multi/skewb-retry';
import { hasCubePreview, reviewCubeEvent, MULTI_ISSUES, type MultiIssue, type MultiProgress, type MultiReviewRequest } from '../multi/types';

const send = (packet: MultiPacket) => self.postMessage(packet);

self.onmessageerror = () => send({ type: 'failure', issue: 'decode', frameTimes: [] });
self.onmessage = async ({ data }: MessageEvent<MultiReviewRequest>) => {
  self.onmessage = null;
  const frameTimes: number[] = [];
  let previous: MultiProgress | undefined;
  let preview: MultiProgress['preview'];
  let lastUpdate = -Infinity;
  const progress = (next: MultiProgress) => {
    const now = performance.now();
    const boundary = next.fraction === 1 || (next.phase === 'decoding' && next.fraction === .65) ||
      (next.phase === 'tracking' && (next.trackingFrame || next.preview));
    if (previous && (next.fraction < previous.fraction ||
        (next.phase === previous.phase && now - lastUpdate < 50 && !boundary))) return;
    previous = next;
    lastUpdate = now;
    send({ type: 'progress', progress: preview ? { ...next, preview } : next });
  };
  let fallback: MultiIssue = 'engine';
  try {
    const { event, scramble, start, end } = data;
    if (reviewCubeEvent(event) && (scramble.trim() || event === '444')) {
      const { reviewTrackedCube } = await import('../multi/native/review');
      const result = await reviewTrackedCube(data, progress);
      if (result) return send({ type: 'result', result });
    }
    const showGrid = !!scramble.trim() && hasCubePreview(event);
    let sampledAt = -Infinity;
    let samples: ReturnType<typeof previewSamples> | undefined;
    const kernel = await loadKernel();
    const replay = kernel.play.bind(kernel);
    const retry = skewbRetry(data, progress, replay);
    const analyzer = createAnalyzer(event, scramble, retry.progress, end - start, showGrid
      ? (...args) => samples?.observe(...args) : undefined, replay);
    if (showGrid) samples = previewSamples(end - start, analyzer.puzzle, sample => {
      preview = sample;
      if (previous) progress({ ...previous, phase: sample.candidate ? 'searching' : 'tracking' });
    });
    progress({ phase: 'decoding', fraction: 0, frames: 0 });
    fallback = 'decode';
    // Only request the full-rate retry when it can be verified. The
    // existing corner and square trackers can also use it without a setup.
    const needsSetup = event === 'pyram' || event === 'skewb';
    const sampling = analyzer.addDense && (!needsSetup || scramble.trim()) ? { denseFps: 60 as const } : undefined;
    for await (const frame of reviewFrames(data, sampling)) {
      fallback = 'engine';
      analyzer.addDense?.(frame);
      if (!frame.extra) {
        const pose = analyzer.add(frame);
        samples?.add(frame);
        if (showGrid && pose && performance.now() - sampledAt >= 120) {
          const sample = trackingPreview(frame, pose, analyzer.puzzle);
          if (sample) {
            sampledAt = performance.now();
            preview = sample;
          }
        }
        frameTimes.push(frame.time);
      }
      progress({ phase: 'decoding', fraction: .65 * (frame.time - start) / (end - start), frames: frameTimes.length });
      fallback = 'decode';
    }
    if (!frameTimes.length) return send({ type: 'failure', issue: 'insufficient', frameTimes });
    fallback = 'engine';
    progress({ phase: 'decoding', fraction: .65, frames: frameTimes.length });
    send({ type: 'result', result: await retry.finish(analyzer, sampling) });
  } catch (error) {
    // Never surface arbitrary decoder exceptions, local filenames or media.
    const issue = error instanceof Error && 'issue' in error ? error.issue : undefined;
    send({ type: 'failure', issue: MULTI_ISSUES.find(value => value === issue) ?? fallback, frameTimes });
  }
};
