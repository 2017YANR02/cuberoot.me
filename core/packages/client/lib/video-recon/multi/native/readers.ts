import type { Files } from '../../../../scripts/video-recon-data/nxn/shared.mts';
import { bytes } from '../../../../scripts/video-recon-data/nxn/job.mts';
import type { measuredGaps } from './gaps';
import type { CubePreview } from '../types';
import { createVideoWorker } from '../../engine/worker-assets';
import type { Plan } from './camera';
import { sendBlocks, type Blocks } from './blocks';

type Preview = Omit<CubePreview, 'frame' | 'rgb' | 'time'> & { index: number };
type Observations = {
  pixels: Blocks; motion: Blocks; ink: Uint8Array; background: () => Uint8Array;
  gaps?: ReturnType<typeof measuredGaps>;
};
type Trial = { plan: Plan; outputs?: Files[]; recover?: () => Promise<boolean> };

export function parallelReaders(pixelBytes: number) {
  return navigator.hardwareConcurrency >= 12 && pixelBytes < 2400 * 1024 ** 2;
}

/** The pixels are immutable. When there are spare cores a second pair can
 * read them concurrently. Consume in native order even if a retry is faster.
 * A refinement can only start after its predecessor published both paths. */
export async function* readers(plans: Plan[], files: Files, data: Observations,
  preview: (step: number, sample: Preview | undefined) => void,
  verified?: Promise<void>): AsyncGenerator<Trial> {
  const { pixels, motion, ink, gaps } = data;
  const width = parallelReaders(pixels.size) ? 2 : 1;
  const active = new Set<Worker>();
  let current = 0;
  const pending: Promise<Trial>[] = [];
  async function run(plan: Plan, index: number, sampleFrames?: number): Promise<Trial> {
    if (!sampleFrames && plan.gap === 'confirm' && !gaps?.needsConfirmation()) return { plan };
    const saveTip = plans.some(next => next.prior === plan.name);
    const group: Worker[] = [];
    try {
      const backdrop = plan.name === 'grouped' ? data.background() : undefined;
      const outputs = await Promise.all(plan.commands.map(command => new Promise<Files>((resolve, reject) => {
        const inputs: Files = new Map([['ink.bin', plan.calibrated ? ink : bytes(files, 'ink.bin')]]);
        for (const file of ['seeds.txt', 'shape.txt']) inputs.set(file, bytes(files, file));
        if (backdrop) inputs.set('backdrop.bin', backdrop);
        if (sampleFrames) {
          const source = command[2].slice('/job/'.length);
          for (const ext of ['.path', '.anchors']) inputs.set(source + ext, bytes(files, source + ext));
          command = [...command.slice(0, 3), 'photometry', String(sampleFrames)];
        } else if (plan.prior) {
          const prior = command[16].slice('/job/'.length);
          for (const ext of ['.tip', '.frontier']) inputs.set(prior + ext, bytes(files, prior + ext));
        }
        const worker = createVideoWorker('nxn-side');
        active.add(worker);
        group.push(worker);
        worker.onmessageerror = worker.onerror = () => reject(Error('Unavailable grid worker'));
        worker.onmessage = ({ data }) => {
          if (data.outputs) resolve(data.outputs);
          else if (data.preview) {
            if (current === index && !data.preview.reverse) preview(index, data.preview);
          } else reject(Error('Incomplete search'));
        };
        worker.postMessage({ command, files: inputs, calibrated: plan.calibrated, saveTip,
          pixels: sendBlocks(worker, 'pixels', pixels),
          motion: sampleFrames ? { size: 0, blockSize: 1, pages: [] } : sendBlocks(worker, 'motion', motion) });
      })));
      const recover = !sampleFrames && plan.gap && gaps ? () => gaps.consider(plan.name, async frames =>
        (await run(plan, index, frames)).outputs) : undefined;
      return { plan, outputs, recover };
    } catch {
      return { plan };
    } finally {
      for (const worker of group) {
        worker.terminate();
        active.delete(worker);
      }
    }
  }
  try {
    while (current < plans.length) {
      preview(current, undefined);
      while (pending.length < width && current + pending.length < plans.length) {
        const i = current + pending.length;
        if ((plans[i].prior || plans[i].gap === 'confirm') && pending.length) break;
        pending.push(run(plans[i], i));
      }
      // A verified camera replay can end a later, synchronous WASM search.
      // Returning here also tears down prefetched workers in finally.
      const next = pending.shift()!;
      const trial = verified ? await Promise.race([next, verified]) : await next;
      if (!trial) return;
      yield trial;
      current++;
    }
  } finally {
    for (const worker of active) worker.terminate();
    gaps?.destroy();
  }
}
