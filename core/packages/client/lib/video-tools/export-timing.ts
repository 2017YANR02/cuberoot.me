import { tr } from '@/i18n/tr';
import { readVideoTimeline, type VideoTimeline } from './video-timeline';

export class VideoTimingError extends Error {}

// A cut includes frame starts in [start, end). Decoders may also return a
// previous frame whose tail overlaps the cut, including hidden pre-roll.
export function planVideoExport(source: VideoTimeline, range?: { start: number; end: number }) {
  function boundary(seconds: number) {
    const i = source.frameAt(seconds);
    return source.pts[i] < seconds - 1e-9 ? i + 1 : i;
  }
  const first = range ? boundary(range.start) : 0;
  const after = range ? boundary(range.end) : source.count;
  if (after <= first) throw new VideoTimingError(tr({
    zh: '选定范围内没有可见帧，请扩大导出范围。',
    en: 'No visible frames in this range. Extend the selection.',
  }));
  const start = source.pts[first];
  const end = after === source.count ? source.lastEnd : source.pts[after];
  return { source, first, count: after - first, start, end };
}

type ExportPlan = ReturnType<typeof planVideoExport>;

export function checkExportTiming(plan: ExportPlan, output: VideoTimeline | null, origin = plan.start) {
  checkJoinedTiming([plan], output, origin);
}

export function checkJoinedTiming(plans: ExportPlan[], output: VideoTimeline | null, origin = plans[0].start) {
  if (!output) throw new VideoTimingError(tr({
    zh: '无法读取导出文件的帧时间戳，已停止导出。',
    en: 'Export stopped because the output frame timestamps could not be read.',
  }));
  const count = plans.reduce((sum, plan) => sum + plan.count, 0);
  if (output.count !== count) throw new VideoTimingError(tr({
    zh: `应有 ${count} 帧，实际有 ${output.count} 帧，已停止导出。`,
    en: `Export stopped. Expected ${count} visible frames, got ${output.count}.`,
  }));
  // Allow rounding in the MP4 time base and WebCodecs' integer microseconds.
  const tolerance = Math.min(output.tick * 2 + 0.000002, 0.25 / plans[0].source.fps);
  let index = 0;
  for (const [part, plan] of plans.entries()) {
    if (part) origin += plan.start - plans[part - 1].end;
    for (let i = 0; i <= plan.count; i++) {
      const expected = i === plan.count ? plan.end : plan.source.pts[plan.first + i];
      const actual = index === count ? output.lastEnd : output.pts[index];
      if (Math.abs(actual - (expected - origin)) > tolerance || (index > 0 && actual <= output.pts[index - 1])) {
        throw new VideoTimingError(tr({
          zh: '导出视频的帧时间戳与原片不一致，已停止导出。',
          en: 'Export stopped because frame timing differs from the source.',
        }));
      }
      if (i < plan.count) index++;
    }
  }
}

export async function verifyVideoExport(file: File, plan: ExportPlan | null, origin?: number) {
  if (plan) checkExportTiming(plan, await readVideoTimeline(file), origin);
}
