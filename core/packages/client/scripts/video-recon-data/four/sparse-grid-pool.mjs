import { gridFrame } from '../../../lib/video-recon/multi/grid-observation.ts';

// A missing worker asset or an unsupported nested worker leaves the same
// frame available to the ordinary serial path. Bound copies to one message
// per worker, including while an earlier picture is still in flight.
function pool(count) {
  const n = Math.min(4, Math.floor((navigator.hardwareConcurrency || 4) / 3));
  const lanes = [];
  if (count < 160 || n < 2) return lanes;
  for (let i = 0; i < n; i++) {
    let worker;
    try { worker = new Worker(new URL('sparse-grid.mjs', import.meta.url), { type: 'module' }); }
    catch { break; }
    let resolve, failed = false;
    const stop = () => {
      failed = true;
      worker.terminate();
      resolve?.();
    };
    worker.onerror = worker.onmessageerror = stop;
    worker.onmessage = ({ data }) => resolve(data);
    lanes.push({
      call(message) {
        if (failed) return;
        return new Promise(done => {
          resolve = done;
          try { worker.postMessage(message); }
          catch { stop(); }
        });
      },
      stop,
    });
  }
  return lanes;
}

export async function* observations(source, rect, edge) {
  const lanes = pool(source.times.length);
  const pending = [];
  let index = 0;
  async function receive() {
    const { pixels, result } = pending.shift();
    return { pixels, image: await result ?? gridFrame(pixels, 384, undefined, 4) };
  }
  try {
    for await (const pixels of source.frames(rect, edge)) {
      const lane = lanes.length ? lanes[index++ % lanes.length] : undefined;
      pending.push({ pixels, result: lane?.call({ pixels }) });
      if (pending.length >= lanes.length) yield await receive();
    }
    while (pending.length) yield await receive();
  } finally {
    for (const lane of lanes) lane.stop();
  }
}

export async function fittedGrids(frames, loc) {
  const lanes = pool(frames.length);
  if (!lanes.length) return;
  const result = [];
  let next = 0;
  try {
    await Promise.all(lanes.map(async lane => {
      while (next < frames.length) {
        const start = next;
        next += 8;
        const batch = frames.slice(start, next).map((frame, i) =>
          [frame, loc.spots[start + i], loc.seeds[start + i]]);
        const poses = await lane.call({ batch, typical: loc.typical });
        // encodeViews runs fitGrid itself on any missing entry.
        if (!poses) return;
        for (let i = 0; i < poses.length; i++) result[start + i] = poses[i];
      }
    }));
    return result;
  } finally {
    for (const lane of lanes) lane.stop();
  }
}
