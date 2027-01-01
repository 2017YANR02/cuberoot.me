import { closeSync, openSync, readFileSync, readSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** Shared by the live tab and the local CLI observer. Read one crop on
 * demand, in sync with its pose. No file name or full video is published. */
export function liveReading(work) {
  let boxes, last, sample;
  return (scan) => {
    if (!Array.isArray(scan) || !/^[a-z-]+$/.test(scan[0]) || !/^(forward|reverse|parallel)$/.test(scan[1])) return;
    try {
      const file = direction => join(work, scan[0], direction + '.live.json');
      let direction = scan[1];
      if (direction === 'parallel') {
        // Prefer continuous playback. Switch when only the reverse side
        // is still advancing, not on every successive reader update.
        const stamp = side => statSync(file(side), { throwIfNoEntry: false })?.mtimeMs ?? 0;
        direction = stamp('reverse') > stamp('forward') + 800 ? 'reverse' : 'forward';
      }
      const line = readFileSync(file(direction), 'utf8');
      if (last === line) return sample;
      const { index, reverse, state, pose, token, angle, pitch } = JSON.parse(line);
      boxes ??= JSON.parse(readFileSync(join(work, 'boxes.json'), 'utf8'));
      if (!Number.isInteger(index) || index < 0 || index >= boxes.time.length ||
          reverse !== (direction === 'reverse') || !/^[0-5]{24,294}$/.test(state)) return;
      const rgb = readPreviewCrop(work, index);
      if (!rgb) return;
      last = line;
      return sample = { frame: boxes.first + index, time: boxes.time[index], reverse, state, pose, token,
        angle, pitch, rgb };
    } catch {
      // First frame not published yet, or the scan has just been retired.
      return;
    }
  };
}


export function readPreviewCrop(work, index) {
  if (!Number.isSafeInteger(index) || index < 0) return;
  const fd = openSync(join(work, 'cache/pixels.bgr'), 'r');
  const crop = Buffer.alloc(320 * 320 * 3);
  try {
    if (readSync(fd, crop, 0, crop.length, index * crop.length) !== crop.length) return;
  } finally { closeSync(fd); }
  const rgb = Buffer.alloc(160 * 160 * 3);
  for (let y = 0, i = 0; y < 320; y += 2) for (let x = 0; x < 320; x += 2) {
    const k = (y * 320 + x) * 3;
    rgb[i++] = crop[k + 2];
    rgb[i++] = crop[k + 1];
    rgb[i++] = crop[k];
  }
  return rgb.toString('base64');
}
