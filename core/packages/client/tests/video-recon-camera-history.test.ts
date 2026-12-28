import { expect, it } from 'vitest';
import { PoseFitter } from '@/lib/video-recon/engine/pose-fitter';
import type { FrameResult } from '@/lib/video-recon/engine/detector';

const frame = { transform: { sourceWidth: 640, sourceHeight: 480, cropWidth: 640, cropHeight: 480 }, detections: [] } as unknown as FrameResult;
const options = { camera: true, scramble: '', turningStartFrame: null };
const pose = { rvec: [0,0,0], tvec: [0,0,1] };
const bank = [{ params: [...pose.rvec, ...pose.tvec] }];

// A deterministic CPU stand-in checks the actual live scheduler's neighbors,
// continuity references and recovery windows across history compactions.
it('keeps the same local pose context throughout ten minutes at 30 fps', async () => {
  const total = 18_000;
  let samples = 0;
  let maxRetained = 0;
  const fitter = new PoseFitter('', {
    dispose() {},
    async execute(job) {
      const index = Math.round(Number((job.frame as { frame: number } | undefined)?.frame) * .03);
      if (job.type === 'select_startup') {
        if (index > 8) {
          const refs = (job.references as { frame: number }[]).map(item => Math.round(item.frame * .03));
          if (refs[0] !== index - 7 || refs[1] !== index - 6) throw new Error('Missing startup history at ' + index);
        }
        return { source: pose };
      }
      if (job.type === 'neighbors' && index > 0 && index < total - 1 && (job.neighbors as unknown[]).length !== 2)
        throw new Error('Missing initial neighbor at ' + index);
      if (job.type === 'target') {
        const frames = job.frames as {frame: number}[];
        const current = Math.round(frames[Number(job.index)].frame * .03);
        if (current >= 5 && current < total - 5 && (frames.length !== 11 || job.index !== 5))
          throw new Error('Missing recovery frame at ' + current);
        samples++;
      }
      return { bank, continuity_core: [index, 0] };
    },
  });
  const live = fitter as unknown as { stream: { entries: unknown[] } };
  const pending = [];
  for (let i = 0; i < total; i++) {
    pending.push(fitter.fit(frame, false, i / 30, 30, options));
    maxRetained = Math.max(maxRetained, live.stream.entries.length);
    if (pending.length > 24) await pending.shift();
  }
  await fitter.flush();
  await Promise.all(pending);
  expect(samples).toBe(total);
  expect(maxRetained).toBeLessThan(128);
  fitter.dispose();
}, 30000);

it('drops drained segments after resets and reuses a camera tick within the same segment only', async () => {
  const fitter = new PoseFitter('', { dispose() {}, async execute() { return { bank: [] }; } });
  for (let i = 0; i < 400; i++) {
    const fit = fitter.fit(frame, true, 0, 30, options);
    expect(fitter.fit(frame, false, .0004, 30, options)).toBe(fit);
    void fitter.fit(frame, false, .050, 30, options);
    expect((await fit).fittingConfig?.segment).toBe(i + 1);
  }
  const live = fitter as unknown as { segments: Set<unknown> };
  expect(live.segments.size).toBeLessThanOrEqual(2);
  await fitter.flush();
  expect(live.segments.size).toBe(0);
  fitter.dispose();
});
