import { json, text, write } from '../../../../scripts/video-recon-data/nxn/job.mts';
import type { Files } from '../../../../scripts/video-recon-data/nxn/shared.mts';
import { recorder } from './blocks';
import { readFrame, strideBytes, type Camera, type Plan } from './camera';
import { Observations } from './observations';
import type { Track as View } from './survey';
import { candidate, exposures, alternate, compactSeeds, expand } from './cadence';
import { openingPatch, correctOpening } from './opening';
import { motionQueue } from './flow';
import type { Recording } from './source';

async function opening(camera: Camera, source: Recording, view: View, files: Files) {
  const region = openingPatch(view);
  if (!region) return;
  const { x, y, side, edge, count } = region;
  const size = edge * edge * 4;
  const pages = recorder(4 * size);
  let i = 0;
  for await (const frame of source.frames(
    { x, y, width: side, height: side },
    edge === side ? undefined : [edge, edge],
  )) {
    pages.append(new Uint8Array(frame.data.buffer, frame.data.byteOffset, frame.data.byteLength));
    if (++i === count) break;
  }
  if (i !== count) return;
  return correctOpening(camera, view, text(files, 'shape.txt'), readFrame(pages.finish(), size));
}

/** Keep the source clock for measuring, joining and validating. Only the
 * optical flow and two Rust walks use the distinct exposure indices. */
export async function pickup(
  camera: Camera,
  source: Recording,
  original: View,
  files: Files,
  read: (i: number) => Uint8Array,
) {
  if (!candidate(json(files, 'motion').change, source.fps)) return;
  const view = await opening(camera, source, original, files);
  if (!view) return;
  const observations = new Observations(camera.images);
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
  if (count)
    for await (const image of source.frames(crop)) {
      const detail = observations.append(image.data, image.width);
      fixed.append(detail);
      if (++i > count) break;
    }
  const prefix = readFrame(fixed.finish());
  const frame = (index: number) => (index < count ? prefix(index) : read(index));
  const selected = exposures(camera.images, view, frame);
  if (!selected) return;
  const { kept } = selected;
  const images = recorder(16 * strideBytes),
    flows = recorder(4 * 1024 ** 2);
  const queue = motionQueue(camera, (data) => flows.append(data));
  try {
    flows.append(new Uint8Array(new Int32Array([0, kept.length - 1, 40, 4]).buffer));
    for (const index of kept) {
      const detail = frame(index);
      images.append(detail);
      await queue.append(observations.gray(detail));
    }
    await queue.finish();
  } finally {
    queue.close();
  }
  const change = json(files, 'motion').change;
  const front = observations.change;
  change.splice(0, front.length, ...front);
  return {
    view,
    kept,
    frame,
    pixels: images.finish(),
    motion: flows.finish(),
    change: JSON.stringify({ change }),
    plan(job: Files): Plan {
      write(job, 'seeds.txt', compactSeeds(text(job, 'seeds.txt'), boxes, kept));
      return alternate(view, selected);
    },
    expand(job: Files, name: string) {
      for (const side of ['forward', 'reverse']) {
        const path = name + '/' + side;
        write(job, path + '.path', expand(text(job, path + '.path'), boxes, kept, side === 'reverse'));
        job.delete(path + '.frontier');
      }
    },
  };
}
