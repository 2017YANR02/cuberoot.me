import { readVideoTimeline } from '../video-timeline';
import type { ScanJob, ScanReply } from './scan-film';
import { scan } from './stop-scan';
import { syncTurns } from './turn-scan';

const reply = (data: ScanReply) => self.postMessage(data);
self.onmessage = async ({ data }: MessageEvent<ScanJob>) => {
  try {
    const { file, duration } = data;
    const source = { file, duration, timeline: await readVideoTimeline(file) };
    const signal = new AbortController().signal;
    const result = data.kind === 'stops'
      ? await scan(source, signal, time => reply({ time }), data.withTurns)
      : await syncTurns(data.plan, source, data.view, data.start, data.stop, signal);
    reply({ result });
  } catch {
    reply({ failed: true });
  }
};
