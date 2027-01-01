import { json, text, write } from '../../../../scripts/video-recon-data/nxn/job.mts';
import type { Files } from '../../../../scripts/video-recon-data/nxn/shared.mts';
import { recorder } from './blocks';
import { copy, nxn, readFrame, strideBytes, type Camera, type Plan } from './camera';
import { linearBgr } from './resize';
import { motionQueue } from './flow';
import type { Recording } from './source';

type View = { boxes: [number, number, number][]; medianWidth: number };

async function opening(camera: Camera, source: Recording, view: View, files: Files): Promise<View | undefined> {
  // Reuse steady.bridge and its dependencies. The sticker model is unused.
  const response = await fetch(nxn + 'sparse-sources.json');
  if (!response.ok) throw Error('Missing four-layer camera adapter');
  const scripts = await response.json();
  for (const file of ['steady.py', 'filter_context.py', 'sticker_mask.py'])
    camera.py.FS.writeFile('/client/scripts/video-recon-data/four/' + file, scripts[file]);
  const record = JSON.stringify(view);
  const region = JSON.parse(camera.api.pickup_region(record));
  if (!region) return;
  const [x, y, side, edge, count] = region;
  const size = edge * edge * 4;
  const pages = recorder(4 * size);
  let i = 0;
  for await (const frame of source.frames({ x, y, width: side, height: side }, edge === side ? undefined : [edge, edge])) {
    pages.append(new Uint8Array(frame.data.buffer, frame.data.byteOffset, frame.data.byteLength));
    if (++i === count) break;
  }
  if (i !== count) return;
  return JSON.parse(camera.api.pickup_view(record, text(files, 'shape.txt'), readFrame(pages.finish(), size))) ?? undefined;
}

/** Keep the source clock for measuring, joining and validating. Only the
 * optical flow and two Rust walks use the distinct exposure indices. */
export async function pickup(camera: Camera, source: Recording, original: View, files: Files,
  read: (i: number) => Uint8Array) {
  if (!camera.api.pickup_candidate(text(files, 'motion.json'), source.fps)) return;
  const view = await opening(camera, source, original, files);
  if (!view) return;
  const track = JSON.stringify(view);
  const observations = camera.api.Observations(linearBgr);
  try {
    // Opening correction only changes a prefix. Reuse this job's remaining
    // measured frames and join the motion sequence across the boundary.
    const { boxes } = view;
    let count = boxes.length;
    while (count && boxes[count - 1].every((v, i) => v === original.boxes[count - 1][i])) count--;
    const fixed = recorder(16 * strideBytes);
    const crop = (i: number) => {
      const [x, y, width] = boxes[i];
      return { x, y, width, height: width };
    };
    let i = 0;
    if (count) for await (const image of source.frames(crop)) {
      const detail = copy(observations.append(image.data, image.width), 'u8').values;
      fixed.append(detail);
      if (++i > count) break;
    }
    const prefix = readFrame(fixed.finish());
    const frame = (index: number) => index < count ? prefix(index) : read(index);
    const series = camera.api.pickup_series(track, frame);
    const selected = JSON.parse(series);
    if (!selected) return;
    const kept: number[] = selected.kept;
    const images = recorder(16 * strideBytes), flows = recorder(4 * 1024 ** 2);
    const queue = motionQueue(camera, data => flows.append(data));
    try {
      flows.append(new Uint8Array(new Int32Array([0, kept.length - 1, 40, 4]).buffer));
      for (const index of kept) {
        const detail = frame(index);
        images.append(detail);
        await queue.append(copy(observations.gray(detail), 'u8').values);
      }
      await queue.finish();
    } finally { queue.close(); }
    const change = json(files, 'motion').change;
    const front = JSON.parse(observations.motion()).change;
    change.splice(0, front.length, ...front);
    return {
      view, kept, frame, pixels: images.finish(), motion: flows.finish(), change: JSON.stringify({ change }),
      plan(job: Files): Plan {
        const { seeds, plan } = JSON.parse(camera.api.pickup_plan(track, series, text(job, 'seeds.txt')));
        write(job, 'seeds.txt', seeds);
        return plan;
      },
      expand(job: Files, name: string) {
        for (const side of ['forward', 'reverse']) {
          const path = name + '/' + side;
          write(job, path + '.path', camera.api.pickup_expand(track, series, text(job, path + '.path'), side === 'reverse'));
          job.delete(path + '.frontier');
        }
      },
    };
  } finally { observations.destroy(); }
}
