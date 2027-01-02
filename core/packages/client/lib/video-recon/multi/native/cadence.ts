import type { Held } from './opening';
import type { Plan } from './trials';
import { center, dist, position, type Box } from './tracking';
import { delta, ImageOps, quantile, round } from './vision';

export function candidate(change: number[], fps: number) {
  return fps >= 45 && change.length >= 2 * fps && change.filter((v) => v < 4).length >= 0.08 * change.length;
}

type Series = { kept: number[]; nominal: number };
export function exposures(images: ImageOps, view: Held, read: (i: number) => Uint8Array): Series | undefined {
  const {
    boxes,
    source: { fps },
    hold: { lastStill: pin },
  } = view;
  const { cv } = images;
  const coords = new Float32Array(48 * 48 * 2);
  function compare(a: number, b: number) {
    const u = position(boxes[a]),
      v = position(boxes[b]),
      span = 0.68 * Math.min(boxes[a][2], boxes[b][2]);
    if (u.some((x, k) => Math.abs(x - v[k]) > 0.4 * span)) return 255;
    const patch = (j: number) =>
      images.using((mat) => {
        const p = boxes[j];
        for (let i = 0; i < 48 * 48; i++)
          for (let k = 0; k < 2; k++) {
            const t = (k ? Math.floor(i / 48) : i % 48) / 48 - 0.5;
            coords[2 * i + k] = (((u[k] + v[k]) * 0.5 - p[k] + t * span) * 320) / p[2] - 0.5;
          }
        const out = mat();
        cv.remap(mat(read(j), 320, 320, cv.CV_8UC3), out, mat(coords, 48, 48, cv.CV_32FC2), mat(), cv.INTER_LINEAR);
        return out.data.slice();
      });
    return delta(patch(a), patch(b));
  }
  const changes = boxes.slice(1).map((_, i) => compare(i, i + 1));
  const strong = changes.map((_, i) => i).filter((i) => changes[i] > 9);
  if (
    strong.length < Math.max(0.14 * changes.length, fps * 2) ||
    strong.slice(1).filter((j, i) => j - strong[i] > 1 && j - strong[i] <= 5).length < (strong.length - 1) * 0.5
  )
    return;
  const noise = Math.min(4, 0.1 * quantile(strong.map((i) => changes[i])));
  if (changes.filter((d) => d < noise).length < 0.3 * changes.length) return;
  const ids = [0];
  for (let t = 1; t < boxes.length; t++)
    if (changes[t - 1] >= noise || t - ids.at(-1)! >= round(0.12 * fps) || t === pin || t === boxes.length - 1)
      ids.push(t);
  const rate = (fps * ids.length) / boxes.length;
  if (rate < 20 || rate > 0.78 * fps) return;
  const kept = [0];
  for (const t of ids.slice(1)) {
    if (t > pin && t < boxes.length - 1 && changes[t - 1] < noise && compare(kept.at(-1)!, t) <= 1.5 * noise) continue;
    kept.push(t);
  }
  if (kept.length * fps >= 20 * boxes.length) return { kept, nominal: ids.length };
}

function release(view: Held) {
  const {
    boxes,
    hold: { origin, lastStill: start },
    source: { fps },
  } = view;
  const n = boxes.length,
    c = boxes.map(position);
  const mid = c.slice(start + Math.floor((n - start) / 4), start + Math.floor(((n - start) * 2) / 3));
  if (mid.length < fps) return;
  const hands = center(mid),
    axis = hands.map((v, k) => v - origin[k]),
    distance = dist(hands, origin);
  if (distance < 1.5 * view.medianWidth || quantile(mid.map((p) => dist(p, hands))) > 0.25 * distance) return;
  const pos = c.map((p) => ((p[0] - origin[0]) * axis[0] + (p[1] - origin[1]) * axis[1]) / (distance * distance));
  const before = round(0.65 * fps),
    after = round(0.3 * fps);
  for (let i = start + Math.floor((n - start) / 2); i < n - after; i++) {
    if (
      pos[i] <= 0.58 &&
      pos[i - 1] > 0.58 &&
      quantile(pos.slice(i - before, i)) >= 0.78 &&
      quantile(pos.slice(i, i + after)) <= 0.48
    )
      return i;
  }
}
export function alternate(view: Held, { kept, nominal }: Series): Plan {
  const {
    boxes,
    source: { fps: sourceFps },
  } = view;
  const last = kept.length - 1,
    fps = (sourceFps * nominal) / boxes.length;
  const anchor = kept.findIndex((t) => t >= view.hold.lastStill);
  const drop = release(view) ?? kept[last] - round(0.75 * sourceFps);
  const at = kept.findIndex((t) => t >= drop);
  const commands = ['forward', 'reverse'].map((direction) => {
    const reverse = direction === 'reverse';
    const span = Math.max(reverse ? last - at + round(0.16 * fps) : anchor, round(3.5 * fps));
    return [
      '/job',
      '/frames',
      '/job/alternate/' + direction,
      direction,
      span,
      reverse ? 0 : last,
      64,
      fps,
      reverse ? '-' : anchor,
      0.25,
      2.2,
      0,
      last,
      0,
      0,
      'pickup',
      at,
    ].map(String);
  });
  return { name: 'alternate', calibrated: true, prior: null, stabilize: false, commands };
}
function remap(row: string[], p: Box, q: Box, k: number) {
  const out = row.slice();
  for (let j = 0; j < 2; j++) out[k + j] = String(((p[j] - q[j]) * 320 + Number(row[k + j]) * p[2]) / q[2]);
  out[k + 2] = String((Number(row[k + 2]) * p[2]) / q[2]);
  return out;
}
export function compactSeeds(seeds: string, boxes: Box[], kept: number[]) {
  const rows = seeds.trimEnd().split('\n'),
    out = new Map<number, string[]>();
  for (let i = 0; i < rows.length; ) {
    const [k, n] = rows[i++].trim().split(/\s+/).map(Number);
    const j = kept.findLastIndex((t) => t <= k);
    if (k === kept[j] || !out.has(j))
      out.set(j, [
        j + ' ' + n,
        ...rows.slice(i, i + n).map((row) => remap(row.trim().split(/\s+/), boxes[k], boxes[kept[j]], 0).join(' ')),
      ]);
    i += n;
  }
  if (!out.has(kept.length - 1)) throw Error('Missing last opening seed');
  return Array.from(out.values()).flat().join('\n') + '\n';
}
export function expand(path: string, boxes: Box[], kept: number[], reverse: boolean) {
  const rows: string[] = [];
  for (const line of path.trimEnd().split('\n')) {
    const row = line.trim().split(/\s+/),
      j = Number(row[0]),
      start = kept[j];
    const end = reverse && !rows.length ? start + 1 : (kept[j + 1] ?? boxes.length);
    for (let i = start; i < end; i++) {
      const t = reverse ? end - 1 - (i - start) : i;
      const q = remap(row, boxes[start], boxes[t], 7);
      q[0] = String(t);
      if (i !== start) q[1] = '-';
      rows.push(q.join(' '));
    }
  }
  return rows.join('\n') + '\n';
}
