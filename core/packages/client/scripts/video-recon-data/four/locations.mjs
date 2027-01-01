import { assert, fs } from './reader-host.mjs';
export function locations(src, meta, dest) {
  const base = JSON.parse(fs.readFileSync(src + '/boxes.json'));
  if (base.boxes.length !== meta.frames) throw Error('Frame alignment');
  const rows = base.boxes.map(([x, y, a], i) => {
    const [mx, my, d] = base.measured[i];
    const cx = 0.7 * (x + a / 2) + 0.3 * mx,
      cy = 0.7 * (y + a / 2) + 0.3 * my;
    const scale = meta.w / a;
    const row = [(cx - x) * scale, (cy - y) * scale, d * scale];
    assert(row.every(Number.isFinite) && row[2] > 0);
    return row.join(' ');
  });
  fs.writeFileSync(dest, rows.join('\n') + '\n');
  return dest;
}

// Convert a pose between two synchronized trajectories through its source pixels.
export function reproject(lines, wide, original) {
  return lines.map((line) => {
    const cells = line.split(/\s+/);
    const i = Number(cells[0]);
    const [x, y, w] = wide.boxes[i];
    const [a, b, d] = original.boxes[i];
    const ratio = (w * original.size) / (d * wide.size);
    cells[9] = String(((x - a) * original.size) / d + Number(cells[9]) * ratio);
    cells[10] = String(((y - b) * original.size) / d + Number(cells[10]) * ratio);
    cells[11] = String(Number(cells[11]) * ratio);
    return cells.join(' ');
  });
}
