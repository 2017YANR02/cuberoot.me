import { createAnalyzer } from '../multi/analysis';
import type { MultiPacket } from '../multi/client';
import { reviewFrames } from '../multi/decode';
import { MULTI_ISSUES, type MultiIssue, type MultiProgress, type MultiReviewRequest } from '../multi/types';

const send = (packet: MultiPacket) => self.postMessage(packet);

self.onmessageerror = () => send({ type: 'failure', issue: 'decode', frameTimes: [] });
self.onmessage = async ({ data }: MessageEvent<MultiReviewRequest>) => {
  self.onmessage = null;
  const frameTimes: number[] = [];
  let previous: MultiProgress | undefined;
  let lastUpdate = -Infinity;
  const progress = (next: MultiProgress) => {
    const now = performance.now();
    const boundary = next.fraction === 1 || (next.phase === 'decoding' && next.fraction === .65);
    if (previous && (next.fraction < previous.fraction ||
        (next.phase === previous.phase && now - lastUpdate < 50 && !boundary))) return;
    previous = next;
    lastUpdate = now;
    send({ type: 'progress', progress: next });
  };
  let fallback: MultiIssue = 'engine';
  try {
    const { event, scramble, start, end } = data;
    const analyzer = createAnalyzer(event, scramble, progress, end - start);
    progress({ phase: 'decoding', fraction: 0, frames: 0 });
    fallback = 'decode';
    const sampling = analyzer.addDense ? { denseFps: 60 as const } : undefined;
    for await (const frame of reviewFrames(data, sampling)) {
      fallback = 'engine';
      analyzer.addDense?.(frame);
      if (!frame.extra) {
        analyzer.add(frame);
        frameTimes.push(frame.time);
      }
      progress({ phase: 'decoding', fraction: .65 * (frame.time - start) / (end - start), frames: frameTimes.length });
      fallback = 'decode';
    }
    if (!frameTimes.length) return send({ type: 'failure', issue: 'insufficient', frameTimes });
    fallback = 'engine';
    progress({ phase: 'decoding', fraction: .65, frames: frameTimes.length });
    send({ type: 'result', result: analyzer.finish() });
  } catch (error) {
    // Never surface arbitrary decoder exceptions, local filenames or media.
    const issue = error instanceof Error && 'issue' in error ? error.issue : undefined;
    send({ type: 'failure', issue: MULTI_ISSUES.find(value => value === issue) ?? fallback, frameTimes });
  }
};
