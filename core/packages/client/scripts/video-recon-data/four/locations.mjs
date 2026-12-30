import { readFileSync, writeFileSync } from 'node:fs';
export function locations(src, view, meta, dest) {
  const { display, crop } = JSON.parse(readFileSync(src + '/selection.json'));
  const base = JSON.parse(readFileSync(src + '/boxes.json'));
  if (base.boxes.length !== meta.frames) throw Error('Frame alignment');
  const rows = base.boxes.map(([x, y, a], i) => {
    const [mx, my, d] = base.measured[i];
    const cx = 0.7 * (x + a / 2) + 0.3 * mx,
      cy = 0.7 * (y + a / 2) + 0.3 * my;
    let w = view === 'context' ? meta.w / (display[0] * crop.width) : meta.w / a;
    const x0 = view === 'context' ? display[0] * crop.x : x;
    const y0 = view === 'context' ? display[1] * crop.y : y;
    return [(cx - x0) * w, (cy - y0) * w, d * w].join(' ');
  });
  writeFileSync(dest, rows.join('\n') + '\n');
  return dest;
}
